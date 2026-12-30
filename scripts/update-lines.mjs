// Regenerates lines.json, variants.json and routes.json in src/lines from the official Bizkaibus timetable (GTFS).
import { writeFile } from 'node:fs/promises';
import { parse } from 'csv-parse/sync';
import { strFromU8, unzipSync } from 'fflate';

const GTFS_URL = 'https://ctb-gtfs.s3.eu-south-2.amazonaws.com/bizkaibus.zip';
const LINES_OUTPUT = new URL('../src/lines/lines.json', import.meta.url);
const VARIANTS_OUTPUT = new URL('../src/lines/variants.json', import.meta.url);

const ROUTES_OUTPUT = new URL('../src/lines/routes.json', import.meta.url);

const response = await fetch(GTFS_URL, { signal: AbortSignal.timeout(60_000) });
if (!response.ok) throw new Error(`GTFS download failed: HTTP ${response.status}`);

const files = unzipSync(new Uint8Array(await response.arrayBuffer()), {
  filter: (file) =>
    ['routes.txt', 'trips.txt', 'stops.txt', 'stop_times.txt', 'shapes.txt'].includes(file.name),
});
const readTable = (name, options) => {
  if (!files[name]) throw new Error(`The GTFS file has no ${name}`);
  return parse(strFromU8(files[name]), { columns: true, bom: true, ...options });
};

const stops = new Map(readTable('stops.txt').map((stop) => [stop.stop_id, stop]));

const tripStops = new Map(); // trip -> [order, stop id] pairs
readTable('stop_times.txt', {
  // Over a million rows: take what is needed from each one and don't keep it.
  onRecord: ({ trip_id, stop_id, stop_sequence }) => {
    if (!tripStops.has(trip_id)) tripStops.set(trip_id, []);
    tripStops.get(trip_id).push([Number(stop_sequence), stop_id]);
    return null;
  },
});
const stopIdsOf = (trip) =>
  (tripStops.get(trip) ?? []).sort((a, b) => a[0] - b[0]).map(([, stop]) => stop);

const shapes = new Map(); // shape -> [order, latitude, longitude] points
readTable('shapes.txt', {
  onRecord: ({ shape_id, shape_pt_lat, shape_pt_lon, shape_pt_sequence }) => {
    if (!shapes.has(shape_id)) shapes.set(shape_id, []);
    shapes
      .get(shape_id)
      .push([Number(shape_pt_sequence), Number(shape_pt_lat), Number(shape_pt_lon)]);
    return null;
  },
});

const add = (counts, key) => counts.set(key, (counts.get(key) ?? 0) + 1);
const mostCommon = (counts) => [...(counts ?? [])].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';

// Trip ids start with `trp_<line>_<variant>_`. Every variant is one direction of
// one line with one destination, which is what lets the app tell directions apart.
const variants = new Map();
for (const trip of readTable('trips.txt')) {
  const match = /^trp_(([A-Z]\d+)_\d+)_/.exec(trip.trip_id);
  const direction = Number(trip.direction_id);
  const destination = trip.trip_headsign.trim().replace(/\s+/g, ' ');
  const stopIds = stopIdsOf(trip.trip_id);
  if (stopIds.length === 0 || !shapes.has(trip.shape_id) || !match || !['0', '1'].includes(trip.direction_id) || !destination) {
    throw new Error(`Unexpected trip: ${JSON.stringify(trip)}`);
  }
  const [, variant, line] = match;
  const known = variants.get(variant);
  if (
    known &&
    (known.direction !== direction ||
      known.destination !== destination ||
      known.shape !== trip.shape_id)
  ) {
    throw new Error(`Variant ${variant} has more than one direction, destination or path`);
  }
  if (!known) {
    variants.set(variant, {
      line,
      direction,
      destination,
      shape: trip.shape_id,
      trips: 0,
      from: new Map(),
      to: new Map(),
      stops: new Map(),
    });
  }
  const { from, to, stops: stopLists } = variants.get(variant);
  variants.get(variant).trips += 1;
  add(from, stopIds[0]);
  add(to, stopIds.at(-1));
  add(stopLists, stopIds.join(' '));
}

/** Names end with the stop number, as in "LANDAKO (4088)". */
const stopName = (id) => stops.get(id).stop_name.replace(/\s*\(\d+\)$/, '').replace(/\s+/g, ' ');

const NEARBY_METRES = 600;
const metresBetween = (idA, idB) => {
  const [a, b] = [stops.get(idA), stops.get(idB)];
  const north = (a.stop_lat - b.stop_lat) * 111_320;
  const east = (a.stop_lon - b.stop_lon) * 111_320 * Math.cos((a.stop_lat * Math.PI) / 180);
  return Math.hypot(north, east);
};

// The timetable names destinations but not origins, only their first stop, which is
// often just a street. So an origin takes the name given to buses that end there:
// those of the same line if there are any, or else those of any other line.
const originOf = (variant) => {
  const stop = mostCommon(variant.from);
  const endingHere = [...variants.values()]
    .filter((other) => other.destination !== variant.destination)
    .map((other) => ({ ...other, metres: metresBetween(stop, mostCommon(other.to)) }))
    .filter(({ metres }) => metres <= NEARBY_METRES);
  const sameLine = endingHere.filter(({ line }) => line === variant.line);
  const names = new Map();
  for (const { destination, trips } of sameLine.length > 0 ? sameLine : endingHere) {
    // "(Aut.)" says that the bus takes the motorway, not where it is.
    const name = destination.replace(/\s*\(Aut\.\)$/, '');
    names.set(name, (names.get(name) ?? 0) + trips);
  }
  return mostCommon(names) || stopName(stop);
};
for (const variant of variants.values()) variant.origin = originOf(variant);

/** Most common destination in one direction of a line, and where those buses start. */
const mainRoute = (line, direction) => {
  const own = [...variants.values()].filter((v) => v.line === line && v.direction === direction);
  const destinations = new Map();
  for (const { destination, trips } of own) {
    destinations.set(destination, (destinations.get(destination) ?? 0) + trips);
  }
  const destination = mostCommon(destinations);
  const origins = new Map();
  for (const { origin, trips } of own.filter((v) => v.destination === destination)) {
    origins.set(origin, (origins.get(origin) ?? 0) + trips);
  }
  return { origin: mostCommon(origins), destination };
};

const lines = readTable('routes.txt')
  .map((route) => {
    const code = route.route_short_name.trim();
    const main = [0, 1].map((direction) => mainRoute(code, direction));
    return {
      code,
      name: route.route_long_name.trim(),
      origins: main.map(({ origin }) => origin),
      destinations: main.map(({ destination }) => destination),
    };
  })
  .sort((a, b) => (a.code < b.code ? -1 : 1));

if (lines.length === 0 || lines.some((line) => !line.code || !line.name)) {
  throw new Error('routes.txt has no lines, or a line without code or name');
}

const sortedVariants = Object.fromEntries(
  [...variants]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([id, { direction, origin, destination }]) => [id, { direction, origin, destination }]),
);
await writeFile(LINES_OUTPUT, JSON.stringify(lines, null, 2) + '\n');
await writeFile(VARIANTS_OUTPUT, JSON.stringify(sortedVariants, null, 2) + '\n');

const PATH_TOLERANCE_METRES = 5;

/** Removes the points that a straight line can replace (Douglas-Peucker). */
function simplify(points) {
  const east = 111_320 * Math.cos((points[0][0] * Math.PI) / 180);
  const flat = points.map(([latitude, longitude]) => [longitude * east, latitude * 111_320]);
  const kept = new Set([0, points.length - 1]);
  const pending = [[0, points.length - 1]];
  while (pending.length > 0) {
    const [start, end] = pending.pop();
    const [x, y] = flat[start];
    const [dx, dy] = [flat[end][0] - x, flat[end][1] - y];
    const squared = dx * dx + dy * dy;
    let farthest = 0;
    let index = -1;
    for (let i = start + 1; i < end; i += 1) {
      const [px, py] = [flat[i][0] - x, flat[i][1] - y];
      const along = squared && Math.min(1, Math.max(0, (px * dx + py * dy) / squared));
      const distance = Math.hypot(px - along * dx, py - along * dy);
      if (distance > farthest) [farthest, index] = [distance, i];
    }
    if (farthest > PATH_TOLERANCE_METRES) {
      kept.add(index);
      pending.push([start, index], [index, end]);
    }
  }
  return points.filter((_, i) => kept.has(i));
}

/** Google's encoded polyline format, much shorter than a list of numbers. */
function encodePath(points) {
  let text = '';
  let previous = [0, 0];
  for (const point of points) {
    const rounded = point.map((value) => Math.round(value * 1e5));
    for (const axis of [0, 1]) {
      const change = rounded[axis] - previous[axis];
      let rest = change < 0 ? ~(change << 1) : change << 1;
      while (rest >= 0x20) {
        text += String.fromCharCode((0x20 | (rest & 0x1f)) + 63);
        rest >>= 5;
      }
      text += String.fromCharCode(rest + 63);
    }
    previous = rounded;
  }
  return text;
}

const MAX_STOP_METRES = 100;

/**
 * Metres from the start of the path to each stop. Taking the nearest point is not
 * enough, because some routes use the same street twice: the stops must also be in order.
 */
function metresAlong(points, stopIds) {
  const east = 111_320 * Math.cos((points[0][0] * Math.PI) / 180);
  let start = 0;
  const legs = points.slice(1).map(([latitude, longitude], i) => {
    const [y, x] = points[i];
    const leg = { x, y, dx: (longitude - x) * east, dy: (latitude - y) * 111_320, start };
    leg.length = Math.hypot(leg.dx, leg.dy);
    start += leg.length;
    return leg;
  });
  // Best way to place the stops so far, with the last one on each leg.
  let costs = null;
  const steps = stopIds.map((id) => {
    const { stop_lat, stop_lon } = stops.get(id);
    let best = { cost: costs ? Infinity : 0, leg: -1 };
    const step = legs.map(({ x, y, dx, dy, start: before, length }, i) => {
      if (costs && costs[i] < best.cost) best = { cost: costs[i], leg: i };
      const [px, py] = [(stop_lon - x) * east, (stop_lat - y) * 111_320];
      const along = length && Math.min(1, Math.max(0, (px * dx + py * dy) / length ** 2));
      const distance = Math.hypot(px - along * dx, py - along * dy);
      const cost = best.cost + distance ** 2;
      return { metres: before + along * length, distance, cost, previous: best.leg };
    });
    costs = step.map(({ cost }) => cost);
    return step;
  });
  let leg = costs.indexOf(Math.min(...costs));
  const placed = [];
  for (const step of steps.reverse()) {
    placed.unshift(step[leg]);
    leg = step[leg].previous;
  }
  if (placed.some(({ distance }) => distance > MAX_STOP_METRES)) return null;
  return placed.map(({ metres }) => Math.round(metres));
}

const paths = {};
const usedStops = {};
for (const [id, { shape, stops: stopLists }] of [...variants].sort(([a], [b]) => (a < b ? -1 : 1))) {
  const points = shapes
    .get(shape)
    .sort((a, b) => a[0] - b[0])
    .map(([, latitude, longitude]) => [latitude, longitude]);
  // Some trips skip a few stops on certain days: keep the usual ones.
  const stopIds = mostCommon(stopLists).split(' ');
  const path = simplify(points);
  const metres = metresAlong(path, stopIds);
  if (!metres) throw new Error(`The path of variant ${id} does not pass by its stops`);
  paths[id] = { path: encodePath(path), stops: stopIds.map(Number), metres };
  for (const stop of stopIds) {
    const { stop_lat, stop_lon } = stops.get(stop);
    usedStops[stop] = [stopName(stop), Number(Number(stop_lat).toFixed(5)), Number(Number(stop_lon).toFixed(5))];
  }
}
// One stop or route per line, which keeps the file small and its changes readable.
const table = (entries) =>
  `{\n${Object.entries(entries)
    .map(([key, value]) => `${JSON.stringify(key)}:${JSON.stringify(value)}`)
    .join(',\n')}\n}`;
await writeFile(ROUTES_OUTPUT, `{"stops":${table(usedStops)},\n"routes":${table(paths)}}\n`);

console.log(
  `Wrote ${lines.length} lines, ${variants.size} variants and ${Object.keys(usedStops).length} stops`,
);
