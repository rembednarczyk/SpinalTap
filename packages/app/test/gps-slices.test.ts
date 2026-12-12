import { describe, expect, it } from "vitest";
import type { ClockPort } from "@seki/core";
import { MAP_CHUNKS, PLAYER_SPAWN, WORLD_METRO } from "@seki/sim";
import { type MapMarkerVm, type MapRouteVm, createUiStore } from "@seki/ui";
import { GpsController } from "../src/controllers/gps-controller";
import { type GpsGoal, createGpsTracker, gpsSlice } from "../src/gps/gps-tracker";
import { findRoute, pullStraight, routeSteps } from "../src/gps/route";
import { BLOCKED, type PageState, WALK, type WalkGrid } from "../src/gps/walk-grid";
import { buildWalkGrid, pagedWalkGrid } from "../src/gps/walk-pages";
import { PAINT_REACH, TOUCH, solidParts } from "../src/gps/walk-paint";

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

/** A walking grid of `pages` × `pages` pages of `size` cells, each page open when first needed, blocked before. */
const toyPages = (size: number, pages: number): WalkGrid & { painted: Set<number> } => {
  const w = size * pages;
  const cost = new Uint8Array(w * w);
  const painted = new Set<number>();
  const need = (c: number, r: number): PageState => {
    const p = Math.floor(r / size) * pages + Math.floor(c / size);
    if (painted.has(p)) return "ready";
    painted.add(p);
    const [c0, r0] = [(p % pages) * size, Math.floor(p / pages) * size];
    for (let rr = r0; rr < r0 + size; rr++) for (let cc = c0; cc < c0 + size; cc++) cost[rr * w + cc] = WALK;
    return "ready";
  };
  return { minX: 0, minZ: 0, w, h: w, cost, need, paints: () => painted.size, painted };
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

  it("shows no route found from far off while it searches from where the player was moved to", () => {
    // A teleport: the quest's route from the start stays a straight line across the city until the new one ends.
    const g = pagedWalkGrid();
    const track = createGpsTracker(() => g, tickingClock());
    const near: GpsGoal = { ...NEAR, to: "quest" };
    let first: MapRouteVm | null = null;
    for (let frame = 0; !first && frame < 500; frame++) first = track(START, near);
    expect(first).not.toBeNull();
    const shown: (MapRouteVm | null)[] = [];
    while (!shown.at(-1) && shown.length < 5000) shown.push(track(FAR, near));
    expect(shown.length).toBeGreaterThan(1);
    expect(shown.slice(0, -1).every((r) => r === null)).toBe(true);
    expect(shown.at(-1)?.points.slice(2)).toEqual(findRoute(whole, FAR, NEAR)?.points.slice(2));
  });

  it("forgets the route and the search under way on a new game or a load", () => {
    const g = pagedWalkGrid();
    const track = createGpsTracker(() => g, tickingClock());
    const near: GpsGoal = { ...NEAR, to: "quest" };
    let first: MapRouteVm | null = null;
    for (let frame = 0; !first && frame < 500; frame++) first = track(START, near);
    // A far search under way, the quest's route on screen meanwhile.
    expect(track(START, { ...FAR, to: "waypoint" })).toBe(first);
    track.reset();
    // Where the player stands is still on the old route, but it was the other game's.
    const target: GpsGoal = { x: NEAR.x + 20, z: NEAR.z, to: "target" };
    const shown: (MapRouteVm | null)[] = [];
    while (!shown.at(-1) && shown.length < 5000) shown.push(track(START, target));
    expect(shown.slice(0, -1).every((r) => r === null)).toBe(true);
    expect(shown.at(-1)?.to).toBe("target");
  });

  it("drops the route on a new game or a load in the session's GPS too", () => {
    const gps = new GpsController(createUiStore(), tickingClock());
    const quest: MapMarkerVm[] = [{ id: "q", kind: "quest", x: NEAR.x, z: NEAR.z }];
    let first: MapRouteVm | null = null;
    for (let frame = 0; !first && frame < 500; frame++) first = gps.frame(START, quest, true).mapRoute;
    expect(first?.to).toBe("quest");
    gps.reset();
    // The loaded game's target is far off: its route takes frames, and the other game's quest route is not shown meanwhile.
    const target: MapMarkerVm[] = [{ id: "t", kind: "target", x: FAR.x, z: FAR.z }];
    const shown: (MapRouteVm | null)[] = [];
    while (!shown.at(-1) && shown.length < 5000) shown.push(gps.frame(START, target, true).mapRoute);
    expect(shown.length).toBeGreaterThan(1);
    expect(shown.at(-1)?.to).toBe("target");
  });

  it("takes a share of a slow frame, but only the usual slice after a long gap (a tab back from the background)", () => {
    expect(gpsSlice(16)).toBe(4);
    expect(gpsSlice(200)).toBe(10);
    expect(gpsSlice(5000)).toBe(4);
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

  it("paints the page a straight line between two corners crosses, though the search never needed it", () => {
    // Four pages of 8 cells. The path runs along column 1, then row 9, round the page of rows 0–7 and
    // columns 8–15, which the search never enters; the line from its first cell to its last crosses it.
    const g = toyPages(8, 2);
    const path: number[] = [];
    for (let r = 1; r <= 9; r++) path.push(r * 16 + 1);
    for (let c = 2; c <= 14; c++) path.push(9 * 16 + c);
    for (const i of path) g.need?.(i % 16, Math.floor(i / 16));
    expect(g.painted.has(1)).toBe(false);
    expect(g.cost[5 * 16 + 9]).toBe(BLOCKED);
    expect(pullStraight(g, path)).toEqual([path[0], path.at(-1)]);
    expect(g.painted.has(1)).toBe(true);
  });
});

/*
 * A page of the walking grid reads the metro's entrances whose chunk reaches into it alone (ADR-0115 B3c6d3), so the
 * first route of a game at the start reads nothing of an entrance on a tile not loaded (the quay's): each entrance's
 * solids lie within `PAINT_REACH` of its chunk, a body's touch inside, so a window an entrance's part writes into is
 * one its chunk reaches.
 */
describe("the metro's entrances painted into the walking grid by their chunk (ADR-0115 B3c6d3)", () => {
  it("lie within the painting's reach of their chunk", () => {
    const entrances = WORLD_METRO.flatMap((s) => s.entrances);
    expect(entrances.length).toBeGreaterThan(3);
    let worst = -Infinity;
    for (const e of entrances) {
      const b = MAP_CHUNKS.find((c) => c.id === e.chunk)!.bounds;
      for (const part of solidParts(e.props.map((p) => [p, e.chunk] as const))) {
        const out = Math.max(b.minX - part.box.minX, part.box.maxX - b.maxX, b.minZ - part.box.minZ, part.box.maxZ - b.maxZ);
        worst = Math.max(worst, out);
      }
    }
    expect(worst).toBeLessThanOrEqual(PAINT_REACH - TOUCH);
  });
});
