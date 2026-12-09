// Approximate building positions inside public UMD Campus GIS footprints.
// These anchor building-only posts and are not entrance or room coordinates.
// Source: https://services1.arcgis.com/qTQ6qYkHpxlu0G82/ArcGIS/rest/services/UMD_Buildings/FeatureServer/0
export interface CampusBuilding { name: string; short: string; latitude: number; longitude: number; }

export const CAMPUS_BUILDINGS: CampusBuilding[] = [
  { name: 'Stamp Student Union', short: 'Stamp', latitude: 38.988169, longitude: -76.944692 },
  { name: 'McKeldin Library', short: 'McKeldin', latitude: 38.985971, longitude: -76.945108 },
  { name: 'Hornbake Library', short: 'Hornbake', latitude: 38.988173, longitude: -76.941582 },
  { name: 'Iribe Center', short: 'Iribe', latitude: 38.989301, longitude: -76.936215 },
  { name: 'A.V. Williams Building', short: 'AVW', latitude: 38.990758, longitude: -76.936472 },
  { name: 'Jeong H. Kim Engineering Building', short: 'Kim', latitude: 38.990908, longitude: -76.938044 },
  { name: 'Physical Sciences Complex', short: 'PSC', latitude: 38.990939, longitude: -76.941500 },
  { name: 'Edward St. John Learning Center', short: 'ESJ', latitude: 38.987068, longitude: -76.941735 },
  { name: 'Memorial Chapel', short: 'Chapel', latitude: 38.984158, longitude: -76.940902 },
  { name: 'Tydings Hall', short: 'Tydings', latitude: 38.984857, longitude: -76.944034 },
  { name: 'Tawes Hall', short: 'Tawes', latitude: 38.985955, longitude: -76.948270 },
  { name: 'Van Munching Hall', short: 'Van Munching', latitude: 38.983074, longitude: -76.947200 },
  { name: 'South Campus Dining Hall', short: 'South Dining', latitude: 38.983051, longitude: -76.943692 },
  { name: 'Clarice Smith Performing Arts Center', short: 'Clarice', latitude: 38.990689, longitude: -76.950585 },
  { name: 'The Diner', short: 'Diner', latitude: 38.992490, longitude: -76.946605 },
  { name: 'Eppley Recreation Center', short: 'ERC', latitude: 38.993578, longitude: -76.945202 },
  { name: 'Xfinity Center', short: 'Xfinity', latitude: 38.995550, longitude: -76.941242 },
];

// Buildings Person 1's post form offers (features/posts/campus.ts) that have no map
// coordinates here yet. Students can still pick them for alerts; posts there are
// listed under "Location not on the map" until coordinates are added.
export const UNMAPPED_BUILDING_NAMES = ['Reckord Armory', 'Cole Field House', 'Jimenez Hall', 'Chemistry Building'];

/** Every building a student can choose for alerts, mapped ones first. */
export const ALERT_BUILDING_NAMES = [...CAMPUS_BUILDINGS.map(b => b.name), ...UNMAPPED_BUILDING_NAMES];

const byName = new Map(CAMPUS_BUILDINGS.map(b => [b.name.toLowerCase(), b]));
const byShort = new Map(CAMPUS_BUILDINGS.map(b => [b.short.toLowerCase(), b]));

export function findBuilding(name: string | null | undefined): CampusBuilding | undefined {
  const key = (name ?? '').trim().toLowerCase();
  return key ? byName.get(key) ?? byShort.get(key) : undefined;
}

// Map viewport: roughly the core of campus.
export const CAMPUS_BOUNDS = { north: 38.9975, south: 38.9810, west: -76.9525, east: -76.9345 };

export function inCampusBounds(lat: number, lng: number): boolean {
  const b = CAMPUS_BOUNDS;
  return lat <= b.north && lat >= b.south && lng >= b.west && lng <= b.east;
}
