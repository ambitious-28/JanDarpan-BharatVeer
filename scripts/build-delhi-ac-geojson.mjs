/**
 * One-shot: reads DataMeet India_AC shapefile (CC-BY-2.5-IN), emits Delhi NCT only GeoJSON.
 * Run: node scripts/build-delhi-ac-geojson.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import shapefile from 'shapefile';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const shpDir = path.join(__dirname, 'delhi-ac-build');
const outPath = path.join(__dirname, '..', 'public', 'geo', 'delhi-ac-constituencies.geojson');

const DELHI_STATE_NAMES = new Set([
  'NCT OF DELHI',
  'DELHI',
  'NATIONAL CAPITAL TERRITORY OF DELHI',
  'NCT OF DELHI',
]);

function norm(s) {
  return String(s ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.']/g, '');
}

async function main() {
  const shp = path.join(shpDir, 'India_AC.shp');
  if (!fs.existsSync(shp)) {
    console.error('Missing shapefile. Download India_AC.* into scripts/delhi-ac-build/');
    process.exit(1);
  }

  const features = [];
  const source = await shapefile.open(shp);
  let row = await source.read();
  while (!row.done) {
    const props = row.value.properties || {};
    const stateVal = props.ST_NM ?? props.ST_NAME ?? props.STATE ?? props.st_nm ?? '';
    const stNorm = norm(stateVal);
    const isDelhi =
      DELHI_STATE_NAMES.has(String(stateVal).trim().toUpperCase()) ||
      stNorm.includes('delhi') ||
      stNorm === 'nct of delhi';

    if (isDelhi) {
      const name =
        props.AC_NAME ??
        props.AC_NM ??
        props.NAME ??
        props.name ??
        props.assembly ??
        props.Assembly ??
        '';
      const acNo = props.AC_NO ?? props.ac_no ?? null;
      features.push({
        type: 'Feature',
        properties: {
          /** Official Delhi Vidhan Sabha constituency number (1–70); matches app `Constituency.id` */
          acNo,
          name: String(name).trim(),
        },
        geometry: row.value.geometry,
      });
    }
    row = await source.read();
  }

  const fc = { type: 'FeatureCollection', features };
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(fc));
  console.log('Wrote', outPath, 'features:', features.length);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
