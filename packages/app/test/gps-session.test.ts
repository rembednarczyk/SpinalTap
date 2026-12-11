import { beforeAll, describe, expect, it } from "vitest";
import { QUEST_MIRROR, contractTag } from "@seki/core";
import { MemorySaveStore } from "@seki/persistence";
import { CONTRACT_SITE_SPAWNS, FIXER_SPAWN } from "@seki/sim";
import { patchUi } from "@seki/ui";
import { gpsGoal } from "../src/controllers/gps-controller";
import { createGpsTracker } from "../src/gps/gps-tracker";
import { BLOCKED, OPEN, WALK, type WalkGrid } from "../src/gps/walk-grid";
import {
  CITY_BUILD_MS,
  buildCity,
  objective,
  playActOne,
  playFirstContract,
  setup,
  shootDown,
  steps,
  talkToKaito,
  teleport,
} from "./story-helpers";

/*
 * The GPS (ADR-0106 stage 1): the route is searched when the goal moves or the player strays,
 * cut to what is left each frame, gone on arrival; in the session the player's own waypoint comes
 * first, the shown quest step's character otherwise, and nothing leads to a hidden mark.
 */

/** A 40 × 20 m field with a wall across it but for a gap at its north end. */
const field = (): WalkGrid => {
  const w = 20;
  const h = 10;
  const cost = new Uint8Array(w * h).fill(WALK);
  for (let r = 0; r < h - 2; r++) cost[r * w + 10] = BLOCKED;
  cost[0] = OPEN;
  return { minX: 0, minZ: 0, w, h, cost };
};

describe("the GPS tracker", () => {
  it("searches once while the player keeps to the route, and again once they stray from it", () => {
    let searches = 0;
    const g = field();
    const track = createGpsTracker(() => {
      searches++;
      return g;
    });
    const goal = { x: 38, z: 2, to: "waypoint" as const };
    const first = track({ x: 2, z: 2 }, goal);
    expect(first?.points.slice(0, 2)).toEqual([2, 2]);
    // Round the wall's north end, then down to the goal.
    expect(first?.points.some((v, k) => k % 2 === 1 && v > 15)).toBe(true);
    expect(track({ x: 2, z: 2 }, goal)).toBe(first);
    // A few metres on along the route: still the same search, the route shorter.
    const on = track({ x: 4, z: 6 }, goal);
    expect(searches).toBe(1);
    expect(on?.length).toBeLessThan(first?.length ?? 0);
    // Back at the start, on it: no search. Then up the west edge, 17 m off it: a new one.
    track({ x: 2, z: 2 }, goal);
    expect(searches).toBe(1);
    track({ x: 2, z: 19 }, goal);
    expect(searches).toBe(2);
  });

  it("searches again when the goal moves past its grid, not for a step about it", () => {
    let searches = 0;
    const g = field();
    const track = createGpsTracker(() => {
      searches++;
      return g;
    });
    track({ x: 2, z: 2 }, { x: 38, z: 2, to: "quest" });
    track({ x: 2, z: 2 }, { x: 39, z: 2.5, to: "quest" });
    expect(searches).toBe(1);
    track({ x: 2, z: 2 }, { x: 30, z: 2, to: "quest" });
    expect(searches).toBe(2);
  });

  it("is done near the goal, and has nothing to show without a way there", () => {
    const g = field();
    const track = createGpsTracker(() => g);
    expect(track({ x: 34, z: 2 }, { x: 38, z: 2, to: "waypoint" })).toBeNull();
    const sealed: WalkGrid = { ...g, cost: g.cost.map((c, i) => (i % g.w === 10 ? BLOCKED : c)) };
    expect(createGpsTracker(() => sealed)({ x: 2, z: 2 }, { x: 38, z: 2, to: "waypoint" })).toBeNull();
  });

  it("leads to the waypoint first, then the quest's character, then the nearest target area; only the waypoint when marks are off", () => {
    const quest = { id: "quest:ume", kind: "quest" as const, x: 328, z: -77 };
    const far = { id: "a", kind: "target" as const, x: 900, z: 0, radius: 10 };
    const near = { id: "b", kind: "target" as const, x: 120, z: 0, radius: 10 };
    const me = { x: 100, z: 0 };
    expect(gpsGoal({ x: 1, z: 2 }, [quest, near], me, true)).toEqual({ x: 1, z: 2, to: "waypoint" });
    expect(gpsGoal(null, [near, quest], me, true)).toEqual({ x: 328, z: -77, to: "quest" });
    expect(gpsGoal(null, [far, near], me, true)).toEqual({ x: 120, z: 0, to: "target" });
    expect(gpsGoal(null, [quest], me, false)).toBeNull();
    expect(gpsGoal({ x: 1, z: 2 }, [quest], me, false)).toEqual({ x: 1, z: 2, to: "waypoint" });
  });
});

describe("the GPS in the game (ADR-0106)", () => {
  // The city is built once for the file, not in the first test's time (ADR-0083, as #1451).
  beforeAll(buildCity, CITY_BUILD_MS);
  it("leads from the deptak to the player's waypoint, drops it on arrival, then leads to Ume for act II", () => {
    const { session, ui, render } = setup(new MemorySaveStore());
    playActOne(session, ui, render, [0, 0, 0]);
    expect(session.sim.domain.quests[QUEST_MIRROR.id]?.status).toBe("active");
    // The deptak at Krakowskie Przedmieście, 130 m west of Ume's spot.
    teleport(session, 200, -60);
    steps(session, 2);
    expect(ui.getState().mapRoute?.to).toBe("quest");
    session.intents.setWaypoint(250, -56);
    steps(session, 2);
    expect(ui.getState().mapWaypoint).toEqual({ x: 250, z: -56 });
    const route = ui.getState().mapRoute;
    expect(route?.to).toBe("waypoint");
    // It ends at the waypoint, or at the open cell nearest to it when it was put on something solid.
    const end = route?.points.slice(-2) ?? [];
    expect(Math.hypot((end[0] ?? 0) - 250, (end[1] ?? 0) + 56)).toBeLessThan(4);
    expect(route?.length).toBeGreaterThanOrEqual(40);
    expect(route?.length).toBeLessThanOrEqual(60);
    // Arrived: the waypoint is gone and the route goes on to the quest's character.
    teleport(session, 246, -56);
    steps(session, 2);
    expect(ui.getState().mapWaypoint).toBeNull();
    expect(ui.getState().mapRoute?.to).toBe("quest");
    // The markers setting off: no route to the quest's mark.
    patchUi(ui, { settings: { ...ui.getState().settings, mapMarkers: false } });
    steps(session, 2);
    expect(ui.getState().mapRoute).toBeNull();
  }, 120_000);

  it("G-1072: leads back to Kaito once the contract's targets are down", () => {
    const { session, ui } = setup(new MemorySaveStore());
    playFirstContract(session, ui);
    talkToKaito(session);
    session.intents.choose(0); // "Biorę robotę."
    session.intents.closeDialogue();
    steps(session, 1);
    const contract = session.sim.domain.contracts.active!;
    const site = CONTRACT_SITE_SPAWNS[contract.siteId][0]!;
    teleport(session, site.x, site.z - 3);
    steps(session, 2);
    for (const e of [...session.sim.world].filter((x) => x.tag === contractTag(contract.id))) shootDown(session, e.key!);
    steps(session, 2);
    expect(session.sim.domain.contracts.active?.status).toBe("cleared");
    expect(objective(ui)).toContain("Go back to Kaito");
    const kaito = [...session.sim.world].find((e) => e.key === "fixer")?.position ?? FIXER_SPAWN.position;
    const route = ui.getState().mapRoute;
    expect(route?.to).toBe("quest");
    // Kaito stands inside the bar, which the walking grid has not got: the route ends by it.
    const end = route?.points.slice(-2) ?? [];
    expect(Math.hypot((end[0] ?? 0) - kaito.x, (end[1] ?? 0) - kaito.z)).toBeLessThan(20);
  }, 60_000);

  // G-1073: Kaito's first contract far from the bar (the east lot, the wreck by the south gate,
  // under the Kanałowa footbridge 382 m off), its chunk asleep at the acceptance: the map and the
  // GPS take the site from the job, not from its gangers, which are not in the world yet.
  it.each([2, 3, 6])("G-1073: marks a far contract's site and leads there from its acceptance (seed %i)", (seed) => {
    const { session, ui } = setup(new MemorySaveStore(), undefined, seed);
    playFirstContract(session, ui);
    talkToKaito(session);
    session.intents.choose(0); // "Biorę robotę."
    session.intents.closeDialogue();
    steps(session, 2);
    const contract = session.sim.domain.contracts.active!;
    expect([...session.sim.world].filter((e) => e.tag === contractTag(contract.id))).toEqual([]);
    const site = CONTRACT_SITE_SPAWNS[contract.siteId][0]!;
    const area = ui.getState().mapMarkers.filter((m) => m.kind === "target");
    expect(area).toHaveLength(1);
    expect(Math.hypot((area[0]?.x ?? 0) - site.x, (area[0]?.z ?? 0) - site.z)).toBeLessThan(area[0]?.radius ?? 0);
    const route = ui.getState().mapRoute;
    expect(route?.to).toBe("target");
    const end = route?.points.slice(-2) ?? [];
    expect(Math.hypot((end[0] ?? 0) - site.x, (end[1] ?? 0) - site.z)).toBeLessThan(20);
  }, 60_000);

  it("forgets the waypoint on a new game", () => {
    const { session, ui } = setup(new MemorySaveStore());
    session.intents.newGame();
    session.intents.setWaypoint(250, -56);
    expect(ui.getState().mapWaypoint).not.toBeNull();
    session.intents.newGame();
    expect(ui.getState().mapWaypoint).toBeNull();
  }, 60_000);
});
