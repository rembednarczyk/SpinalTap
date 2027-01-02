import { type MeshSink, type Vec, hexColor } from "../mesh-sink";
import { type CanyonGround, type Span, type SpanCable, cable, spanCables, spanLanterns } from "./canyon-plan";
import { HOOK, LANTERN, LANTERN_MAST, type LineHook, cablesIn, lanternSpots } from "./lantern-lines";
import { lanternBody, lanternGlass } from "./lantern";
import type { Box2 } from "./polygon";

/**
 * The lanterns of the full look in a cell of the map city (ADR-0143 P3b-3): the fixed fans down the deptak whose middle it
 * holds, and those strung on what chance hung over its other streets, at their places of today. Bodies and cables go into
 * its near mesh, with the cables' hooks and the mast before the church, the glass into its sign mesh: no draw call more. A
 * phone draws the fans' cables, that mast and the glass alone.
 */

/** A fixed cable's thickness (m) and its pieces, on a computer and on a phone. */
const THICK = 0.048;
const PIECES = { full: 12, lite: 5 } as const;
const DARK = hexColor("#15161b");
/** How far a lantern's middle hangs under a cable of chance's: its foot where today's box ends (`LANTERN_DROP`), clear of the street as that is. */
const SHORT = 0.2;

interface Hung {
  readonly at: Vec;
  readonly color: string;
  readonly hang: number;
}

const onCable = (c: SpanCable): Hung[] => lanternSpots(c).map((at) => ({ at, color: c.lanterns!, hang: LANTERN.hang }));
/** The lanterns on the cables chance hung over a cell's streets: none on a phone. */
export const chanceLanterns = (spans: readonly Span[], lite: boolean, ground: CanyonGround): Vec[] => spans.flatMap((s) => spanCables(s, lite, ground).flatMap((c) => spanLanterns(s, c, SHORT)));

/** The lanterns a cell hangs: a phone has none on chance's cables, as today. */
const hungIn = (spans: readonly Span[], b: Box2, lite: boolean, ground: CanyonGround): Hung[] => [
  ...cablesIn(b).flatMap(onCable),
  ...spans.flatMap((s) => spanCables(s, lite, ground).flatMap((c) => spanLanterns(s, c, SHORT).map((at) => ({ at, color: c.lanterns!, hang: SHORT })))),
];

/** What a cable is tied to: a plate flat on the wall and an ear standing out of it, in the cable's colour. */
const drawHook = (sink: MeshSink, { at, n }: LineHook): void => {
  const rotY = -Math.atan2(n.z, n.x);
  const out = (d: number): Vec => ({ x: at.x + n.x * d, y: at.y, z: at.z + n.z * d });
  sink.box(out(HOOK.thick / 2), HOOK.thick, HOOK.plate, HOOK.plate, DARK, { rotY });
  sink.box(out((HOOK.thick + HOOK.reach) / 2), HOOK.reach - HOOK.thick, HOOK.ear * 1.6, HOOK.ear, DARK, { rotY });
};

/** The mast's shoe and its collar over it: how much wider than the mast and how high (m). */
const SHOE = [[2.6, 0.14], [1.6, 1.1]] as const;
/** The mast before the church, square to it (the way the hooks on it look). */
const drawMast = (sink: MeshSink): void => {
  const { x, z, foot, top, wide } = LANTERN_MAST;
  sink.box({ x, y: (foot + top) / 2, z }, wide, top - foot, wide, DARK);
  for (const [times, high] of SHOE) sink.box({ x, y: foot + high / 2, z }, wide * times, high, wide * times, DARK);
};

/** The fans' cables with their hooks and the lanterns' bodies, into the near mesh; a phone draws no hooks. */
export const planLanternBodies = (sink: MeshSink, spans: readonly Span[], b: Box2, lite: boolean, ground: CanyonGround): void => {
  for (const c of cablesIn(b)) cable(sink, c.a, c.b, c.sag, DARK, THICK, lite ? PIECES.lite : PIECES.full);
  const { x, z } = LANTERN_MAST;
  if (x >= b.minX && x < b.maxX && z >= b.minZ && z < b.maxZ) drawMast(sink);
  if (lite) return;
  for (const c of cablesIn(b)) for (const h of c.hooks) drawHook(sink, h);
  for (const { at, color, hang } of hungIn(spans, b, lite, ground)) lanternBody(sink, at, color, hang);
};

/** The lanterns' glass, into the sign mesh. */
export const planLanternGlass = (sink: MeshSink, spans: readonly Span[], b: Box2, lite: boolean, ground: CanyonGround): void => {
  for (const { at, color } of hungIn(spans, b, lite, ground)) lanternGlass(sink, at, color, lite);
};
