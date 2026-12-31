/** The blocks of the walls with a front of 2077 (ADR-0143 P3a-3): their numbers are `WALL_WEAR.block`. */

export interface BlockLook {
  readonly joint: number;
  readonly wander: number;
  readonly dark: number;
  readonly edge: number;
  readonly light: number;
  readonly shade: number;
  readonly own: number;
  readonly chip: number;
}

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));

export const wallBlockGlsl = (b: BlockLook): string => /* glsl */ `/** The light on an edge that faces \`way\` along the wall: bright to the lamp, dark from it. */
float wearEdge(vec2 way, vec2 lamp) {
  float k = dot(way, lamp);
  return k > 0.0 ? mix(1.0, ${f(b.light)}, k) : mix(1.0, ${f(b.shade)}, -k);
}

/** A block that stands out of its joints: at.y metres over the nearest level joint, at.x right of the nearest upright one, id = which block, rough = a noise, seen = how much of its drawing is left from here, lamp = the way to the light. A thin joint that wanders, corners knocked off, its edges in the light and the shade, and a tone of its own. */
float wearBlock(vec2 at, vec2 id, float rough, float px, float seen, vec2 lamp) {
  float wander = (rough - 0.5) * ${f(2 * b.wander)};
  float s = 0.6 * px;
  vec2 d = abs(at) + wander;
  float joint = 1.0 - smoothstep(${f(b.joint)} - s, ${f(b.joint)} + s, min(d.x, d.y));
  joint = max(joint, 0.6 * step(0.56, rough) * (1.0 - smoothstep(${f(b.chip)} - s, ${f(b.chip)} + s, length(at) + 3.0 * wander)));
  vec2 bevel = 1.0 - smoothstep(vec2(${f(b.joint + b.edge)} - s), vec2(${f(b.joint + b.edge)} + s), d);
  float edge = mix(1.0, wearEdge(vec2(-sign(at.x), 0.0), lamp), bevel.x);
  edge = mix(edge, wearEdge(vec2(0.0, -sign(at.y)), lamp), bevel.y);
  return mix(1.0, mix(edge * (1.0 + ${f(b.own)} * (hash(id + 11.0) - 0.5)), 1.0 - ${f(b.dark)}, joint), seen);
}

`;
