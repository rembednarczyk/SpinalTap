import { describe, expect, it } from "vitest";
import { MELEE_KNOCKDOWN, effectiveWeapon } from "@seki/core";
import type { Entity, Simulation } from "../src";
import { type CoverPoint, coverPointOf } from "../src/content/cover-points";
import { collect, input, teleportPlayer } from "./helpers";
import { cover, hall, step, until } from "./fixtures/w3-cover-hall";

/*
 * G-1495: a knockdown (ADR-0125 stage 3b, a blow on a fighter a parry stunned) cannot find a
 * gunner in its cover (ADR-0129 stage 2), so the cover's clips never lie under `poseKnockdown`.
 * Only an attacker whose swing she parried is stunned, and a gunner with a melee weapon takes no
 * cover (`seekCover`): the one in cover shoots, never swings. These tests guard that: the player
 * goes up to the W-3 gunner hiding behind belt L1 and beats it, guarding between her blows.
 */

const hiding = (g: Entity) => cover(g)?.phase === "hide";

/** The player `reach` m from the gunner on the open side of point `p`, facing it. */
const upClose = (sim: Simulation, g: Entity, p: CoverPoint, reach: number): void => {
  const at = { x: g.position.x + Math.sin(p.facing) * reach, y: g.position.y, z: g.position.z + Math.cos(p.facing) * reach };
  teleportPlayer(sim, at, Math.atan2(g.position.x - at.x, g.position.z - at.z));
};

describe("a knockdown on a W-3 gunner in its cover (G-1495)", () => {
  it("never happens: the player's blows reach it in cover, but none knocks it down", () => {
    const { sim, g } = hall(7);
    // Her fists up from afar, then she walks up to it (a step) once it is well in.
    step(sim, input({ weaponSlot: 3 }));
    until(sim, () => hiding(g) && (g.cover?.t ?? 0) >= 1, 12);
    const p = coverPointOf(cover(g)!.point!)!;
    const staggered = collect<{ entityId: number; duration: number }>(sim, "Staggered");
    const hits = collect<{ targetId: number }>(sim, "DamageDealt");
    const swings = collect<{ entityId: number }>(sim, "MeleeSwing");
    let hitsInCover = 0;
    let stunnedInCover = 0;
    for (let i = 0; i < 6 * 60 && (g.health?.current ?? 0) > 0; i++) {
      upClose(sim, g, p, 1.1);
      // A blow, then her guard up a third of a second (a parry's window opens each time).
      const frame = i % 30 < 10 ? input({ fire: true }) : input({ aim: true });
      const before = hits.length;
      step(sim, frame);
      if (g.cover && hits.slice(before).some((h) => h.targetId === g.id)) hitsInCover++;
      if (g.cover && g.melee?.stunned) stunnedInCover++;
    }
    expect(hitsInCover, "blows on it in cover").toBeGreaterThan(0);
    // It shoots, never swings: no swing of its for her to parry, so no stun for a blow to finish.
    expect(swings.filter((w) => w.entityId === g.id)).toEqual([]);
    expect(stunnedInCover, "steps stunned in cover").toBe(0);
    expect(staggered.filter((s) => s.entityId === g.id && s.duration >= MELEE_KNOCKDOWN)).toEqual([]);
  });

  it("a gunner given a melee weapon takes no cover: nothing in cover swings to be parried", () => {
    const { sim, g } = hall(7);
    g.combatant!.stats = effectiveWeapon("baton", "common");
    let covered = 0;
    for (let i = 0; i < 12 * 60; i++) {
      step(sim);
      if (cover(g)?.point || g.cover) covered++;
    }
    expect(covered).toBe(0);
  });
});
