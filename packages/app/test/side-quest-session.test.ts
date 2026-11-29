import { describe, expect, it, vi } from "vitest";
import type * as Core from "@seki/core";
import { type DomainState, type Vec3, createDomainState, hm, questStartFlag, stackCount } from "@seki/core";
import { STORY_SOURCES } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { type Entity, type Interactable, OUT_OF_SIGHT, type ScheduleDef, ground } from "@seki/sim";
import { createUiStore, patchUi } from "@seki/ui";
import { GameSession } from "../src/game-session";
import { buildJournal } from "../src/journal";
import { describeObjective, shownEntryId } from "../src/objective";
import { shownQuestTarget } from "../src/quest-target";
import { FakeRender, type Ui, allText, finishDialogue, frame, objective, steps, teleport } from "./story-helpers";

/**
 * Side quests end to end without a renderer (ADR-0108), on a fixture quest the game does not have:
 * a conversation takes it (ink `start_quest`), its step ends either way the player picks (`any`),
 * its reward puts items in the bag, and the keeper who gave it goes elsewhere with another
 * conversation by the outcome's flag (a daily plan's variant). The main thread stays on the HUD.
 */

const { SIDE } = vi.hoisted(() => ({
  SIDE: {
    id: "sq_fixture",
    title: "quest.sq_fixture.title",
    main: false,
    steps: [
      {
        id: "settle",
        objective: "quest.sq_fixture.settle",
        target: { actor: "ume" },
        completeWhen: { type: "any", of: [{ type: "flag", flag: "sq_paid" }, { type: "flag", flag: "sq_fought" }] },
        rewards: [{ type: "items", items: [{ item: "bandage", qty: 2 }] }],
      },
    ],
  } satisfies Core.QuestDefinition,
}));

vi.mock("@seki/core", async (importOriginal) => {
  const core = await importOriginal<typeof Core>();
  return { ...core, QUEST_DEFINITIONS: [...core.QUEST_DEFINITIONS, SIDE] };
});

/** The fixture's knots after the game's story: the offer, the way to settle it, the keeper afterwards. */
const FIXTURE_INK = `
=== sq_fixture_offer ===
{has_flag("quest_start:sq_fixture"): -> sq_fixture_settle}
SEKI: Need a hand?
* [Take it]
  ~ start_quest("sq_fixture")
  -> END
* [Leave it] -> END

= sq_fixture_settle
SEKI: How do we settle it?
* [Pay]
  ~ set_flag("sq_paid")
  -> END
* [Fight]
  ~ set_flag("sq_fought")
  -> END

=== sq_fixture_after ===
SEKI: Settled.
-> END
`;

const story = { pl: STORY_SOURCES.pl + FIXTURE_INK, en: (STORY_SOURCES.en ?? STORY_SOURCES.pl) + FIXTURE_INK };

const setup = () => {
  const ui = createUiStore();
  const session = new GameSession({ render: new FakeRender(), audio: { play() {}, stopAll() {} }, persistence: new SavePersistence(new MemorySaveStore()), ui, story, seed: () => 77, now: () => new Date(2026, 9, 27) });
  return { session, ui };
};

const offer: Interactable = { kind: "dialogue", dialogueId: "sq_fixture_offer", prompt: "prompt.talk", radius: 2.5 };
const after: Interactable = { ...offer, dialogueId: "sq_fixture_after" };

/** The keeper by the player's wake spot; paid off she waits 6 m east of it, fought off 6 m west, each with the after-talk. */
const keeperPlan = (home: Vec3): ScheduleDef => {
  const spot = (dx: number): Vec3 => ground(home.x + dx, home.z);
  const stay = (label: string, dx: number) => ({ speed: 1.2, stops: [{ label, at: hm(0), path: [spot(dx)], yaw: 0, interaction: after }] }) as const satisfies ScheduleDef;
  return {
    speed: 1.2,
    stops: [{ label: "home", at: hm(0), path: [home], yaw: 0 }],
    variants: [
      { when: { all: ["sq_paid"] }, plan: stay("paid", 6) },
      { when: { all: ["sq_fought"] }, plan: stay("fought", -6) },
    ],
  };
};

/** A new game with the fixture's keeper put 3 m east of the player. */
const start = () => {
  const { session, ui } = setup();
  session.newGame();
  steps(session, 2);
  const p = session.sim.player()!.position;
  const home = ground(p.x + 3, p.z);
  // A bystander as the content's are (a body as the player's): the civilian AI walks her after her plan's pose.
  const keeper: Entity = {
    body: session.sim.player()!.body!,
    id: session.sim.streamer.takeId(),
    key: "sq-keeper",
    position: home,
    prevPosition: home,
    yaw: 0,
    prevYaw: 0,
    pitch: 0,
    velocity: { x: 0, y: 0, z: 0 },
    civilian: { home },
    interactable: offer,
    schedule: { def: keeperPlan(home), own: offer, pose: null },
  };
  session.sim.world.add(keeper);
  steps(session, 1);
  return { session, ui, keeper };
};

const talkToKeeper = (s: GameSession, keeper: Entity) => {
  teleport(s, keeper.position.x - 1.5, keeper.position.z, Math.PI / 2, 0, keeper.position.y);
  steps(s, 1, frame({ interact: true }));
};

const sideEntry = (ui: Ui) => ui.getState().journal.quests.find((q) => q.id === SIDE.id);

describe("a side quest in a session (ADR-0108)", () => {
  for (const [way, dx] of [["Pay", 6], ["Fight", -6]] as const) {
    it(`is taken in a conversation and settled by "${way}": items, the keeper elsewhere with another talk`, () => {
      const { session, ui, keeper } = start();
      const mainObjective = objective(ui);
      expect(mainObjective).not.toBe("");

      talkToKeeper(session, keeper);
      expect(allText(ui)).toContain("Need a hand?");
      finishDialogue(session, ui, "Take it");
      expect(session.sim.domain.flags).toContain(questStartFlag(SIDE.id));
      expect(session.sim.domain.quests[SIDE.id]).toEqual({ status: "active", stepIndex: 0 });
      // In the journal as a side job; the HUD keeps the main thread.
      steps(session, 1);
      expect(sideEntry(ui)).toMatchObject({ kind: "side", status: "active" });
      expect(objective(ui)).toBe(mainObjective);

      const bandages = stackCount(session.sim.domain.inventory, "bandage");
      talkToKeeper(session, keeper);
      expect(allText(ui)).toContain("How do we settle it?");
      finishDialogue(session, ui, way);
      steps(session, 1);
      expect(session.sim.domain.quests[SIDE.id]).toEqual({ status: "completed" });
      expect(stackCount(session.sim.domain.inventory, "bandage") - bandages).toBe(2);
      expect(sideEntry(ui)).toMatchObject({ kind: "side", status: "completed" });
      expect(objective(ui)).toBe(mainObjective);

      // The outcome's plan takes over out of the player's sight only (ADR-0108, stage 1): while
      // she is in view the keeper stays where she stood, with the talk she had.
      const home = keeper.schedule!.def.stops[0].path[0];
      steps(session, 30);
      expect(Math.hypot(keeper.position.x - home.x, keeper.position.z - home.z)).toBeLessThan(0.1);
      expect(keeper.interactable?.dialogueId).toBe("sq_fixture_offer");
      if (way === "Pay") {
        // The player walks off out of sight: the next step puts the keeper at her new place.
        teleport(session, home.x, home.z + OUT_OF_SIGHT + 5);
        steps(session, 1);
      } else {
        // Or the player waits on the spot: the time passes in a cut, out of sight too.
        session.sim.enqueue({ type: "wait", minutes: 1 });
        steps(session, 1);
      }
      // In that one step, so not walked (1.2 m/s), and with no slide drawn from the old place.
      expect(keeper.position.x - home.x).toBeCloseTo(dx, 6);
      expect(keeper.prevPosition).toEqual(keeper.position);
      expect(keeper.interactable?.dialogueId).toBe("sq_fixture_after");
      talkToKeeper(session, keeper);
      expect(allText(ui)).toContain("Settled.");
    });
  }

  it("keeps the keeper where she stands, the outcome's flag up, while the player stays by her", () => {
    const { session, keeper } = start();
    const home = keeper.schedule!.def.stops[0].path[0];
    session.sim.enqueue({ type: "set-flag", flag: "sq_paid" });
    steps(session, 60);
    expect(Math.hypot(keeper.position.x - home.x, keeper.position.z - home.z)).toBeLessThan(0.1);
    expect(keeper.interactable?.dialogueId).toBe("sq_fixture_offer");
  });
});

describe("a side quest's start on screen (ADR-0108, stage 1)", () => {
  for (const [locale, title] of [["en", "New side job: "], ["pl", "Nowe zadanie poboczne: "]] as const) {
    it(`has its own toast with the quest's name (${locale}), not the main thread's "quest updated"`, () => {
      const { session, ui, keeper } = start();
      patchUi(ui, { settings: { ...ui.getState().settings, locale } });
      talkToKeeper(session, keeper);
      finishDialogue(session, ui, "Take it");
      steps(session, 1);
      const toasts = ui.getState().toasts;
      // The fixture's keys are in no catalog, so they show as they are.
      expect(toasts.filter((t) => t.kind === "side-quest")).toEqual([expect.objectContaining({ title: `${title}${SIDE.title}`, text: "quest.sq_fixture.settle" })]);
      expect(toasts.filter((t) => t.kind === "quest" && t.text === "quest.sq_fixture.settle")).toEqual([]);
    });
  }
});

/** The main thread at its first step, the fixture side quest running. */
const bothRunning = (): DomainState => ({ ...createDomainState(), quests: { m0_first_contract: { status: "active", stepIndex: 0 }, [SIDE.id]: { status: "active", stepIndex: 0 } } });
const pinned = (d: DomainState, id: string): DomainState => ({ ...d, preferences: { ...d.preferences, trackedQuest: id } });

describe("side quests on the HUD and the map (ADR-0108)", () => {
  it("never take the main thread's place unless pinned; the map marks the pinned one's target", () => {
    const d = bothRunning();
    expect(shownEntryId(d)).toBe("m0_first_contract");
    expect(describeObjective(d, "en").title).toBe("First job");
    expect(shownQuestTarget(d)).toEqual({ actor: "fixer" });
    const p = pinned(d, SIDE.id);
    expect(shownEntryId(p)).toBe(SIDE.id);
    expect(describeObjective(p, "en")).toEqual({ title: SIDE.title, objective: "quest.sq_fixture.settle" });
    expect(shownQuestTarget(p)).toEqual({ actor: "ume" });
  });

  it("are shown with no main step and no contract, under the contract otherwise", () => {
    const done: DomainState = { ...bothRunning(), quests: { m0_first_contract: { status: "completed" }, [SIDE.id]: { status: "active", stepIndex: 0 } } };
    expect(shownEntryId(done)).toBe(SIDE.id);
    expect(describeObjective(done, "en").title).toBe(SIDE.title);
    const contract: DomainState = { ...done, contracts: { active: { id: "c4", siteId: "car_wash", targets: 3, reward: 625, status: "active" }, completed: 3 } };
    expect(shownEntryId(contract)).toBe("contract-c4");
    expect(describeObjective(contract, "en").title).toBe("Contract 4 · Kaito");
  });

  it("are listed in the journal as side jobs, the main thread as the main story", () => {
    const quests = buildJournal(bothRunning(), "en").quests;
    expect(quests.find((q) => q.id === SIDE.id)).toMatchObject({ kind: "side", status: "active", steps: [{ objective: "quest.sq_fixture.settle", done: false }] });
    expect(quests.find((q) => q.id === "m0_first_contract")).toMatchObject({ kind: "main", tracked: true });
  });
});
