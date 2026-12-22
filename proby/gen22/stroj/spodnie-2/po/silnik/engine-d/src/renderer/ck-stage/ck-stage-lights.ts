import type { StageAct } from "@seki/sim";
import { LIGHT_REGISTER_REACH } from "../../npr/light-focus";
import type { PointLightDef } from "../../npr/lighting";
import type { ToonMaterials } from "../../npr/toon-material";
import { FILM_LAMP_KEY, STAGE_LAMP_KEY, type StageLook, filmLamp, stageLamp, stageLook } from "./ck-stage-plan";

/**
 * What the square before Centrum Kultury shows now (ADR-0111 stage 3a), without the picture: the acts on as the app
 * feeds them from the simulation's programme, the daylight, and the two lights of the square registered with the toon
 * materials while they are on and the eye is within the scenes' lights' reach (`SceneLamps`), so they come in dark and
 * brighten as she nears instead of switching on far off.
 */
export class CkStageState {
  private acts: readonly StageAct[] | null = null;
  private daylight = 1;
  private readonly lit = new Set<string>();

  constructor(private readonly materials: Pick<ToonMaterials, "addLight" | "removeLight">) {}

  /** The acts on now (null at night), from `stageShow`. */
  set(acts: readonly StageAct[] | null): void {
    this.acts = acts;
  }

  setDaylight(day: number): void {
    this.daylight = day;
  }

  /** What the square shows now. */
  get look(): StageLook {
    return stageLook(this.acts, this.daylight);
  }

  /** Each frame: the lights of what is on registered near the eye, the others not (none with `allowed` false: no city out). */
  update(eye: { readonly x: number; readonly z: number }, allowed = true): void {
    const look = this.look;
    this.light(STAGE_LAMP_KEY, allowed && look.stageLight, stageLamp, eye);
    this.light(FILM_LAMP_KEY, allowed && look.film, filmLamp, eye);
  }

  private light(key: string, on: boolean, def: () => PointLightDef, eye: { readonly x: number; readonly z: number }): void {
    const want = on && this.near(def, eye);
    if (want === this.lit.has(key)) return;
    if (want) {
      this.materials.addLight(key, def());
      this.lit.add(key);
    } else {
      this.materials.removeLight(key);
      this.lit.delete(key);
    }
  }

  private near(def: () => PointLightDef, eye: { readonly x: number; readonly z: number }): boolean {
    const p = def().position;
    return Math.hypot(p.x - eye.x, p.z - eye.z) < LIGHT_REGISTER_REACH;
  }

  /** The keys of the lights registered now (tests, debug). */
  get lightsOn(): readonly string[] {
    return [...this.lit];
  }
}
