// Builds the South Carolina outline used in the closing band (ScMap.astro).
// Source: US state boundaries GeoJSON derived from US Census cartographic
// boundary files (public domain). Run once: node tools/sc-outline.mjs
const URL = 'https://raw.githubusercontent.com/PublicaMundi/MappingAPI/master/data/geojson/us-states.json';

const res = await fetch(URL);
if (!res.ok) throw new Error(`fetch failed: ${res.status}`);
const geo = await res.json();
const sc = geo.features.find((f) => f.properties.name === 'South Carolina');
if (!sc) throw new Error('South Carolina not found');

const polys = sc.geometry.type === 'Polygon' ? [sc.geometry.coordinates] : sc.geometry.coordinates;
// Keep the mainland ring plus islands above a small area.
const lat0 = 33.8 * (Math.PI / 180);
const proj = ([lon, lat]) => [lon * Math.cos(lat0), -lat];
const rings = polys.map((p) => p[0].map(proj));
const area = (r) => Math.abs(r.reduce((a, [x, y], i) => { const [x2, y2] = r[(i + 1) % r.length]; return a + x * y2 - x2 * y; }, 0) / 2);
const kept = rings.filter((r) => area(r) > 0.002);

// Douglas–Peucker simplification.
const simplify = (pts, eps) => {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  let idx = 0, max = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i];
    const d = Math.abs((b[1] - a[1]) * x - (b[0] - a[0]) * y + b[0] * a[1] - b[1] * a[0]) / Math.hypot(b[0] - a[0], b[1] - a[1] || 1e-9);
    if (d > max) { max = d; idx = i; }
  }
  if (max <= eps) return [a, b];
  return [...simplify(pts.slice(0, idx + 1), eps).slice(0, -1), ...simplify(pts.slice(idx), eps)];
};

const all = kept.flat();
const minX = Math.min(...all.map((p) => p[0])), maxX = Math.max(...all.map((p) => p[0]));
const minY = Math.min(...all.map((p) => p[1])), maxY = Math.max(...all.map((p) => p[1]));
const W = 600, s = W / (maxX - minX), H = Math.round((maxY - minY) * s);
const d = kept
  .map((r) => {
    // A closed ring has equal ends, so simplify its two halves separately.
    const h = Math.floor(r.length / 2);
    return [...simplify(r.slice(0, h + 1), 0.004).slice(0, -1), ...simplify(r.slice(h), 0.004)];
  })
  .map((r) => r.map(([x, y], i) => `${i ? 'L' : 'M'}${((x - minX) * s).toFixed(1)} ${((y - minY) * s).toFixed(1)}`).join('') + 'Z')
  .join('');
// Columbia, SC (roughly the state's centre) for the marker.
const [cx, cy] = proj([-81.03, 34.0]);
console.log(JSON.stringify({ viewBox: `0 0 ${W} ${H}`, d, marker: [+((cx - minX) * s).toFixed(1), +((cy - minY) * s).toFixed(1)] }));
