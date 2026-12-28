import { beforeAll, describe, expect, it } from "vitest";
import { EMPTY_INPUT, type InputFrame, SAVE_SCHEMA_VERSION } from "@seki/core";
import { ALCHEMIA_WAKE, MOVED_STASHES, OLD_MARKET_WAKE, PAVILION_STASHES, checksum } from "@seki/persistence";
import { FOODHALL, STALL_KEEPERS, TARG_OVERPASS_STASH, TARG_ROOF_STASH, beforeHatch, beforeKeeper, chunkAt, groundY, opening } from "@seki/sim";
import { CITY_BUILD_MS, buildCity, frame, pickShopLine, setup, steps, teleport } from "./story-helpers";
import type { GameSession } from "../src/game-session";

/**
 * The market in Alchemia's food hall (ADR-0074 stage 1; on P3 since ADR-0093 O3), headless: Seki walks from T1 to each
 * keeper's counter and each answers, Oyaji and Fumiko trade; the hours hold (Fumiko's bar shut by
 * day, she on her stool on T1, Oyaji's shop after 22:00, Kenta's and Goro's units after midnight) (Ren on the pavilion's
 * roof: `alchemia-pavilion.test.ts`);
 * a game saved on the old hall's roof terrace (v32) and one saved in the old market on Aleja
 * Tysiąclecia (v28) load with Seki safe on the ground and the people at their new places.
 */

type Keeper = keyof typeof STALL_KEEPERS;
const ENTRANCE = (opening("entrance").x0 + opening("entrance").x1) / 2;

/** Walks towards (x, z), turning to it every step, until within `near` of it. */
const walkAt = (session: GameSession, to: { x: number; z: number }, n: number, near = 0.25): void => {
  for (let i = 0; i < n; i++) {
    const p = session.sim.player()!;
    if (Math.hypot(to.x - p.position.x, to.z - p.position.z) < near) return;
    const want = Math.atan2(to.x - p.position.x, to.z - p.position.z);
    const input: InputFrame = { ...EMPTY_INPUT, moveZ: 1, lookYaw: Math.atan2(Math.sin(want - p.yaw), Math.cos(want - p.yaw)) };
    steps(session, 1, input);
  }
};

/**
 * The way from T1 before the hall to a keeper's counter in the food hall on P3 (ADR-0093 O3): in
 * through the way in, round P0's fountain to the escalators' foot, up the three criss-cross flights,
 * off the top landing onto the gallery's south side, then round the tables to the counter.
 */
const UP_TO_P3: readonly { x: number; z: number }[] = [
  { x: ENTRANCE, z: 55 },
  { x: 416, z: 51.6 },
  { x: 426.3, z: 51.4 },
  { x: 425.8, z: 40.75 },
  { x: 416.4, z: 40.75 },
  { x: 416.4, z: 42.35 },
  { x: 425.3, z: 42.35 },
  { x: 425.3, z: 40.75 },
  { x: 416.6, z: 40.75 },
  { x: 416.6, z: 39.2 },
];
/** The counters on the hall's west side, along the aisle at x 409.2 north of the tables. */
const WEST: ReadonlySet<Keeper> = new Set(["kenta", "goro", "fumiko"]);

/**
 * On P3, from the gallery's south side by the escalators' landing round the tables to a keeper's
 * counter; from a counter of the west side to another one, along the aisle without going back to
 * the landing (a third of the test's steps went there and back).
 */
const onP3To = (key: Keeper, from?: Keeper): { x: number; z: number }[] => {
  const before = beforeKeeper(key);
  if (from && WEST.has(from) && WEST.has(key)) {
    if (key === "fumiko") return [{ x: 409.2, z: 51.5 }, { x: 409.2, z: 48.8 }, { x: 405.3, z: 49.6 }, before];
    return [{ x: 409.2, z: 51.5 }, { x: before.x, z: 51.5 }, before];
  }
  const hub = { x: 416.6, z: 39.2 };
  if (key === "kenta" || key === "goro") return [hub, { x: 409.2, z: 39.2 }, { x: 409.2, z: 51.5 }, { x: before.x, z: 51.5 }, before];
  if (key === "fumiko") return [hub, { x: 409.2, z: 39.2 }, { x: 409.2, z: 48.8 }, { x: 405.3, z: 49.6 }, before];
  if (key === "sachiko") return [hub, { x: before.x, z: 38.6 }, before];
  return [hub, { x: 426.6, z: 38.6 }, { x: 426.6, z: before.z }, before];
};

/** Turned to face a keeper. */
const face = (session: GameSession, key: Keeper): void => {
  const k = STALL_KEEPERS[key];
  const me = session.sim.player()!;
  const want = Math.atan2(k.x - me.position.x, k.z - me.position.z);
  steps(session, 2, { ...EMPTY_INPUT, lookYaw: Math.atan2(Math.sin(want - me.yaw), Math.cos(want - me.yaw)) });
};

/** From T1, walked up to P3 and on to the keeper, turned to face the counter; the hall's people but the keepers out of the way. */
const walkToKeeper = (session: GameSession, key: Keeper): void => {
  teleport(session, ENTRANCE, 63, Math.PI);
  steps(session, 2);
  for (const g of [...session.sim.world.with("ai")]) session.sim.world.remove(g);
  for (const p of [...UP_TO_P3, ...onP3To(key)]) walkAt(session, p, 600);
  face(session, key);
};

describe("the market in Alchemia's food hall (ADR-0074 stage 1)", () => {
  // The city's first build is the file's fixture, not the first walk's (`buildCity`).
  beforeAll(buildCity, CITY_BUILD_MS);

  describe("each keeper answers at his or her counter, walked to from T1; Oyaji's and Fumiko's counters trade", () => {
    // A new game is in the evening (21:00): Oyaji's shop is open till 22, Fumiko's bar from 16, the hall till midnight.
    // Up from T1 to P3 once (ADR-0093 O3: the climb takes a game half-hour), then from counter to counter along P3, Oyaji's
    // first, one game over the tests (all in one took up to 69% of the limit in CI): each goes on from the counter before
    // it in the list, and climbs itself when it runs alone or she stands at another one (the ways fit this order only).
    const counters: readonly [Keeper, RegExp][] = [["oyaji", /Oyaji's stall/], ["sachiko", /Sachiko/], ["kenta", /Kenta/], ["goro", /Goro/], ["fumiko", /Fumiko/]];
    const climb = () => {
      const game = setup();
      game.session.newGame();
      walkToKeeper(game.session, "oyaji");
      return { ...game, from: undefined as Keeper | undefined };
    };
    let hall: ReturnType<typeof climb> | undefined;

    it("climbs from T1 to P3", () => {
      hall = climb();
      const p = hall.session.sim.player()!.position;
      expect(Math.hypot(p.x - beforeKeeper("oyaji").x, p.z - beforeKeeper("oyaji").z)).toBeLessThan(0.5);
    });

    it.each(counters)("%s", (key, prompt) => {
      const last = counters[counters.findIndex(([k]) => k === key) - 1]?.[0];
      if (!hall || (hall.from && hall.from !== last)) hall = climb();
      const { session, ui, from } = hall;
      for (const p of onP3To(key, from)) walkAt(session, p, 600);
      hall.from = key;
      face(session, key);
      const p = session.sim.player()!.position;
      expect(Math.hypot(p.x - beforeKeeper(key).x, p.z - beforeKeeper(key).z), key).toBeLessThan(0.5);
      expect(ui.getState().prompt ?? "", key).toMatch(prompt);
      if (key !== "oyaji" && key !== "fumiko") return;
      // The talk first, the shop one of its lines (13.12); its goodbye frees the player as well.
      steps(session, 1, frame({ interact: true }));
      expect(ui.getState().shopOpen, key).toBe(false);
      expect(ui.getState().dialogue?.lines[0]?.speaker, key).toMatch(/Oyaji|Fumiko/);
      pickShopLine(session, ui);
      expect(ui.getState(), key).toMatchObject({ dialogue: null, shopId: key === "fumiko" ? "yatai" : "oyaji" });
      session.intents.closeShop();
      steps(session, 2);
      expect(session.inControl, key).toBe(true);
      steps(session, 1, frame({ interact: true }));
      session.intents.choose((ui.getState().dialogue?.choices.length ?? 1) - 1);
      expect(ui.getState().dialogue?.ended, key).toBe(true);
      session.intents.closeDialogue();
      expect(ui.getState().shopOpen, key).toBe(false);
      steps(session, 2);
      expect(session.inControl, key).toBe(true);
    });
  });

  it("keeps the hours: Fumiko's bar shut by day, Oyaji's shop after 22:00, Kenta at the back of his unit after midnight", () => {
    const { session, ui } = setup();
    session.newGame();
    session.sim.enqueue({ type: "wait", minutes: 61 }); // 22:01
    walkToKeeper(session, "goro");
    steps(session, 60 * 5);
    const oyaji = [...session.sim.world].find((e) => e.key === "oyaji")!;
    expect(oyaji.interactable?.dialogueId).toBe("oyaji_closed");
    session.sim.enqueue({ type: "wait", minutes: 120 }); // past midnight
    steps(session, 60 * 5);
    const kenta = [...session.sim.world].find((e) => e.key === "kenta")!;
    expect(Math.hypot(kenta.position.x - STALL_KEEPERS.kenta.x, kenta.position.z - STALL_KEEPERS.kenta.z)).toBeGreaterThan(1.5);
    session.sim.enqueue({ type: "wait", minutes: 10 * 60 }); // past 10:00
    steps(session, 60 * 5);
    // By day she sits on her stool before the hatch of her second place on P0, on T1 (ADR-0093 O3).
    const stool = beforeHatch(1.2, 1.4);
    teleport(session, stool.x, stool.z + 1.3, Math.PI);
    steps(session, 2);
    expect(ui.getState().prompt ?? "").toMatch(/closed/i);
    expect(Math.hypot(kenta.position.x - STALL_KEEPERS.kenta.x, kenta.position.z - STALL_KEEPERS.kenta.z)).toBeLessThan(0.5);
  });

  it("loads a game saved on the old hall's roof terrace (v32) with Seki on T1, unhurt, and the bag by Ren", async () => {
    // The migration's places are the content's (persistence knows no map): the bag ends by Ren on the pavilion's roof (stage 3).
    const by = PAVILION_STASHES[TARG_ROOF_STASH.key]!;
    expect(Math.hypot(by.x - TARG_ROOF_STASH.at.x, by.y - TARG_ROOF_STASH.at.y, by.z - TARG_ROOF_STASH.at.z)).toBeLessThan(0.01);
    expect(chunkAt(by.x, by.z)?.id).toBe(by.chunk);
    expect(ALCHEMIA_WAKE.y - groundY(ALCHEMIA_WAKE.x, ALCHEMIA_WAKE.z)).toBeCloseTo(0.05, 2);
    expect(chunkAt(ALCHEMIA_WAKE.x, ALCHEMIA_WAKE.z)?.id).toBe(ALCHEMIA_WAKE.chunk);

    const { session, store } = setup();
    session.newGame();
    steps(session, 2);
    const now = session.sim.snapshot(null, "old", "");
    const roof = MOVED_STASHES[TARG_ROOF_STASH.key]!;
    const entities = [...now.entities.filter((e) => e.key !== "player"), { ...now.entities.find((e) => e.key === "player")!, position: { x: 422.3, y: 7.09, z: 46.1 } }];
    const containers = [{ key: TARG_ROOF_STASH.key, position: { x: roof.x, y: roof.y, z: roof.z }, chunk: roof.chunk, expiresAtTick: Number.MAX_SAFE_INTEGER, lines: TARG_ROOF_STASH.lines }];
    const text = JSON.stringify({ ...now, version: 32, entities, domain: { ...now.domain, loot: { ...now.domain.loot, containers } }, streaming: { loadedChunks: ["krakowskie-2-1"] } });
    await store.put("old", JSON.stringify({ format: "seki-save", checksum: checksum(text), payload: text }));
    expect(await session.saves.loadAsync("old")).toBe(true);
    expect(SAVE_SCHEMA_VERSION).toBeGreaterThanOrEqual(33);
    const p = session.sim.player()!;
    expect({ x: p.position.x, z: p.position.z }).toEqual({ x: ALCHEMIA_WAKE.x, z: ALCHEMIA_WAKE.z });
    const hp = p.health!.current;
    steps(session, 30);
    expect(p.position.y).toBeCloseTo(groundY(ALCHEMIA_WAKE.x, ALCHEMIA_WAKE.z), 1);
    expect(p.health!.current).toBe(hp);
    const bag = session.sim.domain.loot.containers.find((c) => c.key === TARG_ROOF_STASH.key)!;
    expect(bag.position).toEqual(TARG_ROOF_STASH.at);
  });

  it("loads a game saved in the old market on Aleja Tysiąclecia (v28) with Seki on the avenue and its people in the food hall", async () => {
    const { session, store } = setup();
    session.newGame();
    steps(session, 2);
    const now = session.sim.snapshot(null, "old", "");
    const entities = [
      ...now.entities.filter((e) => e.key !== "player"),
      { ...now.entities.find((e) => e.key === "player")!, position: { x: 775, y: -7.9, z: 319.6 } },
      { key: "oyaji", position: { x: 769, y: -20.6, z: 326.6 }, yaw: 0, pitch: 0, hp: 120, cooldown: 0, alerted: false },
    ];
    const text = JSON.stringify({ ...now, version: 28, entities, streaming: { loadedChunks: ["podzamcze-1-0"] } });
    await store.put("old", JSON.stringify({ format: "seki-save", checksum: checksum(text), payload: text }));
    expect(await session.saves.loadAsync("old")).toBe(true);
    const p = session.sim.player()!;
    expect({ x: p.position.x, z: p.position.z }).toEqual({ x: OLD_MARKET_WAKE.x, z: OLD_MARKET_WAKE.z });
    steps(session, 30);
    expect(p.position.y).toBeCloseTo(groundY(OLD_MARKET_WAKE.x, OLD_MARKET_WAKE.z), 1);
    walkToKeeper(session, "oyaji");
    const oyaji = [...session.sim.world].find((e) => e.key === "oyaji")!;
    expect(Math.hypot(oyaji.position.x - STALL_KEEPERS.oyaji.x, oyaji.position.z - STALL_KEEPERS.oyaji.z)).toBeLessThan(0.5);
    expect(TARG_OVERPASS_STASH.at.z).toBeGreaterThan(FOODHALL.maxZ);
  });
});
