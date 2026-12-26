import { type MeshSink, type Rgba, type Vec, hexColor } from "../mesh-sink";
import { trimMeta } from "./facade-frame";
import { LANTERN } from "./lantern-lines";
import { LANTERN_SEED, MAP_SIGN_KIND } from "./sign-plan";
import { type Uv, quadUv } from "./sink-ops";

/**
 * A street lantern of the full look (ADR-0143 P3b-3): a dark body with a cap and a hanger in the near mesh, and its glass
 * in the additive sign mesh, a hair in front of the body's faces. The sign shader lights it (`lantern-shader.ts`): a pale
 * heart, darker towards its top and foot, a frame round every pane where the body shows. On a phone the glass alone, one
 * quad the shader turns to the eye.
 */

/** Its cap: how far past the body it reaches, its thickness; its hanger's thickness (m). */
const CAP = { over: 1.13, thick: 0.03 } as const;
const HANGER = 0.016;
/** The body's paint: its colour, so dark. By night the street's low light takes the rest off it. */
const FRAME = 0.35;
/** How strong its glass burns (the sign mesh's brightness). */
export const LANTERN_GLOW = 1;
const CORNERS: readonly [Uv, Uv, Uv, Uv] = [[0, 0], [1, 0], [1, 1], [0, 1]];
const IRON: Rgba = hexColor("#15161b");

/** How a lantern has turned on its hanger: up to 46 degrees, by where it hangs. */
const turned = (at: Vec): number => {
  const h = Math.sin(at.x * 12.9898 + at.z * 78.233) * 43758.5453;
  return (h - Math.floor(h)) * 0.8;
};

/** Its four sides and its foot: corners from the lower one its run begins at, and the way it faces. */
const panes = (at: Vec, yaw: number): { readonly corners: [Vec, Vec, Vec, Vec]; readonly n: Vec }[] => {
  const [w, h] = [LANTERN.wide / 2, LANTERN.high / 2];
  const side = (turn: number) => {
    const n = { x: Math.cos(yaw + turn), y: 0, z: Math.sin(yaw + turn) };
    const p = (u: number, v: number): Vec => ({ x: at.x + (n.x - n.z * u) * w, y: at.y + v * h, z: at.z + (n.z + n.x * u) * w });
    return { corners: [p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)] as [Vec, Vec, Vec, Vec], n };
  };
  const sides = [0, 1, 2, 3].map((k) => side((k * Math.PI) / 2));
  const foot = [0, 1, 2, 3].map((k) => sides[k]!.corners[0]) as [Vec, Vec, Vec, Vec];
  return [...sides, { corners: foot, n: { x: 0, y: -1, z: 0 } }];
};

/** The dark part of a lantern whose middle hangs at `at`, `hang` under its cable, into the near mesh. */
export const lanternBody = (sink: MeshSink, at: Vec, hex: string, hang: number = LANTERN.hang): void => {
  const [r, g, b] = hexColor(hex);
  const yaw = turned(at);
  const color: Rgba = [r * FRAME, g * FRAME, b * FRAME, 1];
  const from = sink.normals.length;
  for (const { corners, n } of panes(at, yaw)) quadUv(sink, corners, n, color, CORNERS, trimMeta(0.5));
  // One normal for all its faces: the painted ink draws a line where they turn, over the glass, and from afar that dark
  // pixel flashes. The frame of the glass tells its corners.
  for (let i = from; i < sink.normals.length; i += 3) [sink.normals[i], sink.normals[i + 1], sink.normals[i + 2]] = [0, -1, 0];
  const top = at.y + LANTERN.high / 2;
  const cap = LANTERN.wide * CAP.over;
  sink.box({ x: at.x, y: top, z: at.z }, cap, CAP.thick, cap, IRON, { rotY: -yaw, bottom: true });
  const line = at.y + hang;
  if (line - top < CAP.thick) return;
  // A thread of a hanger, seen from both ends of the street.
  for (const k of [1, -1]) {
    const p = (u: number, y: number): Vec => ({ x: at.x, y, z: at.z + (u * HANGER) / 2 });
    quadUv(sink, [p(-1, top), p(1, top), p(1, line), p(-1, line)], { x: k, y: 0, z: 0 }, IRON, CORNERS, trimMeta(0.5));
  }
};

/** Its glass into the sign mesh; `lite` (a phone): one quad, drawn out round its middle by the shader. */
export const lanternGlass = (sink: MeshSink, at: Vec, hex: string, lite: boolean): void => {
  const [r, g, b] = hexColor(hex);
  const color: Rgba = [r, g, b, LANTERN_GLOW];
  if (lite) {
    quadUv(sink, [at, at, at, at], { x: 0, y: 0, z: 1 }, color, CORNERS, [LANTERN_SEED.flat, MAP_SIGN_KIND.tube]);
    return;
  }
  for (const { corners, n } of panes(at, turned(at))) quadUv(sink, corners, n, color, CORNERS, [LANTERN_SEED.pane, MAP_SIGN_KIND.tube]);
};
