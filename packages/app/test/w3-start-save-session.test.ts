import { writeFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { type AudioPort, DIFFICULTY_PRESETS, INITIAL_PROGRESSION, SAVE_SCHEMA_VERSION, type SaveSnapshot, contractAlarmFlag, contractTag, xpForLevel } from "@seki/core";
import { STORY_SOURCES } from "@seki/narrative";
import { MemorySaveStore, SavePersistence, decodeSave } from "@seki/persistence";
import { EYE_HEIGHT, type Entity, GENZO_SPOT, IdAllocator, SIM_HZ, Simulation, W3_Y, ground, lineOfSight, playerStatsOf, stateHash } from "@seki/sim";
import { DEFAULT_SETTINGS, W3_SLICE_SLOT, createUiStore, translateText } from "@seki/ui";
import { GameSession } from "../src/game-session";
import { W3_SLICE_SPOT, w3SliceSnapshot } from "../src/start-save";
import { FakeRender, frame, setup, steps, teleport, withKaitoPistol } from "./story-helpers";

/**
 * W-3's start save (ADR-0082, user decision 15.11; G-909), headless: the new game's setup writes
 * it to its slot and loads it like a save, Seki at level 12 by Genzō with the AR-5 loaded in hand.
 * The playtest of 17.11 played W-3 loud from act I at level 6 with the Unity-9 and died in corridor
 * S; the same fights here, before (that game) and after (the start save): a duel with one guard
 * 16 m off in the hall's aisle, and corridor S after the charges' alarm.
 */

type Ui = ReturnType<typeof setup>["ui"];

/** Asks Genzō about the batch from where she stands and takes the job. */
const acceptSabotage = (session: GameSession, u: Ui) => {
  steps(session, 1, frame({ interact: true }));
  const choice = (u.getState().dialogue?.choices ?? []).find((c) => /^(Co to za partia dronów|What's this drone batch)/.test(c.text));
  if (!choice) throw new Error(`no sabotage offer: ${(u.getState().dialogue?.choices ?? []).map((c) => c.text).join(" / ")}`);
  session.intents.choose(choice.index);
  session.intents.closeDialogue();
  steps(session, 2);
  const job = session.sim.domain.contracts.active;
  if (job?.kind !== "sabotage") throw new Error("no sabotage");
  return job;
};

/** The start save, as the new game's setup starts it (the session's seed 77 unless given). */
const slice = async (seed?: number) => {
  const s = setup(undefined, undefined, seed);
  expect(await s.session.starts.startW3SliceAsync()).toBe(true);
  steps(s.session, 1);
  return s;
};

/** The playtest's game (G-909): a new game raised to level 6 with Kaito's Unity-9 (`withKaitoPistol`), loaded from a slot, by Genzō. */
const levelSix = async (seed?: number) => {
  // The game behind the title is a new game of the same seed: raised and loaded without a second one.
  const s = setup(undefined, undefined, seed);
  const snap = s.session.saves.snapshot();
  const progression = { ...INITIAL_PROGRESSION, xp: xpForLevel(6), level: 6, unspent: { attribute: 5, perk: 5 } };
  await new SavePersistence(s.store).save("slot-1", { ...snap, domain: { ...withKaitoPistol(snap.domain), progression } });
  expect(await s.session.saves.loadAsync("slot-1")).toBe(true);
  steps(s.session, 1);
  const p = s.session.sim.player()!;
  p.health = { current: p.health!.max, max: p.health!.max };
  teleport(s.session, GENZO_SPOT.x + 0.3, GENZO_SPOT.z - 1.8, 0);
  steps(s.session, 1);
  return s;
};

const alive = (e: Entity) => (e.health?.current ?? 0) > 0;
const hostiles = (session: GameSession, id: string): Entity[] => [...session.sim.world.with("enemy", "health")].filter((e) => e.tag === contractTag(id) && alive(e));
const eye = (e: Entity) => ({ x: e.position.x, y: e.position.y + EYE_HEIGHT, z: e.position.z });
const chest = (e: Entity) => ({ x: e.position.x, y: e.position.y + 1.25, z: e.position.z });
const flat = (a: Entity, b: Entity) => Math.hypot(a.position.x - b.position.x, a.position.z - b.position.z);

/** Aims the player at `t`'s chest from her eyes. */
const aimAt = (p: Entity, t: Entity) => {
  const from = eye(p);
  const to = chest(t);
  p.yaw = Math.atan2(to.x - from.x, to.z - from.z);
  p.pitch = -Math.atan2(to.y - from.y, Math.hypot(to.x - from.x, to.z - from.z));
};

interface Fight {
  readonly seconds: number;
  readonly died: boolean;
  readonly kills: number;
  readonly shots: number;
  /** Damage her rounds put into anyone. */
  readonly dealt: number;
  readonly hpLeft: number;
}

/**
 * She stands where she is, the sights up, and shoots the nearest of `targets` she sees (aimed at
 * its chest each step, a perfect aim) until `done`, she dies or `cap` seconds pass.
 */
const fight = (session: GameSession, targets: () => Entity[], done: () => boolean, cap: number): Fight => {
  let shots = 0;
  let dealt = 0;
  const met = new Set<Entity>(targets());
  const me = () => session.sim.player()?.id;
  const off = [
    session.bus.on("ShotFired", (e) => void (e.shooterId === me() && shots++)),
    session.bus.on("DamageDealt", (e) => void (e.sourceId === me() && (dealt += e.amount))),
  ];
  let ticks = 0;
  for (; ticks < cap * SIM_HZ; ticks++) {
    const now = targets();
    for (const t of now) met.add(t);
    const p = session.sim.player();
    if (!p || !alive(p) || done()) break;
    const near = now
      .filter((t) => lineOfSight(session.sim.world, eye(p), chest(t)))
      .sort((a, b) => flat(a, p) - flat(b, p))[0];
    if (near) aimAt(p, near);
    session.step(frame({ fire: near !== undefined, aim: true }));
  }
  for (const f of off) f();
  const p = session.sim.player();
  return { seconds: ticks / SIM_HZ, died: !p || !alive(p), kills: [...met].filter((e) => !alive(e)).length, shots, dealt, hpLeft: p?.health?.current ?? 0 };
};

/** One guard of the job 16 m off in the hall's aisle, the others out of the way: the playtest's duel. */
const duel = (session: GameSession, id: string): Fight => {
  const all = hostiles(session, id);
  const g = all.find((e) => e.key === `${id}-g0`) ?? all[0]!;
  for (const o of all) if (o !== g) o.health = { current: 0, max: o.health!.max };
  steps(session, 1);
  g.position = { x: 2512, y: W3_Y, z: 418 };
  g.prevPosition = g.position;
  teleport(session, 2528, 418, -Math.PI / 2, 0, W3_Y);
  steps(session, 1);
  return fight(session, () => hostiles(session, id).filter((e) => e === g), () => !alive(g), 60);
};

/**
 * How long corridor S is fought: through the second wave (15-18 s), which takes the level 6 game of
 * the playtest down to about a quarter of its health (it is dead by 21.9 s, perfect aim) and the
 * start save's to about three quarters. Shorter than the death, to keep the tests short (ADR-0083).
 */
const CORRIDOR_SECONDS = 18;
/**
 * The share of her health left after corridor S: the level 6 game under it, the start save over it.
 * The start save's from a measure, with room (G-1063, user decision 3.12): its median over seeds
 * 75-79 was 0.639 with the enemies' first sidesteps by the parity of their ids and 0.579 with every
 * id one higher; by their keys 0.639 under both. 0.6 held only one of the two parities.
 */
const PISTOL_CORRIDOR_HEALTH = 0.4;
const RIFLE_CORRIDOR_HEALTH = 0.55;

/**
 * The pistol's duel takes longer than this; the start save's rifle takes under half of the pistol's.
 * The playtest's was 1.72 s; with ADR-0089 stage 3 2.28 s (the rifle's 1.02 s), with stage 4's order
 * of draws 1.72 s again (the rifle's 0.68 s). Seeds 75-81 on 30.11: the pistol's 1.72-2.57 s, the
 * rifle's 0.68-0.85 s: the rifle against a fixed 0.75 s held on seed 77 alone, so it is held to half
 * the pistol's median over the same seeds.
 */
const PISTOL_DUEL_SECONDS = 1.5;
/** Who the level 6 game takes down in corridor S before she dies: 3 in the playtest, 2 since ADR-0089 stage 3 (the start save 3). */
const PISTOL_CORRIDOR_KILLS = 2;

/**
 * The sessions' seeds the fights are fought with, and the middle of their results. Five, not three
 * (30.11, the review of single seeds): the start save's kills in corridor S over seeds 73-81 were
 * 3, 2, 2, 4, 3, 3, 2, 3, 2, so the median of three windows (73-75, 74-76, 79-81) fell to 2 and that
 * of five held at 3 in every window; her health over five held at 0.64.
 */
const FIGHT_SEEDS = [75, 76, 77, 78, 79] as const;
const CORRIDOR_SEEDS = FIGHT_SEEDS;
const median = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

/**
 * `run` with one entity more in the catalog (G-1063): the allocator skips the id after the player's,
 * so every id it hands out after it is one higher, as a new prop or actor of the city makes them.
 */
const shiftedIds = async <T>(run: () => Promise<T>): Promise<T> => {
  const take = IdAllocator.prototype.take;
  const spy = vi.spyOn(IdAllocator.prototype, "take").mockImplementation(function (this: IdAllocator) {
    const id = take.call(this);
    return id === 2 ? take.call(this) : id;
  });
  try {
    return await run();
  } finally {
    spy.mockRestore();
  }
};

/** Into armoury S, the charges taken (the alarm and the first wave), out at its inner door to corridor S. */
const corridor = (session: GameSession, id: string): Fight => {
  teleport(session, 2555, 402, Math.PI, 0, W3_Y);
  steps(session, 1);
  steps(session, 1, frame({ interact: true }));
  expect(session.sim.domain.flags).toContain(contractAlarmFlag(id));
  teleport(session, 2552, 405, -Math.PI / 2, 0, W3_Y);
  return fight(session, () => hostiles(session, id), () => false, CORRIDOR_SECONDS);
};

/**
 * One fight of a game, the job taken: the duel or corridor S, each in a game of its own, so that no
 * test plays both (both in one test took over 20 s under the coverage of main's full run, 17.11).
 */
const fightOf = async (make: typeof slice, which: "duel" | "corridor", seed?: number) => {
  const { session, ui } = await make(seed);
  const job = acceptSabotage(session, ui);
  const guard = hostiles(session, job.id).find((e) => e.key === `${job.id}-g0`)!;
  const about = { level: session.sim.domain.progression.level, maxHp: session.sim.player()?.health?.max ?? 0, guard: `L${guard.enemy?.level} ${guard.health?.max} HP` };
  return { ...(which === "duel" ? duel(session, job.id) : corridor(session, job.id)), ...about };
};

describe("W-3's start save at level 12 (ADR-0082, G-909)", () => {
  it("loads from its slot like a save: level 12, the AR-5 loaded in hand, by Genzō, who offers W-3", async () => {
    const { session, ui, store } = await slice();
    const d = session.sim.domain;
    expect(d.progression).toMatchObject({ level: 12, xp: xpForLevel(12), unspent: { attribute: 11, perk: 11 } });
    const rifle = d.inventory.items.find((i) => i.uid === d.equipment.primary)!;
    expect(rifle).toMatchObject({ def: "tessen_ar5", level: 12, loaded: 24 });
    expect(d.equipment.active).toBe("primary");
    expect(session.sim.player()?.combatant).toMatchObject({ weapon: "tessen_ar5", uid: rifle.uid, slot: "primary" });
    expect(d.ammo).toMatchObject({ "556": 96, "9mm": 48 });
    expect(d.inventory.stacks.medkit).toBe(3);
    for (const i of d.inventory.items) expect(i.level).toBe(12);
    const p = session.sim.player()!;
    const max = playerStatsOf(d).maxHp;
    expect(p.health).toEqual({ current: max, max });
    expect(flat(p, { position: GENZO_SPOT } as Entity)).toBeLessThan(2.5);
    expect(ui.getState().toasts.map((t) => translateText("en", t.title))).toContain("Nabrzeże · W-3");
    // Written to its slot at the schema of the day, read back through the checksum, migration and validation.
    const text = store.data.get(W3_SLICE_SLOT)!;
    expect(JSON.parse((JSON.parse(text) as { payload: string }).payload)).toMatchObject({ version: SAVE_SCHEMA_VERSION });
    expect(decodeSave(W3_SLICE_SLOT, text).domain.progression.level).toBe(12);
    await session.saves.refreshSlots();
    expect(ui.getState().slots.map((s) => s.slot)).toContain(W3_SLICE_SLOT);
    // Saved and loaded again through the player's slots: the same state.
    const hash = stateHash(session.sim.snapshot(null, "t", ""));
    expect(await session.saves.saveAsync("slot-2")).toBe(true);
    expect(await session.saves.loadAsync("slot-2")).toBe(true);
    expect(stateHash(session.sim.snapshot(null, "t", ""))).toBe(hash);
    // Genzō offers W-3 to her where she stands.
    expect(acceptSabotage(session, ui).kind).toBe("sabotage");
  });

  it("stands her on the ground by Genzō, and is the save a new game in the city gives (G-2317)", () => {
    expect([W3_SLICE_SPOT.x, W3_SLICE_SPOT.z]).toEqual([2491.3, 384.2]);
    expect(W3_SLICE_SPOT.y).toBe(ground(W3_SLICE_SPOT.x, W3_SLICE_SPOT.z).y);
    const meta = { label: "a", objective: "b", savedAt: 0 } as unknown as SaveSnapshot["meta"];
    const made = (chunks?: []) => w3SliceSnapshot(Simulation.create({ seed: 5, ...(chunks ? { chunks } : {}) }).snapshot(null, "a", "b"), meta);
    expect(JSON.stringify(made([]))).toBe(JSON.stringify(made()));
  });

  it("takes the setup's difficulty and the session's seed, and labels the slot in the player's language", async () => {
    const store = new MemorySaveStore();
    const ui = createUiStore({ settings: { ...DEFAULT_SETTINGS, locale: "pl" } });
    const audio: AudioPort = { play() {}, stopAll() {} };
    const session = new GameSession({ render: new FakeRender(), audio, persistence: new SavePersistence(store), ui, story: STORY_SOURCES, seed: () => 5, now: () => new Date(2026, 10, 17, 9, 30) });
    expect(await session.starts.startW3SliceAsync(DIFFICULTY_PRESETS.hard)).toBe(true);
    steps(session, 1);
    expect(session.sim.domain.difficulty).toEqual(DIFFICULTY_PRESETS.hard);
    expect(session.sim.domain.progression.level).toBe(12);
    const saved = decodeSave(W3_SLICE_SLOT, store.data.get(W3_SLICE_SLOT)!);
    expect(saved.seed).toBe(5);
    expect(saved.meta).toEqual({ label: "17.11, 09:30", objective: "Nabrzeże · W-3" });
    expect(ui.getState().toasts.map((t) => translateText("pl", t.text))).toContain("Poziom 12, załadowany AR-5 w dłoni i punkty do wydania. Genzō czeka przy kontenerze KAIUN obok metra: zapytaj go o partię dronów.");
    // Started again, the slice starts over: the slot is written anew.
    session.sim.enqueue({ type: "set-difficulty", profile: DIFFICULTY_PRESETS.story });
    expect(await session.starts.startW3SliceAsync()).toBe(true);
    expect(decodeSave(W3_SLICE_SLOT, store.data.get(W3_SLICE_SLOT)!).domain.difficulty).toEqual(DIFFICULTY_PRESETS.normal);
  });

  it("the slot's difficulty label follows a start again on another preset in the same minute", async () => {
    const { session, ui } = setup();
    const label = async () => {
      session.quitToTitle();
      await session.saves.refreshSlots();
      return ui.getState().slots.find((s) => s.slot === W3_SLICE_SLOT)?.difficulty;
    };
    expect(await session.starts.startW3SliceAsync(DIFFICULTY_PRESETS.hard)).toBe(true);
    expect(await label()).toBe("hard");
    // The clock of the session stands still: the label of the slot is the same minute.
    expect(await session.starts.startW3SliceAsync(DIFFICULTY_PRESETS.story)).toBe(true);
    expect(await label()).toBe("story");
  });

  it("a store that cannot write leaves the title as it was, with the reason as a toast", async () => {
    const store = new MemorySaveStore();
    store.put = () => Promise.reject(new Error("quota"));
    const { session, ui } = setup(store);
    expect(await session.starts.startW3SliceAsync()).toBe(false);
    expect(session.screen).toBe("title");
    expect(ui.getState().toasts.at(-1)).toMatchObject({ title: "Save failed", text: "Error: quota" });
  });

  // The playtest's fights (G-909), one game each: at level 6 with the Unity-9, then from the start save.
  const out = (name: string, r: unknown) => process.env.G909_OUT && writeFileSync(`${process.env.G909_OUT}-${name}.json`, JSON.stringify(r, null, 1));

  // The duels as the median of the fight seeds, the pistol's first: the rifle's is held to half of it.
  const pistolDuels: Awaited<ReturnType<typeof fightOf>>[] = [];
  for (const seed of FIGHT_SEEDS) {
    it(`the playtest's duel at level 6 with the Unity-9, seed ${seed}: one guard falls`, async () => {
      const before = await fightOf(levelSix, "duel", seed);
      pistolDuels.push(before);
      expect(before).toMatchObject({ level: 6, died: false, kills: 1 });
    });
  }

  it("the playtest's duel at level 6 with the Unity-9: the guard falls in over 1.5 s", () => {
    out("before-duel", pistolDuels);
    expect(pistolDuels).toHaveLength(FIGHT_SEEDS.length);
    expect(median(pistolDuels.map((r) => r.seconds))).toBeGreaterThan(PISTOL_DUEL_SECONDS);
  });

  // Corridor S at level 6 as the median of the fight seeds (G-1035): solids anywhere in the nav
  // raster's wide window (±96 m), the hedge ring 70 m south of the hall among them, make its slices
  // finish a step later, an enemy in the hall steps 0.1 m otherwise and the fight goes another way.
  // Seed 77 went from 2 kills and 0.37 of her health to 3 and 0.58 with the shrubs' solids; 75 and 76
  // stayed, and the median with them (2, 0.37).
  const sixRuns: Awaited<ReturnType<typeof fightOf>>[] = [];
  for (const seed of CORRIDOR_SEEDS) {
    it(`the playtest's corridor S at level 6, seed ${seed}`, async () => {
      const before = await fightOf(levelSix, "corridor", seed);
      sixRuns.push(before);
      expect(before.level).toBe(6);
    });
  }

  it("the playtest's corridor S at level 6: the second wave takes most of her health", () => {
    out("before-corridor", sixRuns);
    expect(sixRuns).toHaveLength(CORRIDOR_SEEDS.length);
    expect(median(sixRuns.map((r) => r.kills))).toBeLessThanOrEqual(PISTOL_CORRIDOR_KILLS);
    expect(median(sixRuns.map((r) => r.hpLeft / r.maxHp))).toBeLessThan(PISTOL_CORRIDOR_HEALTH);
  });

  const rifleDuels: Awaited<ReturnType<typeof fightOf>>[] = [];
  for (const seed of FIGHT_SEEDS) {
    it(`the same duel from the start save, seed ${seed}: one guard falls to the rifle`, async () => {
      const after = await fightOf(slice, "duel", seed);
      rifleDuels.push(after);
      expect(after).toMatchObject({ level: 12, died: false, kills: 1 });
      expect(after.shots).toBeLessThanOrEqual(24);
    });
  }

  it("the same duel from the start save: the guard falls in under half the pistol's time", () => {
    out("after-duel", rifleDuels);
    expect(rifleDuels).toHaveLength(FIGHT_SEEDS.length);
    expect(median(rifleDuels.map((r) => r.seconds))).toBeLessThan(median(pistolDuels.map((r) => r.seconds)) / 2);
  });

  // Corridor S from the start save, as the median of the sessions' fight seeds: one fight is one draw of
  // the city's shared stream, and a building more in the Old Town, 2 km away, moved seed 77 from 0.64
  // to 0.49 of her health (seeds 71-79 on main of 24.11: 0.52-0.64, median 0.64; T-349's PR #1026).
  // Each seed is a test of its own, one fight to a test as in the rest of the file, and the last test
  // takes their median (vitest runs a file's tests in order).
  const runs: Awaited<ReturnType<typeof fightOf>>[] = [];
  for (const seed of CORRIDOR_SEEDS) {
    it(`corridor S from the start save, seed ${seed}: she lives through the second wave`, async () => {
      const after = await fightOf(slice, "corridor", seed);
      runs.push(after);
      expect(after).toMatchObject({ died: false, seconds: CORRIDOR_SECONDS });
    });
  }

  it("corridor S from the start save: she comes through the second wave with most of her health", () => {
    out("after-corridor", runs);
    expect(runs).toHaveLength(CORRIDOR_SEEDS.length);
    expect(median(runs.map((r) => r.hpLeft / r.maxHp))).toBeGreaterThan(RIFLE_CORRIDOR_HEALTH);
    expect(median(runs.map((r) => r.kills))).toBeGreaterThan(PISTOL_CORRIDOR_KILLS);
  });

  // The same fights with every id one higher (G-1063): who goes round an obstacle which way is fixed
  // by the content, so one entity more anywhere in the city does not fight corridor S another way.
  const shifted: Awaited<ReturnType<typeof fightOf>>[] = [];
  for (const seed of CORRIDOR_SEEDS) {
    it(`corridor S from the start save with every id one higher, seed ${seed}`, async () => {
      shifted.push(await shiftedIds(() => fightOf(slice, "corridor", seed)));
    });
  }

  it("corridor S from the start save is the same fight with every id one higher (G-1063)", () => {
    const of = (r: Fight) => ({ hpLeft: r.hpLeft, kills: r.kills, shots: r.shots, dealt: r.dealt });
    expect(shifted).toHaveLength(CORRIDOR_SEEDS.length);
    expect(shifted.map(of)).toEqual(runs.map(of));
  });
});
