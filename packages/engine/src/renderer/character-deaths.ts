import type { CarPose } from "@seki/core";
import { deathSink } from "./character-animation";
import { type CharacterRig, animateRig, deathFinished, startDeath } from "./characters";
import { poseAtCar } from "./clips/car-clips";
import { poseDeathFromClip } from "./clips/death-clips";

/**
 * Characters playing their death fall after the simulation removed them, a part behind
 * `CharacterViews`. A rig whose fall ended, or every one on `clear`, goes to `dispose`.
 * One killed lying on the road after a car's throw (ADR-0118) has no fall: it stays in the
 * throw's last pose where the track ended, then sinks as the others do.
 */
export class CharacterDeaths {
  private readonly dying: CharacterRig[] = [];
  /** The pose each one dead lying after a throw keeps. */
  private readonly lying = new WeakMap<CharacterRig, CarPose>();

  constructor(private readonly dispose: (rig: CharacterRig) => void) {}

  /** The rigs still falling, oldest first. */
  get rigs(): readonly CharacterRig[] {
    return this.dying;
  }

  fall(rig: CharacterRig): void {
    startDeath(rig);
    this.dying.push(rig);
  }

  /** Dead where it lies after a throw, in the pose `pose` (the old clip's, `Transform.car`). */
  lie(rig: CharacterRig, pose: CarPose): void {
    this.lying.set(rig, pose);
    this.fall(rig);
  }

  /** Plays the falls; the finished ones go. */
  update(dt: number): void {
    for (let i = this.dying.length - 1; i >= 0; i--) {
      const rig = this.dying[i];
      if (!rig) continue;
      const lying = this.lying.get(rig);
      if (lying) {
        rig.dying = (rig.dying ?? 0) + dt;
        poseAtCar(rig, lying);
        rig.root.position.y -= deathSink(rig.dying);
      } else {
        animateRig(rig, 0, dt);
        // The death clip of the way the last hit came (ADR-0090).
        poseDeathFromClip(rig);
      }
      if (deathFinished(rig)) {
        this.dispose(rig);
        this.dying.splice(i, 1);
      }
    }
  }

  /** Every falling rig goes at once. */
  clear(): void {
    for (const rig of this.dying.splice(0)) this.dispose(rig);
  }
}
