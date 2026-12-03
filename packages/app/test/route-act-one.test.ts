import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { SIM_HZ } from "@seki/sim";
import { type Leg, RouteWalker } from "./route-walker";
import { playActOne, setup } from "./story-helpers";

/*
 * T1 of docs/plany/trasa-2h.md: act I from a new game to its ending as a player plays it, on
 * foot along the GPS route (ADR-0106) instead of the teleports of m3-loop. Pattern: the playtest
 * script of a vertical slice's critical path (a fixed run of goals with a measure at each step),
 * played by a bot (`RouteWalker`) through the same story helpers (`playActOne`). It asserts only
 * that the route can be walked to the end of the act without getting stuck, a guard against map
 * changes that cut it; the times go to the report (the console and `reports/route-act-one-<seed>.json`)
 * and get thresholds after the user's first playtest.
 */

const row = (l: Leg) => ({
  leg: l.label,
  objective: l.objective.slice(0, 48),
  "time s": Math.round((l.endTick - l.startTick) / SIM_HZ),
  "walked m": Math.round(l.walked),
  "gps m": l.gps ?? "-",
  "straight m": l.straight,
  waypoint: l.waypoint ? "yes" : l.moot ? "moot" : "",
  stalls: l.stalls.map((s) => `${s.stuck ? "STUCK " : ""}${s.seconds}s@${s.x},${s.z}`).join(" "),
  hints: l.hints.length ? `${l.hints.length} (${l.hints.join(" ")})` : "0",
  "damage hp": Math.round(l.damage),
  fight: l.fight
    ? `${l.fight.enemies} en, ${Math.round(l.fight.seconds)} s, ${Math.round(l.fight.damage)} hp${l.fight.rescues ? `, ${l.fight.rescues} rescued` : ""}${l.fight.resupplies ? `, ${l.fight.resupplies} resupplied` : ""}${l.fight.helper ? ", helper" : ""}`
    : "",
});

const REPORT = fileURLToPath(new URL("../../../reports/", import.meta.url));

/** Act I on foot with the run's `seed` (it picks the Echo contract's site); the legs go to the report. */
const walkActOne = (seed: number) => {
  const { session, ui, render } = setup(undefined, undefined, seed);
  const walker = new RouteWalker(ui);
  let failure: unknown = null;
  try {
    playActOne(session, ui, render, [0, 0, 0], walker);
  } catch (e) {
    failure = e;
  }
  walker.finish(session);
  const total = { seed, "time s": Math.round(session.sim.tick / SIM_HZ), "walked m": Math.round(walker.legs.reduce((n, l) => n + l.walked, 0)) };
  console.table(walker.legs.map(row));
  console.log("route T1 total", total, failure ? String(failure) : "");
  mkdirSync(REPORT, { recursive: true });
  writeFileSync(`${REPORT}route-act-one-${seed}.json`, JSON.stringify({ total, failure: failure ? String(failure) : null, legs: walker.legs }, null, 2));
  expect(failure, String(failure)).toBeNull();
  expect(walker.legs.flatMap((l) => l.stalls.filter((s) => s.stuck))).toEqual([]);
  // G-1072, G-1073: the GPS leads to everyone and everywhere the story sends her, the contract's
  // site too while its chunk is still asleep: no leg needs her own waypoint (but one whose goal
  // the story left behind before she set off, `Leg.moot`).
  expect(walker.legs.filter((l) => l.waypoint).map((l) => `${l.label}: ${l.objective}`)).toEqual([]);
  expect(session.sim.domain.story.ending).toBe("aya");
};

describe("route T1: act I on foot along the GPS (docs/plany/trasa-2h.md)", () => {
  it("walks from waking up at Mori's through the courier and Echo (the car wash yard) to the end of act I, never stuck", () => {
    walkActOne(77);
  }, 60_000);

  // G-1071: the Echo contract under the Kanałowa footbridge; the GPS led through Alchemia's glass
  // pavilion, which the walking grid left open, and she was stuck against it at (427; -4).
  it("G-1071: walks to the contract under the footbridge past Alchemia's pavilion", () => {
    walkActOne(2);
  }, 60_000);
});
