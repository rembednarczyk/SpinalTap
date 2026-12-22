import { describe, expect, it } from "vitest";
import { type DomainEvents, type SaveSnapshot, VEHICLE_SIZE, type Vec3, stowedSpotFlag, stowedTrunkFlag } from "@seki/core";
import { DROP_PROMPT, FREEZER_PROMPT, type Entity, type Simulation, Simulation as Sim, TRUNK_PROMPT } from "../src";
import { ALCHEMIA_PROPS } from "../src/content/alchemia";
import { PLAYER_CAR_ID_BASE } from "../src/world/vehicle/saved-cars";
import { carAt, collect, input, run } from "./helpers";
import { camera, offset, quietStreet, takeDown, ticks, victim } from "./takedown-scenes";

/**
 * Stowing bodies for good (ADR-0119 E4): a freezer, a parked car's trunk and her own car's take one
 * body each, for good; the body leaves the world, and one knocked out dies of it (`dead:<key>`, a
 * murder if anyone sees it).
 */

const STAND = input();

/** A chest freezer (1.4 x 0.9 x 0.7 m) of the content's kind, its floor's centre at `at`. */
const freezer = (sim: Simulation, id: number, at: Vec3): Entity => {
  const c = { x: at.x, y: at.y + 0.45, z: at.z };
  return sim.world.add({
    id,
    position: c,
    prevPosition: c,
    yaw: 0,
    prevYaw: 0,
    pitch: 0,
    chunk: sim.player()!.chunk ?? "",
    view: { kind: "block", size: { x: 1.4, y: 0.9, z: 0.7 }, material: "metal" },
    solid: { min: { x: at.x - 0.7, y: at.y, z: at.z - 0.35 }, max: { x: at.x + 0.7, y: at.y + 0.9, z: at.z + 0.35 } },
    hide: "freezer",
  });
};

/** Knocks the victim out unseen and puts it on her shoulder. */
const carrying = (sim: Simulation): Entity => {
  const guard = victim(sim);
  takeDown(sim);
  sim.step(STAND);
  sim.enqueue({ type: "carry-body" });
  sim.step(STAND);
  expect(sim.session.carrying).toBe(guard.id);
  return guard;
};

/** A second guard knocked out at her feet and picked up. */
const another = (sim: Simulation, id: number): Entity => {
  const g = victim(sim);
  sim.world.remove(g);
  const second = sim.world.add({ ...g, id, key: `second-${id}` });
  takeDown(sim);
  sim.step(STAND);
  sim.enqueue({ type: "carry-body" });
  sim.step(STAND);
  expect(sim.session.carrying).toBe(second.id);
  return second;
};

const stow = (sim: Simulation): void => {
  sim.enqueue({ type: "drop-body" });
  sim.step(STAND);
};

describe("stowing a body for good (ADR-0119 E4)", () => {
  it("a knocked-out one put in a freezer dies of it: out of the world, dead:<key>, and a murder for the camera watching", () => {
    const sim = quietStreet();
    const guard = carrying(sim);
    // A camera 6 m south of her, looking north at her: on her shoulder the body is seen by nobody.
    const cam = camera(sim, 4200, offset(sim, 0, -6), 0);
    const reports = collect<DomainEvents["CrimeReported"]>(sim, "CrimeReported");
    run(sim, ticks(2), STAND);
    expect(reports).toEqual([]);
    const box = freezer(sim, 4500, offset(sim, 1.5, 0));
    sim.step(STAND);
    expect(sim.session.focusPrompt).toBe(FREEZER_PROMPT);
    expect(sim.session.focusId).toBe(box.id);
    const killed = collect<DomainEvents["EntityKilled"]>(sim, "EntityKilled");
    stow(sim);
    expect(killed.map((k) => k.entityId)).toEqual([guard.id]);
    expect([...sim.world].includes(guard)).toBe(false);
    expect(sim.world.with("downed").entities.find((b) => b.id === guard.id)).toBeUndefined();
    expect(sim.domain.flags).toContain("dead:victim");
    expect(sim.domain.flags).not.toContain("down:victim");
    expect(sim.domain.flags).toContain(stowedSpotFlag({ x: box.position.x, y: box.solid!.min.y, z: box.position.z }));
    run(sim, ticks(2), STAND);
    expect(reports.map((r) => [r.crime, r.channel, r.witnessId])).toContainEqual(["murder", "camera", cam.id]);
  });

  it("unseen it is no crime; the freezer takes no second body, not after a load either", () => {
    const sim = quietStreet();
    carrying(sim);
    const at = offset(sim, 1.5, 0);
    freezer(sim, 4500, at);
    const reports = collect(sim, "CrimeReported");
    stow(sim);
    run(sim, ticks(2), STAND);
    expect(reports).toEqual([]);
    another(sim, 4001);
    expect(sim.session.hideSpot).toBeNull();
    expect(sim.session.focusPrompt).toBe(DROP_PROMPT);
    // Saved and loaded, the freezer standing there again: another body still finds it taken.
    const loaded = Sim.fromSnapshot(JSON.parse(JSON.stringify(sim.snapshot(null, "t", ""))) as SaveSnapshot);
    freezer(loaded, 4500, at);
    another(loaded, 4002);
    expect(loaded.session.hideSpot).toBeNull();
    expect(loaded.session.focusPrompt).toBe(DROP_PROMPT);
  });

  it("into the trunk of a parked car, from behind it: its place taken for good", () => {
    const sim = quietStreet();
    const guard = carrying(sim);
    const length = VEHICLE_SIZE.sedan.length;
    // A sedan facing north whose back is 0.7 m east of her... seen from behind: she stands at its back.
    const c = offset(sim, 0, -(length / 2 + 0.7));
    const car = sim.world.add({ id: 4600, position: c, prevPosition: c, yaw: Math.PI, prevYaw: Math.PI, pitch: 0, parkedCar: { place: "1.0,2.0", model: "sedan", tint: 0, yaw: Math.PI } });
    sim.step(STAND);
    expect(sim.session.focusPrompt).toBe(TRUNK_PROMPT);
    expect(sim.session.focusId).toBe(car.id);
    stow(sim);
    expect([...sim.world].includes(guard)).toBe(false);
    expect(sim.domain.flags).toContain(stowedTrunkFlag("1.0,2.0"));
    another(sim, 4001);
    expect(sim.session.hideSpot).toBeNull();
  });

  it("into the trunk of her own car standing still: kept with the car through a save and a load", () => {
    const sim = quietStreet();
    carrying(sim);
    const length = VEHICLE_SIZE.sedan.length;
    const p = offset(sim, 0, -(length / 2 + 0.6));
    const own = sim.world.add({
      id: PLAYER_CAR_ID_BASE,
      position: { ...p },
      prevPosition: { ...p },
      yaw: Math.PI,
      prevYaw: Math.PI,
      pitch: 0,
      velocity: { x: 0, y: 0, z: 0 },
      view: { kind: "vehicle", model: "sedan", tint: 0 },
      car: carAt(sim, "sedan", p.x, p.z, Math.PI, p.y),
    });
    sim.step(STAND);
    expect(sim.session.focusPrompt).toBe(TRUNK_PROMPT);
    expect(sim.session.focusId).toBe(own.id);
    stow(sim);
    expect(own.car!.trunk).toBe(true);
    const snap = JSON.parse(JSON.stringify(sim.snapshot(null, "t", ""))) as SaveSnapshot;
    expect(snap.cars?.map((c) => c.trunk)).toEqual([true]);
    const loaded = Sim.fromSnapshot(snap);
    expect(loaded.world.with("car").entities.map((e) => e.car.trunk)).toEqual([true]);
  });

  it("the content's freezers: Fumiko's kitchen on P0 (the fridge's box)", () => {
    const freezers = ALCHEMIA_PROPS.filter((p) => p.hide === "freezer");
    expect(freezers).toHaveLength(1);
    // Last, so no id of Alchemia's props before it moves.
    expect(ALCHEMIA_PROPS.at(-1)).toBe(freezers[0]);
    expect(freezers[0]!.solid).toBe(true);
    expect(freezers[0]!.prisms).toHaveLength(1);
  });
});

describe("a stranger's trunk forced for a body (ADR-0116 stage 8d2)", () => {
  it("before a camera of Tessen's the parked car's trunk is a break-in (carBreakIn) beside the body's murder", () => {
    const sim = quietStreet();
    carrying(sim);
    const cam = camera(sim, 4200, offset(sim, 0, -6), 0);
    const reports = collect<DomainEvents["CrimeReported"]>(sim, "CrimeReported");
    const length = VEHICLE_SIZE.sedan.length;
    const c = offset(sim, 0, -(length / 2 + 0.7));
    sim.world.add({ id: 4600, position: c, prevPosition: c, yaw: Math.PI, prevYaw: Math.PI, pitch: 0, parkedCar: { place: "1.0,2.0", model: "sedan", tint: 0, yaw: Math.PI } });
    sim.step(STAND);
    expect(sim.session.focusPrompt).toBe(TRUNK_PROMPT);
    stow(sim);
    run(sim, ticks(2), STAND);
    expect(reports.map((r) => [r.crime, r.channel, r.witnessId])).toContainEqual(["carBreakIn", "camera", cam.id]);
    expect(reports.map((r) => r.crime)).toContain("murder");
  });
});
