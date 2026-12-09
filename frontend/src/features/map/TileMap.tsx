import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  CAMPUS_CENTER, DEFAULT_ZOOM, MARYLAND_IMAGERY, MAX_ZOOM, MIN_ZOOM, panBy, toScreen, visibleTiles, zoomAround,
  type Basemap, type LatLng, type View,
} from './geo';

// Person 4. A small pan/zoom map built on OpenStreetMap tiles, no map library needed.
// Zoom: +/- buttons, mouse wheel or trackpad pinch, double-click, two-finger pinch,
// or +/- keys. Pan: drag, or arrow keys when the map has focus.

export type Project = (lat: number, lng: number) => { x: number; y: number };
export interface FocusRequest { id: number; center: LatLng; zoom?: number; }

interface Props {
  /** SVG content drawn over the tiles. wasDrag() is true right after a drag, so markers can ignore that click. */
  children: (project: Project, view: View, wasDrag: () => boolean) => ReactNode;
  overlay?: ReactNode;
  controls?: ReactNode;
  focus?: FocusRequest | null;
  onTilesFailed?: (failed: boolean) => void;
  label: string;
  basemap: Basemap;
}

const DRAG_THRESHOLD = 5;
const WHEEL_STEP = 100;

export default function TileMap({ children, overlay, controls, focus, onTilesFailed, label, basemap }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 640, height: 520 });
  const [center, setCenter] = useState<LatLng>(CAMPUS_CENTER);
  const [zoom, setZoom] = useState(DEFAULT_ZOOM);
  const [failed, setFailed] = useState<Set<string>>(() => new Set());
  const view: View = { center, zoom, ...size };
  const viewRef = useRef(view);
  viewRef.current = view;

  const apply = useCallback((v: View) => { setCenter(v.center); setZoom(v.zoom); }, []);
  const zoomTo = useCallback((z: number, x?: number, y?: number) => apply(zoomAround(viewRef.current, z, x, y)), [apply]);

  // Track the box size so tiles fill it exactly.
  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const measure = () => setSize({ width: el.clientWidth, height: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (focus) apply({ ...viewRef.current, center: focus.center, zoom: focus.zoom ?? viewRef.current.zoom });
  }, [focus, apply]);

  // Wheel / trackpad pinch. Native listener because React's wheel handler is passive.
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    let acc = 0, timer = 0;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      acc += e.ctrlKey ? e.deltaY * 4 : e.deltaY; // trackpad pinch arrives as ctrl+wheel with small deltas
      window.clearTimeout(timer);
      timer = window.setTimeout(() => { acc = 0; }, 250);
      if (Math.abs(acc) >= WHEEL_STEP) {
        const r = el.getBoundingClientRect();
        zoomTo(viewRef.current.zoom + (acc < 0 ? 1 : -1), e.clientX - r.left, e.clientY - r.top);
        acc = 0;
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomTo]);

  // Drag and two-finger pinch with pointer events.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef({ moved: 0, dragged: false, pinchDist: 0 });
  const wasDrag = useCallback(() => drag.current.dragged, []);

  const local = (e: React.PointerEvent) => { const r = boxRef.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

  function onPointerDown(e: React.PointerEvent) {
    if ((e.target as Element).closest('button, a, .tb-fm-detail')) return;
    pointers.current.set(e.pointerId, local(e));
    if (pointers.current.size === 1) drag.current = { moved: 0, dragged: false, pinchDist: 0 };
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      drag.current.pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
    }
  }

  function onPointerMove(e: React.PointerEvent) {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    if (pointers.current.size === 1) {
      const dx = p.x - prev.x, dy = p.y - prev.y;
      drag.current.moved += Math.abs(dx) + Math.abs(dy);
      if (!drag.current.dragged && drag.current.moved > DRAG_THRESHOLD) {
        drag.current.dragged = true;
        boxRef.current!.setPointerCapture(e.pointerId); // only now, so plain clicks still reach pins
      }
      if (drag.current.dragged) setCenter(panBy(viewRef.current, dx, dy));
    } else if (pointers.current.size === 2) {
      drag.current.dragged = true;
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const ratio = dist / (drag.current.pinchDist || dist);
      if (ratio > 1.5 || ratio < 0.67) {
        zoomTo(viewRef.current.zoom + (ratio > 1 ? 1 : -1), (a.x + b.x) / 2, (a.y + b.y) / 2);
        drag.current.pinchDist = dist;
      }
    }
  }

  function onPointerUp(e: React.PointerEvent) {
    pointers.current.delete(e.pointerId);
    // Reset the drag flag after the click that ends this gesture has been dispatched.
    if (pointers.current.size === 0) window.setTimeout(() => { drag.current.dragged = false; }, 0);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const step = 80;
    const moves: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    if (moves[e.key]) { e.preventDefault(); setCenter(panBy(viewRef.current, ...moves[e.key])); }
    else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomTo(zoom + 1); }
    else if (e.key === '-' || e.key === '_') { e.preventDefault(); zoomTo(zoom - 1); }
  }

  const requestedTiles = visibleTiles(view, basemap);
  const aerialFailed = basemap === 'aerial' && requestedTiles.some(t => failed.has(t.url));
  const renderedBasemap = aerialFailed ? 'streets' : basemap;
  const tiles = aerialFailed ? visibleTiles(view, 'streets') : requestedTiles;
  const anyFailed = tiles.some(t => failed.has(t.url));
  useEffect(() => { onTilesFailed?.(anyFailed); }, [anyFailed, onTilesFailed]);
  const project: Project = (lat, lng) => toScreen(view, lat, lng);

  return <div ref={boxRef} className="tb-tilemap" tabIndex={0} role="application"
    aria-label={`${label}. Drag or use arrow keys to move, plus and minus to zoom.`}
    onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
    onDoubleClick={e => { if ((e.target as Element).closest('button, a, .tb-fm-detail, .tb-fm-pin')) return; const r = boxRef.current!.getBoundingClientRect(); zoomTo(zoom + 1, e.clientX - r.left, e.clientY - r.top); }}
    onKeyDown={onKeyDown}>
    {tiles.map(t => <img key={t.key} src={t.url} alt="" draggable={false} width={t.size} height={t.size}
      style={{ left: t.x, top: t.y }} className="tb-tile" onError={() => setFailed(s => new Set(s).add(t.url))} />)}
    <svg width={size.width} height={size.height} aria-hidden={false}>
      {children(project, view, wasDrag)}
    </svg>
    <div className="tb-tilemap-controls">
      <button onClick={() => zoomTo(zoom + 1)} disabled={zoom >= MAX_ZOOM} aria-label="Zoom in" title="Zoom in">+</button>
      <button onClick={() => zoomTo(zoom - 1)} disabled={zoom <= MIN_ZOOM} aria-label="Zoom out" title="Zoom out">−</button>
      <button onClick={() => apply({ ...view, center: CAMPUS_CENTER, zoom: DEFAULT_ZOOM })} aria-label="Reset to whole campus" title="Whole campus">⌂</button>
      {controls}
    </div>
    {aerialFailed && <p className="tb-map-imagery-status" role="status">Aerial imagery unavailable here. Showing streets.</p>}
    <a className="tb-fm-attribution" href={renderedBasemap === 'aerial' ? MARYLAND_IMAGERY : 'https://www.openstreetmap.org/copyright'} target="_blank" rel="noreferrer">
      {renderedBasemap === 'aerial' ? 'Aerial imagery © MD iMAP, DoIT' : '© OpenStreetMap contributors'}
    </a>
    {overlay}
  </div>;
}
