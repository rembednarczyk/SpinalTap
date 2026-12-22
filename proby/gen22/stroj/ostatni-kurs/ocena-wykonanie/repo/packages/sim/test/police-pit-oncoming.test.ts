import { describe, expect, it } from "vitest";
import { STRAIGHTS, approachScene } from "./police-pit-approach-scene";
import { oncomingRun, sedanOnLeft } from "./police-pit-oncoming-scene";

/*
 * The draw up onto the other way's lane with a car oncoming on it (ADR-0116 stage 6f): the unit reads the lane ahead
 * for `ONCOMING_TIME` (4 s) at the sum of both speeds (26 m/s at 13 m/s each: 104 m past her front bumper). Lubartowska,
 * one lane each way, the unit 12 m behind her; without the oncoming car its PIT begins after 3.7 s (stage 6f's measure).
 * Near: it keeps to its column until the car is past. Just inside the 4 s (200 m: in reach of it 3.6 s on, before the
 * PIT): out beside her, then back behind her as it comes, no touch. Just past (230 m): its PIT at 3.7 s, no touch.
 * Her way's lane (Al. Tysiąclecia's on her left) is read as before stage 6f's fix, to her front bumper only.
 */

/** Its PIT's start without the oncoming car (s), and its spread here. */
const PIT_AT = 3.7;
/** Off her line to her left within this it keeps to her lane (m; the other way's lane is 3–4 m off). */
const IN_LANE = 1;

describe("the draw up with a car oncoming on the other way's lane (ADR-0116 stage 6f)", () => {
  it("near (90 m, at 13 and 9 m/s): it keeps to her lane until the car is past, no touch", () => {
    for (const v of [13, 9]) {
      const r = oncomingRun(90, { speed: v, oncoming: v, seconds: 7 });
      expect(r.hit).toBe(-1);
      expect(r.passed).toBeGreaterThan(0);
      expect(r.passing).toBeLessThan(IN_LANE);
      expect(r.pit).toBe(-1);
    }
  });

  it("just inside 4 s (200 m): out beside her, back in her lane as the car comes, no touch, no PIT before it is past", () => {
    const r = oncomingRun(200, { seconds: 9 });
    expect(r.out).toBeGreaterThan(3);
    expect(r.hit).toBe(-1);
    expect(r.passed).toBeGreaterThan(0);
    expect(r.passing).toBeLessThan(IN_LANE);
    expect(r.pit < 0 || r.pit > r.passed).toBe(true);
  });

  it("just past 4 s (230 m): its PIT as without the car, no touch", () => {
    const r = oncomingRun(230, { seconds: 8 });
    expect(r.pit).toBeCloseTo(PIT_AT, 0);
    expect(r.hit).toBe(-1);
  });

  it("the oncoming car keeps to its lane: within 0.5 m of its axis over its first 100 m (G-1858)", () => {
    // Driven straight on from its start it went 1.0 m (230 m on) and 2.3 m (150 m on) off its axis, onto the unit's lane.
    for (const [ahead, v, seconds] of [[230, 13, 8], [150, 9, 12]] as const) {
      expect(oncomingRun(ahead, { speed: v, oncoming: v, seconds }).astray).toBeLessThanOrEqual(0.5);
    }
  });

  it("G-1838's draw up (her and the car at 9 m/s, 150 and 160 m on): the car keeping to its lane, no touch", () => {
    // Driven straight on it came onto the unit's lane and touched it 10.5 s and 11.6 s on, past its PIT.
    for (const ahead of [150, 160]) expect(oncomingRun(ahead, { speed: 9, oncoming: 9, seconds: 12 }).hit).toBe(-1);
  });

  it("her way's lane is read to her front bumper only: a car standing 30 m on on it leaves the unit's wheel over to it", () => {
    const s = approachScene(STRAIGHTS[0]!);
    sedanOnLeft(s, STRAIGHTS[0]!, 30, "same");
    s.step();
    // Positive steer turns left.
    expect(s.units[0]!.input.steer).toBeGreaterThan(0.2);
  });
});
