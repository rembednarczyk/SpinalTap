import { describe, expect, it } from "vitest";
import {
  type AudioPort,
  type CameraMode,
  EMPTY_INPUT,
  type EffectDescriptor,
  type InputFrame,
  type RenderPort,
  contractTag,
} from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { CONTRACT_ITEM_SPOTS, HANA_SPOT, STALL_KEEPERS, clinicPoint, ground } from "@seki/sim";
import { createUiStore } from "@seki/ui";
import { closeCard, nearKaito, pickShopLine, withKaitoPistol } from "./story-helpers";
import { GameSession } from "../src/game-session";

/** In front of Hana by her cart on Alchemia's square (ADR-0063). */
const HANA = ground(HANA_SPOT.x - 1.5, HANA_SPOT.z);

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

type Ui = ReturnType<typeof createUiStore>;

/** After M0 and one paid contract for Kaito: the market jobs are open. */
const setup = async () => {
  const ui = createUiStore();
  const persistence = new SavePersistence(new MemorySaveStore());
  const session = new GameSession({ render, audio, persistence, ui, story: STORY_SOURCE, seed: () => 41, now: () => new Date(2026, 9, 27) });
  session.newGame();
  const snap = session.saves.snapshot();
  await persistence.save("start", {
    ...snap,
    domain: {
      // After M0: Kaito's pistol in hand.
      ...withKaitoPistol(snap.domain),
      character: { ...snap.domain.character, alias: "Seki Senshi", memories: ["combat_reflex"] },
      quests: { m0_first_contract: { status: "completed" } },
      flags: ["dead:courier", "dead:guard", "killed:hebi_courier", "met_fixer", "reported_back"],
      contracts: { active: null, completed: 1 },
      wallet: { eddies: 400 },
    },
  });
  await session.saves.loadAsync("start");
  return { session, ui, persistence };
};

const teleport = (s: GameSession, x: number, z: number, yaw = 0, pitch = 0, y?: number) => {
  const p = s.sim.player()!;
  p.position = y === undefined ? ground(x, z) : { x, y, z };
  p.prevPosition = p.position;
  p.yaw = yaw;
  p.pitch = pitch;
};

const steps = (s: GameSession, n: number, input: InputFrame = EMPTY_INPUT) => {
  for (let i = 0; i < n; i++) s.step(input);
  s.render(0);
};

const text = (ui: Ui) => (ui.getState().dialogue?.lines ?? []).map((l) => l.text).join("\n");

/** Picks a dialogue option by its text, so the test does not depend on option order. */
const choose = (s: GameSession, ui: Ui, option: string) => {
  const index = ui.getState().dialogue?.choices.find((c) => c.text === option)?.index;
  if (index === undefined) throw new Error(`no option "${option}" in ${JSON.stringify(ui.getState().dialogue?.choices)}`);
  s.intents.choose(index);
};

const close = (s: GameSession) => {
  s.intents.closeDialogue();
  steps(s, 1);
};

const talkToKaito = (s: GameSession) => {
  teleport(s, ...nearKaito(s));
  closeCard(s);
  steps(s, 1, frame({ interact: true }));
};

/** Hana's cart is on the market; arriving there streams it in during the same step. */
const talkToHana = (s: GameSession) => {
  teleport(s, HANA.x, HANA.z, Math.PI / 2);
  closeCard(s);
  steps(s, 1, frame({ interact: true }));
};

const toasts = (ui: Ui) => ui.getState().toasts.map((t) => `${t.title}: ${t.text}`);

/**
 * Stands 4 m south of the target, on its floor, and fires until it drops. Her health is topped up,
 * as in the story helpers: the raiders keep up with her level (ADR-0059) and would otherwise outlast
 * her. On its floor: the raids turn up on the gallery's P2 (ADR-0093 O3), not on the ground.
 */
const shootDown = (s: GameSession, key: string) => {
  for (let i = 0; i < 2000; i++) {
    const t = [...s.sim.world].find((e) => e.key === key);
    if (!t?.health) return; // dead: its corpse lies on (ADR-0119)
    const p = s.sim.player()!;
    if (p.health) p.health = { ...p.health, current: p.health.max };
    teleport(s, t.position.x, t.position.z - 4, 0, 0.1, t.position.y);
    s.step(frame({ fire: true }));
  }
};

describe("M4 acceptance: market contracts → eddies → cyberware", () => {
  it("runs a delivery, a retrieval and a protection job, then spends the money at Mori's", async () => {
    const { session, ui } = await setup();
    const eddies = () => session.sim.domain.wallet.eddies;

    // Kaito: a delivery for Hana, against the clock.
    talkToKaito(session);
    expect(text(ui)).toContain("handluje Hana");
    choose(session, ui, "Masz coś do przewiezienia?");
    close(session);
    const delivery = session.sim.domain.contracts.active!;
    expect(delivery.kind).toBe("delivery");
    expect(ui.getState().questTitle).toBe("Contract 2 · Kaito");
    expect(ui.getState().objective).toMatch(/Carry Kaito's package to Hana: .* \(\d:\d\d left\)/);
    steps(session, 120);
    expect(ui.getState().objective).toMatch(/\(\d:\d\d left\)/);
    // G-1075: the GPS leads to Hana with the package; the job has no target of its own to mark.
    expect(ui.getState().mapRoute?.to).toBe("quest");

    talkToHana(session);
    expect(text(ui)).toContain("Od Kaito?");
    close(session);
    expect(session.sim.domain.contracts.active?.status).toBe("cleared");
    expect(ui.getState().objective).toBe("Package delivered. Go back to Kaito for your pay");

    let before = eddies();
    let extra = extraPay(session);
    talkToKaito(session);
    expect(text(ui)).toContain("moduły doszły zimne");
    choose(session, ui, "Nie dziś.");
    close(session);
    expect(eddies()).toBe(before + delivery.reward + extra());
    expect(session.sim.domain.contracts.completed).toBe(2);

    // Hana: her crate from the Hebi stash.
    talkToHana(session);
    expect(text(ui)).toContain("Jestem Hana");
    choose(session, ui, "Co trzeba odzyskać?");
    close(session);
    const retrieval = session.sim.domain.contracts.active!;
    expect(retrieval.kind).toBe("retrieve");
    expect(ui.getState().questTitle).toBe("Contract 3 · Hana");
    expect(ui.getState().mapMarkers.some((m) => m.kind === "target" && m.id === `${retrieval.id}-item`)).toBe(true);
    const crate = CONTRACT_ITEM_SPOTS.hebi_stash!;
    // In the shelter under T2 (ADR-0074 stage 5d2): east of the crate on its floor, facing it.
    teleport(session, crate.x + 1, crate.z, -Math.PI / 2, 0, crate.y - 0.3);
    steps(session, 1, frame({ interact: true }));
    expect(session.sim.domain.contracts.active?.status).toBe("cleared");
    expect(ui.getState().objective).toBe("Crate taken. Go back to Hana for your pay");
    const entry = ui.getState().journal.quests.find((q) => q.id === `contract-${retrieval.id}`);
    expect(entry).toMatchObject({ title: "Contract 3 · Hana", steps: [{ done: true }, { objective: "Go back to Hana for your pay", done: false }] });

    before = eddies();
    extra = extraPay(session);
    talkToHana(session);
    expect(text(ui)).toContain("Jest moja skrzynka");
    choose(session, ui, "Ktoś potrzebuje ochrony?");
    close(session);
    expect(eddies()).toBe(before + retrieval.reward + extra());

    // Hana: the next job is already running. Hebi come for Oyaji; take the wave down.
    const protection = session.sim.domain.contracts.active!;
    expect(protection.kind).toBe("protect");
    expect(ui.getState().objective).toContain("Defend Oyaji");
    // The raid is on its way: it turns up out of her sight once she is by Oyaji on P3 (ADR-0110 §2),
    // before his counter (the level graph's node out of his shop).
    const raid = () => [...session.sim.world].filter((e) => e.tag === contractTag(protection.id)).map((e) => e.key!);
    teleport(session, 428.6, 37.8, Math.PI, 0, STALL_KEEPERS.oyaji.y);
    for (let i = 0; i < 60 * 20 && raid().length === 0; i++) steps(session, 1);
    const wave = raid();
    expect(wave).toHaveLength(protection.targets);
    for (const key of wave) shootDown(session, key);
    steps(session, 1);
    expect(session.sim.domain.contracts.active?.status).toBe("cleared");
    expect(session.sim.domain.flags).not.toContain("dead:oyaji");

    before = eddies();
    extra = extraPay(session);
    talkToHana(session);
    expect(text(ui)).toContain("Oyaji żyje");
    choose(session, ui, "Nie teraz.");
    close(session);
    expect(eddies()).toBe(before + protection.reward + extra());
    expect(session.sim.domain.contracts).toEqual({ active: null, completed: 4 });
    expect(ui.getState().objective).toBe("More contracts from Kaito, and from Hana at the market in Alchemia too. Mori sells cyberware.");

    // Three market jobs pay for an implant at Mori's.
    expect(eddies()).toBeGreaterThanOrEqual(400 + 250 + 470 + 550 - 1);
    // Shinsekai is streamed out while Seki is on the market; walking up to the clinic brings it back.
    expect(session.sim.streamer.isLoaded("krakowskie-2-0")).toBe(false);
    // Mori is at the monitors behind the chair in the clinic (ADR-0038).
    const monitors = clinicPoint(-15, 0, 5.2);
    teleport(session, monitors.x, monitors.z, 0);
    steps(session, 1, frame({ interact: true }));
    pickShopLine(session, ui);
    expect(ui.getState().shopOpen).toBe(true);
    before = eddies();
    session.intents.buyCyberware("subdermal_weave");
    steps(session, 1);
    session.intents.closeShop();
    steps(session, 1);
    expect(session.sim.domain.character.cyberware.skeleton).toBe("subdermal_weave");
    expect(eddies()).toBeLessThan(before);
  });

  it("a late delivery fails with a toast; Kaito offers work again", async () => {
    const { session, ui } = await setup();
    talkToKaito(session);
    choose(session, ui, "Masz coś do przewiezienia?");
    close(session);
    const c = session.sim.domain.contracts.active!;
    steps(session, c.deadlineTick! - session.sim.tick + 1);
    expect(session.sim.domain.contracts.active).toBeNull();
    expect(toasts(ui)).toContain("Contract lost: The package didn't make it in time. Kaito won't be pleased");
    expect(session.sim.domain.reputation.fixers).toBe(-4);
    talkToHana(session);
    expect(text(ui)).not.toContain("Od Kaito?");
    close(session);
    talkToKaito(session);
    expect(ui.getState().dialogue?.choices.map((c) => c.text)).toContain("Masz coś do przewiezienia?");
  });

  it("a quicksave in the middle of a delivery loads with the clock where it was", async () => {
    const { session, ui } = await setup();
    talkToKaito(session);
    choose(session, ui, "Masz coś do przewiezienia?");
    close(session);
    steps(session, 600);
    expect(await session.saves.saveAsync("quick")).toBe(true);
    const objective = ui.getState().objective;
    const tick = session.sim.tick;
    steps(session, 600);
    expect(await session.saves.loadAsync("quick")).toBe(true);
    expect(session.sim.tick).toBe(tick);
    expect(ui.getState().objective).toBe(objective);
    // Kaito sees the same clock.
    talkToKaito(session);
    expect(text(ui)).toMatch(/Zostało ci \d+ s/);
    close(session);
    talkToHana(session);
    close(session);
    expect(session.sim.domain.contracts.active?.status).toBe("cleared");
  });
});
