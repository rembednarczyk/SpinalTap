import { EAVES, WORN_SPOTS } from "./worn-mark";

/**
 * The places where a wall with a front of 2077 has lost its plaster (ADR-0143 P3a-3): few and meant, by the drainpipe or a corner
 * and under one end of a sill, each an ellipse with a ragged edge; none runs in under the ledge. The plan keeps the electronics off them (`facade2077/spots.ts`
 * has the same places in the plan's numbers).
 */
const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const S = WORN_SPOTS;
const oval = (half: readonly number[], c: string): string => `wearOval(q - ${c}, vec2(${half.map(f).join(", ")}))`;

export const WALL_SPOTS_GLSL = /* glsl */ `
/** How far inside an ellipse p is (m), under 0 outside it. */
float wearOval(vec2 p, vec2 hs) {
  return (1.0 - length(p / hs)) * min(hs.x, hs.y);
}

/** What the frames leave of a wall between two storeys, over the ledge at line 0 and under the cornice at the last: x its middle over the ground floor, y half of its height (m). */
vec2 wearBand(float line, float storey, float floors, float sill, float head) {
  float low = line < 0.5 ? ${f(S.off.ledge)} : (line - 1.0) * storey + head + ${f(S.off.head)};
  float high = line > floors - 0.5 ? floors * storey + ${f(EAVES - S.off.cornice)} : line * storey + sill - ${f(S.off.sill)};
  return 0.5 * vec2(high + low, high - low);
}

/** The broad ones of a bare house: q from the wall's start and over the ground floor (m), u0 = from its end by the pipe or the corner, in0 = how far in from there they begin. */
float wearBroad(vec2 q, float u0, float in0, float bay, float storey, float floors, float sill, float head) {
  float d = wearOval(vec2(u0 - in0 - ${f(S.side.u)}, q.y - ${f(S.side.y)}), vec2(${S.side.half.map(f).join(", ")}));
  vec2 foot = wearBand(0.0, storey, floors, sill, head);
  if (floors < 1.5 && foot.y > ${f(S.least / 2)}) d = max(d, wearOval(vec2(u0 - in0 - ${f(S.run.u)}, q.y - foot.x + 0.3 * foot.y), vec2(${f(S.run.half)}, 1.5 * foot.y)));
  float line = min(floors, 3.0) - (floors < 1.5 ? 0.0 : 1.0);
  vec2 high = wearBand(line, storey, floors, sill, head);
  vec2 low = wearBand(line - 1.0, storey, floors, sill, head);
  if (high.y > ${f(S.least / 2)}) d = max(d, wearOval(q - vec2(bay, high.x), vec2(${f(S.high)}, high.y)));
  if (low.y > ${f(S.least / 2)}) d = max(d, wearOval(q - vec2(2.0 * bay, low.x), vec2(${f(S.low)}, low.y)));
  return d;
}

/** How far inside a place without plaster q is (m): under 0 on the plaster. ragged = a noise about 0.5; ends = 0 no pipe, 1 at the wall's start, 2 at its end; seed = the house's bin, 0..255; x0 = the window's start in its bay, sill and head = its foot and its top over its floor (m). */
float wearSpots(vec2 q, float ragged, float state, float bays, float bay, float ground, float storey, float floors, float ends, float seed, float x0, float sill, float head) {
  float wall = bays * bay;
  float over = q.y - ground - ${f(S.off.ledge)};
  if (state < ${f(S.kept)} || wall < ${f(S.short)} || over < -0.1) return -9.0;
  bool last = ends > 1.5 || (ends < 0.5 && mod(seed, 2.0) > 0.5);
  float side = last ? -1.0 : 1.0;
  float in0 = ends < 0.5 ? 0.0 : ${f(S.pipe)};
  float u0 = (last ? wall : 0.0) + side * in0;
  float rag = ${f(S.rag)} * (ragged - 0.5);
  if (state > ${f(S.open)}) return min(wearBroad(vec2(q.x, q.y - ground), last ? wall - q.x : q.x, in0, bay, storey, floors, sill, head) + rag, over + 0.4 * rag);
  if (state < ${f(S.aged)}) return ends < 0.5 ? -9.0 : ${oval(S.small, `vec2(u0 + side * ${f(S.foot.u)}, ground + ${f(S.foot.y)})`)} + 0.6 * rag;
  float d = ${oval(S.foot.half, `vec2(u0 + side * ${f(S.foot.u)}, ground + ${f(S.foot.y)})`)};
  if (floors > 1.5) d = max(d, ${oval(S.top.half, `vec2(u0 + side * ${f(S.top.u)}, ground + floors * storey - ${f(S.top.y)})`)});
  // Under the inner end of a sill in the bay at the other side, on the uppermost storey.
  float at = last ? bay - x0 - ${f(S.sill.u)} : wall - bay + x0 + ${f(S.sill.u)};
  d = max(d, ${oval(S.sill.half, `vec2(at, ground + (max(floors, 1.0) - 1.0) * storey + sill - ${f(S.sill.y)})`)});
  return min(d + rag, over + 0.4 * rag);
}
`;
