/** The bare brick of the walls with a front of 2077 (ADR-0143 P3a-3), where they have lost their plaster: its numbers are `WALL_WEAR.brick`. */

export interface BrickLook {
  readonly tile: readonly number[];
  readonly gap: number;
  readonly thin: number;
  readonly far: readonly number[];
  readonly gone: readonly number[];
  readonly dim: string;
  readonly pale: string;
  readonly joint: string;
}

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const two = (p: readonly number[]): string => p.map(f).join(", ");

/** `screen`: a colour of the screen as GLSL. */
export const wallBrickGlsl = (b: BrickLook, screen: (hex: string) => string): string => /* glsl */ `/** Bricks of a tile in a running bond: x a joint, y the brick's own turn. A joint is no thinner than a pixel. */
vec2 wearBond(vec2 q, vec2 tile, float px) {
  vec2 p = q / tile;
  p.x += 0.5 * mod(floor(p.y), 2.0);
  vec2 e = min(fract(p), 1.0 - fract(p)) * tile;
  float wide = max(${f(b.gap)}, ${f(b.thin)} * px);
  return vec2(1.0 - smoothstep(wide - 0.5 * px, wide + 0.5 * px, min(e.x, e.y)), hash(floor(p) + 3.0));
}

/** The bare brick; where its joints are too fine to draw every second one is left, and then none. */
vec3 wearBricks(vec2 q, vec2 px) {
  vec2 tile = vec2(${two(b.tile)});
  float many = max(px.y / tile.y, px.x / tile.x);
  float fine = max(px.x, px.y);
  vec2 far = mix(wearBond(q, 2.0 * tile, fine), vec2(0.0, 0.5), smoothstep(${two(b.gone)}, 0.5 * many));
  vec2 b = mix(wearBond(q, tile, fine), far, smoothstep(${two(b.far)}, many));
  wearSeam = b.x;
  return mix(mix(${screen(b.dim)}, ${screen(b.pale)}, b.y), ${screen(b.joint)}, b.x);
}

`;
