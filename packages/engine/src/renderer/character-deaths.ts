import { deathSink } from "./character-animation";
import { type CharacterRig, animateRig, deathFinished, startDeath } from "./characters";
import { poseDeathFromClip } from "./clips/death-clips";

/**
 * Characters playing their death fall after the simulation removed them, a part behind
 * `CharacterViews`. A rig whose fall ended, or every one on `clear`, goes to `dispose`.
 * One killed on a car's throw (ADR-0118) has no fall: its ragdoll (`hold`, stage 2) runs on to
 * its rest and lies there, then sinks as the others do.
 */
export class CharacterDeaths {
  private readonly dying: CharacterRig[] = [];
  /** The dead on a throw, lying on their ragdolls. */
  private readonly lying = new WeakSet<CharacterRig>();

  /** `hold` runs a dead one's ragdoll on and lays the rig on it (false: it has none). */
  constructor(
    private readonly dispose: (rig: CharacterRig) => void,
    private readonly hold: (rig: CharacterRig, dt: number) => boolean = () => false,
  ) {}

  /** The rigs still falling, oldest first. */
  get rigs(): readonly CharacterRig[] {
    return this.dying;
  }

  fall(rig: CharacterRig): void {
    startDeath(rig);
    this.dying.push(rig);
  }

  /** Dead on a throw: it lies on its ragdoll, which `hold` runs. */
  lie(rig: CharacterRig): void {
    this.lying.add(rig);
    this.fall(rig);
  }

  /** Plays the falls; the finished ones go. */
  update(dt: number): void {
    for (let i = this.dying.length - 1; i >= 0; i--) {
      const rig = this.dying[i];
      if (!rig) continue;
      if (this.lying.has(rig) && this.hold(rig, dt)) {
        rig.dying = (rig.dying ?? 0) + dt;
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
