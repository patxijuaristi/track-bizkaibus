// Regenerates src/lines/lines.json from the official Bizkaibus timetable (GTFS).
import { writeFile } from 'node:fs/promises';
import { parse } from 'csv-parse/sync';
import { strFromU8, unzipSync } from 'fflate';

const GTFS_URL = 'https://ctb-gtfs.s3.eu-south-2.amazonaws.com/bizkaibus.zip';
const OUTPUT = new URL('../src/lines/lines.json', import.meta.url);

const response = await fetch(GTFS_URL, { signal: AbortSignal.timeout(60_000) });
if (!response.ok) throw new Error(`GTFS download failed: HTTP ${response.status}`);

const files = unzipSync(new Uint8Array(await response.arrayBuffer()), {
  filter: (file) => file.name === 'routes.txt',
});
if (!files['routes.txt']) throw new Error('The GTFS file has no routes.txt');

const routes = parse(strFromU8(files['routes.txt']), { columns: true, bom: true });
const lines = routes
  .map((route) => ({
    code: route.route_short_name.trim(),
    name: route.route_long_name.trim(),
  }))
  .sort((a, b) => (a.code < b.code ? -1 : 1));

if (lines.length === 0 || lines.some((line) => !line.code || !line.name)) {
  throw new Error('routes.txt has no lines, or a line without code or name');
}

await writeFile(OUTPUT, JSON.stringify(lines, null, 2) + '\n');
console.log(`Wrote ${lines.length} lines`);
