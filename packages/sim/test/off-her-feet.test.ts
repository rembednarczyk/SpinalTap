import { type CyberwareLoadout, type DomainState, EMPTY_INPUT, type InputFrame, WEAPON_CATALOG } from "@seki/core";
import { describe, expect, it } from "vitest";
import { BREAK_IN_PROMPT, DASH_COOLDOWN, DASH_IFRAMES, type Entity, SIM_DT, Simulation, TAKE_CAR_PROMPT, aabbFromCenter, gangerEntity } from "../src";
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
    /** Steps from the one she landed in to the one she got in. */
    let after = 0;
    for (let i = 0; i < 240 && boardedIn === null; i++) {
      const p = sim.player()!;
      const flying = p.fall !== undefined;
      if (flying) inAir.push(sim.session.focusPrompt);
      sim.step(i > 0 && p.position.y - ground <= from ? INTERACT : press());
      if (landed.length > 0) after++;
      if (sim.session.driving !== null) boardedIn = flying && landed.length === 0 ? "air" : "ground";
    }
    return { sim, landed, inAir, boardedIn, after };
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
      // The slow walk of a hard landing does not keep her from it.
      expect(keyed.after, `from ${from} m`).toBeLessThan(4);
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
      // The key in the very step she jumps, the prompt of the step before still up.
      sim.step(press({ jump: true, interact: true }));
      expect([sim.session.driving, sim.session.carAct], prompt).toEqual([null, null]);
      sim.step();
      expect(sim.player()!.position.y).toBeGreaterThan(y);
      expect(sim.session.focusPrompt).toBeNull();
      for (let i = 0; i < 120 && sim.player()!.fall !== undefined; i++) sim.step();
      expect(sim.session.focusPrompt).toBe(prompt);
    }
  });

  it("does not take her in the very step she jumps, the prompt of the step before still up", () => {
    const sim = byOwnCar();
    sim.step(press({ jump: true, interact: true }));
    expect(sim.player()!.fall).toBeGreaterThan(0);
    expect(sim.session.driving).toBeNull();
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

/** The baton drawn from the melee slot, or her bare fists there. */
const inHand = (weapon: "baton" | "fists") => (d: DomainState): DomainState => {
  if (weapon === "fists") return { ...d, equipment: { ...d.equipment, active: "melee" } };
  const baton = { uid: "i9", def: "baton", rarity: "common" } as const;
  return { ...d, inventory: { ...d.inventory, items: [...d.inventory.items, baton], nextUid: 10 }, equipment: { ...d.equipment, melee: "i9", active: "melee" } };
};
const FIRE = press({ fire: true });
const FIRE_INTERACT = press({ fire: true, interact: true });

describe("a blow off her feet (G-1975)", () => {
  const armedWith = (weapon: "baton" | "fists") => {
    const sim = byOwnCar();
    patchDomain(sim, inHand(weapon));
    for (let i = 0; i < 90; i++) sim.step();
    const c = sim.player()!.combatant!;
    if (c.holstered) sim.step(press({ toggleWeapon: true }));
    for (let i = 0; i < 90; i++) sim.step();
    expect(c).toMatchObject({ weapon, holstered: false, drawing: 0 });
    return { sim, swings: collect(sim, "MeleeSwing"), blows: collect(sim, "MeleeStrike") };
  };

  it.each(["baton", "fists"] as const)("none with the attack held from the press of getting in till she lets go of it out of the car: %s", (weapon) => {
    const { sim, swings, blows } = armedWith(weapon);
    sim.step(FIRE_INTERACT);
    expect(sim.session.driving).not.toBeNull();
    actWith(sim, FIRE);
    for (let i = 0; i < 120; i++) sim.step(FIRE);
    sim.step(FIRE_INTERACT);
    expect(sim.session.carAct?.kind).toBe("exit");
    actWith(sim, FIRE);
    expect(sim.session.driving).toBeNull();
    for (let i = 0; i < 60; i++) sim.step(FIRE);
    expect([swings.length, blows.length]).toEqual([0, 0]);
    // Let go and pressed again on her feet, it is a blow.
    sim.step();
    sim.step(FIRE);
    expect(swings).toHaveLength(1);
  });

  it("a button already eaten as she got in (a takedown's end) stays eaten over the drive while held", () => {
    const { sim, swings } = armedWith("baton");
    sim.session.attackLock = true;
    sim.step(FIRE_INTERACT);
    actWith(sim, FIRE);
    sim.step(FIRE_INTERACT);
    actWith(sim, FIRE);
    for (let i = 0; i < 30; i++) sim.step(FIRE);
    expect(sim.session.driving).toBeNull();
    expect(swings).toEqual([]);
  });

  it("none pressed over and over in the car, nor in the very step she stands out of it", () => {
    const { sim, swings, blows } = armedWith("baton");
    sim.step(INTERACT);
    for (let i = 0; i < 900 && sim.session.carAct; i++) sim.step(i % 2 ? FIRE : press());
    for (let i = 0; i < 60; i++) sim.step(i % 2 ? FIRE : press());
    sim.step(INTERACT);
    const twin = armedWith("baton");
    twin.sim.step(INTERACT);
    actWith(twin.sim, press());
    twin.sim.step(INTERACT);
    const last = actWith(twin.sim, press());
    for (let i = 1; i < last; i++) sim.step();
    expect(sim.session.driving).not.toBeNull();
    sim.step(FIRE);
    expect(sim.session.driving).toBeNull();
    sim.step();
    expect([swings.length, blows.length]).toEqual([0, 0]);
  });

  it("a swing begun just before the press does not land, at once or once she is out", () => {
    const { sim, swings, blows } = armedWith("baton");
    sim.step(FIRE);
    expect(swings).toHaveLength(1);
    expect(sim.player()!.melee!.phase).toBe("windup");
    sim.step(INTERACT);
    expect(sim.player()!.melee!.phase).toBe("idle");
    // Past the whole of its windup, in the car and out of it.
    actWith(sim, press());
    sim.step(INTERACT);
    actWith(sim, press());
    for (let i = 0; i < Math.ceil(WEAPON_CATALOG.baton.melee!.combo[0]!.windup / SIM_DT) + 5; i++) sim.step();
    expect(blows).toEqual([]);
    expect(swings).toHaveLength(1);
  });
});

describe("the gun at the wheel (ADR-0097 §3)", () => {
  it("fires out of the window as before, and the trigger held over getting out waits till she lets go", () => {
    const sim = byOwnCar();
    const c = sim.player()!.combatant!;
    expect(c.holstered).toBe(false);
    const shots = collect(sim, "ShotFired");
    sim.step(INTERACT);
    actWith(sim, press());
    sim.step(FIRE);
    expect(shots).toHaveLength(1);
    for (let i = 0; i < 60; i++) sim.step();
    sim.step(FIRE_INTERACT);
    actWith(sim, FIRE);
    const inside = shots.length;
    for (let i = 0; i < 60; i++) sim.step(FIRE);
    expect(shots).toHaveLength(inside);
    sim.step();
    sim.step(FIRE);
    expect(shots).toHaveLength(inside + 1);
  });
});

describe("hands on a body or a guard off her feet", () => {
  /** What the app sends with the interact key when the session offers it (`TakedownController`, `CarryController`). */
  const grabs = (sim: Simulation): void => {
    if (sim.session.takedownTarget) sim.enqueue({ type: "takedown" });
    if (sim.session.bodyTarget) sim.enqueue({ type: "carry-body" });
  };
  const beside = (sim: Simulation, what: "guard" | "body"): void => {
    const p = sim.player()!;
    // Behind her car's back, within reach of her seat, the guard's back to her.
    const at = { x: p.position.x + 1.3, y: p.position.y, z: p.position.z };
    if (what === "guard") sim.world.add(gangerEntity(4000, { key: "guard", position: at, yaw: Math.PI / 2 }, null, 80, p.chunk ?? "", undefined, "tessen_guard"));
    else {
      const downed = { playerAt: { ...at }, fought: false, found: false, reported: false, finder: null, wake: 0, dead: false, lookedBy: [], carried: false, hidden: false, frame: null };
      sim.world.add({ id: 4001, position: at, prevPosition: at, yaw: 0, prevYaw: 0, pitch: 0, health: { current: 10, max: 10 }, unconscious: true, downed } as unknown as Entity);
    }
  };

  it.each(["guard", "body"] as const)("none offered nor taken from the seat, offered on her feet: %s", (what) => {
    const onFoot = byOwnCar();
    beside(onFoot, what);
    onFoot.step();
    expect(what === "guard" ? onFoot.session.takedownTarget : onFoot.session.bodyTarget).not.toBeNull();

    const sim = byOwnCar();
    sim.step(INTERACT);
    actWith(sim, press());
    beside(sim, what);
    for (let i = 0; i < 5; i++) {
      sim.step();
      expect([sim.session.takedownTarget, sim.session.bodyTarget]).toEqual([null, null]);
      grabs(sim);
    }
    expect([sim.session.takedown, sim.session.carrying]).toEqual([null, null]);
  });
});
