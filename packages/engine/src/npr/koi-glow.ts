import type { ShaderMaterial } from "../babylon";

/**
 * The light of the hologram of Neon Koi's carp on the walls and the wet street under it (ADR-0143 P4): a source that moves,
 * which the grid of the neons' light (`neon-field.ts`) is too slow to write again for. It is added where that grid is read,
 * in the grid's own terms, so it ends where the neons' light ends and there is no lamp of the scene for it.
 */
export const KOI_GLOW = {
  /** The define of the programs that show it: the looks with the neons and with the carp. */
  define: "KOI_GLOW",
  uniforms: ["koiGlowFrom", "koiGlowTo"],
  /** How far it reaches a wall and the street (m), and how strong it is there: on a wall in the grid's light, on the stone in the picture's. */
  wall: { reach: 15, power: 5 },
  street: { reach: 9.5, power: 0.42 },
  /** Its red and its ice together, linear: the sculpture's coral with some of the ice in it. */
  color: { wall: [1, 0.26, 0.2], street: [1, 0.24, 0.2], ice: [0.25, 0.75, 1] },
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const vec = (c: readonly number[]): string => `vec3(${c.map(f).join(", ")})`;
const G = KOI_GLOW;

export const KOI_GLOW_GLSL = /* glsl */ `
#ifdef KOI_GLOW
/** The fish of light: a place by its nose and its strength, one by its tail. */
uniform vec4 koiGlowFrom;
uniform vec4 koiGlowTo;
/** Its light at a place: far = how near it is to the fish's middle line as a share of the reach. */
vec4 koiGlowBy(vec3 off, vec3 line, float reach, float power, vec3 near) {
  float along = clamp(dot(off, line) / max(dot(line, line), 0.001), 0.0, 1.0);
  float k = max(0.0, 1.0 - length(off - line * along) / reach);
  float l = k * k * power * koiGlowFrom.w;
  // Ice at its head, coral at its tail, as its skin is.
  return vec4(mix(${vec(G.color.ice)}, near, smoothstep(-0.25, 0.35, along)) * l, l);
}
vec4 koiGlowOnWall(vec3 p) {
  if (koiGlowFrom.w <= 0.0) return vec4(0.0);
  return koiGlowBy(p - koiGlowFrom.xyz, koiGlowTo.xyz - koiGlowFrom.xyz, ${f(G.wall.reach)}, ${f(G.wall.power)}, ${vec(G.color.wall)});
}
/** On the street by how far beside the fish it is, not how far under. */
vec4 koiGlowOnStreet(vec2 at) {
  if (koiGlowFrom.w <= 0.0) return vec4(0.0);
  vec2 line = koiGlowTo.xz - koiGlowFrom.xz;
  return koiGlowBy(vec3(at.x - koiGlowFrom.x, 0.0, at.y - koiGlowFrom.z), vec3(line.x, 0.0, line.y), ${f(G.street.reach)}, ${f(G.street.power)}, ${vec(G.color.street)});
}
#endif
`;

type Three = readonly [number, number, number];

/** Where the fish of light is, for the programs that show the neons' light. */
export class KoiGlow {
  private readonly from = { x: 0, y: 0, z: 0, w: 0 };
  private readonly to = { x: 0, y: 0, z: 0, w: 0 };
  private readonly programs = new Set<ShaderMaterial>();

  apply(m: ShaderMaterial): void {
    this.programs.add(m);
    this.write(m);
  }

  set(at: { readonly from: Three; readonly to: Three; readonly power: number } | null): void {
    if (!at && this.from.w === 0) return;
    this.from.w = at?.power ?? 0;
    if (at) {
      [this.from.x, this.from.y, this.from.z] = at.from;
      [this.to.x, this.to.y, this.to.z] = at.to;
    }
    for (const m of this.programs) this.write(m);
  }

  private write(m: ShaderMaterial): void {
    m.setVector4("koiGlowFrom", this.from);
    m.setVector4("koiGlowTo", this.to);
  }
}
