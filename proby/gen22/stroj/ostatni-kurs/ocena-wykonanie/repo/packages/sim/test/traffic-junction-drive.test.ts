import { describe, expect, it } from "vitest";
import { drive, standing } from "./traffic-drive";

/**
 * The traffic driving through the junctions the lanes now turn at (ADR-0055), against the city
 * before them (7e034bb, the verifier's probe of G-006): no vehicle stacked in one of its own route,
 * no more vehicles driving into each other, no more held up on the way.
 */

/** The city before the turns (7e034bb), the same minute: collisions and vehicle-seconds stood. */
const BEFORE: readonly (readonly [string, number, number, number, number, number])[] = [
  ["Mełgiewska and Aleja Andersa", 3, 2401, 282, 12, 348],
  ["Mełgiewska and Aleja Andersa", 7, 2401, 282, 12, 338],
  ["Peowiaków and Kołłątaja", 3, -98.7, -168.6, 0, 0],
  ["Peowiaków and Kołłątaja", 7, -98.7, -168.6, 0, 0],
  ["3 Maja", 3, -105, 90, 6, 59],
  ["3 Maja", 7, -105, 90, 2, 40],
];

describe("the traffic through the junctions (ADR-0055, G-006)", () => {
  it.each(BEFORE)("by %s (seed %i): none in one of its own route, no more collisions or hold-ups than before", (_, seed, x, z, collisions, stood) => {
    const after = drive(seed, x, z);
    expect(after.stacked).toBe(0);
    expect(after.collisions).toBeLessThanOrEqual(collisions);
    expect(after.stood).toBeLessThanOrEqual(stood);
  }, 120_000);

  // Ruska and Lwowska with the player off the road, 14 m west of Ruska's southbound lane. With her on it
  // (25 m south of the junction, as above) its vehicles stopped for her 3-4 s each and queued behind,
  // and the vehicle-seconds stood (51-137 s over seeds 2-8, against 113 and 106 measured before the
  // turns) counted how many came along that minute, not hold-ups at the junction (seed review 30.11,
  // point 7). Ruska's westbound left lane changed onto the right one along the eastbound left lane,
  // 0.3-0.7 m off it, 55 m west of Lwowska: two cars met nose to nose there, each giving way to the
  // other, and stood for good (G-1081; measured before the fix with the player off the road: seeds 8
  // and 9, 227 and 201 vehicle-seconds, one vehicle the whole minute). Seed 10 caught G-999 the
  // same way (without its rule: 200 vehicle-seconds, one vehicle 47 s, 2 stacked). After the fix,
  // over 12 seeds: 0-9.6 vehicle-seconds stood, 0-2 collisions in the traffic's reach.
  it.each([8, 9, 10])("by Ruska and Lwowska, the player off the road (seed %i): none in one of its own route, few collisions, no vehicle held up (G-1081, G-999)", (seed) => {
    const after = drive(seed, 1081, 448, { x: 1067, z: 423 });
    expect(after.stacked).toBe(0);
    expect(after.collisions).toBeLessThanOrEqual(5);
    expect(after.longest).toBeLessThanOrEqual(20);
    expect(after.stood).toBeLessThanOrEqual(20);
  }, 120_000);

  // 3 Maja's left lane shifts across into the lane its right one turns out of into Żołnierzy
  // Niepodległej: vehicles appeared beside one on its way there and drove into it (G-075; measured
  // before the fix: 3 collisions in these seeds, 8 with Krakowskie reaching z = -270).
  it("by 3 Maja at Żołnierzy Niepodległej, a dozen seeds: no two vehicles meet (G-075)", () => {
    const collisions = Array.from({ length: 12 }, (_, k) => drive(k + 1, -105, 90).collisions);
    expect(collisions).toEqual(Array.from({ length: 12 }, () => 0));
  }, 240_000);

  // Aleja Andersa runs into Mełgiewska's eastbound lanes at 30 degrees, and they do not split there: no lane started by
  // Andersa's ends, so the first car of each of its lanes stood on the end in view for good, the rest of the lane queued
  // behind it and the queue held up Mełgiewska's westbound lanes it crosses 45 m back (G-1597). Its lanes now merge into
  // Mełgiewska's; one coming in no longer waits for a car that stands short of its body giving way to it; and a car held
  // up past half its lane no longer reads as ahead of its timetable and stands on, on the crossing too. Measured before
  // the fix over seeds 1, 3 and 5, the vehicles of Andersa's lanes and of Mełgiewska's westbound one through the
  // crossing: 342-519 vehicle-seconds stood (median 445) and 43-52 s the longest (median 47); after it 12-86 and 4-10
  // (medians 38 and 4).
  it("by Mełgiewska and Aleja Andersa, three seeds: Andersa's lanes merge into Mełgiewska's, none of them stands on its end (G-1597)", () => {
    const of = (id: string) => id.includes("Aleja Władysława Andersa#nabrzeze-0-1.0:") || id.endsWith(">Mełgiewska#nabrzeze-0-1.3:0");
    const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[1]!;
    const runs = [1, 3, 5].map((seed) => standing(seed, 2401, 282, of));
    // The longest of each seed, not their median: one merge where two stood for good shows in one seed (seed 1, 30 s).
    expect(Math.max(...runs.map((r) => r.longest)), `longest by seed: ${runs.map((r) => r.longest.toFixed(1)).join(", ")}`).toBeLessThanOrEqual(15);
    expect(median(runs.map((r) => r.stood)), `stood by seed: ${runs.map((r) => r.stood.toFixed(1)).join(", ")}`).toBeLessThanOrEqual(80);
  }, 240_000);

  // Cicha's 90-degree bend and Kołłątaja's at Zesłańców Sybiru: a vehicle's body turns at once with
  // its lane there and swings across the lane coming the other way, by centimetres short of the
  // vehicle on it (G-744; measured before the fix: 1 at Cicha in seeds 2, 8 and 30, 3 in seed 26,
  // and 1 at Kołłątaja in seed 10).
  it.each([
    ["Cicha", -188, 152, [2, 8, 26, 30]],
    ["Kołłątaja at Zesłańców Sybiru", -108, -149, [10]],
  ] as const)("by the bend of %s, the seeds that met there: no two vehicles meet (G-744)", (_, x, z, seeds) => {
    expect(seeds.map((seed) => drive(seed, x, z).collisions)).toEqual(seeds.map(() => 0));
  }, 240_000);

  // Mełgiewska × Andersa, the bodies of crossing vehicles read (G-1458): a bus stood at the crossing for a car on its
  // line, the car for the bus's body in its way (seed 2), and a car stood for one held on its lane's end in the junction,
  // which never clears it (seed 5); each stood for good, the street queued behind it (measured before the fix: 13.2 and
  // 15.0 s of these 20, after it 9.2 and 4.6, on main 4.8 and 9.9). Twenty seconds: it stands from the fifth.
  it("by Mełgiewska at Andersa: no vehicle waits for good for one waiting for it, nor for one held on its lane's end (G-1458)", () => {
    const longest = [2, 5].map((seed) => drive(seed, 2401, 282, undefined, 20).longest);
    expect(Math.max(...longest), `longest stood (s) by seed: ${longest.join(", ")}`).toBeLessThan(11);
  }, 40_000);
});
