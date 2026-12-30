// Regenerates src/lines/lines.json and src/lines/variants.json from the official Bizkaibus timetable (GTFS).
import { writeFile } from 'node:fs/promises';
import { parse } from 'csv-parse/sync';
import { strFromU8, unzipSync } from 'fflate';

const GTFS_URL = 'https://ctb-gtfs.s3.eu-south-2.amazonaws.com/bizkaibus.zip';
const LINES_OUTPUT = new URL('../src/lines/lines.json', import.meta.url);
const VARIANTS_OUTPUT = new URL('../src/lines/variants.json', import.meta.url);

const response = await fetch(GTFS_URL, { signal: AbortSignal.timeout(60_000) });
if (!response.ok) throw new Error(`GTFS download failed: HTTP ${response.status}`);

const files = unzipSync(new Uint8Array(await response.arrayBuffer()), {
  filter: (file) => ['routes.txt', 'trips.txt', 'stops.txt', 'stop_times.txt'].includes(file.name),
});
const readTable = (name, options) => {
  if (!files[name]) throw new Error(`The GTFS file has no ${name}`);
  return parse(strFromU8(files[name]), { columns: true, bom: true, ...options });
};

const stops = new Map(readTable('stops.txt').map((stop) => [stop.stop_id, stop]));

const tripEnds = new Map(); // trip -> first and last stop
readTable('stop_times.txt', {
  // Over a million rows: take what is needed from each one and don't keep it.
  onRecord: ({ trip_id, stop_id, stop_sequence }) => {
    const order = Number(stop_sequence);
    const ends = tripEnds.get(trip_id);
    if (!ends) tripEnds.set(trip_id, { first: order, last: order, from: stop_id, to: stop_id });
    else if (order < ends.first) Object.assign(ends, { first: order, from: stop_id });
    else if (order > ends.last) Object.assign(ends, { last: order, to: stop_id });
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
  const ends = tripEnds.get(trip.trip_id);
  if (!ends || !match || !['0', '1'].includes(trip.direction_id) || !destination) {
    throw new Error(`Unexpected trip: ${JSON.stringify(trip)}`);
  }
  const [, variant, line] = match;
  const known = variants.get(variant);
  if (known && (known.direction !== direction || known.destination !== destination)) {
    throw new Error(`Variant ${variant} has more than one direction or destination`);
  }
  if (!known) {
    variants.set(variant, { line, direction, destination, trips: 0, from: new Map(), to: new Map() });
  }
  const { from, to } = variants.get(variant);
  variants.get(variant).trips += 1;
  add(from, ends.from);
  add(to, ends.to);
}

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
  return mostCommon(names) || stops.get(stop).stop_name.replace(/\s*\(\d+\)$/, '');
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
console.log(`Wrote ${lines.length} lines and ${variants.size} variants`);
