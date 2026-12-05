import { describe, expect, it } from "vitest";
import type { ClockPort } from "@seki/core";
import { PLAYER_SPAWN } from "@seki/sim";
import type { MapRouteVm } from "@seki/ui";
import { type GpsGoal, createGpsTracker } from "../src/gps/gps-tracker";
import { findRoute, routeSteps } from "../src/gps/route";
import { buildWalkGrid, pagedWalkGrid } from "../src/gps/walk-pages";

/*
 * The GPS route's search spread over frames (ADR-0115 B3, Time Slicing): it pauses after each page
 * of the walking grid it paints, a tracker with a clock runs it in a slice of each frame and shows
 * the route found before until the new one is found, and the route is the one found at once.
 */

const START = { x: PLAYER_SPAWN.position.x, z: PLAYER_SPAWN.position.z };
/** The far corner of Podzamcze: the first route there paints some 40 pages (ADR-0115 B2). */
const FAR = { x: 1100, z: 770 };
const NEAR = { x: 328, z: -77 };

/** A clock that moves `ms` each time it is read: a step of the search takes at least that. */
const tickingClock = (ms = 1): ClockPort => {
  let t = 0;
  return { now: () => (t += ms) };
};

describe("the GPS route's search in slices (ADR-0115 B3)", () => {
  const whole = buildWalkGrid();

  it("pauses after every page it paints, and ends with the route found at once", () => {
    const g = pagedWalkGrid();
    const steps = routeSteps(g, START, FAR);
    let pauses = 0;
    let most = 0;
    let before = g.paints();
    for (let s = steps.next(); ; s = steps.next()) {
      most = Math.max(most, g.paints() - before);
      before = g.paints();
      if (s.done) {
        expect(s.value).toEqual(findRoute(whole, START, FAR));
        break;
      }
      pauses++;
    }
    // A cell at a page's corner paints its page and the three round it at once.
    expect(most).toBeLessThanOrEqual(4);
    expect(g.paints()).toBeGreaterThan(20);
    expect(pauses).toBeGreaterThanOrEqual(g.paints() / 4);
  });

  it("starts again when a search at once took its buffers, and finds the same route", () => {
    const g = pagedWalkGrid();
    const steps = routeSteps(g, START, FAR);
    for (let i = 0; i < 12; i++) expect(steps.next().done).toBe(false);
    expect(findRoute(g, START, NEAR)).toEqual(findRoute(whole, START, NEAR));
    let s = steps.next();
    while (!s.done) s = steps.next();
    expect(s.value).toEqual(findRoute(whole, START, FAR));
  });

  it("with a clock, takes frames over a far route, shows the route found before until it ends, then the route found at once", () => {
    const clock = tickingClock();
    const g = pagedWalkGrid();
    const track = createGpsTracker(() => g, clock);
    const near: GpsGoal = { ...NEAR, to: "quest" };
    let first: MapRouteVm | null = null;
    for (let frame = 0; !first && frame < 500; frame++) first = track(START, near);
    expect(first?.to).toBe("quest");
    const far: GpsGoal = { ...FAR, to: "waypoint" };
    const shown: (MapRouteVm | null)[] = [];
    while (shown.at(-1)?.to !== "waypoint" && shown.length < 5000) shown.push(track(START, far));
    // The far route's pages over many frames, the quest's route on screen meanwhile.
    expect(shown.length).toBeGreaterThan(10);
    expect(shown.slice(0, -1).every((r) => r === first)).toBe(true);
    expect(shown.at(-1)?.points.slice(2)).toEqual(findRoute(whole, START, FAR)?.points.slice(2));
  });

  it("takes a step a frame however slow the frames are", () => {
    // A second a read: the slice is over before the first step.
    const g = pagedWalkGrid();
    const track = createGpsTracker(() => g, tickingClock(1000));
    let frames = 0;
    while (track(START, { ...NEAR, to: "quest" }) === null && frames < 5000) frames++;
    expect(frames).toBeGreaterThan(0);
    expect(frames).toBeLessThan(5000);
  });

  it("without a clock, finds a route in the frame it is asked for", () => {
    const track = createGpsTracker(() => pagedWalkGrid());
    expect(track(START, { ...FAR, to: "waypoint" })?.to).toBe("waypoint");
  });
});
