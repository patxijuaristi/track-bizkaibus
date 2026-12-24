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
  filter: (file) => file.name === 'routes.txt' || file.name === 'trips.txt',
});
const readTable = (name) => {
  if (!files[name]) throw new Error(`The GTFS file has no ${name}`);
  return parse(strFromU8(files[name]), { columns: true, bom: true });
};

// Trip ids start with `trp_<line>_<variant>_`. Every variant is one direction of
// one line with one destination, which is what lets the app tell directions apart.
const variants = new Map();
const tripsByDestination = new Map(); // line -> [Map, Map], one per direction
for (const trip of readTable('trips.txt')) {
  const match = /^trp_(([A-Z]\d+)_\d+)_/.exec(trip.trip_id);
  const direction = Number(trip.direction_id);
  const destination = trip.trip_headsign.trim();
  if (!match || !['0', '1'].includes(trip.direction_id) || !destination) {
    throw new Error(`Unexpected trip: ${JSON.stringify(trip)}`);
  }
  const [, variant, line] = match;
  const known = variants.get(variant);
  if (known && (known.direction !== direction || known.destination !== destination)) {
    throw new Error(`Variant ${variant} has more than one direction or destination`);
  }
  variants.set(variant, { direction, destination });

  if (!tripsByDestination.has(line)) tripsByDestination.set(line, [new Map(), new Map()]);
  const counts = tripsByDestination.get(line)[direction];
  counts.set(destination, (counts.get(destination) ?? 0) + 1);
}

const mainDestination = (counts) =>
  [...(counts ?? [])].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';

const lines = readTable('routes.txt')
  .map((route) => ({
    code: route.route_short_name.trim(),
    name: route.route_long_name.trim(),
    destinations: [0, 1].map((direction) =>
      mainDestination(tripsByDestination.get(route.route_short_name.trim())?.[direction]),
    ),
  }))
  .sort((a, b) => (a.code < b.code ? -1 : 1));

if (lines.length === 0 || lines.some((line) => !line.code || !line.name)) {
  throw new Error('routes.txt has no lines, or a line without code or name');
}

const sortedVariants = Object.fromEntries([...variants].sort(([a], [b]) => (a < b ? -1 : 1)));
await writeFile(LINES_OUTPUT, JSON.stringify(lines, null, 2) + '\n');
await writeFile(VARIANTS_OUTPUT, JSON.stringify(sortedVariants, null, 2) + '\n');
console.log(`Wrote ${lines.length} lines and ${variants.size} variants`);
