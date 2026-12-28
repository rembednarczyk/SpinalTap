import { INSERT, INSERT_MARK, INSERT_UV, WORN_MARK } from "../../../npr/worn-mark";
import { type Rgba, hexColor } from "../../mesh-sink";
import { WINDOW_RECT } from "../door-slots";
import { trimMeta } from "../facade-frame";
import type { Uv } from "../sink-ops";
import type { FacadeDesign, FrontColors } from "./family";
import { type Field, fieldsOn } from "./fields";
import type { Front } from "./front";
import { LEDGE, TUBE_CLEAR } from "./trim";
import type { WallGrid } from "./window-grid";

/**
 * The electronics let into the stucco of a front of 2077 (ADR-0143 P3a-3), made as a part of the house: a service panel on a pier
 * under or over a field of the net with metal tracks from the one to the other, a conduit's channel up the wall, a sensor over a
 * window of the first storey. What is flat on them is the shader's (`npr/wall-inserts.ts`); here are their places and a box each.
 * They come after all else is built and keep off it, off what hung there before and off the fields. Not a thing to hack: no
 * entity, so the scanner passes over them, and none of their lights blinks.
 */

/** What each family has besides its panel. */
const KIT: Readonly<Record<FacadeDesign["family"], { readonly channel: boolean; readonly sensors: number }>> = {
  comb: { channel: true, sensors: 0 },
  order: { channel: false, sensors: 1 },
  lace: { channel: false, sensors: 1 },
  capsule: { channel: false, sensors: 1 },
  wave: { channel: true, sensors: 1 },
};

const metaOf = (fr: Front, kind: keyof typeof INSERT_MARK, storey = 0): Uv => {
  const [, seed] = trimMeta(fr.f.style.seed);
  return [Math.round(storey * 100) / 1000, seed + WORN_MARK * INSERT_MARK[kind]];
};

/** A plate on the wall, its front in its own metres from its middle (from its foot for a channel), its sides plain. */
const plate = (fr: Front, kind: "panel" | "channel" | "sensor", u: number, y0: number, y1: number, half: number, out: number, color: Rgba, faces: string, o: { readonly storey?: number; readonly turned?: boolean; readonly low?: boolean } = {}): void => {
  // The window onto the cables is in the first length of the channel alone: the one by the street counts on from the fifth.
  const mid = kind === "channel" ? y0 - (o.low ? 5 * (o.storey ?? 0) : 0) : (y0 + y1) / 2;
  const own = (x: number, y: number): Uv => {
    const [a, b] = o.turned ? [y - mid, u - x] : [x - u, y - mid];
    return [INSERT_UV.step * (Math.floor(u) + 0.5) + a, INSERT_UV.high + b];
  };
  const [a, b] = [u - half, u + half];
  fr.face([[a, y0, out], [b, y0, out], [b, y1, out], [a, y1, out]], [0, 0, 1], color, { meta: metaOf(fr, kind, o.storey), uv: [own(a, y0), own(b, y0), own(b, y1), own(a, y1)] });
  if (faces.includes("l")) fr.face([[a, y0, 0], [a, y0, out], [a, y1, out], [a, y1, 0]], [-1, 0, 0], color);
  if (faces.includes("r")) fr.face([[b, y0, 0], [b, y0, out], [b, y1, out], [b, y1, 0]], [1, 0, 0], color);
  if (faces.includes("t")) fr.face([[a, y1, 0], [b, y1, 0], [b, y1, out], [a, y1, out]], [0, 1, 0], color);
  if (faces.includes("b")) fr.face([[a, y0, 0], [b, y0, 0], [b, y0, out], [a, y0, out]], [0, -1, 0], color);
  fr.keep(kind === "channel" ? "channel" : kind === "panel" ? "service" : "sensor", a, b, y0, y1, 0, out);
};

const overlaps = (f: Field, u0: number, u1: number, y0: number, y1: number): boolean => f.u0 < u1 && f.u1 > u0 && f.y0 < y1 && f.y1 > y0;

/** The colour's alpha that asks the wall's own paint for tracks on it: `wornWalls` turns it into the wall's code. */
export const TRACKS = 0.91;

/** The tracks on the wall between a field's edge and a panel's: a stretch of the wall again, a hair before it, and one of them lit where the front has light to spare. */
const tracks = (fr: Front, u: number, field: number, panel: number, wall: Rgba, glow: Rgba | null): void => {
  const { half, out, line, bend, at } = INSERT.tracks;
  const [y0, y1] = [Math.min(field, panel), Math.max(field, panel)];
  fr.face([[u - half, y0, out], [u + half, y0, out], [u + half, y1, out], [u - half, y1, out]], [0, 0, 1], [wall[0], wall[1], wall[2], TRACKS], { meta: fr.wallMeta });
  fr.keep("tracks", u - half, u + half, y0, y1, 0, out);
  if (!glow) return;
  // The middle one: down from the field, over at half a right angle, and down to the panel.
  const s = field > panel ? -1 : 1;
  const bow = field + s * at;
  const [a, b] = [bow - (s * bend) / 2, bow + (s * bend) / 2];
  const before = out + 0.006;
  const run = (from: readonly [number, number], to: readonly [number, number]): void => {
    const [p, q] = from[1] < to[1] ? [from, to] : [to, from];
    fr.face([[p[0] - line, p[1], before], [p[0] + line, p[1], before], [q[0] + line, q[1], before], [q[0] - line, q[1], before]], [0, 0, 1], glow);
    fr.keep("glow", Math.min(p[0], q[0]) - line, Math.max(p[0], q[0]) + line, p[1], q[1], 0, before, true);
  };
  run([u + bend / 2, field], [u + bend / 2, a]);
  run([u + bend / 2, a], [u - bend / 2, b]);
  run([u - bend / 2, b], [u - bend / 2, panel]);
};

/** Which fronts have a lit track: those whose crown leaves it room in the front's fiftieth. */
const DARK_TRACKS: ReadonlySet<string> = new Set([]);

const servicePanel = (fr: Front, g: WallGrid, d: FacadeDesign, fields: readonly Field[], colors: FrontColors): number | null => {
  const { half, high, out } = INSERT.panel;
  const t = INSERT.tracks;
  const wall = hexColor(fr.f.style.plaster);
  const top = fr.f.eave - fr.f.b.base - TUBE_CLEAR - 0.04;
  // Under a field first, as low as there are fields to look at from the street, by turns from the middle.
  const spots = fields.flatMap((f) => [{ f, s: -1 as const }, { f, s: 1 as const }]).sort((a, b) => a.f.row - b.f.row || a.s - b.s || ((a.f.at * 7 + d.layout) % 5) - ((b.f.at * 7 + d.layout) % 5));
  // First where no cable hangs its lanterns before it.
  for (const veiled of [false, true]) for (const turned of [false, true]) for (const { f, s } of spots) {
    const u = f.at * g.bay;
    const edge = s < 0 ? f.y0 : f.y1;
    const [w, h] = turned ? [high, half] : [half, high];
    for (const long of [t.most, 0.34, t.least]) {
      const panel = edge + s * long;
      const [y0, y1] = s < 0 ? [panel - 2 * h, panel] : [panel, panel + 2 * h];
      if (!veiled && fr.taken.all.some((h) => h.what === "cable" && h.u0 < u + 0.7 && h.u1 > u - 0.7 && h.y0 < y1 + 0.5 && h.y1 > y0 - 0.5)) continue;
      if (y1 > top || y0 < g.ground + LEDGE.top + 0.05) continue;
      if (!fr.open(u - w - 0.03, u + w + 0.03, y0 - 0.03, y1 + 0.03, out) || !fr.open(u - t.half, u + t.half, Math.min(edge, panel), Math.max(edge, panel), t.out) || fields.some((x) => x !== f && overlaps(x, u - w - 0.06, u + w + 0.06, y0 - 0.06, y1 + 0.06)) || built(fr, u - w, u + w, Math.min(y0, edge), Math.max(y1, edge))) continue;
      plate(fr, "panel", u, y0, y1, w, out, colors.metal, "lrt", { turned });
      tracks(fr, u, edge, panel, wall, DARK_TRACKS.has(d.id) ? null : colors.glow);
      return u;
    }
  }
  // Without fields between the windows: on a pier, or beside a pilaster, by itself.
  if (fields.length > 0) return null;
  for (const turned of [false, true]) for (let row = 1; row <= g.rows; row++) for (let c = 1; c < 2 * g.bays; c++) {
    const [w, h] = turned ? [high, half] : [half, high];
    const [u, y] = [(c * g.bay) / 2, g.ground + (row - 1 + (c % 2 ? 0.02 : 0.5)) * g.storey];
    if (y - h < g.ground + LEDGE.top + 0.05 || y + h > top || !fr.open(u - w - 0.03, u + w + 0.03, y - h - 0.03, y + h + 0.03, out) || built(fr, u - w, u + w, y - h, y + h)) continue;
    plate(fr, "panel", u, y - h, y + h, w, out, colors.metal, "lrt", { turned });
    return u;
  }
  return null;
};

/** Whether something of the front itself stands there, or a hologram is to hang before it. */
const built = (fr: Front, u0: number, u1: number, y0: number, y1: number): boolean => fr.taken.all.some((h) => h.what === "clear" && h.u0 < u1 && h.u1 > u0 && h.y0 < y1 && h.y1 > y0) || fr.blocks.some((b) => b.part !== "cornice" && b.u0 < u1 + 0.03 && b.u1 > u0 - 0.03 && b.y0 < y1 + 0.03 && b.y1 > y0 - 0.03);

/** Up the wall by its end, at the one without the drainpipe, else where between the fields and the frames it has room. */
const channel = (fr: Front, g: WallGrid, fields: readonly Field[], colors: FrontColors): boolean => {
  const { half, out } = INSERT.channel;
  const [y0, y1] = [fr.f.ground + LEDGE.top + 0.035, fr.f.eave - fr.f.b.base - TUBE_CLEAR];
  const pipes = fr.taken.all.filter((h) => h.what === "pipe").map((h) => (h.u0 + h.u1) / 2);
  const ends = [0.2, fr.w.length - 0.2].sort((a, b) => Math.min(99, ...pipes.map((p) => Math.abs(p - b))) - Math.min(99, ...pipes.map((p) => Math.abs(p - a))));
  const piers = Array.from({ length: g.bays - 1 }, (_, c) => (c + 1) * g.bay);
  for (const u of [...ends, ...piers]) {
    if (!fr.open(u - half, u + half, y0, y1, out) || built(fr, u - half, u + half, y0, y1) || fields.some((f) => overlaps(f, u - half, u + half, y0, y1))) continue;
    plate(fr, "channel", u, y0, y1, half, out, colors.metal, "lr", { storey: g.storey });
    // And down to the street, where the shop fronts leave it the wall.
    const low = fr.f.ground - 0.06;
    if (fr.open(u - half, u + half, 0.1, low, out) && !built(fr, u - half, u + half, 0.1, low)) plate(fr, "channel", u, 0.6, low, half, out, colors.metal, "lrt", { storey: g.storey, low: true });
    return true;
  }
  return false;
};

/** Over a window of the first storey, clear of its hood, as far from the panel as there is one; where hoods or signs leave none room, a storey up. */
const sensor = (fr: Front, g: WallGrid, away: number | null, colors: FrontColors): boolean => {
  const { half, high, out, lead } = INSERT.sensor;
  const row = fr.upper.filter((w) => w.row < 3).sort((a, b) => a.row - b.row || Math.abs((b.u0 + b.u1) / 2 - (away ?? 0)) - Math.abs((a.u0 + a.u1) / 2 - (away ?? 0)));
  for (const w of row) for (const over of [0.32, 0.45, 0.6, 0.78]) {
    const [u, y] = [(w.u0 + w.u1) / 2, w.y1 + over];
    if (y + high > g.ground + (w.row + 0.18) * g.storey || !fr.open(u - half, u + half, y - high, y + high, out) || built(fr, u - half, u + half, y - high, y + high)) continue;
    plate(fr, "sensor", u, y - high, y + high, half, out, colors.metal, "lrtb");
    const foot = Math.max(w.y1 + 0.2, ...fr.blocks.filter((b) => b.u0 < u && b.u1 > u && b.y1 < y).map((b) => b.y1));
    if (y - high - foot > 0.05) fr.box("lead", u + 0.05 - lead, u + 0.05 + lead, foot, y - high, 0.03, colors.dark, { faces: "" });
    return true;
  }
  return false;
};

/** The electronics of a front, after all else on it. */
export const inserts = (fr: Front, g: WallGrid, d: FacadeDesign, colors: FrontColors): void => {
  const pane = WINDOW_RECT[fr.f.style.window];
  if (!pane) return;
  const fields = fieldsOn(g, d, pane);
  const kit = KIT[d.family];
  const at = servicePanel(fr, g, d, fields, colors);
  if (kit.channel) channel(fr, g, fields, colors);
  if (kit.sensors > 0) sensor(fr, g, at, colors);
};
