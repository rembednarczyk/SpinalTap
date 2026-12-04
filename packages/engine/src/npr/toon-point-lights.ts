import type { ShaderMaterial } from "../babylon";
import type { PointLightDef } from "./lighting";
import { hex } from "./toon-material-factory";
import { MAX_POINT_LIGHTS } from "./toon-shader";

/**
 * A light counts for the slots out to this many of its ranges and LIGHT_VIEW more from the focus (the
 * point ahead of the camera, `lightFocusOf`): past its own range it lights nothing there, but the view
 * round the focus still shows what it lights. Its share falls to nothing at this reach, as a light's
 * "Max Draw Distance" in Unreal and "Fade Distance" in Unity HDRP, scaled by its range.
 */
export const LIGHT_REACH = 2;
/** What the view shows round the focus, added to a light's reach (m). */
export const LIGHT_VIEW = 15;
/** How far from the focus a light counts at all (m). */
export const lightReach = (l: { readonly range: number }): number => LIGHT_REACH * l.range + LIGHT_VIEW;
/** A light whose amplitude (the root of its importance) passes the edge's by this share of it is whole. */
const EDGE_BAND = 0.35;
/** The band is at least what the amplitude changes over this distance (m), so it never turns steep at the reach's end. */
const BAND_FLOOR = 4;

const smooth = (t: number): number => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

/**
 * What a light gives the view round the focus, `d` from it: its intensity times the toon shader's
 * fall-off stretched to its reach (`lightReach`). The slots go to the most important: Unity's
 * built-in forward renderer ranks the lights of an object by such an importance (brightness over
 * distance), not by nearness alone, so a bright lamp of long range comes before a faint sign
 * beside the eye.
 */
export const lightImportance = (l: PointLightDef, d: number): number => {
  const r = Math.max(0, 1 - d / lightReach(l));
  return l.intensity * r * r;
};

/**
 * How much of a light in a slot the shader takes, 0..1, `edge` the importance of the first light left
 * without a slot (0 when all have one). Measured in amplitude (the root of the importance, linear in
 * the distance): 0 at the edge's, whole once past it by EDGE_BAND of it, the band in proportion to the
 * importance rather than a fixed distance, so a light much more important than the edge (the lamp by
 * the player) is whole and only those near the edge fade; the eighth light and the ninth trade places
 * in the dark. The band is never narrower than BAND_FLOOR metres of the light's fall-off, which also
 * fades a light without an edge over the last metres of its reach.
 */
export const slotWeight = (l: PointLightDef, d: number, edge: number): number => {
  const a = Math.sqrt(lightImportance(l, d));
  const e = Math.sqrt(edge);
  const floor = (Math.sqrt(l.intensity) * BAND_FLOOR) / lightReach(l);
  return smooth((a - e) / Math.max(e * EDGE_BAND, floor));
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
 * fit: a light with a priority first, then the most important at the focus (`lightImportance`, the
 * point ahead of the camera), the registration order between equals. Each light in a slot is
 * weighed by `slotWeight`, so it fades out towards the first light left without a slot and towards
 * the end of its reach instead of snapping off and on (the k most important with a fade at the edge
 * of the choice; a light with a priority, and every light while there is no focus, is whole). The mutators say whether the slots or their weights changed, so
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
    // `w`: the light's importance at the focus; without a focus, none (the registration order).
    const all: { key: string; light: PointLightDef; d: number; w: number; p: number; i: number }[] = [];
    for (const [key, light] of this.lights) {
      if (this.scope !== null && !key.startsWith(this.scope)) continue;
      const d = f === null ? 0 : Math.hypot(light.position.x - f.x, light.position.z - f.z);
      all.push({ key, light, d, w: f === null ? 0 : lightImportance(light, d), p: light.priority ?? 0, i: all.length });
    }
    // A light with a priority goes first, then the most important (stable: equals keep their registration order).
    all.sort((a, b) => b.p - a.p || b.w - a.w || a.i - b.i);
    const left = all[MAX_POINT_LIGHTS];
    const edge = left && left.p === 0 ? left.w : 0;
    const next = all.slice(0, MAX_POINT_LIGHTS).map((c) => ({ key: c.key, light: c.light, weight: f === null || c.p > 0 ? 1 : slotWeight(c.light, c.d, edge) }));
    const prev = this.active;
    if (next.length === prev.length && next.every((s, i) => s.light === prev[i]!.light && !moved(s.weight, prev[i]!.weight))) return false;
    this.active = next;
    this.uniforms = null;
    return true;
  }
}
