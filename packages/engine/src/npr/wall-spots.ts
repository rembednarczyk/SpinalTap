import { WORN_SPOTS } from "./worn-mark";

/**
 * The places where a wall with a front of 2077 has lost its plaster (ADR-0143 P3a-3): few and meant, by the drainpipe or a corner
 * and under one end of a sill, each an ellipse with a ragged edge. The plan keeps the electronics off them (`facade2077/spots.ts`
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

/** How far inside a place without plaster q is (m): under 0 on the plaster. ragged = a noise about 0.5; ends = 0 no pipe, 1 at the wall's start, 2 at its end; seed = the house's bin, 0..255; x0 = the window's start in its bay, sill = its foot over its floor (m). */
float wearSpots(vec2 q, float ragged, float state, float bays, float bay, float ground, float storey, float floors, float ends, float seed, float x0, float sill) {
  float wall = bays * bay;
  if (state < ${f(S.kept)} || wall < ${f(S.short)} || q.y < ground - 0.2) return -9.0;
  bool last = ends > 1.5 || (ends < 0.5 && mod(seed, 2.0) > 0.5);
  float side = last ? -1.0 : 1.0;
  float u0 = last ? wall : 0.0;
  float rag = ${f(S.rag)} * (ragged - 0.5);
  if (state < ${f(S.aged)}) return ends < 0.5 ? -9.0 : ${oval(S.small, `vec2(u0 + side * ${f(S.foot.u)}, ground + ${f(S.foot.y)})`)} + 0.6 * rag;
  float d = ${oval(S.foot.half, `vec2(u0 + side * ${f(S.foot.u)}, ground + ${f(S.foot.y)})`)};
  if (floors > 1.5) d = max(d, ${oval(S.top.half, `vec2(u0 + side * ${f(S.top.u)}, ground + floors * storey - ${f(S.top.y)})`)});
  // Under the inner end of a sill in the bay at the other side, on the uppermost storey.
  float at = last ? bay - x0 - ${f(S.sill.u)} : wall - bay + x0 + ${f(S.sill.u)};
  d = max(d, ${oval(S.sill.half, `vec2(at, ground + (max(floors, 1.0) - 1.0) * storey + sill - ${f(S.sill.y)})`)});
  return d + rag;
}
`;
