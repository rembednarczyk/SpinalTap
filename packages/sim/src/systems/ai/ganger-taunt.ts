import { TAUNT_TIME } from "@seki/core";
import type { SimContext } from "../../world/context";
import { MELEE_REACH_Y, faceTowards } from "./ganger-fight";
import type { Ganger, Perception } from "./ganger-perception";
import type { GangerBinding } from "./ganger-walk";

/*
 * The Hebi thug's challenge (ADR-0125 4b2b2): once a fight, with the player 2-6 m off, he stops on
 * his way to her and taunts her to a fist fight for `TAUNT_TIME`. Nearer he hits, further he walks.
 */

/** How far off she is when he starts (m). */
export const TAUNT_NEAR = 2;
export const TAUNT_FAR = 6;

/** Only one whose own weapon is his fists challenges her: a gunner gone dry has a gun to load. */
const brawlsBareHanded = (g: Ganger): boolean => g.combatant?.stats?.id === "fists";

/**
 * One ganger's challenge. Memory of the AI, not of the save (ADR-0125, "Zapis i złoty hash"): one that
 * was fighting her already when the AI first saw him (a load, a chunk back) has had his.
 */
export class Taunt {
  /** Seconds left of the one under way, the last step it went on in and his health then. */
  private left = 0;
  private tick = 0;
  private health = 0;

  constructor(private done: boolean) {}

  /** Each step before the tree: the fight over, the next one has a challenge of its own. */
  follow(g: Ganger): void {
    if (!g.ai.alerted) this.done = false;
  }

  /** Did he go on with it, or start it, this step? He stands and faces her through it. */
  step(at: GangerBinding, seen: Perception): boolean {
    const { ctx, self, timeScale } = at;
    if (!ctx || !self || !seen.player || !seen.visible) return false;
    if (!this.goesOn(ctx, self) && !this.starts(ctx, self, seen)) return false;
    this.left -= ctx.dt * timeScale;
    this.tick = ctx.tick;
    this.health = self.health?.current ?? 0;
    self.velocity = { x: 0, y: 0, z: 0 };
    faceTowards(at, seen.player);
    return true;
  }

  /**
   * Under way in the step before this one and nothing cut it short: a blow or a shot that hurt him,
   * his guard gone up against hers. What takes the step from him (a stagger, a takedown, his own blow
   * with her in his reach) breaks it off as well.
   */
  private goesOn(ctx: SimContext, self: Ganger): boolean {
    return this.left > 1e-9 && ctx.tick === this.tick + 1 && (self.health?.current ?? 0) >= this.health && !self.melee?.guard;
  }

  private starts(ctx: SimContext, self: Ganger, seen: Perception): boolean {
    if (this.done || !self.ai.alerted || !brawlsBareHanded(self) || !seen.player) return false;
    if (seen.distance < TAUNT_NEAR || seen.distance > TAUNT_FAR || Math.abs(seen.player.position.y - self.position.y) > MELEE_REACH_Y) return false;
    this.done = true;
    this.left = TAUNT_TIME;
    ctx.bus.emit("NpcReacted", { entityId: self.id, faction: self.faction ?? "hebi", reaction: "taunt" });
    return true;
  }
}
