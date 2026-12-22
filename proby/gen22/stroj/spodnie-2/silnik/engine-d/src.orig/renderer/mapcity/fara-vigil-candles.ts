import { VIGIL_CANDLES } from "@seki/sim";
import type { MeshSink, Vec } from "../mesh-sink";
import type { Box2 } from "./polygon";
import { MAP_SIGN_KIND, signTint } from "./sign-plan";
import { type Uv, quadUv } from "./sink-ops";

/*
 * The vigil's candles before the fara's chancel arch once the hologram is kept (ADR-0108, "Wierni hologramu"): grave
 * lanterns (znicze) where the simulation's content puts them (`VIGIL_CANDLES`), each a jar of coloured glass lit from
 * inside, as they stand on Polish graves and at memorials: an octagonal prism 9 cm across and 12 to 20 cm high, its
 * faces glowing brightest at the flame's height (the sign shader's `tube`), and the flame's light through its lid. In
 * the map city's signs' mesh of the cell holding them, so no draw call and no mesh more. Red glass most, amber and clear
 * ones among them, the heights and colours fixed by each candle's place in the row (no randomness).
 * Pattern: the memorial candle field (a bank of lanterns at a vigil); the glow, the city's neon tubes'.
 */

/** A jar's radius (m) and its height's range; how many sides its prism has. */
const JAR = { radius: 0.045, low: 0.12, high: 0.2, sides: 8 } as const;
/** The jars' glass: red most, then amber, then clear (as a vigil's candles bought at the cemetery's stalls). */
const GLASS = ["#ff2f1f", "#ff2f1f", "#ff2f1f", "#ffa23a", "#ff2f1f", "#fff0cf"] as const;
const GLASS_BRIGHTNESS = 0.55;
/** The flame's light through the lid: small and warm white, over the glass's. */
const FLAME = { tint: "#ffe2a8", brightness: 1.2, half: 0.018, high: 0.035 } as const;

/** Across a face (x) and up it (y): the tube's glow is brightest at its middle height (uv.y 0.5). */
const UV: readonly [Uv, Uv, Uv, Uv] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];

/** A candle's own fixed share in 0..1 from its index (heights and colours vary down the row, the same every run). */
const share = (i: number, k: number): number => {
  const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/** One jar: its prism's sides facing out (a closed prism needs no back faces) and its flame's crossed quads on top. */
const jar = (sink: MeshSink, c: Vec, i: number): void => {
  const h = JAR.low + (JAR.high - JAR.low) * share(i, 1);
  const glass = signTint(GLASS[Math.floor(share(i, 2) * GLASS.length) % GLASS.length]!, GLASS_BRIGHTNESS);
  const seed = share(i, 3);
  const at = (k: number, y: number): Vec => {
    const a = (k / JAR.sides) * Math.PI * 2;
    return { x: c.x + Math.cos(a) * JAR.radius, y: c.y + y, z: c.z + Math.sin(a) * JAR.radius };
  };
  for (let k = 0; k < JAR.sides; k++) {
    const mid = ((k + 0.5) / JAR.sides) * Math.PI * 2;
    const n: Vec = { x: Math.cos(mid), y: 0, z: Math.sin(mid) };
    quadUv(sink, [at(k + 1, 0), at(k, 0), at(k, h), at(k + 1, h)], n, glass, UV, [seed, MAP_SIGN_KIND.tube]);
  }
  const flame = signTint(FLAME.tint, FLAME.brightness);
  const top = c.y + h;
  for (const [dx, dz] of [
    [1, 0],
    [0, 1],
  ] as const) {
    const q = (s: number, y: number): Vec => ({ x: c.x + dx * s * FLAME.half, y: top + y, z: c.z + dz * s * FLAME.half });
    const n: Vec = { x: -dz, y: 0, z: dx };
    quadUv(sink, [q(-1, -0.01), q(1, -0.01), q(1, FLAME.high), q(-1, FLAME.high)], n, flame, UV, [seed, MAP_SIGN_KIND.tube]);
    quadUv(sink, [q(1, -0.01), q(-1, -0.01), q(-1, FLAME.high), q(1, FLAME.high)], { x: -n.x, y: 0, z: -n.z }, flame, UV, [seed, MAP_SIGN_KIND.tube]);
  }
};

/** The vigil's candles standing in the cell (half-open bounds); how many it lit. */
export const planVigilCandles = (sink: MeshSink, bounds: Box2, candles: readonly Vec[] = VIGIL_CANDLES): number => {
  let lit = 0;
  candles.forEach((c, i) => {
    if (c.x < bounds.minX || c.x >= bounds.maxX || c.z < bounds.minZ || c.z >= bounds.maxZ) return;
    jar(sink, c, i);
    lit++;
  });
  return lit;
};
