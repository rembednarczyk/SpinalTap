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

/** One of the broad ones: hs its halves, lean = how far it leans, with three bays bitten out of its edge and three flakes off beside it. */
float wearTorn(vec2 p, vec2 hs, float lean) {
  p.x = lean < 0.0 ? lean * p.y - p.x : p.x - lean * p.y;
  vec2 e = p / hs;
  // By its real distance: the oval's own is short at its ends, and they were smooth and their edge wide.
  float d = (1.0 - length(e)) * max(length(e), 0.0001) / max(length(e / hs), 0.0001);
  d = min(d, -wearOval(p - hs * vec2(0.4, 1.0), vec2(0.24, 0.55) * hs));
  d = min(d, -wearOval(p - hs * vec2(-0.5, -0.92), vec2(0.2, 0.5) * hs));
  d = min(d, -wearOval(p - hs * vec2(-1.0, 0.3), vec2(0.34, 0.26) * hs));
  d = max(d, wearOval(p - hs * vec2(1.0, 0.55) - vec2(0.09, 0.0), vec2(0.07, 0.05)));
  d = max(d, wearOval(p - hs * vec2(-0.95, 0.75) - vec2(-0.05, 0.0), vec2(0.06, 0.075)));
  return max(d, wearOval(p - hs * vec2(1.0, -0.6) - vec2(0.05, 0.0), vec2(0.05, 0.04)));
}

/** What the frames leave of a wall between two storeys, over the ledge at line 0 and under the cornice at the last: x its middle over the ground floor, y half of its height (m). */
vec2 wearBand(float line, float storey, float floors, float sill, float head) {
  float low = line < 0.5 ? ${f(S.off.ledge)} : (line - 1.0) * storey + head + ${f(S.off.head)};
  float high = line > floors - 0.5 ? floors * storey + ${f(EAVES - S.off.cornice)} : line * storey + sill - ${f(S.off.sill)};
  return 0.5 * vec2(high + low, high - low);
}

/** The broad ones of a bare house: q from the wall's start and over the ground floor (m), u0 = from its end by the pipe or the corner, in0 = how far in from there they begin. */
float wearBroad(vec2 q, float u0, float in0, float bay, float storey, float floors, float sill, float head) {
  float d = wearTorn(vec2(u0 - in0 - ${f(S.side.u)}, q.y - ${f(S.side.y)}), vec2(${S.side.half.map(f).join(", ")}), ${f(S.side.lean)});
  vec2 foot = wearBand(0.0, storey, floors, sill, head);
  if (floors < 1.5 && foot.y > ${f(S.least / 2)}) d = max(d, wearTorn(vec2(u0 - in0 - ${f(S.run.u)}, q.y - foot.x + 0.3 * foot.y), vec2(${f(S.run.half)}, 1.5 * foot.y), ${f(S.run.lean)}));
  float line = min(floors, 3.0) - (floors < 1.5 ? 0.0 : 1.0);
  vec2 high = wearBand(line, storey, floors, sill, head);
  vec2 low = wearBand(line - 1.0, storey, floors, sill, head);
  if (high.y > ${f(S.least / 2)}) d = max(d, wearTorn(q - vec2(bay + ${f(S.high.u)}, high.x), vec2(${f(S.high.half)}, high.y), ${f(S.high.lean)}));
  if (low.y > ${f(S.least / 2)}) d = max(d, wearTorn(q - vec2(2.0 * bay + ${f(S.low.u)}, low.x), vec2(${f(S.low.half)}, low.y), ${f(S.low.lean)}));
  return d;
}

/** The nearest place without plaster to q: x how far inside its smooth edge q is (m), under 0 on the plaster, y how far over the ledge, z how much of the raggedness it has. ends = 0 no pipe, 1 at the wall's start, 2 at its end; seed = the house's bin, 0..255; x0 = the window's start in its bay, sill and head = its foot and its top over its floor (m). */
vec3 wearPlace(vec2 q, float state, float bays, float bay, float ground, float storey, float floors, float ends, float seed, float x0, float sill, float head) {
  const vec3 none = vec3(-9.0, 9.0, 0.0);
  float wall = bays * bay;
  float over = q.y - ground - ${f(S.off.ledge)};
  if (state < ${f(S.kept)} || wall < ${f(S.short)} || over < -0.1) return none;
  bool last = ends > 1.5 || (ends < 0.5 && mod(seed, 2.0) > 0.5);
  float side = last ? -1.0 : 1.0;
  float in0 = ends < 0.5 ? 0.0 : ${f(S.pipe)};
  float u0 = (last ? wall : 0.0) + side * in0;
  if (state > ${f(S.open)}) return vec3(wearBroad(vec2(q.x, q.y - ground), last ? wall - q.x : q.x, in0, bay, storey, floors, sill, head), over, 1.0);
  if (state < ${f(S.aged)}) return ends < 0.5 ? none : vec3(${oval(S.small, `vec2(u0 + side * ${f(S.foot.u)}, ground + ${f(S.foot.y)})`)}, 9.0, 0.6);
  float d = ${oval(S.foot.half, `vec2(u0 + side * ${f(S.foot.u)}, ground + ${f(S.foot.y)})`)};
  if (floors > 1.5) d = max(d, ${oval(S.top.half, `vec2(u0 + side * ${f(S.top.u)}, ground + floors * storey - ${f(S.top.y)})`)});
  // Under the inner end of a sill in the bay at the other side, on the uppermost storey.
  float at = last ? bay - x0 - ${f(S.sill.u)} : wall - bay + x0 + ${f(S.sill.u)};
  d = max(d, ${oval(S.sill.half, `vec2(at, ground + (max(floors, 1.0) - 1.0) * storey + sill - ${f(S.sill.y)})`)});
  return vec3(d, over, 1.0);
}

/** How far inside it q is with its edge ragged by a noise about 0.5. */
float wearRagged(vec3 place, float ragged) {
  float rag = ${f(S.rag)} * (ragged - 0.5);
  return min(place.x + place.z * rag, place.y + 0.4 * rag);
}
`;
