import type { Vec3 } from "@seki/core";
import { SCENE_LAMP_GROUPS, type SceneLamp, type SceneLampGroup } from "@seki/sim";
import { LIGHT_REGISTER_REACH } from "../../npr/light-focus";
import type { ToonMaterials } from "../../npr/toon-material";
import { SLOT_HOLD, lightImportance } from "../../npr/toon-point-lights";

/**
 * How many of the scenes' lights are registered at once, the most important at the eye's focus: more than the toon
 * shader's eight point slots, which go to the most important of all lights (`ToonPointLights`), so the first light left without a slot is
 * among them and the slots fade towards it. A market of 171 festoons registered whole would sort them all each frame.
 */
export const SCENE_LAMP_SLOTS = 12;
/**
 * A scene's light is registered only nearer than this to the eye (m): past the slots' fade the shader gives it nothing, so it
 * comes in dark and brightens as the eye nears, instead of switching on when a group's place comes near.
 */
export const SCENE_LAMP_REACH = LIGHT_REGISTER_REACH;
/** The eye moves this far before the lights are picked again (m): small, so the slots' edge stays among them. */
const REPICK = 0.05;

/**
 * How far a scene's light lies from its group's centre at most (m; the markets' festoons the farthest, tested): a group
 * whose centre lies farther than this and `SCENE_LAMP_REACH` from the eye has no light within reach, so its lights are
 * not read (ADR-0115 B3c3: a scene's lights on the terrain are worked out once the eye comes near, with its tiles).
 */
export const SCENE_LAMP_SPREAD = 80;

/** A group and how far its lamps lie from its centre at most, once its lights were read. */
interface Spread {
  readonly group: SceneLampGroup;
  radius: number | null;
}

/** How far a group's lamps lie from its centre at most: its lights read. */
const radiusOf = (s: Spread): number => (s.radius ??= Math.max(0, ...s.group.lamps.map((l) => Math.hypot(l.at.x - s.group.centre.x, l.at.z - s.group.centre.z))));

/**
 * The scenes' lights on the map (`SCENE_LAMP_GROUPS`, ADR-0102 point 5): while the city is out (not in a closed hall,
 * ADR-0082 §3.8), the `SCENE_LAMP_SLOTS` lights most important at the eye's focus within `SCENE_LAMP_REACH` are
 * registered, the others not; the toon shader gives its few slots to the most important and fades them at the edge, so the stalls round the player
 * are lit and none pops on. The lights' fittings are the scenes' models and their far glow `LampHalos`; this part
 * draws nothing. A part of the map city, as Alchemia's pavilion lamps are of its view (`PavilionLamps`).
 */
export class SceneLamps {
  private readonly lit = new Map<string, SceneLamp>();
  private readonly spreads: readonly Spread[];
  /** The eye (x, z) and the focus (y, w) the lights were last picked for. */
  private picked: { x: number; z: number; y: number; w: number } | null = null;

  constructor(
    private readonly materials: Pick<ToonMaterials, "addLight" | "removeLight">,
    groups: readonly SceneLampGroup[] = SCENE_LAMP_GROUPS,
    /** How far a light lies off its group's centre at most (tests: `Infinity` reads every group's lights, as before B3c3). */
    private readonly spread = SCENE_LAMP_SPREAD,
  ) {
    this.spreads = groups.map((group) => ({ group, radius: null }));
  }

  /**
   * Each frame: of the lights within reach of the eye, the most important at `focus` registered, the point the toon shader
   * centres its slots on (what the camera follows, `light-focus.ts`; the eye without one), so the lights near the edge of
   * its choice are among them (`allowed` false: none).
   */
  update(eye: Vec3, allowed: boolean, focus: readonly [number, number] | null = null): void {
    if (!allowed) {
      this.picked = null;
      this.register([]);
      return;
    }
    const [fx, fz] = focus ?? [eye.x, eye.z];
    if (this.picked && Math.hypot(eye.x - this.picked.x, eye.z - this.picked.z) < REPICK && Math.hypot(fx - this.picked.y, fz - this.picked.w) < REPICK) return;
    this.picked = { x: eye.x, z: eye.z, y: fx, w: fz };
    const near: { l: SceneLamp; w: number }[] = [];
    for (const s of this.spreads) {
      const { group } = s;
      const d = Math.hypot(eye.x - group.centre.x, eye.z - group.centre.z);
      // Past the farthest any group's lights reach first, unread; then by the group's own lights, as before.
      if (d - this.spread >= SCENE_LAMP_REACH || d - radiusOf(s) >= SCENE_LAMP_REACH) continue;
      for (const l of group.lamps) {
        if (Math.hypot(eye.x - l.at.x, eye.z - l.at.z) >= SCENE_LAMP_REACH) continue;
        const w = lightImportance({ ...l, position: l.at }, Math.hypot(fx - l.at.x, fz - l.at.z));
        near.push({ l, w: this.lit.has(l.key) ? w * SLOT_HOLD : w });
      }
    }
    // The shader's order (`ToonPointLights`): the most important at the focus first, a light registered kept till another is SLOT_HOLD times more.
    near.sort((a, b) => b.w - a.w || (a.l.key < b.l.key ? -1 : 1));
    this.register(near.slice(0, SCENE_LAMP_SLOTS).map((x) => x.l));
  }

  private register(nearest: readonly SceneLamp[]): void {
    const keep = new Set(nearest.map((l) => l.key));
    for (const key of [...this.lit.keys()]) {
      if (keep.has(key)) continue;
      this.materials.removeLight(key);
      this.lit.delete(key);
    }
    for (const l of nearest) {
      if (this.lit.has(l.key)) continue;
      this.materials.addLight(l.key, { position: l.at, color: l.color, range: l.range, intensity: l.intensity });
      this.lit.set(l.key, l);
    }
  }

  /** The groups with a light registered now (tests, debug). */
  get groupsOn(): readonly string[] {
    return this.spreads.filter((s) => s.radius !== null && s.group.lamps.some((l) => this.lit.has(l.key))).map((s) => s.group.id);
  }

  /** The keys of the lights registered now (tests, debug). */
  get lightsOn(): readonly string[] {
    return [...this.lit.keys()];
  }
}
