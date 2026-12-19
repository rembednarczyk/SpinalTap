import { describe, expect, it } from "vitest";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { nearestPatrol } from "../src/systems/police-answer";
import type { SimContext } from "../src/world/context";
import { patrolBeats, patrolId, patrolOn } from "../src/world/police-patrol";

/*
 * A unit on a call taking over a patrol on the street (ADR-0116, G-1656): the traffic is not saved (ADR-0050), so a loaded
 * game answers from the patrol's timetable; one on time answers from it as well, not from the rounding of its steps, or the
 * two games part at the call. One off its timetable (held up, following her) answers from where it is.
 */
const clock = { seconds: 12 * 3600 + 17 };
const ctxOf = (vehicles: readonly unknown[]) => ({ seed: 7, state: { domain: { clock } }, world: { with: () => ({ entities: vehicles }) } }) as unknown as SimContext;

describe("a unit taking over a patrol on the street (G-1656)", () => {
  const unit = patrolBeats()[0]!.unit;
  const due = patrolOn(7, unit, clock);
  const goal = { route: due.route, s: Math.min(due.s + 60, TRAFFIC_ROUTES[due.route]!.length - 1) };
  const live = (s: number) => ({ id: patrolId(unit), vehicle: { route: due.route, s, patrol: { unit, follow: 0 } } });

  it("on its timetable to the rounding of its steps, answers as a loaded game without it does", () => {
    const none = nearestPatrol(ctxOf([]), goal, [unit]);
    expect(none).not.toBeNull();
    const got = nearestPatrol(ctxOf([live(due.s + 4e-13)]), goal, [unit]);
    expect(got!.path).toEqual(none!.path);
  });

  it("off its timetable, answers from where it is", () => {
    const none = nearestPatrol(ctxOf([]), goal, [unit]);
    const held = nearestPatrol(ctxOf([live(due.s - 5)]), goal, [unit]);
    expect(held!.path.length).toBeCloseTo(none!.path.length + 5, 6);
  });
});
