import { describe, expect, it } from "vitest";
import { type AudioCue, type DomainEvents, EventBus, type EntityId, type RenderPort } from "@seki/core";
import { createUiStore } from "@seki/ui";
import { bindEventPresenter } from "../src/event-presenter";
import { BUMP_ENERGY, CRASH_ENERGY, HEAVY_ENERGY } from "../src/presenters/car-audio";

/*
 * A crash of two vehicles heard (ADR-0130 §5, stage 3): each has its `VehicleHit` with its share of the energy, the
 * struck one's first, and one sound plays for the crash, by the sum of the shares (not two quieter ones). Only the
 * car she drives is heard dying when wrecked; a vehicle of the traffic wrecked by her is heard in its crash.
 */
const render: RenderPort = {
  spawn() {},
  updateTransform() {},
  despawn() {},
  clear() {},
  setCameraMode() {},
  attachCamera() {},
  playEffect() {},
  setAppearance() {},
};

const PLAYER = 1;
const HERS = 2_000_001;
const TRAFFIC = 5_000_123;
const AT = { x: 0, y: 0, z: 0 };

const setup = (driving: EntityId | null = HERS) => {
  const bus = new EventBus<DomainEvents>();
  const cues: AudioCue[] = [];
  bindEventPresenter(bus, render, { play: (c) => cues.push(c), stopAll() {} }, createUiStore(), {
    playerId: () => PLAYER,
    drivingId: () => driving,
    onDialogue() {},
    onLoot() {},
    onPlayerDied() {},
    onDialogueInterrupted() {},
  });
  return { bus, cues };
};

describe("a crash of two vehicles heard (ADR-0130 stage 3)", () => {
  it("plays one sound for the two shares of a crash, by their sum", () => {
    const { bus, cues } = setup();
    // Two shares each a bump's, together a crash's: one crash heard, not two bumps.
    const half = (CRASH_ENERGY + 1) / 2;
    expect(half).toBeGreaterThan(BUMP_ENERGY);
    bus.emit("VehicleHit", { vehicleId: TRAFFIC, other: HERS, energy: half, at: AT, struck: true });
    bus.emit("VehicleHit", { vehicleId: HERS, other: TRAFFIC, energy: half, at: AT });
    expect(cues).toEqual(["car-crash"]);
    // The next hit of hers, a wall's, by its own energy only: the struck share was the last crash's.
    bus.emit("VehicleHit", { vehicleId: HERS, other: null, energy: HEAVY_ENERGY, at: AT });
    bus.emit("VehicleHit", { vehicleId: HERS, other: null, energy: BUMP_ENERGY, at: AT });
    expect(cues).toEqual(["car-crash", "car-crash-heavy", "car-bump"]);
  });

  it("hears only the car she drives die: not a vehicle of the traffic she wrecked, nor a car of hers left standing", () => {
    const { bus, cues } = setup();
    bus.emit("VehicleWrecked", { vehicleId: TRAFFIC, at: AT });
    bus.emit("VehicleWrecked", { vehicleId: HERS + 1, at: AT });
    expect(cues).toEqual([]);
    bus.emit("VehicleWrecked", { vehicleId: HERS, at: AT });
    expect(cues).toEqual(["engine-stop"]);
    // On foot she drives none: no car's death heard.
    const afoot = setup(null);
    afoot.bus.emit("VehicleWrecked", { vehicleId: HERS, at: AT });
    expect(afoot.cues).toEqual([]);
  });
});
