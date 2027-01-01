import type { NeonField } from "./neon-field";

/** The second light on a figure (ADR-0142 C2): the sheet shading has the strongest sign on one side and a light of another hue on the other. */

type Rgb = readonly [number, number, number];

/** A second light at a place: its colour (linear), the way to it over the ground and how strong it is. */
export interface OtherLight {
  readonly color: Rgb;
  readonly x: number;
  readonly z: number;
  readonly s: number;
}

/** How far apart two hues are, of a grey-free colour's three channels, to be two lights and not one; and how clear a colour is to have a hue. */
const UNLIKE = { hue: 0.7, clear: 0.5 } as const;

/** A colour's hue, grey taken out of it and its brightest channel 1; null for one too grey to have a hue. */
const clearHue = (c: Rgb): Rgb | null => {
  const [low, top] = [Math.min(...c), Math.max(...c)];
  return top <= 0 || (top - low) / top < UNLIKE.clear ? null : [(c[0] - low) / (top - low), (c[1] - low) / (top - low), (c[2] - low) / (top - low)];
};

/** The light at a place of the sources whose hue is clear and unlike `than` (linear), the strongest of them telling the colour. */
export const otherLightAt = (field: Pick<NeonField, "around">, x: number, y: number, z: number, than: Rgb): OtherLight => {
  const main = clearHue(than);
  const out = { color: [0, 0, 0] as [number, number, number], x: 0, z: 0, s: 0 };
  field.around(x, y, z, (s, light, dx, dz) => {
    const hue = clearHue(s.color);
    if (!hue || (main && Math.hypot(hue[0] - main[0], hue[1] - main[1], hue[2] - main[2]) < UNLIKE.hue)) return;
    const d = Math.hypot(dx, dz) || 1;
    for (const c of [0, 1, 2] as const) out.color[c] += s.color[c] * light ** 3;
    out.x += (dx / d) * light;
    out.z += (dz / d) * light;
    out.s += light;
  });
  return out;
};
