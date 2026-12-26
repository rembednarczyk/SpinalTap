import { type MeshSink, type Vec, hexColor } from "../mesh-sink";
import { type CanyonGround, type Span, type SpanCable, cable, spanCables, spanLanterns } from "./canyon-plan";
import { LANTERN, cablesIn, lanternSpots } from "./lantern-lines";
import { lanternBody, lanternGlass } from "./lantern";
import type { Box2 } from "./polygon";

/**
 * The lanterns of the full look in a cell of the map city (ADR-0143 P3b-3): the fixed fans down the deptak whose middle it
 * holds, and those strung on what chance hung over its other streets, at their places of today. Bodies and cables go into
 * its near mesh, the glass into its sign mesh: no draw call more. A phone draws the fans' cables and glass alone.
 */

/** A fixed cable's thickness (m) and its pieces, on a computer and on a phone. */
const THICK = 0.048;
const PIECES = { full: 12, lite: 6 } as const;
const DARK = hexColor("#15161b");
/** How far a lantern's middle hangs under a cable of chance's: its foot where today's box ends (`LANTERN_DROP`), clear of the street as that is. */
const SHORT = 0.2;

interface Hung {
  readonly at: Vec;
  readonly color: string;
  readonly hang: number;
}

const onCable = (c: SpanCable): Hung[] => lanternSpots(c).map((at) => ({ at, color: c.lanterns!, hang: LANTERN.hang }));
/** The lanterns a cell hangs: a phone has none on chance's cables, as today. */
const hungIn = (spans: readonly Span[], b: Box2, lite: boolean, ground: CanyonGround): Hung[] => [
  ...cablesIn(b).flatMap(onCable),
  ...spans.flatMap((s) => spanCables(s, lite, ground).flatMap((c) => spanLanterns(s, c, SHORT).map((at) => ({ at, color: c.lanterns!, hang: SHORT })))),
];

/** The fans' cables and the lanterns' bodies, into the near mesh. */
export const planLanternBodies = (sink: MeshSink, spans: readonly Span[], b: Box2, lite: boolean, ground: CanyonGround): void => {
  for (const c of cablesIn(b)) cable(sink, c.a, c.b, c.sag, DARK, THICK, lite ? PIECES.lite : PIECES.full);
  if (lite) return;
  for (const { at, color, hang } of hungIn(spans, b, lite, ground)) lanternBody(sink, at, color, hang);
};

/** The lanterns' glass, into the sign mesh. */
export const planLanternGlass = (sink: MeshSink, spans: readonly Span[], b: Box2, lite: boolean, ground: CanyonGround): void => {
  for (const { at, color } of hungIn(spans, b, lite, ground)) lanternGlass(sink, at, color, lite);
};
