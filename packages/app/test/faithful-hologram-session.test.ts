import { describe, expect, it } from "vitest";
import { type DomainState, FAITHFUL, METRO_PASS_FLAG, QUEST_FAITHFUL_HOLOGRAM, SQ_FAITHFUL_HOLOGRAM, contractPayout, questStartFlag } from "@seki/core";
import { STORY_SOURCES } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { FAITHFUL_SPOTS, KANAL_SPOTS, OUT_OF_SIGHT, Simulation, VIGIL_KEYS, stateHash } from "@seki/sim";
import { createUiStore, patchUi } from "@seki/ui";
import { GameSession } from "../src/game-session";
import { buildJournal } from "../src/journal";
import { FakeRender, type Ui, allText, frame, objective, steps, teleport } from "./story-helpers";

/**
 * "Wierni hologramu" end to end without a renderer (ADR-0108): Setsuko gives the job in the fara's
 * foundations, Hideo shows Tessen's order, Kurosawa makes Kagami's offer on Zamkowa, Nao decides by
 * the projector, and each of the three endings ends the job with its mark on the world: the vigil
 * and the people's goodwill, Kagami's money, the metro pass and the sexton gone. The main thread
 * keeps the HUD all along; a save made mid-job loads and plays on as the original.
 */

const setup = (store = new MemorySaveStore()) => {
  const ui = createUiStore();
  const session = new GameSession({ render: new FakeRender(), audio: { play() {}, stopAll() {} }, persistence: new SavePersistence(store), ui, story: STORY_SOURCES, seed: () => 77, now: () => new Date(2026, 9, 27) });
  return { session, ui, store };
};

const find = (s: GameSession, key: string) => [...s.sim.world].find((e) => e.key === key);

/** Goes to (x, z) and lets the chunks round it stream in. */
const goTo = (s: GameSession, p: { readonly x: number; readonly y: number; readonly z: number }) => {
  teleport(s, p.x - 3, p.z, Math.PI / 2, 0, p.y);
  steps(s, 2);
};

/** Walks up to `key` (1.5 m west of it, facing it) and opens the talk. */
const open = (s: GameSession, key: string) => {
  const npc = find(s, key);
  expect(npc, `${key} is in the world`).toBeDefined();
  teleport(s, npc!.position.x - 1.5, npc!.position.z, Math.PI / 2, 0, npc!.position.y);
  steps(s, 1, frame({ interact: true }));
};

/** Takes the choices that start with `picks`, in order, then closes the ended talk and lets the sim apply it. */
const say = (s: GameSession, ui: Ui, ...picks: readonly string[]) => {
  for (const pick of picks) {
    const choices = ui.getState().dialogue?.choices ?? [];
    const i = choices.findIndex((c) => c.text.startsWith(pick));
    expect(i, `"${pick}" among ${choices.map((c) => c.text).join(" / ")}`).toBeGreaterThanOrEqual(0);
    s.intents.choose(choices[i]!.index);
  }
  expect(ui.getState().dialogue?.ended, allText(ui)).toBe(true);
  s.intents.closeDialogue();
  steps(s, 1);
};

const job = (s: GameSession) => s.sim.domain.quests[SQ_FAITHFUL_HOLOGRAM];
const reputation = (d: DomainState) => ({ civilians: d.reputation.civilians, tessen: d.reputation.tessen, kagami: d.reputation.kagami });

/** A new game (21:00), the job taken from Setsuko, Hideo's order and Kagami's offer heard: Nao's choice is next. */
const toTheProjector = () => {
  const { session, ui, store } = setup();
  session.newGame();
  steps(session, 2);
  const main = objective(ui);
  expect(main).not.toBe("");

  goTo(session, FAITHFUL_SPOTS.setsukoNight);
  open(session, "setsuko");
  expect(allText(ui)).toContain("altar");
  say(session, ui, "You look worried.", "I'll talk to the clerk.");
  expect(job(session)).toEqual({ status: "active", stepIndex: 0 });
  expect(ui.getState().toasts.filter((t) => t.kind === "side-quest")).toEqual([expect.objectContaining({ title: "New side job: Faithful of the Hologram" })]);
  expect(objective(ui)).toBe(main);

  goTo(session, KANAL_SPOTS.hideoSake);
  open(session, "hideo");
  say(session, ui, "Tessen is switching off", "Take care.");
  expect(job(session)).toEqual({ status: "active", stepIndex: 1 });

  goTo(session, FAITHFUL_SPOTS.kurosawa);
  open(session, "kurosawa-zamkowa");
  expect(allText(ui)).toContain("Plac po Farze");
  say(session, ui);
  expect(job(session)).toEqual({ status: "active", stepIndex: 2 });

  goTo(session, FAITHFUL_SPOTS.naoNight);
  open(session, "nao");
  expect(ui.getState().dialogue?.choices.map((c) => c.tone)).toEqual(["optional", "main", "main", "main", "leave"]);
  return { session, ui, store, main, before: reputation(session.sim.domain), eddies: session.sim.domain.wallet.eddies };
};

/** Out of the foundations' sight and back: whoever is to change place does it unseen (ADR-0108 stage 1). */
const leaveAndComeBack = (s: GameSession) => {
  teleport(s, FAITHFUL_SPOTS.naoNight.x, FAITHFUL_SPOTS.naoNight.z - OUT_OF_SIGHT - 30);
  steps(s, 2);
  goTo(s, FAITHFUL_SPOTS.naoNight);
};

const flat = (a: { readonly x: number; readonly z: number }, b: { readonly x: number; readonly z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

describe("Wierni hologramu in a session (ADR-0108)", () => {
  it("keeps the hologram on with Nao's forgery at SAKE: the vigil comes, the people's goodwill up, Tessen's down", () => {
    const { session, ui, main, before } = toTheProjector();
    say(session, ui, "Keep it running.");
    expect(job(session)).toEqual({ status: "active", stepIndex: 3 });
    expect(VIGIL_KEYS.filter((k) => find(session, k))).toEqual([]);

    goTo(session, KANAL_SPOTS.hideoSake);
    open(session, "hideo");
    say(session, ui, "About the fara's permit.", "Hand him Nao's forgery.", "Take care.");
    expect(job(session)).toEqual({ status: "completed" });
    expect(session.sim.domain.flags).toEqual(expect.arrayContaining([FAITHFUL.kept, FAITHFUL.forged]));
    expect(reputation(session.sim.domain)).toEqual({ ...before, civilians: before.civilians + 10, tessen: before.tessen - 10 });

    // At the foundations the vigil stands before the chancel at night, Setsuko still by them.
    goTo(session, FAITHFUL_SPOTS.naoNight);
    session.sim.enqueue({ type: "wait", minutes: 90 });
    steps(session, 2);
    expect(VIGIL_KEYS.filter((k) => find(session, k))).toEqual(VIGIL_KEYS);
    expect(find(session, "setsuko")).toBeDefined();
    open(session, "faithful-1");
    expect(allText(ui)).toContain("Setsuko");
    say(session, ui);
    expect(objective(ui)).toBe(main);
  });

  it("sells the scan to Kagami by the projector: Kagami's money, Kagami up, the people down, Nao off to the terrace unseen", () => {
    const { session, ui, main, before, eddies } = toTheProjector();
    say(session, ui, "Sell the scan to Kagami.");
    expect(job(session)).toEqual({ status: "completed" });
    expect(session.sim.domain.wallet.eddies - eddies).toBe(contractPayout(2000, session.sim.domain.reputation.fixers));
    expect(reputation(session.sim.domain)).toEqual({ ...before, civilians: before.civilians - 10, kagami: before.kagami + 10 });
    // Nao stays by the dead projector while the player looks on, and is on the terrace after.
    steps(session, 30);
    expect(flat(find(session, "nao")!.position, FAITHFUL_SPOTS.naoNight)).toBeLessThan(0.2);
    leaveAndComeBack(session);
    expect(flat(find(session, "nao")!.position, FAITHFUL_SPOTS.naoAfter)).toBeLessThan(0.2);
    expect(find(session, "setsuko")).toBeDefined();
    expect(find(session, "kurosawa-zamkowa")).toBeUndefined();
    expect(objective(ui)).toBe(main);
  });

  it("gives the projector to Tessen through Hideo: the metro pass, Tessen up, Setsuko gone from the square", () => {
    const { session, ui, main, before } = toTheProjector();
    say(session, ui, "Give the projector to Tessen.");
    expect(job(session)).toEqual({ status: "active", stepIndex: 3 });
    expect(find(session, "setsuko")).toBeDefined();

    goTo(session, KANAL_SPOTS.hideoSake);
    open(session, "hideo");
    say(session, ui, "I've got the fara's projector.", "Take care.");
    expect(job(session)).toEqual({ status: "completed" });
    expect(session.sim.domain.flags).toContain(METRO_PASS_FLAG);
    expect(reputation(session.sim.domain)).toEqual({ ...before, tessen: before.tessen + 5 });

    leaveAndComeBack(session);
    expect(find(session, "setsuko")).toBeUndefined();
    expect(flat(find(session, "nao")!.position, FAITHFUL_SPOTS.naoAfter)).toBeLessThan(0.2);
    expect(objective(ui)).toBe(main);
  });

  it("names the job and its steps in English and in Polish in the journal", () => {
    const { session } = toTheProjector();
    for (const [locale, title] of [["en", "Faithful of the Hologram"], ["pl", "Wierni hologramu"]] as const) {
      const entry = buildJournal(session.sim.domain, locale).quests.find((q) => q.id === SQ_FAITHFUL_HOLOGRAM);
      expect(entry).toMatchObject({ title, kind: "side", status: "active" });
      expect(entry!.steps).toHaveLength(3);
      for (const s of entry!.steps) expect(s.objective, locale).not.toMatch(/^quest\./);
    }
    const every = { ...session.sim.domain, flags: [...session.sim.domain.flags, FAITHFUL.planHand], quests: { [SQ_FAITHFUL_HOLOGRAM]: { status: "active" as const, stepIndex: 3 } } };
    for (const locale of ["en", "pl"] as const) expect(buildJournal(every, locale).quests[0]!.steps.map((s) => s.objective).join(" ")).not.toMatch(/quest\./);
    expect(QUEST_FAITHFUL_HOLOGRAM.steps).toHaveLength(4);
  });
});

describe("Wierni hologramu across a save (ADR-0108)", () => {
  it("loads mid-job and plays on as the original: the same state for 300 steps, then the job to its end", async () => {
    const { session, ui, store } = toTheProjector();
    say(session, ui, "Keep it running.");
    expect(await session.saves.saveAsync("slot-1")).toBe(true);
    const twin = Simulation.fromSnapshot(JSON.parse(JSON.stringify(session.sim.snapshot(null, "t", ""))));
    for (let i = 0; i < 300; i++) {
      session.sim.step();
      twin.step();
      if (i % 50 === 49) expect(stateHash(twin.snapshot(null, "t", "")), `step ${i}`).toBe(stateHash(session.sim.snapshot(null, "t", "")));
    }

    // Loaded in another session, in Polish: the job goes on from the same step, to its end.
    const again = setup(store);
    patchUi(again.ui, { settings: { ...again.ui.getState().settings, locale: "pl" } });
    expect(await again.session.saves.loadAsync("slot-1")).toBe(true);
    steps(again.session, 1);
    expect(again.session.sim.domain.quests[SQ_FAITHFUL_HOLOGRAM]).toEqual({ status: "active", stepIndex: 3 });
    expect(again.session.sim.domain.flags).toContain(questStartFlag(SQ_FAITHFUL_HOLOGRAM));
    // The envelope comes from Setsuko once the plan is to keep it (G-1010): only then can Hideo take it.
    goTo(again.session, FAITHFUL_SPOTS.setsukoNight);
    open(again.session, "setsuko");
    say(again.session, again.ui);
    expect(again.session.sim.domain.flags).toContain(FAITHFUL.envelope);
    goTo(again.session, KANAL_SPOTS.hideoSake);
    open(again.session, "hideo");
    say(again.session, again.ui, "W sprawie pozwolenia dla fary.", "Daj mu kopertę z tacy.", "Trzymaj się.");
    expect(again.session.sim.domain.quests[SQ_FAITHFUL_HOLOGRAM]).toEqual({ status: "completed" });
    expect(again.session.sim.domain.flags).toEqual(expect.arrayContaining([FAITHFUL.kept, FAITHFUL.bribed]));
  });
});
