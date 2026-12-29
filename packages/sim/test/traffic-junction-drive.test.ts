import { describe, expect, it } from "vitest";
import { drive, driving, readAt } from "./traffic-drive";

/**
 * The traffic driving through the junctions the lanes now turn at (ADR-0055), against the city
 * before them (7e034bb, the verifier's probe of G-006): no vehicle stacked in one of its own route,
 * no more vehicles driving into each other, no more held up on the way. 3 Maja's part is in
 * `traffic-junction-maja.test.ts`, the rest in `traffic-junction-meets.test.ts`.
 */

/** The city before the turns (7e034bb), the same minute: collisions and vehicle-seconds stood. */
const BEFORE: readonly (readonly [string, number, number, number, number, number])[] = [
  ["Mełgiewska and Aleja Andersa", 3, 2401, 282, 12, 348],
  ["Mełgiewska and Aleja Andersa", 7, 2401, 282, 12, 338],
  ["Peowiaków and Kołłątaja", 3, -98.7, -168.6, 0, 0],
  ["Peowiaków and Kołłątaja", 7, -98.7, -168.6, 0, 0],
];

/** Mełgiewska at Andersa, each seed driven once for all the tests below: after its first 20 s and after the minute (G-2248). */
const melgiewska = readAt(
  (seed) => driving(seed, 2401, 282, undefined, (id) => id.includes("Aleja Władysława Andersa#nabrzeze-0-1.0:") || id.endsWith(">Mełgiewska#nabrzeze-0-1.3:0")),
  [20, 60],
);

describe("the traffic through the junctions (ADR-0055, G-006)", () => {
  it.each(BEFORE)("by %s (seed %i): none in one of its own route, no more collisions or hold-ups than before", (_, seed, x, z, collisions, stood) => {
    const after = x === 2401 ? melgiewska(seed, 60) : drive(seed, x, z);
    expect(after.stacked).toBe(0);
    expect(after.collisions).toBeLessThanOrEqual(collisions);
    expect(after.stood).toBeLessThanOrEqual(stood);
  }, 120_000);

  // Aleja Andersa runs into Mełgiewska's eastbound lanes at 30 degrees, and they do not split there: no lane started by
  // Andersa's ends, so the first car of each of its lanes stood on the end in view for good, the rest of the lane queued
  // behind it and the queue held up Mełgiewska's westbound lanes it crosses 45 m back (G-1597). Its lanes now merge into
  // Mełgiewska's; one coming in no longer waits for a car that stands short of its body giving way to it; and a car held
  // up past half its lane no longer reads as ahead of its timetable and stands on, on the crossing too. Measured before
  // the fix over seeds 1, 3 and 5, the vehicles of Andersa's lanes and of Mełgiewska's westbound one through the
  // crossing: 342-519 vehicle-seconds stood (median 445) and 43-52 s the longest (median 47); after it 12-86 and 4-10
  // (medians 38 and 4).
  it("by Mełgiewska and Aleja Andersa, three seeds: Andersa's lanes merge into Mełgiewska's, none of them stands on its end (G-1597)", () => {
    const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[1]!;
    const runs = [1, 3, 5].map((seed) => melgiewska(seed, 60).held);
    // The longest of each seed, not their median: one merge where two stood for good shows in one seed (seed 1, 30 s).
    expect(Math.max(...runs.map((r) => r.longest)), `longest by seed: ${runs.map((r) => r.longest.toFixed(1)).join(", ")}`).toBeLessThanOrEqual(15);
    expect(median(runs.map((r) => r.stood)), `stood by seed: ${runs.map((r) => r.stood.toFixed(1)).join(", ")}`).toBeLessThanOrEqual(80);
  }, 240_000);

  // Mełgiewska × Andersa, the bodies of crossing vehicles read (G-1458): a bus stood at the crossing for a car on its
  // line, the car for the bus's body in its way (seed 2), and a car stood for one held on its lane's end in the junction,
  // which never clears it (seed 5); each stood for good, the street queued behind it (measured before the fix: 13.2 and
  // 15.0 s of these 20, after it 9.2 and 4.6, on main 4.8 and 9.9). Twenty seconds: it stands from the fifth.
  it("by Mełgiewska at Andersa: no vehicle waits for good for one waiting for it, nor for one held on its lane's end (G-1458)", () => {
    const longest = [2, 5].map((seed) => melgiewska(seed, 20).longest);
    expect(Math.max(...longest), `longest stood (s) by seed: ${longest.join(", ")}`).toBeLessThan(11);
  }, 40_000);
});
