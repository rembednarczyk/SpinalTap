import { PANEL_ROOM } from "../../../npr/wall-phone";
import { INSERT, INSERT_MARK, INSERT_UV, NET_BELT, NET_FIELD, WORN_MARK, WORN_SPOTS } from "../../../npr/worn-mark";
import { type Rgba, hexColor } from "../../mesh-sink";
import { WINDOW_RECT } from "../door-slots";
import { plainMeta, trimMeta } from "../facade-frame";
import type { Uv } from "../sink-ops";
import type { FacadeDesign, FrontColors } from "./family";
import { type Field, fieldsOn } from "./fields";
import type { Front } from "./front";
import { type Spot, wornSpots } from "./spots";
import { STORY } from "./story";
import { LEDGE, TUBE_CLEAR } from "./trim";
import type { WallGrid } from "./window-grid";

/**
 * The electronics let into the stucco of a front of 2077 (ADR-0143 P3a-3), made as a part of the house: a service panel on a pier
 * between two fields of the net with metal tracks from the one to the other, a conduit's channel up the wall, a sensor over a
 * window of the first storey; and the belt of the net over the shop fronts. What is flat on them is the shader's (`npr/wall-inserts.ts`);
 * here are their places and a box each.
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
const plate = (fr: Front, kind: "panel" | "channel" | "sensor", u: number, y0: number, y1: number, half: number, out: number, color: Rgba, faces: string, o: { readonly storey?: number; readonly wide?: boolean; readonly from?: number } = {}): void => {
  const mid = o.from ?? (y0 + y1) / 2;
  const own = (x: number, y: number): Uv => [INSERT_UV.step * (Math.floor(u) + 0.5) + x - u, INSERT_UV.high + (o.wide ? INSERT_UV.wide : 0) + y - mid];
  const [a, b] = [u - half, u + half];
  fr.face([[a, y0, out], [b, y0, out], [b, y1, out], [a, y1, out]], [0, 0, 1], color, { meta: metaOf(fr, kind, o.storey), uv: [own(a, y0), own(b, y0), own(b, y1), own(a, y1)] });
  if (faces.includes("l")) fr.face([[a, y0, 0], [a, y0, out], [a, y1, out], [a, y1, 0]], [-1, 0, 0], color);
  if (faces.includes("r")) fr.face([[b, y0, 0], [b, y0, out], [b, y1, out], [b, y1, 0]], [1, 0, 0], color);
  if (faces.includes("t")) fr.face([[a, y1, 0], [b, y1, 0], [b, y1, out], [a, y1, out]], [0, 1, 0], color);
  if (faces.includes("b")) fr.face([[a, y0, 0], [b, y0, 0], [b, y0, out], [a, y0, out]], [0, -1, 0], color);
  fr.keep(kind === "channel" ? "channel" : kind === "panel" ? "service" : "sensor", a, b, y0, y1, 0, out);
};

type Bounds = Pick<Field, "u0" | "u1" | "y0" | "y1">;
const overlaps = (f: Bounds, u0: number, u1: number, y0: number, y1: number): boolean => f.u0 < u1 && f.u1 > u0 && f.y0 < y1 && f.y1 > y0;
/** Off every place without plaster, by a hand's breadth or two. */
const whole = (spots: readonly Spot[], u0: number, u1: number, y0: number, y1: number): boolean => !spots.some((s) => overlaps(s, u0 - WORN_SPOTS.clear, u1 + WORN_SPOTS.clear, y0 - WORN_SPOTS.clear, y1 + WORN_SPOTS.clear));

/** The colour's alpha that asks the wall's own paint for tracks on it: `wornWalls` turns it into the wall's code. */
export const TRACKS = 0.91;
/** The same where they come out of the whole field: there is the room over it. */
export const WHOLE_TRACKS = 0.905;

/** How far a panel is over the head of its field and under the cornice where it is lifted off the field (m). */
const LIFT = { field: 0.01, cornice: 0.18 } as const;

/** The room the tracks take beside the pier's middle (m): from the last line's end on the left to the first one's node and the branch on the right. */
const ROOM = { left: 0.22, right: 0.32 } as const;

/**
 * The tracks on the wall between a field's edge and a panel's, a stretch of the wall again, a hair before it: from the field's far end,
 * for the shader draws a field under a panel a motif lower there, but a `full` one. The middle track is lit.
 */
const tracks = (fr: Front, u: number, f: Field, field: number, panel: number, wall: Rgba, glow: Rgba, full: boolean): void => {
  const { out, at, from, to } = INSERT.tracks;
  // The light lies four millimetres inside its track: wider, the darkest front was over its fiftieth of light with its diodes.
  const line = INSERT.tracks.line - 0.004;
  const s = panel > field ? 1 : -1;
  const half = f.motif / 2 + NET_FIELD.frame + NET_FIELD.gap + 0.04;
  const [y0, y1] = s > 0 ? [f.y0 - 0.05, panel + 0.03] : [panel - 0.03, f.y0];
  fr.face([[u - half, y0, out], [u + half, y0, out], [u + half, y1, out], [u - half, y1, out]], [0, 0, 1], [wall[0], wall[1], wall[2], full ? WHOLE_TRACKS : TRACKS], { meta: fr.wallMeta });
  fr.keep("tracks", u - ROOM.left, u + ROOM.right, Math.min(field, panel), Math.max(field, panel), 0, out);
  // Up or down from its node, over at half a right angle, and on to the panel; mitred, or an end stood out at each turn.
  const before = out + 0.006;
  const m = line * Math.tan(Math.PI / 8);
  const path = [[u + from, field + s * (0.13 + 0.035)], [u + from, field + s * at], [u + to, field + s * (at + from - to)], [u + to, panel]] as const;
  // A turn's ends lie on its bisector.
  const cut = [0, s * m, s * m, 0];
  for (let i = 0; i < 3; i++) {
    const [[x0, a], [x1, b]] = [path[i]!, path[i + 1]!];
    const [c0, c1] = [cut[i]!, cut[i + 1]!];
    const corners = [[x0 - line, a - c0, before], [x0 + line, a + c0, before], [x1 + line, b + c1, before], [x1 - line, b - c1, before]] as const;
    fr.face(s > 0 ? corners : [corners[3], corners[2], corners[1], corners[0]], [0, 0, 1], glow);
    // The slant's bounds are mostly wall: in eight steps they are its own.
    const n = i === 1 ? 8 : 1;
    for (let k = 0; k < n; k++) {
      const p = (t: number): readonly [number, number] => [x0 + ((x1 - x0) * t) / n, a + ((b - a) * t) / n];
      const [[p0, q0], [p1, q1]] = [p(k), p(k + 1)];
      fr.keep("glow", Math.min(p0, p1) - line, Math.max(p0, p1) + line, Math.min(q0, q1), Math.max(q0, q1), 0, before, true);
    }
  }
};

/** The least the tracks out of a whole field are long (m): over their slant. */
const SHORT_TRACKS = 0.565;

/** Where a panel goes: its middle along the wall, its foot and its head, laid across or not, and the field its tracks come from. */
const servicePanel = (fr: Front, g: WallGrid, d: FacadeDesign, fields: readonly Field[], colors: FrontColors, spots: readonly Spot[]): number | null => {
  const { half, high, out } = INSERT.panel;
  const t = INSERT.tracks;
  const eaves = fr.f.eave - fr.f.b.base - TUBE_CLEAR;
  const ledge = g.ground + LEDGE.top + 0.05;
  const shapes = d.layout % 2 ? [true, false] : [false, true];
  const free = (u: number, w: number, y0: number, y1: number): boolean => fr.open(u - w - 0.03, u + w + 0.03, y0 - 0.03, y1 + 0.03, out) && !built(fr, u - w, u + w, y0, y1) && whole(spots, u - w, u + w, y0, y1);
  const hung = fields.length > 0 && fields.every((f) => f.row === 2);
  const order = [...fields].sort((a, b) => a.row - b.row || ((a.at * 7 + d.layout) % 5) - ((b.at * 7 + d.layout) % 5));
  // First where no cable hangs its lanterns before it.
  for (const veiled of [false, true]) for (const wide of shapes) for (const f of order) {
    const u = f.at * g.bay;
    const [w, h] = wide ? [high, half] : [half, high];
    const over = fields.find((x) => x.at === f.at && x.row === f.row + 1);
    // Beside the goat's cartouche the fields stand in one line, all of them whole, their tracks short.
    const full = !hung && STORY[d.id]?.goat === true;
    const edge = hung ? f.y0 : f.y1 - (f.count > 1 && !full ? f.motif : 0);
    const head = hung ? edge : over ? over.y0 - PANEL_ROOM.field : eaves - PANEL_ROOM.cornice;
    const most = Math.min(t.most, head - 2 * h - edge);
    // Short of the cornice it stood on the head of its own field: up off it, where there is the room.
    const lifted = f.y1 + LIFT.field - edge;
    const lift = !over && most < lifted ? [lifted] : [];
    for (const long of hung ? [t.most, PANEL_ROOM.long, 0.8, t.least] : [...lift, ...(full ? [most, most - 0.1, SHORT_TRACKS] : [most])]) {
      const [y0, y1] = hung ? [edge - long - 2 * h, edge - long] : [edge + long, edge + long + 2 * h];
      if (long < t.least - 0.12 || y0 < ledge || y1 > eaves - (long === lifted ? LIFT.cornice : PANEL_ROOM.cornice) + 0.001) continue;
      const near = hung ? y1 : y0;
      if (!veiled && fr.taken.all.some((x) => x.what === "cable" && x.u0 < u + 0.7 && x.u1 > u - 0.7 && x.y0 < y1 + 0.5 && x.y1 > y0 - 0.5)) continue;
      const [a, b] = [Math.min(edge, near), Math.max(edge, near)];
      if (!free(u, w, y0, y1) || !fr.open(u - ROOM.left, u + ROOM.right, a, b, t.out) || built(fr, u - ROOM.left, u + ROOM.right, a, b) || !whole(spots, u - ROOM.left, u + ROOM.right, a, b)) continue;
      plate(fr, "panel", u, y0, y1, w, out, colors.metal, "lrt", { wide });
      tracks(fr, u, f, edge, near, hexColor(fr.f.style.plaster), colors.glow, full);
      return u;
    }
  }
  // Without fields between the windows: on a pier, or beside a pilaster, by itself.
  if (fields.length > 0) return null;
  for (const wide of shapes) for (let row = 1; row <= g.rows; row++) for (let c = 1; c < 2 * g.bays; c++) {
    const [w, h] = wide ? [high, half] : [half, high];
    const [u, y] = [(c * g.bay) / 2, g.ground + (row - 1 + (c % 2 ? 0.02 : 0.5)) * g.storey];
    if (y - h < ledge || y + h > eaves - PANEL_ROOM.cornice || !free(u, w, y - h, y + h)) continue;
    plate(fr, "panel", u, y - h, y + h, w, out, colors.metal, "lrt", { wide });
    return u;
  }
  return null;
};

/** Whether something of the front itself stands there, or a hologram is to hang before it. */
const built = (fr: Front, u0: number, u1: number, y0: number, y1: number): boolean => fr.taken.all.some((h) => h.what === "clear" && h.u0 < u1 && h.u1 > u0 && h.y0 < y1 && h.y1 > y0) || fr.blocks.some((b) => b.part !== "cornice" && b.u0 < u1 + 0.03 && b.u1 > u0 - 0.03 && b.y0 < y1 + 0.03 && b.y1 > y0 - 0.03);

/** How far off a drainpipe's middle a channel keeps (m), or from the street the two were one pipe. */
const OFF_PIPE = 0.6;
/** How far over its foot the window onto the cables is where the channel begins over the ledge (m). */
const HIGH_WINDOW = 1;

/** Up the wall near its end, clear of the drainpipe; else where between the fields and the frames it has room. */
const channel = (fr: Front, g: WallGrid, fields: readonly Field[], colors: FrontColors, spots: readonly Spot[]): boolean => {
  const { half, out, window } = INSERT.channel;
  const [y0, eaves] = [fr.f.ground + LEDGE.top + 0.035, fr.f.eave - fr.f.b.base - TUBE_CLEAR];
  const pipes = fr.taken.all.filter((h) => h.what === "pipe").map((h) => (h.u0 + h.u1) / 2);
  const off = (u: number): number => Math.min(...pipes.map((p) => Math.abs(p - u)));
  const ends = [0.45, 0.4, 0.35, 0.3, 0.25, 0.2].flatMap((u) => [u, fr.w.length - u]).filter((u) => off(u) >= OFF_PIPE);
  const piers = Array.from({ length: g.bays - 1 }, (_, c) => (c + 1) * g.bay);
  for (const u of [...ends, ...piers]) {
    // Up to the radiator under the cornice, where there is one.
    const y1 = Math.min(eaves, ...fr.blocks.filter((b) => b.part === "fin" && b.y1 > eaves - 0.1 && b.u0 < u + half + 0.03 && b.u1 > u - half - 0.03).map((b) => b.y0 - 0.04));
    if (!fr.open(u - half, u + half, y0, y1, out) || built(fr, u - half, u + half, y0, y1) || !whole(spots, u - half, u + half, y0, y1) || fields.some((f) => overlaps(f, u - half, u + half, y0, y1))) continue;
    // Down to the street as well, where the shop fronts leave it the wall: then its window is there, at a man's height and a half.
    const top = fr.f.ground - 0.06;
    const low = fr.open(u - half, u + half, 0.1, top, out) && !built(fr, u - half, u + half, 0.1, top);
    plate(fr, "channel", u, y0, y1, half, out, colors.metal, "lr", { storey: g.storey, from: low ? y0 - 5 * g.storey : y0 + HIGH_WINDOW - window });
    if (low) plate(fr, "channel", u, 0.6, top, half, out, colors.metal, "lrt", { storey: g.storey, from: 0.6 });
    return true;
  }
  return false;
};

/** Over a window of the first storey, clear of its hood, as far from the panel as there is one; where hoods or signs leave none room, a storey up. */
const sensor = (fr: Front, g: WallGrid, away: number | null, colors: FrontColors, spots: readonly Spot[]): boolean => {
  const { half, high, out, lead } = INSERT.sensor;
  const row = fr.upper.filter((w) => w.row < 3).sort((a, b) => a.row - b.row || Math.abs((b.u0 + b.u1) / 2 - (away ?? 0)) - Math.abs((a.u0 + a.u1) / 2 - (away ?? 0)));
  for (const w of row) for (const over of [0.32, 0.45, 0.6, 0.78]) {
    const [u, y] = [(w.u0 + w.u1) / 2, w.y1 + over];
    if (y + high > g.ground + (w.row + 0.18) * g.storey || !fr.open(u - half, u + half, y - high, y + high, out) || built(fr, u - half, u + half, y - high, y + high) || !whole(spots, u - half, u + half, y - high, y + high)) continue;
    plate(fr, "sensor", u, y - high, y + high, half, out, colors.metal, "lrtb");
    const foot = Math.max(w.y1 + 0.2, ...fr.blocks.filter((b) => b.u0 < u && b.u1 > u && b.y1 < y).map((b) => b.y1));
    if (y - high - foot > 0.05) fr.box("lead", u + 0.05 - lead, u + 0.05 + lead, foot, y - high, 0.03, colors.dark, { faces: "" });
    return true;
  }
  return false;
};

/** The houses with a belt of the net over their shop fronts: the clinic and the pharmacy's chain beside it. */
export const BELTED: ReadonlySet<string> = new Set(["w67499277", "w67499278"]);

/** The belt, in the stretches between the boards, the frames and what else stands there. */
export const belts = (fr: Front, d: FacadeDesign): void => {
  if (!BELTED.has(d.id)) return;
  const { motif, under, least } = NET_BELT;
  const { frame, gap } = NET_FIELD;
  const half = motif / 2 + frame + gap;
  const mid = fr.f.ground - under;
  const [y0, y1] = [mid - half - 0.03, mid + half + 0.02];
  const wall = hexColor(fr.f.style.plaster);
  const [, seed] = plainMeta(fr.f.style.seed);
  const cuts = fr.blocks.filter((b) => b.y0 < y1 && b.y1 > y0 && b.to > 0.005).map((b) => [b.u0 - 0.04, b.u1 + 0.04] as const).sort((a, b) => a[0] - b[0]);
  for (const [a, b] of fr.taken.stretches(0.1, fr.w.length - 0.1, y0, y1, 0.02, 1)) {
    let u = a;
    for (const [c0, c1] of [...cuts, [b, b] as const]) {
      const end = Math.min(c0, b);
      const count = Math.floor((end - u - 2 * (frame + gap) - 0.08) / motif);
      if (count >= least) {
        const at = (u + end) / 2;
        const long = (count * motif) / 2 + frame + gap + 0.03;
        const uv = (x: number, y: number): Uv => [INSERT_UV.step * (Math.floor(at) + 0.5) + x, INSERT_UV.high + y];
        fr.face([[at - long, y0, 0.012], [at + long, y0, 0.012], [at + long, y1, 0.012], [at - long, y1, 0.012]], [0, 0, 1], wall, { meta: [Math.round((count / 4) * 100) / 1000, seed + WORN_MARK * INSERT_MARK.belt], uv: [uv(-long, y0 - mid), uv(long, y0 - mid), uv(long, y1 - mid), uv(-long, y1 - mid)] });
        fr.keep("belt", at - long, at + long, y0, y1, 0, 0.012);
      }
      u = Math.max(u, c1);
      if (u >= b) break;
    }
  }
};

/** The net's frieze on a portal's head: the belt's drawing made as small as the head is high, in the portal's stone. */
export const frieze = (fr: Front, u0: number, u1: number, y0: number, y1: number, out: number, stone: Rgba): void => {
  const { frame, gap } = NET_FIELD;
  const k = (y1 - y0) / (NET_BELT.motif + 2 * (frame + gap));
  const count = Math.floor(((u1 - u0) / k - 2 * (frame + gap)) / NET_BELT.motif);
  const long = (count * NET_BELT.motif) / 2 + frame + gap;
  const [mid, y] = [(u0 + u1) / 2, (y0 + y1) / 2];
  const [, seed] = plainMeta(fr.f.style.seed);
  const uv = (s: number, v: number): Uv => [INSERT_UV.step * (Math.floor(mid) + 0.5) + s * long, INSERT_UV.high + (v - y) / k];
  fr.face([[mid - long * k, y0, out], [mid + long * k, y0, out], [mid + long * k, y1, out], [mid - long * k, y1, out]], [0, 0, 1], stone, { meta: [Math.round((count / 4) * 100) / 1000, seed + WORN_MARK * INSERT_MARK.belt], uv: [uv(-1, y0), uv(1, y0), uv(1, y1), uv(-1, y1)] });
  fr.keep("frieze", mid - long * k, mid + long * k, y0, y1, 0, out);
};

/** The electronics of a front, after all else on it. */
export const inserts = (fr: Front, g: WallGrid, d: FacadeDesign, colors: FrontColors): void => {
  const pane = WINDOW_RECT[fr.f.style.window];
  if (!pane) return;
  const fields = fieldsOn(g, d, pane);
  const spots = wornSpots(fr.f, fr.w, g, pane);
  const kit = KIT[d.family];
  const at = servicePanel(fr, g, d, fields, colors, spots);
  if (kit.channel) channel(fr, g, fields, colors, spots);
  if (kit.sensors > 0) sensor(fr, g, at, colors, spots);
};
