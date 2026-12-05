import { describe, expect, it } from "vitest";
import { KAITO_PISTOL_FLAG, KAITO_PISTOL_PRICE, M0_TARGET_TAG, SAVE_SCHEMA_VERSION, type DomainEvents, isWeaponId, killedFlag } from "@seki/core";
import { checksum } from "@seki/persistence";
import { MemorySaveStore } from "@seki/persistence";
import { finishDialogue, frame, setup, steps, talkToKaito } from "./story-helpers";
import type { GameSession } from "../src/game-session";

/**
 * The game starts without a weapon; Kaito hands over the Unity-9 with the first job (decision of
 * 5.12, the reward of `find_fixer`, ADR-0108) and keeps its price back from the job's pay, which
 * the summary card shows as a line on the minus.
 */

/** What the bus said, by type, from the moment of the call. */
const record = (s: GameSession) => {
  const seen = { toggled: [] as boolean[], shots: 0, added: [] as DomainEvents["ItemAdded"][], debrief: [] as DomainEvents["QuestDebrief"][] };
  s.bus.on("WeaponToggled", (e) => seen.toggled.push(e.drawn));
  s.bus.on("ShotFired", (e) => {
    if (e.shooterId === s.sim.player()?.id) seen.shots++;
  });
  s.bus.on("ItemAdded", (e) => seen.added.push(e));
  s.bus.on("QuestDebrief", (e) => seen.debrief.push(e));
  return seen;
};

const pistols = (s: GameSession) => s.sim.domain.inventory.items.filter((i) => i.def === "unity9");

/** The courier down (as the quest counts it) and the report to Kaito. */
const payday = (s: GameSession, ui: ReturnType<typeof setup>["ui"]) => {
  s.sim.enqueue({ type: "set-flag", flag: killedFlag(M0_TARGET_TAG) });
  steps(s, 2);
  talkToKaito(s);
  finishDialogue(s, ui);
  steps(s, 1);
};

describe("the first pistol comes from Kaito (decision of 5.12)", () => {
  it("starts unarmed: no gun, no rounds, and drawing or firing does nothing", () => {
    const { session, ui } = setup();
    session.newGame();
    steps(session, 2);
    const seen = record(session);
    const d = session.sim.domain;
    expect(d.equipment.secondary).toBeNull();
    expect(d.ammo["9mm"] ?? 0).toBe(0);
    expect(d.inventory.items.some((i) => isWeaponId(i.def))).toBe(false);
    steps(session, 1, frame({ toggleWeapon: true }));
    for (let i = 0; i < 10; i++) steps(session, 1, frame({ fire: true }));
    steps(session, 1, frame({ reload: true }));
    expect(seen.toggled).toEqual([]);
    expect(seen.shots).toBe(0);
    // The HUD says "unarmed" (no "0 / 0") with nothing in hand.
    expect(ui.getState().weapons).toMatchObject({ loaded: null, magazine: null, reserve: null, holstered: false });
  });

  it("hands over Unity-9 loaded, in its holster, with 48 rounds at the first meeting, once", () => {
    const { session, ui } = setup();
    session.newGame();
    steps(session, 2);
    const seen = record(session);
    talkToKaito(session);
    finishDialogue(session, ui);
    steps(session, 2);
    const d = session.sim.domain;
    const gun = pistols(session);
    expect(gun).toHaveLength(1);
    expect(d.equipment.secondary).toBe(gun[0]?.uid);
    expect(gun[0]).toMatchObject({ loaded: 12, rarity: "common", level: 1 });
    expect(d.ammo["9mm"]).toBe(48);
    expect(d.flags).toContain(KAITO_PISTOL_FLAG);
    expect(seen.added.filter((e) => e.defId === "unity9")).toEqual([{ ref: { uid: gun[0]?.uid }, defId: "unity9", qty: 1, source: "quest" }]);
    // It goes into the holster, not into her hand in the middle of the bar.
    expect(seen.toggled).toEqual([false]);
    expect(session.sim.player()?.combatant?.holstered).toBe(true);
    expect(ui.getState().weapons).toMatchObject({ loaded: 12, magazine: 12, reserve: 48, holstered: true });
    // Another pass of the quest graph pays nothing twice.
    session.sim.enqueue({ type: "set-flag", flag: "probe_flag" });
    steps(session, 3);
    expect(pistols(session)).toHaveLength(1);
    expect(session.sim.domain.ammo["9mm"]).toBe(48);
    // The trigger draws it first, then fires.
    steps(session, 1, frame({ fire: true }));
    expect(seen.toggled).toEqual([false, true]);
    steps(session, 40);
    steps(session, 1, frame({ fire: true }));
    expect(seen.shots).toBe(1);
  });

  it("keeps the pistol's price off the first job's pay and shows it on the card", () => {
    const { session, ui } = setup();
    session.newGame();
    steps(session, 2);
    talkToKaito(session);
    finishDialogue(session, ui);
    const seen = record(session);
    const before = session.sim.domain.wallet.eddies;
    payday(session, ui);
    expect(session.sim.domain.quests.m0_first_contract).toEqual({ status: "completed" });
    expect(seen.debrief).toHaveLength(1);
    const card = seen.debrief[0]!;
    expect(card.deductions).toEqual([{ label: "item.unity9.name", amount: KAITO_PISTOL_PRICE }]);
    // The rate of 500 grows with the standing among fixers, as a contract's does (+10 by now: 525).
    expect(card.rate).toBe(525);
    expect(card.paid).toBe(card.rate - KAITO_PISTOL_PRICE);
    expect(session.sim.domain.wallet.eddies - before).toBe(card.paid);
    expect(ui.getState().debrief).toMatchObject({ rank: null, reward: 525, deductions: [{ label: "item.unity9.name", amount: 300 }], seconds: null, paid: 225 });
  });

  it("gives a save from before the change (pistol from the start, no meeting yet) no second gun and no charge", async () => {
    const store = new MemorySaveStore();
    const { session, ui } = setup(store);
    session.newGame();
    steps(session, 2);
    const now = session.sim.snapshot(null, "old", "");
    // The old start: Unity-9 i1 loaded in the secondary slot, jacket i2, pants i3, 48 rounds.
    const domain = {
      ...now.domain,
      inventory: {
        ...now.domain.inventory,
        items: [
          { uid: "i1", def: "unity9", rarity: "common", level: 1, loaded: 12, mods: {} },
          { uid: "i2", def: "seki_jacket", rarity: "common", level: 1, condition: 100 },
          { uid: "i3", def: "cargo_pants", rarity: "common", level: 1, condition: 100 },
        ],
        nextUid: 4,
      },
      equipment: { ...now.domain.equipment, secondary: "i1", torso: "i2", legs: "i3" },
      ammo: { "9mm": 48 },
    };
    const text = JSON.stringify({ ...now, version: SAVE_SCHEMA_VERSION, domain });
    await store.put("old", JSON.stringify({ format: "seki-save", checksum: checksum(text), payload: text }));
    expect(await session.saves.loadAsync("old")).toBe(true);
    const seen = record(session);
    talkToKaito(session);
    finishDialogue(session, ui);
    steps(session, 2);
    expect(pistols(session).map((i) => i.uid)).toEqual(["i1"]);
    expect(session.sim.domain.flags).not.toContain(KAITO_PISTOL_FLAG);
    // The box of rounds still comes with the job.
    expect(session.sim.domain.ammo["9mm"]).toBe(96);
    expect(seen.added.some((e) => e.defId === "unity9")).toBe(false);
    payday(session, ui);
    expect(seen.debrief.map((e) => [e.deductions, e.paid])).toEqual([[[], 525]]);
  });
});
