import { describe, expect, it } from "vitest";
import {
  type AudioPort,
  type CameraMode,
  EMPTY_INPUT,
  type EffectDescriptor,
  type InputFrame,
  type RenderPort,
  type Vec3,
  contractTag,
} from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { createUiStore } from "@seki/ui";
import { CONTRACT_SITE_SPAWNS, ground } from "@seki/sim";
import { EYE_HEIGHT, clearShot } from "../../sim/src/world/hitscan";
import { nearKaito, pickShopLine, withKaitoPistol } from "./story-helpers";
import { GameSession } from "../src/game-session";

/** What the debrief card pays on top of the reward (ADR-0029); subscribe right before the payment. */
const extraPay = (session: GameSession): (() => number) => {
  let extra = 0;
  session.sim.bus.on("ContractDebrief", (c) => {
    extra += c.bonus + c.styleBonus;
  });
  return () => extra;
};

const render: RenderPort = {
  spawn() {},
  updateTransform() {},
  despawn() {},
  clear() {},
  setCameraMode(_m: CameraMode) {},
  attachCamera() {},
  playEffect(_e: EffectDescriptor) {},
  setAppearance() {},
};
const audio: AudioPort = { play() {}, stopAll() {} };

const frame = (p: Partial<InputFrame> = {}): InputFrame => ({ ...EMPTY_INPUT, ...p });

const setup = async () => {
  const ui = createUiStore();
  const persistence = new SavePersistence(new MemorySaveStore());
  const session = new GameSession({ render, audio, persistence, ui, story: STORY_SOURCE, seed: () => 99, now: () => new Date(2026, 9, 27) });
  session.newGame();
  // Start from the end of M0: the first contract is done and paid, Kaito's pistol in hand.
  const snap = session.saves.snapshot();
  await persistence.save("m0-done", {
    ...snap,
    domain: {
      ...withKaitoPistol(snap.domain),
      character: { ...snap.domain.character, alias: "Seki Senshi", memories: ["combat_reflex"] },
      quests: { m0_first_contract: { status: "completed" } },
      flags: ["dead:courier", "dead:guard", "killed:hebi_courier", "met_fixer", "reported_back"],
      wallet: { eddies: 645 },
      // Two contracts on one pouch of 9 mm: a full one, so ammo does not decide this test.
      ammo: { "9mm": 180 },
    },
  });
  await session.saves.loadAsync("m0-done");
  return { session, ui };
};

const teleport = (s: GameSession, x: number, z: number, yaw = 0, pitch = 0) => {
  const p = s.sim.player()!;
  p.position = ground(x, z);
  p.prevPosition = p.position;
  p.yaw = yaw;
  p.pitch = pitch;
};

const steps = (s: GameSession, n: number, input: InputFrame = EMPTY_INPUT) => {
  for (let i = 0; i < n; i++) s.step(input);
  s.render(0);
};

const talkToKaito = (s: GameSession) => {
  teleport(s, ...nearKaito(s));
  steps(s, 1, frame({ interact: true }));
};

/**
 * The four sides of a target she shoots it from, 4 m off, each with the yaw that faces it: south first
 * (as before), then north, west and east.
 */
const SIDES: readonly (readonly [number, number, number])[] = [
  [0, -4, 0],
  [0, 4, Math.PI],
  [-4, 0, Math.PI / 2],
  [4, 0, -Math.PI / 2],
];

/**
 * Stands 4 m in front of the target (FPP), on the first side with a clear shot both ways between her
 * eyes and its chest (a side inside a wall shoots nothing: a ganger backed up against the yard's south
 * wall behind Neon Koi, ADR-0110 stage 3a), and fires until it drops; returns plain torso-hit damage (no
 * crits, no other zones). The contract site depends on the RNG stream, and cover there must not decide the numbers.
 */
const shootDown = (s: GameSession, key: string): number[] => {
  const hits: number[] = [];
  const off = s.bus.on("DamageDealt", (e) => {
    // Her own hits: a ganger's shot at her may hit the other in its line (ADR-0089).
    if (e.sourceId === s.sim.player()?.id && e.targetId !== e.sourceId && !e.critical && e.zone === "torso") hits.push(e.amount);
  });
  for (let i = 0; i < 2000; i++) {
    const t = [...s.sim.world].find((e) => e.key === key);
    if (!t?.health) break; // dead: its corpse lies on (ADR-0119)
    // Where it stands, 4 m in front of it: its chunk stays loaded (ADR-0045).
    const p = s.sim.player()!;
    const chest = { ...t.position, y: t.position.y + 1.25 };
    const at = (dx: number, dz: number) => ({ x: t.position.x + dx, y: t.position.y, z: t.position.z + dz });
    const eye = (q: Vec3) => ({ ...q, y: q.y + EYE_HEIGHT });
    const [dx, dz, yaw] = SIDES.find(([x, z]) => clearShot(s.sim.world, eye(at(x, z)), chest) && clearShot(s.sim.world, chest, eye(at(x, z)))) ?? SIDES[0]!;
    p.position = at(dx, dz);
    p.prevPosition = p.position;
    p.yaw = yaw;
    p.pitch = 0.1;
    s.step(frame({ fire: true }));
  }
  off();
  return hits;
};

describe("M1 acceptance: contract → eddies → cyberware → stronger in combat", () => {
  it("runs the whole loop", async () => {
    const { session, ui } = await setup();
    expect(ui.getState().objective).toContain("Kaito has more contracts");

    // Kaito offers a contract; accept it through ink.
    talkToKaito(session);
    session.intents.choose(0);
    session.intents.closeDialogue();
    steps(session, 1);
    const contract = session.sim.domain.contracts.active!;
    expect(contract.status).toBe("active");
    expect(ui.getState().objective).toContain("Take out the Hebi gangers");

    // Clear the targets with the stock pistol and record the damage per body hit.
    const targets = [...session.sim.world].filter((e) => e.tag === contractTag(contract.id)).map((e) => e.key!);
    const baseHits = targets.flatMap((k) => shootDown(session, k));
    steps(session, 1);
    expect(session.sim.domain.contracts.active?.status).toBe("cleared");

    // Report back: Kaito pays and offers the next job (declined here).
    const before = session.sim.domain.wallet.eddies;
    const extra = extraPay(session);
    talkToKaito(session);
    steps(session, 1);
    expect(session.sim.domain.wallet.eddies).toBe(before + contract.reward + extra());
    expect(session.sim.domain.contracts.completed).toBe(1);
    // The card comes up at the pay, over the talk, which waits till it is closed (G-1116).
    expect(ui.getState().debrief).not.toBeNull();
    session.intents.dismissDebrief();
    session.intents.choose(2);
    session.intents.closeDialogue();
    steps(session, 1);

    // Mori's clinic: buy and install the grip stabiliser (+4 damage) and a medkit.
    const mori = [...session.sim.world].find((e) => e.key === "mori")!;
    teleport(session, mori.position.x + 1.5, mori.position.z, -Math.PI / 2);
    steps(session, 1, frame({ interact: true }));
    pickShopLine(session, ui);
    expect(ui.getState().shopOpen).toBe(true);
    session.intents.buyCyberware("steady_grip");
    session.intents.buyItem("medkit");
    steps(session, 1);
    session.intents.closeShop();
    steps(session, 1);
    expect(session.sim.domain.character.cyberware.arms).toBe("steady_grip");
    expect(session.sim.domain.inventory.stacks.medkit).toBe(2);
    expect(session.sim.domain.wallet.eddies).toBe(before + contract.reward + extra() - 500 - 90);
    expect(ui.getState().shopOpen).toBe(false);

    // Next contract: the same pistol now hits harder.
    talkToKaito(session);
    session.intents.choose(0);
    session.intents.closeDialogue();
    steps(session, 1);
    const next = session.sim.domain.contracts.active!;
    // The site may be off the street (under the Kanałowa footbridge): walk there so it streams in.
    const site = CONTRACT_SITE_SPAWNS[next.siteId][0]!;
    teleport(session, site.x, site.z - 3, 0);
    steps(session, 1);
    const nextTargets = [...session.sim.world].filter((e) => e.tag === contractTag(next.id)).map((e) => e.key!);
    const upgradedHits = nextTargets.flatMap((k) => shootDown(session, k));
    // 22 + 3 (memory) through the ganger's Hebi jacket (torso 3, ADR-0015); the grip adds 4.
    expect(new Set(baseHits)).toEqual(new Set([22]));
    expect(new Set(upgradedHits)).toEqual(new Set([26]));
  });

  it("blocks saving while the clinic is open", async () => {
    const { session, ui } = await setup();
    const mori = [...session.sim.world].find((e) => e.key === "mori")!;
    teleport(session, mori.position.x + 1.5, mori.position.z);
    steps(session, 1, frame({ interact: true }));
    pickShopLine(session, ui);
    expect(await session.saves.saveAsync("slot-1")).toBe(false);
    expect(session.inControl).toBe(false);
    session.intents.closeShop();
    expect(session.inControl).toBe(true);
  });
});
