import { BASE_STATS, type DerivedStats, type DomainState, type WornGarment, createDomainState } from "@seki/core";
import { describe, expect, it } from "vitest";
import { BASE_CADENCE, armourLoad, footstepProfile, gaitOf, playerFootstep } from "../src/presentation/footstep-profile";
import { CROUCH_SPEED_MULTIPLIER, SPRINT_MULTIPLIER } from "../src/systems/player-control-system";

const LIGHT: WornGarment[] = [{ def: "seki_jacket", rarity: "common", condition: 100 }];
const HEAVY: WornGarment[] = [
  { def: "tessen_helmet", rarity: "common", condition: 100 },
  { def: "tessen_vest", rarity: "common", condition: 100 },
  { def: "kevlar_pants", rarity: "common", condition: 100 },
];

describe("footstepProfile (ADR-0013, dopisek 13.12)", () => {
  it("weighs her by the armour she wears, not by implants", () => {
    expect(armourLoad([])).toBe(0);
    expect(armourLoad(LIGHT)).toBeGreaterThan(0);
    expect(armourLoad(HEAVY)).toBeGreaterThan(armourLoad(LIGHT) * 3);
    expect(armourLoad(HEAVY)).toBeLessThanOrEqual(1);
    const bare = footstepProfile(BASE_STATS, [], "walk");
    expect(bare.mass).toBe(1);
    const plated: DerivedStats = { ...BASE_STATS, armor: 6, garmentArmor: 2 };
    expect(footstepProfile(plated, [], "walk").mass).toBe(1);
    expect(footstepProfile(BASE_STATS, HEAVY, "walk").mass).toBeGreaterThan(footstepProfile(BASE_STATS, LIGHT, "walk").mass);
  });

  it("takes the gait's speed from her walk speed: sneak below it, sprint above", () => {
    const sneak = footstepProfile(BASE_STATS, [], "sneak");
    const walk = footstepProfile(BASE_STATS, [], "walk");
    const sprint = footstepProfile(BASE_STATS, [], "sprint");
    expect(walk.speed).toBe(BASE_STATS.moveSpeed);
    expect(sneak.speed).toBeCloseTo(BASE_STATS.moveSpeed * CROUCH_SPEED_MULTIPLIER, 9);
    expect(sprint.speed).toBeCloseTo(BASE_STATS.moveSpeed * SPRINT_MULTIPLIER, 9);
    expect(sprint.pace).toBeCloseTo(1, 9);
    expect(sneak.pace).toBeLessThan(walk.pace);
    expect(walk.pace).toBeLessThan(sprint.pace);
  });

  it("strides at the run clip's cadence at the base walk, longer and quicker when faster", () => {
    const walk = footstepProfile(BASE_STATS, [], "walk");
    expect(walk.speed / walk.stride).toBeCloseTo(BASE_CADENCE, 9);
    const sneak = footstepProfile(BASE_STATS, [], "sneak");
    const sprint = footstepProfile(BASE_STATS, [], "sprint");
    expect(sneak.stride).toBeLessThan(walk.stride);
    expect(sprint.stride).toBeGreaterThan(walk.stride);
    // Steps a minute: about 130 crouched, 171 walking, 211 sprinting.
    expect((60 * sneak.speed) / sneak.stride).toBeCloseTo(130, 0);
    expect((60 * sprint.speed) / sprint.stride).toBeCloseTo(211, 0);
    // A faster character (implants) strides longer, a slower one (a ballistic vest) shorter.
    expect(footstepProfile({ moveSpeed: 4 }, [], "walk").stride).toBeGreaterThan(walk.stride);
    expect(footstepProfile({ moveSpeed: 3.3 }, [], "walk").stride).toBeLessThan(walk.stride);
  });

  it("reads the gait from her posture, the crouch first", () => {
    expect(gaitOf({})).toBe("walk");
    expect(gaitOf({ posture: { crouched: false, sprinting: true } as never })).toBe("sprint");
    expect(gaitOf({ posture: { crouched: true, sprinting: false } as never })).toBe("sneak");
    expect(gaitOf({ posture: { crouched: false, sprinting: false } as never })).toBe("walk");
  });

  it("gives the player's profile from her domain, the same object while nothing changes", () => {
    const domain = createDomainState();
    const walking = { posture: { crouched: false, sprinting: false } as never };
    const a = playerFootstep(domain, walking);
    expect(a.gait).toBe("walk");
    expect(playerFootstep(domain, walking)).toBe(a);
    const armoured: DomainState = {
      ...domain,
      inventory: { ...domain.inventory, items: [...domain.inventory.items, { uid: "v1", def: "tessen_vest", rarity: "common", condition: 100 }] },
      equipment: { ...domain.equipment, torso: "v1" },
    };
    const b = playerFootstep(armoured, walking);
    expect(b.mass).toBeGreaterThan(a.mass);
    expect(playerFootstep(armoured, { posture: { crouched: true, sprinting: false } as never }).gait).toBe("sneak");
  });
});
