import type { Vec3 } from "@seki/core";
import { groundY, interiorAt } from "@seki/sim";
import { DuskCalm } from "./dusk-calm";
import { INDOOR_FADE } from "./indoor-fade";
import type { ToonDusk } from "../npr/toon-dusk";

/** The eye moves this far before the roof over it is looked up again (m). */
const STRIDE = 0.1;
/** The room the eye is in holds it this far past its walls, so a doorway does not flicker in and out (m). */
const KEEP = 0.3;
/** This far under the ground the eye is in a tunnel or a cellar, whether or not it is a room the game knows (m). */
const BURIED = 0.5;

/**
 * Is the eye under a roof the dusk look (ADR-0143 P1b) leaves alone: in one of the game's rooms, most of which have no
 * light of their own (`IndoorFade`) and stand in the city's (the clinic, Neon Koi, the metro's stations), or under the
 * ground (Alchemia's T1, the foot of the ramp to P-1)? A gate's passage is the street's, and as dark.
 */
export class DuskRoof {
  private readonly from = { x: Infinity, y: Infinity, z: Infinity };
  private room: string | null = null;
  private under = false;
  private share = 0;

  over(eye: Vec3): boolean {
    if (Math.hypot(eye.x - this.from.x, eye.y - this.from.y, eye.z - this.from.z) < STRIDE) return this.under;
    Object.assign(this.from, { x: eye.x, y: eye.y, z: eye.z });
    this.room = interiorAt(eye, this.room, KEEP)?.id ?? null;
    this.under = this.room !== null || eye.y < groundY(eye.x, eye.z) - BURIED;
    return this.under;
  }

  /** How far the roof's light has come `dt` seconds on, 0 out of doors .. 1 under it: as fast as the rooms' own light comes on. */
  update(dt: number, eye: Vec3): number {
    const step = Math.max(dt, 0) / INDOOR_FADE;
    this.share = this.over(eye) ? Math.min(1, this.share + step) : Math.max(0, this.share - step);
    return this.share;
  }
}

/** What the dusk look asks of the city about where the eye is. */
export const duskEye = (): Pick<ToonDusk, "calmAt" | "roofOver"> => {
  const [calm, roof] = [new DuskCalm(), new DuskRoof()];
  return { calmAt: (x, z) => calm.at(x, z), roofOver: (dt, eye) => roof.update(dt, eye) };
};
