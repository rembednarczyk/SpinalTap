import { type CyberwareLoadout, EMPTY_INPUT, type InputFrame } from "@seki/core";
import { describe, expect, it } from "vitest";
import { BREAK_IN_PROMPT, DASH_COOLDOWN, DASH_IFRAMES, type Entity, SIM_DT, Simulation, TAKE_CAR_PROMPT, aabbFromCenter } from "../src";
import { driveHeightAt } from "../src/world/drive-surface";
import { POLICE_CAR_PLACE, TAKE_POLICE_PROMPT } from "../src/world/vehicle/police-car";
import { PLAYER_CAR_ID_BASE } from "../src/world/vehicle/saved-cars";
import { STREET_START, arm, carAt, collect, sedanBeside, teleportPlayer } from "./helpers";
import { patchDomain } from "./perk-scenes";

/**
 * Off her feet (`offHerFeet`): from the press of getting into a car to the end of getting out, and in the cinema's
 * lounger, she does nothing she does on her feet, and a button held there does nothing as she stands again.
 */
const press = (over: Partial<InputFrame> = {}): InputFrame => ({ ...EMPTY_INPUT, ...over });
const INTERACT = press({ interact: true });

const TENDONS: CyberwareLoadout = { skeleton: "kitsune_tendons" };

/** Her own car standing 2 m east of her on the open square, its prompt in focus; the dash's tendons in her legs. */
const byOwnCar = (): Simulation => {
  const sim = arm(Simulation.create({ seed: 3, crowd: "off", traffic: "off" }));
  patchDomain(sim, (d) => ({ ...d, character: { ...d.character, cyberware: TENDONS } }));
  for (const e of [...sim.world.with("ai")]) sim.world.remove(e);
  teleportPlayer(sim, STREET_START, 0);
  sim.step();
  const yaw = Math.PI;
  const car = carAt(sim, "sedan", STREET_START.x + 2, STREET_START.z, yaw);
  sim.world.add({ id: PLAYER_CAR_ID_BASE, position: { ...car.pos }, prevPosition: { ...car.pos }, yaw, prevYaw: yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car } as Entity);
  for (let i = 0; i < 10; i++) sim.step();
  expect(sim.session.focusPrompt).toBe(TAKE_CAR_PROMPT);
  return sim;
};

/** Steps with `frame` until the act of getting in or out is over. */
const actWith = (sim: Simulation, frame: InputFrame): number => {
  let steps = 0;
  for (; steps < 900 && sim.session.carAct; steps++) sim.step(frame);
  expect(sim.session.carAct).toBeNull();
  return steps;
};

describe("the dash off her feet (G-1973)", () => {
  it("does nothing and costs nothing from the press of getting in to the end of getting out", () => {
    const sim = byOwnCar();
    const dashes = collect(sim, "Dashed");
    const perks = () => sim.player()!.perks!;
    const idle = () => expect(perks()).toMatchObject({ dash: 0, dashCooldown: 0, iframes: 0 });
    const DASH = press({ dash: true });
    sim.step(INTERACT);
    expect(sim.session.driving).not.toBeNull();
    expect(actWith(sim, DASH)).toBeGreaterThan(30);
    idle();
    for (let i = 0; i < 60; i++) sim.step(DASH);
    idle();
    sim.step(INTERACT);
    expect(sim.session.carAct?.kind).toBe("exit");
    expect(actWith(sim, DASH)).toBeGreaterThan(30);
    expect(sim.session.driving).toBeNull();
    idle();
    // Pressed at the wheel, it does not go off once she is out either; pressed on her feet it does.
    for (let i = 0; i < 30; i++) sim.step();
    idle();
    expect(dashes).toEqual([]);
    sim.step(DASH);
    expect(dashes).toHaveLength(1);
    expect(perks().iframes).toBeCloseTo(DASH_IFRAMES);
  });

  it("begun before the press ends with it, its moment of bullets passing by too; its wait runs on", () => {
    const sim = byOwnCar();
    sim.step(press({ dash: true, moveZ: 1 }));
    sim.step();
    expect(sim.player()!.perks!.iframes).toBeGreaterThan(0);
    sim.step(INTERACT);
    expect(sim.session.driving).not.toBeNull();
    expect(sim.player()!.perks).toMatchObject({ dash: 0, iframes: 0 });
    expect(sim.player()!.perks!.dashCooldown).toBeCloseTo(DASH_COOLDOWN - 2 * SIM_DT);
  });
});

describe("getting into a car in the air (G-1974)", () => {
  /** Falls from `height` m over the ground by her car, the interact key pressed each step she is at most `from` m over it. */
  const fallen = (height: number, from: number) => {
    const sim = byOwnCar();
    const ground = sim.player()!.position.y;
    const landed = collect<{ drop: number; damage: number }>(sim, "Landed");
    teleportPlayer(sim, { ...STREET_START, y: ground + height });
    const inAir: (string | null)[] = [];
    let boardedIn: "air" | "ground" | null = null;
    for (let i = 0; i < 240 && boardedIn === null; i++) {
      const p = sim.player()!;
      const flying = p.fall !== undefined;
      if (flying) inAir.push(sim.session.focusPrompt);
      sim.step(i > 0 && p.position.y - ground <= from ? INTERACT : press());
      if (sim.session.driving !== null) boardedIn = flying && landed.length === 0 ? "air" : "ground";
    }
    return { sim, landed, inAir, boardedIn };
  };

  it("does not take the fall's damage off her: 12 m hurt the same with the key pressed all the way as without", () => {
    const plain = fallen(12, -1);
    expect(plain.boardedIn).toBeNull();
    expect(plain.landed[0]!.damage).toBeGreaterThan(50);
    const health = plain.sim.player()!.health!.current;
    for (const from of [12, 1.8, 0.3]) {
      const keyed = fallen(12, from);
      expect(keyed.landed.map((l) => l.damage), `from ${from} m`).toEqual([plain.landed[0]!.damage]);
      expect(keyed.sim.player()!.health!.current, `from ${from} m`).toBe(health);
      expect(keyed.boardedIn, `from ${from} m`).toBe("ground");
      // No prompt that does nothing: none of the car's in the air (the step she leaves the ground may still show the last).
      expect(keyed.inAir.slice(1).filter((p) => p === TAKE_CAR_PROMPT), `from ${from} m`).toEqual([]);
    }
  });

  it("offers no parked car and no patrol car in the air either, both on the ground", () => {
    const { x, z, yaw } = POLICE_CAR_PLACE;
    const door = { x: x - Math.cos(yaw) * 2.2, z: z + Math.sin(yaw) * 2.2 };
    const quiet = () => Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
    const scenes = [
      [BREAK_IN_PROMPT, sedanBeside().stand],
      [TAKE_POLICE_PROMPT, { ...door, y: driveHeightAt(quiet().streamer.ground, door.x, door.z) }],
    ] as const;
    for (const [prompt, at] of scenes) {
      const sim = quiet();
      teleportPlayer(sim, at);
      for (let i = 0; i < 300 && sim.session.focusPrompt !== prompt; i++) sim.step();
      expect(sim.session.focusPrompt).toBe(prompt);
      const y = sim.player()!.position.y;
      sim.step(press({ jump: true }));
      sim.step();
      expect(sim.player()!.position.y).toBeGreaterThan(y);
      expect(sim.session.focusPrompt).toBeNull();
      for (let i = 0; i < 120 && sim.player()!.fall !== undefined; i++) sim.step();
      expect(sim.session.focusPrompt).toBe(prompt);
    }
  });

  it("waits for the ground after a jump, and takes the press on the step after she lands", () => {
    const sim = byOwnCar();
    sim.step(press({ jump: true }));
    sim.step(INTERACT);
    expect(sim.player()!.fall).toBeDefined();
    expect(sim.session.driving).toBeNull();
    for (let i = 0; i < 120 && sim.player()!.fall !== undefined; i++) sim.step();
    expect(sim.player()!.fall).toBeUndefined();
    sim.step(INTERACT);
    expect(sim.session.driving).not.toBeNull();
  });

  it("is not kept from her on a kerb, on stairs, on a slope or after a small drop", () => {
    // Boxes under her way along the car's side: a kerb of 0.15 m, stairs of 0.17 m a step, a slope in steps of 2 cm, a drop of 0.5 m.
    const ways = { kerb: [0.15], stairs: [0.51, 0.34, 0.17], slope: Array.from({ length: 40 }, (_, i) => 0.8 - i * 0.02), drop: [0.5] };
    for (const [name, tops] of Object.entries(ways)) {
      const sim = byOwnCar();
      const run = name === "slope" ? 0.05 : 0.3;
      const y = sim.player()!.position.y;
      tops.forEach((h, i) => {
        const at = { x: STREET_START.x, y: y + h / 2, z: STREET_START.z - 1 + i * run };
        sim.world.add({ id: 990_010 + i, position: at, prevPosition: at, yaw: 0, prevYaw: 0, pitch: 0, solid: aabbFromCenter(at, { x: 1, y: h, z: run }) } as Entity);
      });
      teleportPlayer(sim, { ...STREET_START, y: y + tops[0]!, z: STREET_START.z - 1 }, 0);
      sim.step();
      let refused = 0;
      let flown = 0;
      let low = Infinity;
      for (let i = 0; i < 50; i++) {
        sim.step(press({ moveZ: 1 }));
        const p = sim.player()!;
        low = Math.min(low, p.position.y - y);
        if (p.fall !== undefined) flown++;
        else if (sim.session.focusPrompt !== TAKE_CAR_PROMPT) refused++;
      }
      expect(low, name).toBeLessThan(0.02);
      expect(refused, name).toBe(0);
      if (name !== "drop") expect(flown, name).toBe(0);
      else expect(flown, name).toBeGreaterThan(5);
      sim.step(INTERACT);
      expect(sim.session.driving, name).not.toBeNull();
    }
  });
});
