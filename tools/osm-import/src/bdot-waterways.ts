/**
 * BDOT10k's course for a small watercourse OSM draws off its channel (ADR-0077, BDOT10k etap 3).
 *
 * The map's surface streams and ditches come from OSM. Over the map they run within a metre or two
 * of BDOT10k's (`OT_SWRS_L`, `OT_SWRM_L`, traced from the orthophoto), except where OSM drew a
 * line by eye: the ditch east of the Bystrzyca in Nabrzeże (`w995914397`, tagged a stream) lies
 * 4–8 m off the channel BDOT10k and the orthophoto show. A surface stream, ditch, drain or canal
 * whose every point lies within `ALONG` of one BDOT10k watercourse, but on average more than
 * `STRAY` off it, takes that watercourse's course between the points across from its ends, and
 * BDOT10k's width where OSM gives none. Rivers keep OSM's line (their water is its polygon), and so
 * does every way in a culvert or under the ground: BDOT10k's surface lines stop short of OSM's
 * culverts under the streets, where OSM is the finer. A small way never takes a river's course
 * (BDOT10k's `rzeka`, or any channel wider than `WIDE`): a drain running into the Bystrzyca lies
 * within `ALONG` of its axis by its nearness alone (`w815441384`, 5.8 m on average). Nor does it
 * take a slice of BDOT10k's line shorter than `SPAN` of its own length, which is a way crossing or
 * meeting the watercourse, not one drawn beside it.
 */
import { type BdotWatercourse, loadWatercourses } from "../../gugik/src/extracts.ts";
import { type Line } from "./features.ts";
import { type Pt, lineLength, r1, sliceLine } from "./geometry.ts";
import { underground } from "./ground.ts";

/** The farthest any point of the OSM way may lie from BDOT10k's line for both to be one watercourse (m). */
export const ALONG = 12;
/** The mean distance from BDOT10k's line over which OSM's course is taken as drawn off the channel (m). */
export const STRAY = 3;
/** The width over which a BDOT10k channel is a river, never a small way's course (m). */
export const WIDE = 5;
/** The least length of BDOT10k's slice, as a share of the OSM way's, for the way to take it. */
export const SPAN = 0.8;
/** The step the OSM way is sampled at (m). */
const STEP = 1;
const SMALL = new Set(["stream", "ditch", "drain", "canal"]);

/** The arc length along `line` of the point nearest `p`, and its distance. */
const nearest = (line: readonly Pt[], p: Pt): { s: number; d: number } => {
  let best = { s: 0, d: Infinity };
  let s = 0;
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!;
    const b = line[i + 1]!;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (len * len)));
    const d = Math.hypot(p.x - a.x - t * dx, p.z - a.z - t * dz);
    if (d < best.d) best = { s: s + t * len, d };
    s += len;
  }
  return best;
};

/** The way's points every `STEP` metres, its ends included. */
const samples = (line: readonly Pt[]): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!;
    const b = line[i + 1]!;
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / STEP));
    for (let k = 0; k < n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n });
  }
  if (line.length > 0) out.push(line[line.length - 1]!);
  return out;
};

/** The mean distance of the way from a watercourse, or null where some point lies farther than `ALONG`. */
const offset = (pts: readonly Pt[], course: BdotWatercourse): number | null => {
  let sum = 0;
  for (const p of pts) {
    const d = nearest(course.line, p).d;
    if (d > ALONG) return null;
    sum += d;
  }
  return sum / pts.length;
};

/** The surface small watercourse `l` on BDOT10k's course where OSM's strays from it; `l` itself otherwise. */
export const bdotWaterway = (l: Line, courses: readonly BdotWatercourse[]): Line => {
  if (!SMALL.has(l.tags.waterway ?? "") || underground(l.tags) || l.tags.covered === "yes" || l.line.length < 2) return l;
  const pts = samples(l.line);
  let best: { course: BdotWatercourse; mean: number } | null = null;
  for (const course of courses) {
    if (course.kind === "rzeka" || (course.width !== null && course.width > WIDE)) continue;
    const mean = offset(pts, course);
    if (mean !== null && (best === null || mean < best.mean)) best = { course, mean };
  }
  if (best === null || best.mean <= STRAY) return l;
  const from = nearest(best.course.line, l.line[0]!).s;
  const to = nearest(best.course.line, l.line[l.line.length - 1]!).s;
  const part = sliceLine(best.course.line, Math.min(from, to), Math.max(from, to)).map((p) => ({ x: r1(p.x), z: r1(p.z) }));
  if (part.length < 2 || lineLength(part) < Math.max(STEP, SPAN * lineLength(l.line))) return l;
  const line = from <= to ? part : part.reverse();
  const width = best.course.width;
  return { ...l, line, tags: l.tags.width === undefined && width !== null ? { ...l.tags, width: String(width) } : l.tags };
};

let loaded: readonly BdotWatercourse[] | null = null;

/** The map's lines with the small watercourses on BDOT10k's course (`data/gugik/cieki.json`, `pnpm gugik:waterways`). */
export const withBdotWaterways = (lines: readonly Line[], courses?: readonly BdotWatercourse[]): Line[] => {
  const all = courses ?? (loaded ??= loadWatercourses());
  return lines.map((l) => bdotWaterway(l, all));
};
