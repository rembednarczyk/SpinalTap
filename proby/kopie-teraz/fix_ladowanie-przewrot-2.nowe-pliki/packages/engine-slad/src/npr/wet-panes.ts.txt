import type { ShaderMaterial } from "../babylon";

/**
 * The lit panes a phone's wet street mirrors (ADR-0143 P1c): without the depth of the picture the ground itself works out where
 * its mirrored ray meets the wall across the street, and what shines there. The nearest to the eye come as uniforms, as the
 * lamps' streaks do (`lamp-streaks.ts`); `renderer/mapcity/wet-pane-feed.ts` picks them.
 */

/** A lit pane on a wall: the middle of it on the ground plan, its foot and top (world y), half its width, the way its wall looks, its colour in linear light. */
export interface WetPane {
  readonly x: number;
  readonly z: number;
  readonly y: number;
  readonly top: number;
  readonly half: number;
  readonly nx: number;
  readonly nz: number;
  readonly color: readonly [number, number, number];
  readonly seed: number;
  /** How many times its light mere wet stone gives of it where one looks down on it (`DOWN`), over standing water (1). */
  readonly stone?: number;
}

/** Panes a ground pixel mirrors at most. */
export const MAX_WET_PANES = 16;
export const WET_PANE_UNIFORMS = ["paneAt", "paneUp", "paneColor", "paneCount"];

/** How soft a pane's edge is, across and up (m), and by how much more for a metre of the ray's way. */
const SOFT = { across: [0.3, 0.035], up: [0.45, 0.09] } as const;

/** From how straight down a look (the sine of it) a pane's own strength on mere wet stone sets in, and from where it has all of it: at a grazing look the stone mirrors well as it is. */
const DOWN = [0.1, 0.3] as const;

/** Of a pane's light so much is left at the top of it, the end of its reflection farthest off the wall. */
const TOP = 0.3;

/** Needs `paneCount` over 0; `wetPanes(p, r, water)`: the light of the panes along the mirrored ray, linear; `water` 0 wet stone .. 1 standing water. */
export const WET_PANES_GLSL = /* glsl */ `
uniform vec4 paneAt[${MAX_WET_PANES}];
uniform vec4 paneUp[${MAX_WET_PANES}];
uniform vec4 paneColor[${MAX_WET_PANES}];
uniform float paneCount;
vec3 wetPanes(vec3 p, vec3 r, float water) {
  vec3 sum = vec3(0.0);
  float stone = (1.0 - water) * smoothstep(${DOWN[0]}, ${DOWN[1]}, r.y);
  for (int i = 0; i < ${MAX_WET_PANES}; i++) {
    if (float(i) >= paneCount) break;
    vec4 at = paneAt[i];
    float to = -dot(r.xz, at.zw);
    float off = dot(p.xz - at.xy, at.zw);
    if (to < 0.02 || off < 0.0) continue;
    float t = off / to;
    if (p.y + r.y * t > paneUp[i].y + 3.0) continue;
    vec2 q = p.xz + r.xz * t - at.xy;
    float across = abs(q.y * at.z - q.x * at.w);
    float y = p.y + r.y * t;
    vec4 up = paneUp[i];
    float sx = ${SOFT.across[0]} + ${SOFT.across[1]} * t;
    float sy = ${SOFT.up[0]} + ${SOFT.up[1]} * t;
    float on = (1.0 - smoothstep(up.z - sx, up.z + sx, across)) * smoothstep(up.x - sy, up.x + sy, y) * (1.0 - smoothstep(up.y - sy, up.y + sy, y));
    sum += paneColor[i].rgb * mix(1.0, paneColor[i].a, stone) * on * mix(1.0, ${TOP.toFixed(2)}, clamp((y - up.x) / (up.y - up.x), 0.0, 1.0)) * (1.0 - 0.6 * (1.0 - smoothstep(0.02, 0.1 + 0.02 * t, across)));
  }
  return sum;
}
`;

/** Pushes the panes picked now, each with its weight 0..1, into the ground's material. */
export const applyWetPanes = (m: ShaderMaterial, picked: readonly { readonly pane: WetPane; readonly weight: number }[]): void => {
  const fill = (of: (p: { readonly pane: WetPane; readonly weight: number }) => readonly number[]): number[] => {
    const a = picked.flatMap(of);
    return [...a, ...new Array<number>(MAX_WET_PANES * 4 - a.length).fill(0)];
  };
  m.setArray4("paneAt", fill(({ pane: p }) => [p.x, p.z, p.nx, p.nz]));
  m.setArray4("paneUp", fill(({ pane: p }) => [p.y, p.top, p.half, p.seed]));
  m.setArray4("paneColor", fill(({ pane: p, weight }) => [...p.color.map((c) => c * weight), p.stone ?? 1]));
  m.setFloat("paneCount", picked.length);
};
