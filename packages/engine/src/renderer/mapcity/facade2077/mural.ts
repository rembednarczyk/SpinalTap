import { MURAL_HIGH } from "../../../npr/wall-mural";
import { MURAL_MARK, WORN_MARK } from "../../../npr/worn-mark";
import { type Rgba, hexColor } from "../../mesh-sink";
import { trimMeta } from "../facade-frame";
import type { Uv } from "../sink-ops";
import type { FrontColors } from "./family";
import type { Front } from "./front";
import { MURAL_ARM, MURAL_CRACK, MURAL_GRIP, MURAL_HAIR, MURAL_LENS as LENS, MURAL_PATCHES, MURAL_PICTURE } from "./mural-lines.generated";

/** The patron saint of the clinic (ADR-0143 P4): her picture between the windows of its third bay, the lines of light on it, her needle and thread that sew the wall's crack, and a floodlight on an arm. */
type P = readonly [number, number];
/** The lines' widths (m): the arm's outline, thinner round the hand (world x under, y under), the hair's, the thread's; and how far out they lie. */
const LINE = { arm: 0.04, hand: 0.026, by: [324.5, 8.75], hair: 0.032, thread: 0.024, out: 0.03 } as const;
const glow = (hex: string, k = 1): Rgba => { const c = hexColor(hex); return [c[0] * k, c[1] * k, c[2] * k, 0]; };
const LIGHT = { arm: glow("#57f0c0"), hair: glow("#d9c8ff"), thread: glow("#ff3d6e", 1.2), lens: glow("#7dffe0", 1.2), needle: glow("#eafff8", 0.85), lamp: glow("#fff3d0") } as const;

export const mural = (fr: Front, colors: FrontColors, lite: boolean): void => {
  const { w, f } = fr;
  const at = ([x, y]: P): P => [((x - w.a.x) * (w.b.x - w.a.x)) / w.length, y - f.b.base];
  const [m0, seed] = trimMeta(f.style.seed);
  const meta: Uv = [m0, seed + WORN_MARK * MURAL_MARK];
  const uv = (x: number, y: number): Uv => [(x - MURAL_PICTURE.x) / MURAL_PICTURE.wide, MURAL_HIGH + (y - MURAL_PICTURE.y) / MURAL_PICTURE.high];
  // One face: the picture is cut out where the windows and their frames are.
  const [x0, x1, y0, y1] = [0, 1, 2, 3].map((k) => MURAL_PATCHES.reduce((m, p) => (k % 2 ? Math.max : Math.min)(m, p[k]!), k % 2 ? -Infinity : Infinity)) as [number, number, number, number];
  const [[p0, q0], [p1, q1]] = [at([x0, y0]), at([x1, y1])];
  fr.face([[p0, q0, 0.013], [p1, q0, 0.013], [p1, q1, 0.013], [p0, q1, 0.013]], [0, 0, 1], [1, 1, 1, 1], { meta, uv: [uv(x0, y0), uv(x1, y0), uv(x1, y1), uv(x0, y1)] });
  for (const [a, b, c, d] of MURAL_PATCHES) {
    const [[u0, v0], [u1, v1]] = [at([a, c]), at([b, d])];
    fr.keep("mural", u0, u1, v0, v1, 0, 0.013);
  }
  // The phone has its light in the picture (`MURAL_LOW_FILE`), and no lamp's arm.
  if (lite) return;
  /** A flat line of light through the points, mitred; `wide` by its share of the length. */
  const line = (points: readonly P[], wide: (t: number, i: number) => number, color: Rgba, closed = false): void => {
    const p = points.map(at);
    const n = p.length;
    const side = p.map((q, i): P => {
      const [a, b] = [p[closed ? (i + n - 1) % n : Math.max(i - 1, 0)]!, p[closed ? (i + 1) % n : Math.min(i + 1, n - 1)]!];
      const unit = (d: P): P => { const l = Math.hypot(d[0], d[1]) || 1; return [d[0] / l, d[1] / l]; };
      const [s, t] = [unit([q[0] - a[0], q[1] - a[1]]), unit([b[0] - q[0], b[1] - q[1]])];
      const m = unit([-(s[1] + t[1]), s[0] + t[0]]);
      const d = !closed && i === n - 1 ? s : t;
      const k = (wide(i / (n - 1), i) / 2) * Math.min(1.6, 1 / Math.max(m[1] * d[0] - m[0] * d[1], 0.4));
      return [m[0] * k, m[1] * k];
    });
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const j = (i + 1) % n;
      const [a, b, c, d] = [p[i]!, p[j]!, side[i]!, side[j]!];
      fr.face([[a[0] - c[0], a[1] - c[1], LINE.out], [b[0] - d[0], b[1] - d[1], LINE.out], [b[0] + d[0], b[1] + d[1], LINE.out], [a[0] + c[0], a[1] + c[1], LINE.out]], [0, 0, 1], color);
      const [u, y, w] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(c[0], c[1]) + Math.hypot(d[0], d[1])];
      fr.keep("mural-line", Math.min(a[0], b[0]) - w / 2, Math.max(a[0], b[0]) + w / 2, Math.min(a[1], b[1]) - w / 2, Math.max(a[1], b[1]) + w / 2, 0, LINE.out);
      // Its light is as much as it covers, and no more: a square of the same size in its middle.
      const half = Math.sqrt(w * Math.hypot(b[0] - a[0], b[1] - a[1])) / 2;
      fr.keep("mural-line", u - half, u + half, y - half, y + half, 0, LINE.out, true);
    }
  };
  const arc = (c: P, r: number, from: number, to: number, n: number): P[] => Array.from({ length: n + 1 }, (_, i) => { const a = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; });
  // The arm's outline, but where a window with its frame cuts the picture, and by the needle, which it would blur.
  const seen = ([x, y]: P): boolean => !(x < 323.5 && y > 7.8 && y < 8.4) && MURAL_PATCHES.some(([x0, x1, y0, y1]) => x > x0 - 0.02 && x < x1 + 0.02 && y > y0 + 0.02 && y < y1 - 0.02);
  const first = MURAL_ARM.findIndex((q) => !seen(q));
  const round = [...MURAL_ARM.slice(first + 1), ...MURAL_ARM.slice(0, first + 1)];
  for (let i = 0, run: P[] = []; i < round.length; i++) {
    if (seen(round[i]!)) { run.push(round[i]!); continue; }
    if (run.length > 1) { const own = run; line(own, (_, k) => (own[k]![0] < LINE.by[0] && own[k]![1] < LINE.by[1] ? LINE.hand : LINE.arm), LIGHT.arm); }
    run = [];
  }
  line(MURAL_HAIR, () => LINE.hair, LIGHT.hair);
  line(arc([LENS.x, LENS.y], (LENS.r[0] + LENS.r[1]) / 2, 0, 330, 11), () => LENS.r[1] - LENS.r[0], LIGHT.lens, true);
  // The needle through the grip, its point by the crack's head; the thread from its eye to the crack and over it, stitch by stitch.
  const heart: P = [MURAL_GRIP[0] + 0.344, MURAL_GRIP[1] - 0.32];
  const needle = arc(heart, 0.47, 112, 246, 8);
  line(needle, (t) => 0.052 * Math.min(1, 1.2 - t), LIGHT.needle);
  const head = MURAL_CRACK[0]!;
  line([needle[0]!, [heart[0] + 0.1, heart[1] + 0.26], [heart[0] + 0.12, heart[1] - 0.1], [heart[0] + 0.02, heart[1] - 0.4], [head[0] + 0.04, head[1]]], () => LINE.thread, LIGHT.thread);
  for (let i = 0; i < MURAL_CRACK.length - 1; i++) for (const t of [0.25, 0.75]) {
    const [a, b] = [MURAL_CRACK[i]!, MURAL_CRACK[i + 1]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [x, y, nx, ny] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, -(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    line([[x - nx * 0.09, y - ny * 0.09 - 0.02], [x + nx * 0.09, y + ny * 0.09 + 0.02]], () => LINE.thread, LIGHT.thread);
  }
  const [u, y] = at([324.02, 11.5]);
  fr.box("flood", u - 0.07, u + 0.07, y - 0.05, y + 0.09, 0.03, colors.metal);
  fr.box("flood", u - 0.02, u + 0.02, y + 0.02, y + 0.06, 0.8, colors.metal, { faces: "lrtb" });
  fr.box("flood", u - 0.14, u + 0.14, y - 0.02, y + 0.1, 0.94, colors.dark, { from: 0.74 });
  fr.face([[u - 0.1, y - 0.025, 0.78], [u + 0.1, y - 0.025, 0.78], [u + 0.1, y - 0.025, 0.9], [u - 0.1, y - 0.025, 0.9]], [0, -1, 0], LIGHT.lamp);
};
