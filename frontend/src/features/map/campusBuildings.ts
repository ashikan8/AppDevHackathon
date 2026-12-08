// Person 4. Approximate centre points of common UMD College Park buildings, used to
// draw the map and as a fallback when a post has a building name but no coordinates.
// Hand-entered approximations for a demo — verify against official campus map data
// before relying on them for navigation.
export interface CampusBuilding { name: string; short: string; latitude: number; longitude: number; }

export const CAMPUS_BUILDINGS: CampusBuilding[] = [
  { name: 'Stamp Student Union', short: 'Stamp', latitude: 38.9882, longitude: -76.9447 },
  { name: 'McKeldin Library', short: 'McKeldin', latitude: 38.9860, longitude: -76.9450 },
  { name: 'Hornbake Library', short: 'Hornbake', latitude: 38.9882, longitude: -76.9416 },
  { name: 'Iribe Center', short: 'Iribe', latitude: 38.9891, longitude: -76.9365 },
  { name: 'A.V. Williams Building', short: 'AVW', latitude: 38.9908, longitude: -76.9368 },
  { name: 'Jeong H. Kim Engineering Building', short: 'Kim', latitude: 38.9908, longitude: -76.9383 },
  { name: 'Physical Sciences Complex', short: 'PSC', latitude: 38.9909, longitude: -76.9398 },
  { name: 'Edward St. John Learning Center', short: 'ESJ', latitude: 38.9868, longitude: -76.9418 },
  { name: 'Memorial Chapel', short: 'Chapel', latitude: 38.9845, longitude: -76.9405 },
  { name: 'Tydings Hall', short: 'Tydings', latitude: 38.9849, longitude: -76.9443 },
  { name: 'Tawes Hall', short: 'Tawes', latitude: 38.9856, longitude: -76.9480 },
  { name: 'Van Munching Hall', short: 'Van Munching', latitude: 38.9832, longitude: -76.9471 },
  { name: 'South Campus Dining Hall', short: 'South Dining', latitude: 38.9830, longitude: -76.9437 },
  { name: 'Clarice Smith Performing Arts Center', short: 'Clarice', latitude: 38.9906, longitude: -76.9500 },
  { name: 'The Diner', short: 'Diner', latitude: 38.9925, longitude: -76.9468 },
  { name: 'Eppley Recreation Center', short: 'ERC', latitude: 38.9937, longitude: -76.9449 },
  { name: 'Xfinity Center', short: 'Xfinity', latitude: 38.9955, longitude: -76.9417 },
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
