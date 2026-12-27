import type { ShaderMaterial } from "../babylon";
import type { PointLightDef } from "./lighting";
import { hex } from "./toon-material-factory";
import { MAX_POINT_LIGHTS } from "./toon-shader";

/**
 * A light counts for the slots out to this many of its ranges and LIGHT_VIEW more from the focus (the
 * player the camera follows, `light-focus.ts`): past its own range it lights nothing there, but the view
 * round the focus still shows what it lights. Its share falls to nothing at this reach, as a light's
 * "Max Draw Distance" in Unreal and "Fade Distance" in Unity HDRP, scaled by its range.
 */
export const LIGHT_REACH = 2;
/** What the view shows round the focus, added to a light's reach (m). */
export const LIGHT_VIEW = 15;
/** How far from the focus a light counts at all (m). */
export const lightReach = (l: { readonly range: number }): number => LIGHT_REACH * l.range + LIGHT_VIEW;
/** A light fades out over the last metres of its reach (m). */
const REACH_FADE = 4;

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

/** How much of a light its distance from the focus lets through, 0..1: whole but for the last REACH_FADE metres of its reach. */
export const reachWeight = (l: PointLightDef, d: number): number => smooth((lightReach(l) - d) / REACH_FADE);

/**
 * How fast a slot's weight moves towards its aim, per second of the renderer's clock: a light
 * leaving its slot goes out in a quarter of a second and the one taking it comes in as long, a
 * cross-fade in time as LOD transitions fade (Unity's LOD Group "Fade Transition Width" and
 * "Animate Cross-fading"), so no light snaps on, however fast the view turns.
 */
export const SLOT_FADE_RATE = 4;
/** A light in a slot keeps it until one outside is this many times more important (hysteresis: no trading back and forth). */
export const SLOT_HOLD = 1.25;
/** The focus moving farther than this in one update is a cut (a respawn, a jump of the view): the slots settle at once (m). */
const SLOT_CUT = 10;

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

/** A slot's light as it fades: a light no longer registered keeps its definition till it is out. */
interface Held extends SlotLight {
  readonly priority: number;
}

/** A registered light as the slots weigh it: its distance from the focus, importance, priority and registration order. */
interface Candidate {
  readonly key: string;
  readonly light: PointLightDef;
  readonly d: number;
  readonly importance: number;
  readonly priority: number;
  readonly order: number;
}

/** The uniform arrays of the slots, built once a push for every material. */
interface SlotUniforms {
  readonly pos: number[];
  readonly col: number[];
  readonly clip: number[];
  readonly clipY: number[];
  readonly count: number;
}

/** A weight changes by more than this before the slots are pushed again (a fraction of the light). */
const WEIGHT_STEP = 0.01;

/** Whether a weight moved enough since it was pushed: by a step, or onto its ends. */
const moved = (w: number, was: number): boolean => Math.abs(w - was) > WEIGHT_STEP || (w !== was && (w === 0 || w === 1));

const approach = (w: number, aim: number, step: number): number => (w < aim ? Math.min(aim, w + step) : Math.max(aim, w - step));

/** A light with a priority first, then the more important (`rank`), equals in their registration order. */
const byRank =
  (rank: (c: Candidate) => number) =>
  (a: Candidate, b: Candidate): number =>
    b.priority - a.priority || rank(b) - rank(a) || a.order - b.order;

/**
 * Point lights registered by key and the ones bound to the shader's slots. Only MAX_POINT_LIGHTS
 * fit: a light with a priority first, then the most important at the focus (`lightImportance`, what
 * the camera follows), the registration order between equals. A light that loses its place
 * in that order fades out of its slot in time (SLOT_FADE_RATE) and keeps it till it is dark; the one
 * that wins the slot comes in from dark the same way, and a light in a slot keeps it till another is
 * SLOT_HOLD times more important. Each is also faded over the end of its reach (`reachWeight`). So
 * the eighth light and the ninth trade places in the dark however near or alike they are and however
 * fast the view turns: the k most important with a cross-fade in time at the edge of the choice. A
 * light with a priority is whole at once; without a focus every light is whole, in registration
 * order; a cut (`setFocus` without a time, a jump of the focus, a new scope) settles the slots at
 * once, so the reference frame does not hang on how long the page took to load (G-030). The mutators
 * say whether the slots or their weights changed, so the owner pushes them only then.
 */
export class ToonPointLights {
  private readonly lights = new Map<string, PointLightDef>();
  /** The slots as they fade. */
  private held: Held[] = [];
  /** The slots as last pushed to the shader, in slot order. */
  private active: SlotLight[] = [];
  private uniforms: SlotUniforms | null = null;
  private focus: { x: number; z: number } | null = null;
  /** Only lights whose key begins with it take a slot (an interior's own lamps); null: every light. */
  private scope: string | null = null;

  add(key: string, light: PointLightDef): boolean {
    this.lights.set(key, light);
    return this.update(0);
  }

  remove(key: string): boolean {
    if (!this.lights.delete(key)) return false;
    return this.update(0);
  }

  /**
   * Moves the focus; `dt` the seconds of the renderer's clock since the last move, by which the slots
   * fade. Null (the reference frame, a frozen world) or a jump of the focus settles them at once.
   */
  setFocus(x: number, z: number, dt: number | null = null): boolean {
    const f = this.focus;
    const cut = f === null || Math.hypot(x - f.x, z - f.z) > SLOT_CUT;
    this.focus = { x, z };
    return this.update(cut ? null : dt);
  }

  /**
   * Inside a closed interior (W-3's hall, ADR-0082 §4) only its own lamps light it: the street's
   * would shine through its walls (the shader's lights have no occlusion, G-263). Null lifts it.
   * Entering or leaving is a cut: the slots settle at once.
   */
  setScope(prefix: string | null): boolean {
    if (prefix === this.scope) return false;
    this.scope = prefix;
    return this.update(null);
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

  private candidates(): Candidate[] {
    const f = this.focus;
    const all: Candidate[] = [];
    for (const [key, light] of this.lights) {
      if (this.scope !== null && !key.startsWith(this.scope)) continue;
      const d = f === null ? 0 : Math.hypot(light.position.x - f.x, light.position.z - f.z);
      all.push({ key, light, d, importance: f === null ? 0 : lightImportance(light, d), priority: light.priority ?? 0, order: all.length });
    }
    return all;
  }

  /** What a light in a slot aims at: whole with a priority or without a focus, else faded over the end of its reach. */
  private aim(c: Candidate): number {
    return this.focus === null || c.priority > 0 ? 1 : reachWeight(c.light, c.d);
  }

  private update(dt: number | null): boolean {
    const all = this.candidates();
    if (this.focus === null || dt === null) this.settle(all);
    else this.fade(all, dt);
    return this.publish();
  }

  /** The slots as they stand once every fade is over: the most important, each at its aim. */
  private settle(all: Candidate[]): void {
    const lit = this.focus === null ? all : all.filter((c) => c.priority > 0 || c.importance > 0);
    lit.sort(byRank((c) => c.importance));
    this.held = lit.slice(0, MAX_POINT_LIGHTS).map((c) => ({ key: c.key, light: c.light, weight: this.aim(c), priority: c.priority }));
  }

  /** One step of the cross-fade: the lights that lost their place go out, those that won it come into the slots freed. */
  private fade(all: Candidate[], dt: number): void {
    const step = SLOT_FADE_RATE * Math.max(0, dt);
    const holding = new Set(this.held.map((h) => h.key));
    const order = all.filter((c) => c.priority > 0 || c.importance > 0).sort(byRank((c) => c.importance * (holding.has(c.key) ? SLOT_HOLD : 1)));
    const wanted = new Map(order.slice(0, MAX_POINT_LIGHTS).map((c) => [c.key, c]));
    const next: Held[] = [];
    for (const h of this.held) {
      const c = wanted.get(h.key);
      const aim = c ? this.aim(c) : 0;
      const weight = c && c.priority > 0 ? 1 : approach(h.weight, aim, step);
      if (weight > 0 || aim > 0) next.push({ key: h.key, light: c?.light ?? this.lights.get(h.key) ?? h.light, weight, priority: c?.priority ?? 0 });
    }
    for (const c of wanted.values()) {
      if (next.some((h) => h.key === c.key)) continue;
      if (next.length >= MAX_POINT_LIGHTS) {
        // A light with a priority (the drone's searchlight) takes the faintest slot at once.
        const faintest = next.reduce((k, h, i) => (h.priority === 0 && (k < 0 || h.weight < next[k]!.weight) ? i : k), -1);
        if (c.priority === 0 || faintest < 0) continue;
        next.splice(faintest, 1);
      }
      next.push({ key: c.key, light: c.light, weight: c.priority > 0 ? 1 : Math.min(step, this.aim(c)), priority: c.priority });
    }
    // Those with a priority in the first slots, the rest in the order they came.
    this.held = next.sort((a, b) => b.priority - a.priority);
  }

  /** Takes the slots for the shader when a light or a weight moved enough since the last push. */
  private publish(): boolean {
    const next: SlotLight[] = this.held.map((h) => ({ key: h.key, light: h.light, weight: h.weight }));
    const prev = this.active;
    if (next.length === prev.length && next.every((s, i) => s.light === prev[i]!.light && !moved(s.weight, prev[i]!.weight))) return false;
    this.active = next;
    this.uniforms = null;
    return true;
  }
}
