import type { ShaderMaterial } from "../babylon";
import type { PointLightDef } from "./lighting";
import { hex } from "./toon-material-factory";
import { MAX_POINT_LIGHTS } from "./toon-shader";

/**
 * Past this from the focus (the camera) a light gives nothing, whatever slots are free (m): Unreal's
 * "Max Draw Distance" of a light, Unity HDRP's "Fade Distance". A part that registers its lights from
 * farther than this lets them come in dark and brighten as the eye nears; one nearer makes them pop.
 */
export const LIGHT_FAR = 90;
/** The fade before the edge is this wide at most (m): Unreal's "Max Distance Fade Range". */
export const LIGHT_FADE = 15;

/**
 * How much of a light in a slot the shader takes, 0..1, at `d` from the focus, `edge` the distance of
 * the first light left without a slot (or LIGHT_FAR): a smoothstep down to 0 at the edge over a band
 * of at most LIGHT_FADE and at most half the edge, so in a dense festoon the nearest are whole. When
 * the eighth light and the ninth trade places, both are at the edge and give nothing: no jump.
 */
export const slotWeight = (d: number, edge: number): number => {
  const band = Math.min(LIGHT_FADE, edge / 2);
  if (band <= 0) return 0;
  const t = Math.max(0, Math.min(1, (edge - d) / band));
  return t * t * (3 - 2 * t);
};

/** A weight changes by more than this before the slots are pushed again (a fraction of the light). */
const WEIGHT_STEP = 0.01;

/** The clip of a light without one: farther than any light's range. */
const NO_CLIP = 1e9;

/**
 * How much of a light the toon shader lets fall on a point, before the surface's facing: its
 * attenuation, 0 outside its range or its clip rectangle (the shader's loop, for tests).
 */
export const pointLightAt = (l: PointLightDef, p: { x: number; y: number; z: number }): number => {
  const c = l.clip;
  if (c && (p.x < c.minX || p.x > c.maxX || p.z < c.minZ || p.z > c.maxZ)) return 0;
  if (c && (p.y < (c.minY ?? -NO_CLIP) || p.y > (c.maxY ?? NO_CLIP))) return 0;
  const att = Math.max(0, Math.min(1, 1 - Math.hypot(p.x - l.position.x, p.y - l.position.y, p.z - l.position.z) / l.range));
  return att * att;
};

type V3 = { readonly x: number; readonly y: number; readonly z: number };

/**
 * What a light puts on a surface at `p` facing `n` seen from `eye`, as the toon shader's loop
 * reckons it before its bands (for tests): the diffuse term `band` takes and the specular one
 * its highlight's smoothstep takes. No highlight on a face turned from the light (G-490).
 */
export const pointLightOn = (l: PointLightDef, p: V3, n: V3, eye: V3): { readonly diffuse: number; readonly specular: number } => {
  const att = pointLightAt(l, p);
  const unit = (x: number, y: number, z: number): V3 => {
    const d = Math.max(Math.hypot(x, y, z), 1e-4);
    return { x: x / d, y: y / d, z: z / d };
  };
  const dot = (a: V3, b: V3): number => a.x * b.x + a.y * b.y + a.z * b.z;
  const to = unit(l.position.x - p.x, l.position.y - p.y, l.position.z - p.z);
  const v = unit(eye.x - p.x, eye.y - p.y, eye.z - p.z);
  const ndl = Math.max(dot(n, to), 0);
  const h = unit(to.x + v.x, to.y + v.y, to.z + v.z);
  return { diffuse: ndl * att * 1.8, specular: ndl > 0 ? Math.max(dot(n, h), 0) ** 18 * att : 0 };
};

/** A light bound to a slot: its key, its definition and how much of it the shader takes. */
export interface SlotLight {
  readonly key: string;
  readonly light: PointLightDef;
  readonly weight: number;
}

/** The uniform arrays of the slots, built once a push for every material. */
interface SlotUniforms {
  readonly pos: number[];
  readonly col: number[];
  readonly clip: number[];
  readonly clipY: number[];
  readonly count: number;
}

/** Whether a weight moved enough since it was pushed: by a step, or onto its ends. */
const moved = (w: number, was: number): boolean => Math.abs(w - was) > WEIGHT_STEP || (w !== was && (w === 0 || w === 1));

/**
 * Point lights registered by key and the ones bound to the shader's slots. Only MAX_POINT_LIGHTS
 * fit: a light with a priority first, then the nearest the focus (the camera), the registration
 * order between equals. Each light in a slot is weighed by `slotWeight`, so it fades out towards
 * the first light left without a slot and towards LIGHT_FAR instead of snapping off and on (the k
 * nearest with a fade at the edge of the choice; a light with a priority, and every light while
 * there is no focus, is whole). The mutators say whether the slots or their weights changed, so
 * the owner pushes them only then.
 */
export class ToonPointLights {
  private readonly lights = new Map<string, PointLightDef>();
  /** Lights bound to the shader's point slots, in slot order. */
  private active: SlotLight[] = [];
  private uniforms: SlotUniforms | null = null;
  private focus: { x: number; z: number } | null = null;
  /** Only lights whose key begins with it take a slot (an interior's own lamps); null: every light. */
  private scope: string | null = null;

  add(key: string, light: PointLightDef): boolean {
    this.lights.set(key, light);
    return this.select();
  }

  remove(key: string): boolean {
    if (!this.lights.delete(key)) return false;
    return this.select();
  }

  setFocus(x: number, z: number): boolean {
    this.focus = { x, z };
    return this.select();
  }

  /**
   * Inside a closed interior (W-3's hall, ADR-0082 §4) only its own lamps light it: the street's
   * would shine through its walls (the shader's lights have no occlusion, G-263). Null lifts it.
   */
  setScope(prefix: string | null): boolean {
    if (prefix === this.scope) return false;
    this.scope = prefix;
    return this.select();
  }

  /** The light registered under a key (tests, debug). */
  get(key: string): PointLightDef | undefined {
    return this.lights.get(key);
  }

  /** Lights currently bound to shader slots. */
  get count(): number {
    return this.active.length;
  }

  /** The lights in the slots with their weights, in slot order (tests, debug). */
  get slots(): readonly SlotLight[] {
    return this.active;
  }

  /** Writes the slots into a material; unused slots get a dark light far below. */
  apply(m: ShaderMaterial): void {
    this.uniforms ??= this.build();
    const u = this.uniforms;
    m.setArray4("pointPos", u.pos);
    m.setArray4("pointColor", u.col);
    m.setArray4("pointClip", u.clip);
    m.setArray2("pointClipY", u.clipY);
    m.setFloat("pointCount", u.count);
  }

  private build(): SlotUniforms {
    const pos: number[] = [];
    const col: number[] = [];
    const clip: number[] = [];
    const clipY: number[] = [];
    for (const { light: l, weight } of this.active) {
      const c = hex(l.color);
      const r = l.clip;
      pos.push(l.position.x, l.position.y, l.position.z, l.range);
      col.push(c.r, c.g, c.b, l.intensity * weight);
      if (r) clip.push(r.minX, r.minZ, r.maxX, r.maxZ);
      else clip.push(-NO_CLIP, -NO_CLIP, NO_CLIP, NO_CLIP);
      clipY.push(r?.minY ?? -NO_CLIP, r?.maxY ?? NO_CLIP);
    }
    // Uniform arrays must be fully sized.
    while (pos.length < MAX_POINT_LIGHTS * 4) {
      pos.push(0, -1000, 0, 1);
      col.push(0, 0, 0, 0);
      clip.push(-NO_CLIP, -NO_CLIP, NO_CLIP, NO_CLIP);
      clipY.push(-NO_CLIP, NO_CLIP);
    }
    return { pos, col, clip, clipY, count: this.active.length };
  }

  private select(): boolean {
    const f = this.focus;
    const all: { key: string; light: PointLightDef; d: number; p: number; i: number }[] = [];
    for (const [key, light] of this.lights) {
      if (this.scope !== null && !key.startsWith(this.scope)) continue;
      const d = f === null ? 0 : Math.hypot(light.position.x - f.x, light.position.z - f.z);
      all.push({ key, light, d, p: light.priority ?? 0, i: all.length });
    }
    // A light with a priority goes first, then the nearest (stable: equals keep their registration order).
    all.sort((a, b) => b.p - a.p || a.d - b.d || a.i - b.i);
    const edge = Math.min(all[MAX_POINT_LIGHTS]?.d ?? LIGHT_FAR, LIGHT_FAR);
    const next = all.slice(0, MAX_POINT_LIGHTS).map((c) => ({ key: c.key, light: c.light, weight: f === null || c.p > 0 ? 1 : slotWeight(c.d, edge) }));
    const prev = this.active;
    if (next.length === prev.length && next.every((s, i) => s.light === prev[i]!.light && !moved(s.weight, prev[i]!.weight))) return false;
    this.active = next;
    this.uniforms = null;
    return true;
  }
}
