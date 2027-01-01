import type { Vec3 } from "@seki/core";
import { STEAM_VENTS } from "@seki/sim";
import type { ToonMaterials } from "../npr/toon-material";
import type { ToonNeon } from "../npr/toon-neon";
import { Color4, type ParticleSystem, type Scene, Vector3 } from "../babylon";
import { createSteam } from "./atmosphere";
import { FLUE_TOP } from "./mapcity/facade2077/story";

/**
 * How far from the camera a vent steams, metres. Past it its puffs are a few pixels behind the city, and a running
 * particle system is a draw call wherever the camera is: every vent of Krakowskie Przedmieście cost one in W-3 at the
 * other end of the city (its night scene went over budget with one more vent, #957).
 */
export const STEAM_REACH = 90;

/** One vent: where it steams, its colour and how many puffs a second. */
export interface SteamVent {
  readonly at: Vec3;
  readonly tint: Color4;
  readonly rate: number;
}

/**
 * The street's steam (`STEAM_VENTS`): a particle system a vent, running only while the camera is within
 * `STEAM_REACH` of it, as the rain and the splashes follow the camera (distance culling of an effect, as engines cull
 * particle emitters off screen or far). A vent left behind stops and drops its puffs at once, so it draws nothing.
 */
export class SteamVents {
  private readonly vents: { readonly ps: ParticleSystem; readonly at: Vec3; readonly tint: Color4; on: boolean }[];

  /** `make` builds a vent's system (the game's puffs, `createSteam`; a plain one in the tests, which have no canvas). */
  constructor(scene: Scene, vents: readonly SteamVent[], make: (scene: Scene, at: Vector3, tint: Color4, rate: number) => ParticleSystem = createSteam) {
    this.vents = vents.map((v) => {
      const ps = make(scene, new Vector3(v.at.x, v.at.y, v.at.z), v.tint, v.rate);
      ps.stop();
      ps.reset();
      return { ps, at: v.at, tint: v.tint, on: false };
    });
  }

  /** Starts the vents the camera came near and stops, emptied, those it left; `neon`: a puff takes the colour of the light it is born in (ADR-0143 P1d-2). */
  follow(camera: { readonly x: number; readonly z: number }, neon?: Pick<ToonNeon, "field" | "steamAt">): void {
    for (const v of this.vents) {
      if (v.on && neon?.field) this.light(v, neon);
      const near = Math.hypot(v.at.x - camera.x, v.at.z - camera.z) <= STEAM_REACH;
      if (near === v.on) continue;
      v.on = near;
      if (near) v.ps.start();
      else {
        v.ps.stop();
        v.ps.reset();
      }
    }
  }

  /** The new puffs' two colours, from the light at a man's height over the vent and by the signs over it. */
  private light({ ps, at, tint }: SteamVents["vents"][number], neon: Pick<ToonNeon, "steamAt">): void {
    const [low, high] = [neon.steamAt(at.x, at.y + 1.5, at.z, tint), neon.steamAt(at.x, at.y + 5, at.z, tint)];
    ps.color1 = new Color4(low.r, low.g, low.b, tint.a);
    ps.color2 = new Color4(high.r, high.g, high.b, tint.a * 0.8);
    ps.colorDead = new Color4(high.r, high.g, high.b, 0);
  }

  /** How many vents steam now (tests). */
  get running(): number {
    return this.vents.filter((v) => v.on).length;
  }
}

/**
 * The vents' looks in the order of `STEAM_VENTS`: the manhole on the deptak, cold; the car wash's, pinkish under its
 * neon; the kitchen's extract behind Neon Koi, frying's vapour, warm grey; the wreck's radiator on Plac Litewski, a wisp;
 * the zapiekanki booth's hot plate by Brama Krakowska, warm under its bulb and small. A vent past them steams in
 * `STEAM_LOOK`, warm grey and thin.
 */
const STEAM_LOOKS: readonly { readonly tint: Color4; readonly rate: number }[] = [
  { tint: new Color4(0.6, 0.74, 0.85, 0.3), rate: 22 },
  { tint: new Color4(0.8, 0.58, 0.64, 0.26), rate: 14 },
  // The kitchen's extract behind Neon Koi: frying's vapour, warm grey and thin (as `STEAM_LOOK`).
  { tint: new Color4(0.78, 0.72, 0.66, 0.22), rate: 10 },
  // The wreck's split radiator on Plac Litewski (ADR-0102): thin, cold, a wisp in the rain.
  { tint: new Color4(0.7, 0.78, 0.8, 0.14), rate: 5 },
  // The zapiekanki booth's hot plate by Brama Krakowska (ADR-0102): warm under its bulb and small.
  { tint: new Color4(0.86, 0.76, 0.6, 0.2), rate: 8 },
];
const STEAM_LOOK = { tint: new Color4(0.78, 0.72, 0.66, 0.22), rate: 10 } as const;

/** The street's vents, and over the ramen's kitchen the flue of its front of 2077 where the fronts are on (ADR-0143). */
export const streetVents = (facades: boolean): readonly SteamVent[] => [...STEAM_VENTS.map((at, i) => ({ at, ...(STEAM_LOOKS[i] ?? STEAM_LOOK) })), ...(facades ? [{ at: FLUE_TOP, ...STEAM_LOOK }] : [])];

/** The steam of a renderer's street by its look of the city; none in the reference picture. `make` as in `SteamVents`. */
export const steamFor = (scene: Scene, { cityLook }: Pick<ToonMaterials, "cityLook">, reference: boolean, make?: ConstructorParameters<typeof SteamVents>[2]): SteamVents | null => (reference ? null : new SteamVents(scene, streetVents(cityLook.facades), make));
