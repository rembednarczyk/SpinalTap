import { describe, expect, it } from "vitest";
import { type Contract, EMPTY_INPUT, type InputFrame, type SaveSnapshot } from "@seki/core";
import { type SimContext, Simulation, ground } from "../src";
import { CONTRACT_HOOKS } from "../src/content/contract-hooks";
import { ENCOUNTERS } from "../src/content/encounters";
import { gangerAt } from "./corpse-scenes";
import { byKey, collect, input, run, standInFront, teleportPlayer } from "./helpers";
import { enterKanal, street } from "./micro-scenes";

/**
 * A street scene cut short by fire (ADR-0016, ADR-0034): a real scene of the table, a real gunman, and what comes
 * after it. The scene is over as when its dialogue closes, the app sending no `end-dialogue` for it (G-1979), and
 * nobody is left as the partner of what opens next with none (G-1980).
 */

const sceneAt = (id: string) => ENCOUNTERS.find((e) => e.id === id)!.at;

/** She walks into the scene `id`. */
const walkInto = (sim: Simulation, id: string): void => {
  const at = sceneAt(id);
  teleportPlayer(sim, ground(at.x, at.z + 3));
  run(sim, 1);
};

/** A ganger 6 m off fires at her until the talk is cut short, and is gone. */
const fireAt = (sim: Simulation, dx = 0, dz = 6): string[] => {
  const cut = collect<{ reason: string }>(sim, "DialogueInterrupted");
  const p = sim.player()!.position;
  const gunman = gangerAt(sim, 90_010, ground(p.x + dx, p.z + dz), 1e6);
  gunman.ai!.alerted = true;
  for (let i = 0; i < 480 && cut.length === 0; i++) sim.step();
  sim.world.remove(gunman);
  return cut.map((e) => e.reason);
};

/** Four seconds with no shot: a scene starts in no fight, nor in the 3 s after a shot (G-2127). */
const calm = (sim: Simulation): void => run(sim, 240);

const sceneEvents = (sim: Simulation) => ({
  started: collect<{ encounterId: string }>(sim, "EncounterStarted"),
  ended: collect<{ encounterId: string; outcome: string }>(sim, "EncounterEnded"),
});

const reloaded = (sim: Simulation): Simulation => Simulation.fromSnapshot(JSON.parse(JSON.stringify(sim.snapshot(null, "t", ""))) as SaveSnapshot);

describe("a street scene cut short by fire (G-1979)", () => {
  it("is over with it: the next scene starts, the cut one does not come back", () => {
    const sim = street(21);
    const { started, ended } = sceneEvents(sim);
    walkInto(sim, "s7_poet");
    expect(sim.session.street2.encounter).toBe("s7_poet");
    expect(fireAt(sim)).toHaveLength(1);
    expect(sim.session.street2.encounter).toBeNull();
    expect(ended).toEqual([{ encounterId: "s7_poet", outcome: "none" }]);
    // Logged at its start (ADR-0034): still in its radius and its hours, she does not get it twice.
    calm(sim);
    expect(started.map((e) => e.encounterId)).toEqual(["s7_poet"]);
    walkInto(sim, "s7_pachinko");
    expect(started.map((e) => e.encounterId)).toEqual(["s7_poet", "s7_pachinko"]);
    expect(sim.session.dialogueActive).toBe(true);
  });

  it("lets a crime of the street start", () => {
    // Takumi's flowers by the gate; the board's mugging is 194 m off, out of reach until she goes there.
    const flowers = sceneAt("kanal_flowers");
    const { sim, started, ended, crime } = enterKanal("mugging", 13, 0, 21, { x: 744, z: 48 }, { x: flowers.x, z: flowers.z + 3 });
    expect(started.map((e) => e.encounterId)).toEqual(["kanal_flowers"]);
    expect(sim.session.street2.micro).toBeNull();
    expect(fireAt(sim)).toHaveLength(1);
    teleportPlayer(sim, ground(crime.at.x, crime.at.z - 30));
    run(sim, 1);
    expect(sim.session.street2.micro?.kind).toBe("mugging");
    expect(ended).toEqual([{ encounterId: "kanal_flowers", outcome: "none" }]);
  });

  it("pays for what she had already done in it, once, and nothing for what she had not", () => {
    for (const robbed of [true, false]) {
      const sim = street(2);
      walkInto(sim, "s7_salaryman");
      const { ended } = sceneEvents(sim);
      const eddies = sim.domain.wallet.eddies;
      if (robbed) sim.enqueue({ type: "set-flag", flag: "enc_s7_salaryman_robbed" });
      expect(fireAt(sim)).toHaveLength(1);
      expect(ended).toEqual([{ encounterId: "s7_salaryman", outcome: robbed ? "robbed" : "none" }]);
      // The end of any later talk pays it no more.
      sim.enqueue({ type: "end-dialogue" });
      run(sim, 1);
      expect(ended).toHaveLength(1);
      expect(sim.domain.wallet.eddies - eddies).toBe(robbed ? 60 : 0);
      expect(sim.domain.flags.includes("paid:enc_s7_salaryman_robbed")).toBe(robbed);
    }
  });

  it("saved right after it, the game loads with no scene open and the next one starts", () => {
    const sim = street(21);
    walkInto(sim, "s7_poet");
    fireAt(sim);
    const loaded = reloaded(sim);
    expect(loaded.session.dialogueActive).toBe(false);
    expect(loaded.session.street2.encounter).toBeNull();
    expect(loaded.domain.encounters.used).toEqual(["s7_poet"]);
    const { started } = sceneEvents(loaded);
    calm(loaded);
    walkInto(loaded, "s7_pachinko");
    expect(started.map((e) => e.encounterId)).toEqual(["s7_pachinko"]);
  });

  it("fire with no talk open ends nothing and says nothing", () => {
    const sim = street(21);
    const { started, ended } = sceneEvents(sim);
    teleportPlayer(sim, ground(60, 40));
    run(sim, 1);
    const threat = () => sim.session.lastThreat;
    const cut = collect(sim, "DialogueInterrupted");
    const gunman = gangerAt(sim, 90_010, ground(60, 46), 1e6);
    gunman.ai!.alerted = true;
    for (let i = 0; i < 480 && threat() === null; i++) sim.step();
    expect(threat()).not.toBeNull();
    expect([started, ended, cut]).toEqual([[], [], []]);
  });
});

/** What the character `id` does; it has to be in the world. */
const doing = (sim: Simulation, id: number) => [...sim.world].find((e) => e.id === id)!.activity;

/** She talks to Ume, sweeping the street 22 m from the pachinko's scene, by the key; her id. */
const talkToUme = (sim: Simulation): number => {
  teleportPlayer(sim, ground(328, -70));
  run(sim, 2);
  standInFront(sim, byKey(sim, "ume")!, 1.2);
  run(sim, 1);
  const opened = collect<{ targetId: number }>(sim, "InteractionStarted");
  sim.step(input({ interact: true }));
  run(sim, 1);
  const id = opened[0]!.targetId;
  expect(doing(sim, id)).toBe("talk");
  return id;
};

/** The two ends of a talk: by its dialogue, and by fire. */
const ENDS: readonly [string, (sim: Simulation) => void][] = [
  ["closed", (sim) => (sim.enqueue({ type: "end-dialogue" }), sim.step())],
  ["cut short by fire", (sim) => void expect(fireAt(sim, -6, 0)).toHaveLength(1)],
];

describe.each(ENDS)("after a talk %s (G-1980)", (_, end) => {
  it("a street scene has nobody of the last talk playing it", () => {
    const sim = street(20);
    const ume = talkToUme(sim);
    end(sim);
    calm(sim);
    walkInto(sim, "s7_pachinko");
    run(sim, 1);
    expect(sim.session).toMatchObject({ dialogueActive: true, talkingTo: null, street2: { encounter: "s7_pachinko" } });
    expect(doing(sim, ume)).not.toBe("talk");
  });

  it("a mail at a terminal has nobody to talk to", () => {
    const sim = street(20);
    const ume = talkToUme(sim);
    end(sim);
    const mail = CONTRACT_HOOKS.find((h) => h.id === "hook_infiltrate_1")!;
    const position = { ...sim.player()!.position };
    const interactable = { kind: "read", dialogueId: mail.knot, prompt: "p", radius: 1 } as const;
    sim.world.add({ id: 990_001, position, prevPosition: position, yaw: 0, prevYaw: 0, pitch: 0, interactable });
    const active = { id: "c4", kind: "infiltrate", siteId: "tessen_office", targets: 0, reward: 1, status: "active" } as Contract;
    const { state } = (sim as unknown as { context(i: InputFrame): SimContext }).context(EMPTY_INPUT);
    state.domain = { ...state.domain, contracts: { ...state.domain.contracts, active } };
    const read = collect<{ dialogueId: string }>(sim, "InteractionStarted");
    sim.step(input({ interact: true }));
    run(sim, 1);
    expect(read.map((e) => e.dialogueId)).toEqual([mail.knot]);
    expect(sim.session).toMatchObject({ dialogueActive: true, talkingTo: null });
    expect(doing(sim, ume)).not.toBe("talk");
  });
});
