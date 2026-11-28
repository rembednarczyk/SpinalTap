import { type PointerEvent, type WheelEvent, useCallback, useRef, useState } from "react";

/** What the map tab shows: the centre and the width of the view, metres. */
export interface CityMapView {
  readonly x: number;
  readonly z: number;
  readonly span: number;
}

export const MIN_SPAN = 120;
export const MAX_SPAN = 2400;
const STEP = 1.5;

const clampSpan = (span: number) => Math.min(MAX_SPAN, Math.max(MIN_SPAN, span));

/** Zooms by `factor` (above 1 out, below 1 in), keeping the centre. */
export const zoomView = (v: CityMapView, factor: number): CityMapView => ({ ...v, span: clampSpan(v.span * factor) });

/** Moves the view by a drag of (dx, dy) pixels on a map `width` pixels wide. */
export const panView = (v: CityMapView, dx: number, dy: number, width: number): CityMapView => {
  const k = v.span / Math.max(1, width);
  return { ...v, x: v.x - dx * k, z: v.z + dy * k };
};

/** A press that moves less than this (CSS pixels) before it lifts is a tap, not a drag. */
export const TAP_SLOP = 6;

/** The box the map is drawn in, CSS pixels of the page. */
export interface ScreenBox {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** The world point under (clientX, clientY): the view is `span` across the box's shorter side, centred (the SVG meets its box). */
export const pointAt = (v: CityMapView, box: ScreenBox, clientX: number, clientY: number): { x: number; z: number } => {
  const k = v.span / Math.max(1, Math.min(box.width, box.height || box.width));
  return { x: v.x + (clientX - (box.left + box.width / 2)) * k, z: v.z - (clientY - (box.top + box.height / 2)) * k };
};

/** A tap on the map: the world point, what it fell on (an icon may handle its own tap) and the view then. */
export type MapTap = (at: { x: number; z: number }, target: EventTarget | null, view: CityMapView) => void;

/**
 * Pan and zoom of the map tab: drag with the mouse or a finger, the wheel or the buttons zoom,
 * `centre` jumps (to the player, to a district). A press that barely moves is a tap (`onTap`).
 * The view is local to the tab: only a tap goes to the app.
 */
export const useMapView = (initial: CityMapView, onTap?: MapTap) => {
  const [view, setView] = useState(initial);
  const drag = useRef<{ id: number; x: number; y: number; moved: number } | null>(null);
  const zoom = useCallback((factor: number) => setView((v) => zoomView(v, factor)), []);
  const centre = useCallback((x: number, z: number) => setView((v) => ({ ...v, x, z })), []);
  const onPointerDown = useCallback((e: PointerEvent<SVGSVGElement>) => {
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }, []);
  const onPointerMove = useCallback((e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    // The view is `span` across the shorter side (the SVG meets its box).
    const width = Math.min(e.currentTarget.clientWidth, e.currentTarget.clientHeight || e.currentTarget.clientWidth);
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: d.moved + Math.hypot(dx, dy) };
    setView((v) => panView(v, dx, dy, width));
  }, []);
  const viewRef = useRef(view);
  viewRef.current = view;
  const onPointerUp = useCallback(
    (e: PointerEvent<SVGSVGElement>) => {
      const d = drag.current;
      drag.current = null;
      if (!onTap || !d || d.id !== e.pointerId || d.moved + Math.hypot(e.clientX - d.x, e.clientY - d.y) >= TAP_SLOP) return;
      onTap(pointAt(viewRef.current, e.currentTarget.getBoundingClientRect(), e.clientX, e.clientY), e.target, viewRef.current);
    },
    [onTap],
  );
  const onPointerCancel = useCallback(() => {
    drag.current = null;
  }, []);
  const onWheel = useCallback((e: WheelEvent<SVGSVGElement>) => zoom(e.deltaY > 0 ? STEP : 1 / STEP), [zoom]);
  return { view, zoomIn: () => zoom(1 / STEP), zoomOut: () => zoom(STEP), centre, handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onWheel } };
};
