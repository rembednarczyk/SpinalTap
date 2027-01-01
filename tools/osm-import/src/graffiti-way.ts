/** The way of the main jobs (ADR-0143 P3i): what is painted by it is what the player sees on the way from one job to the next. */
import { segmentDistance } from "../../../packages/core/src/math/geometry2d.ts";
import type { Pt } from "./geometry.ts";
import type { DecalSpot, PieceRect } from "./graffiti-paint.ts";

/**
 * The way of the main jobs on foot, a point every 20 m or so: the clinic and Neon Koi, the car wash, Alchemia, then by
 * Lubartowska and Podwale to the castle (the shortest way over the pavements between the places the jobs send to).
 */
export const MAIN_WAY: readonly Pt[] = (
  [[300, -94], [306, -76], [326, -76], [340, -70], [350, -52], [360, -32], [378, -22], [398, -22], [404, -26], [416, -4], [430, 8], [430, 28], [438, 48], [438, 68], [440, 88], [448, 104],
    [454, 124], [470, 138], [486, 154], [506, 160], [518, 178], [538, 180], [556, 170], [574, 158], [594, 150], [614, 148], [634, 152], [654, 158], [674, 166], [692, 176], [710, 186], [730, 188], [746, 204],
    [766, 210], [782, 226], [798, 242], [814, 258], [830, 274], [848, 284], [868, 290], [888, 290], [908, 288], [928, 284], [944, 268], [952, 248], [936, 234], [916, 234], [904, 232]] as const
).map(([x, z]) => ({ x, z }));

/** How far a point is from the way, from its nearest stretch (m). */
export const wayAway = (p: Pt): number =>
  MAIN_WAY.slice(1).reduce((m, b, i) => Math.min(m, segmentDistance(p.x, p.z, MAIN_WAY[i]!.x, MAIN_WAY[i]!.z, b.x, b.z)), Infinity);

/** The way in steps of 5 m or so: where one's eyes are on it. */
const EYES: readonly Pt[] = MAIN_WAY.slice(1).flatMap((b, i) => {
  const a = MAIN_WAY[i]!;
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 5);
  return Array.from({ length: n }, (_, k) => ({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n }));
});

/** So near the way a wall counts as by it (m), and so far off its front one still reads it (degrees). */
export const WAY_NEAR = 45;
const ASLANT = 62;

/** From how many of the way's steps nearer than `near` a piece is seen whole: over the houses, and at most `hidden` of it behind poles and trees. */
export const seenOnWay = (s: DecalSpot, r: PieceRect, hidden = 0.15, near = WAY_NEAR): number => {
  const at = s.at(r.u);
  return EYES.filter((p) => {
    const d = Math.hypot(p.x - at.x, p.z - at.z);
    if (d > near || d < 2) return false;
    const turn = ((((Math.atan2(p.x - at.x, p.z - at.z) - Math.atan2(s.front.x, s.front.z)) * 180) / Math.PI + 540) % 360) - 180;
    if (Math.abs(turn) > ASLANT) return false;
    const eye = { far: [d], turn: [turn] };
    return [r.bottom + 0.2, r.top - 0.2].every((y) => [-0.4, 0, 0.4].every((k) => s.seen(r.u + k * r.width, y, eye) > 0)) && s.hidden(r, d, turn) <= hidden;
  }).length;
};
