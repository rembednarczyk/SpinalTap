import { describe, expect, it } from "vitest";
import { oncomingRun } from "./police-pit-oncoming-scene";

/*
 * The draw up onto the other way's lane with a car oncoming on it (ADR-0116 stage 6f): the unit reads the lane ahead
 * for `ONCOMING_TIME` (4 s) at the sum of both speeds (26 m/s at 13 m/s each: 104 m past her front bumper). Lubartowska,
 * one lane each way, the unit 12 m behind her; without the oncoming car its PIT begins after 3.7 s (stage 6f's measure).
 * Near: it keeps to its column until the car is past. Just inside the 4 s (200 m: in reach of it 3.6 s on, before the
 * PIT): out beside her, then back behind her as it comes, no touch. Just past (230 m): its PIT at 3.7 s, no touch.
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
});
