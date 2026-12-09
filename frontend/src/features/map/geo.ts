// Person 4. Web-Mercator helpers for drawing OpenStreetMap tiles without a map library.

export const TILE_SIZE = 256;
export const MIN_ZOOM = 14;
export const MAX_ZOOM = 19; // highest zoom the standard OSM tile server provides
export const DEFAULT_ZOOM = 16;
export const CAMPUS_CENTER = { lat: 38.9875, lng: -76.9425 };
// How far the map may be dragged away from campus (degrees).
const PAN_LIMIT = { lat: 0.02, lng: 0.025 };

export const TILE_URL = (z: number, x: number, y: number) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;

export interface LatLng { lat: number; lng: number; }
export interface View { center: LatLng; zoom: number; width: number; height: number; }

/** World pixel coordinates at a zoom level (the standard slippy-map projection). */
export function worldPixel(lat: number, lng: number, zoom: number) {
  const size = TILE_SIZE * 2 ** zoom;
  const sin = Math.sin((lat * Math.PI) / 180);
  return {
    x: ((lng + 180) / 360) * size,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size,
  };
}

export function worldToLatLng(x: number, y: number, zoom: number): LatLng {
  const size = TILE_SIZE * 2 ** zoom;
  const n = Math.PI - (2 * Math.PI * y) / size;
  return { lat: (180 / Math.PI) * Math.atan(Math.sinh(n)), lng: (x / size) * 360 - 180 };
}

function topLeft(v: View) {
  const c = worldPixel(v.center.lat, v.center.lng, v.zoom);
  return { x: c.x - v.width / 2, y: c.y - v.height / 2 };
}

/** Screen position (pixels inside the map box) of a lat/lng. */
export function toScreen(v: View, lat: number, lng: number) {
  const p = worldPixel(lat, lng, v.zoom), o = topLeft(v);
  return { x: p.x - o.x, y: p.y - o.y };
}

export function toLatLng(v: View, x: number, y: number): LatLng {
  const o = topLeft(v);
  return worldToLatLng(o.x + x, o.y + y, v.zoom);
}

export function clampCenter(c: LatLng): LatLng {
  const clamp = (n: number, mid: number, d: number) => Math.min(mid + d, Math.max(mid - d, n));
  return { lat: clamp(c.lat, CAMPUS_CENTER.lat, PAN_LIMIT.lat), lng: clamp(c.lng, CAMPUS_CENTER.lng, PAN_LIMIT.lng) };
}

/** Move the view by a screen-pixel offset (drag or arrow keys). */
export function panBy(v: View, dx: number, dy: number): LatLng {
  return clampCenter(toLatLng(v, v.width / 2 - dx, v.height / 2 - dy));
}

/** Change zoom while keeping the point under (x, y) fixed on screen. */
export function zoomAround(v: View, zoom: number, x = v.width / 2, y = v.height / 2): View {
  const z = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
  if (z === v.zoom) return v;
  const anchor = toLatLng(v, x, y);
  const p = worldPixel(anchor.lat, anchor.lng, z);
  const center = worldToLatLng(p.x - x + v.width / 2, p.y - y + v.height / 2, z);
  return { ...v, zoom: z, center: clampCenter(center) };
}

export type Basemap = 'aerial' | 'streets';

export const MARYLAND_IMAGERY = 'https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery/MapServer';
const MERCATOR_HALF_WORLD = Math.PI * 6378137;

/** Tiles covering the view, positioned in screen pixels. */
export function visibleTiles(v: View, basemap: Basemap = 'streets') {
  const o = topLeft(v);
  const aerial = basemap === 'aerial';
  const size = aerial ? 512 : TILE_SIZE;
  // MD iMAP uses the same Web Mercator resolutions (at level z − 6),
  // but its 512px cache uses a different projected origin than XYZ.
  const resolution = 2 * MERCATOR_HALF_WORLD / (TILE_SIZE * 2 ** v.zoom);
  const originX = aerial ? (-20037700 + MERCATOR_HALF_WORLD) / resolution : 0;
  const originY = aerial ? (MERCATOR_HALF_WORLD - 30241100) / resolution : 0;
  const tiles: { key: string; url: string; x: number; y: number; size: number }[] = [];
  for (let col = Math.floor((o.x - originX) / size); col < Math.ceil((o.x + v.width - originX) / size); col++) {
    const firstRow = Math.max(0, Math.floor((o.y - originY) / size));
    const lastRow = Math.ceil((o.y + v.height - originY) / size);
    for (let row = firstRow; row < lastRow && (aerial || row < 2 ** v.zoom); row++) {
      const url = aerial ? `${MARYLAND_IMAGERY}/tile/${v.zoom - 6}/${row}/${col}` : TILE_URL(v.zoom, col, row);
      tiles.push({ key: url, url, x: originX + col * size - o.x, y: originY + row * size - o.y, size });
    }
  }
  return tiles;
}

export function metersPerPixel(lat: number, zoom: number) {
  return (156543.03392 * Math.cos((lat * Math.PI) / 180)) / 2 ** zoom;
}

/** Great-circle distance in metres. */
export function distanceMeters(a: LatLng, b: LatLng) {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Rough walking time at ~80 m/min, straight-line, so always an estimate. */
export function walkLabel(meters: number) {
  return `~${Math.max(1, Math.round(meters / 80))} min walk`;
}
