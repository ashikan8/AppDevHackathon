# Person 4 — Campus map

Own CampusMap.tsx and any new files in this folder. Use the existing FoodPost type and getPublicPosts() from ../posts/api; use labeled demo data during parallel development if needed. Only show public, non-expired, non-gone posts with valid coordinates. Missing coordinates should be handled gracefully. Do not track student locations or edit feed files.

## What's here
- `TileMap.tsx` — small pan/zoom map on OpenStreetMap tiles (zoom 14–19) with no new npm dependency: +/−/home buttons, mouse wheel and trackpad pinch, double-click, drag, two-finger pinch on touch, arrow and +/− keys. `geo.ts` does the Web-Mercator maths.
- `CampusMap.tsx` — the food map built on TileMap. Clicking a post in the list flies the map to it. Pins are coloured by availability (green available, amber low, hollow = upcoming). Click or keyboard-select a pin for details. If tiles fail to load, approximate building markers are drawn instead. Keep the "© OpenStreetMap contributors" credit. The public OSM tile server is fine for development and demos; production traffic should use a tile provider per https://operations.osmfoundation.org/policies/tiles/.
- `useUserLocation.ts` + `LocationConsent.tsx` — opt-in "show my location". A pop-up on the first visit explains it before the browser asks. The position stays in browser memory (never sent to the API, stored or shown to others); only the yes/no answer is saved in localStorage. With location on, posts are sorted by distance with a rough walking time.
- `campusBuildings.ts` — approximate building centre points, `findBuilding()` and the map bounds. Also used by the alerts page building picker. Hand-entered approximations: verify before relying on them.
- `usePublicPosts.ts` — loads posts through `getPublicPosts()`; falls back to labelled demo data only when the API is unreachable. `isVisiblePublicPost()` applies the public/not-gone/not-expired rule.
- `demoPosts.ts` — invented demo listings, always labelled as demo in the UI.

## Placement rules
1. Post has coordinates inside campus bounds → pin at those coordinates.
2. No coordinates but a known building name → pin at the building, marked "approximate".
3. Otherwise (unknown building or coordinates off campus) → listed under "Location not on the map".
