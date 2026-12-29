import { type HeatState, NO_HEAT, type Vec3 } from "@seki/core";
import { type Entity, type Simulation, ground } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { huntCar, joinHunt, pullUp, stopHer } from "../src/systems/police-dispatch";
import { poseOn } from "../src/world/police-driver";
import { nearestLanePoint } from "../src/world/police-lanes";
import { patrolAt, patrolBeats, patrolId } from "../src/world/police-patrol";
import type { PoliceStage } from "../src/world/police-unit";
import { tessenHuntCarFlag } from "../src/world/tessen-squad";
import { lanePose } from "../src/world/traffic";
import { placeEntity } from "../src/world/vehicle/world-car";
import { carAt, teleportPlayer } from "./helpers";
import { BLOCK_STRAIGHTS, blockScene } from "./police-block-scene";
import { ROUTE, called, carOf, ctxOf, hunted, load, raise, stage, tenOClock, unitOf } from "./police-crew-scene";
import { approachScene } from "./police-pit-approach-scene";
import { type Golden, loadedTrace, traceOf } from "./police-unit-trace";

/*
 * The scenes of `police-unit-golden.test.ts` (ADR-0116, H4), each a function of the seed: a call answered to the end with a
 * save loaded in every stage, one far from her and in and out of her reach (LOD), the hunt on foot with its cars sent on and
 * called off, the road block, the PIT, and a patrol taken off its beat where it drives. The street's traffic is off, the
 * patrols drive (G-1147): the units, not the traffic, are what the trace is of.
 */

const GRAFA = patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Emanuela Grafa")!;
/** Plac Zamkowy, two kilometres off Grafa. */
const FAR = TRAFFIC_ROUTES[patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Plac Zamkowy")!.route]!;

const SZKOLNA = TRAFFIC_ROUTES.find((r) => r.id === "Szkolna#podzamcze-1-1.5:f+Szkolna#podzamcze-1-1.5:b>Czwartek#podzamcze-1-2.2:b")!;

/** One scene's trace, and those of the games loaded from its saves. */
export interface Scene {
  readonly played: Golden;
  readonly loaded: Readonly<Record<string, Golden>>;
}

const stand = (sim: Simulation, route: typeof ROUTE, s: number, aside: number): void => {
  const p = lanePose(route, s, aside);
  teleportPlayer(sim, ground(p.x, p.z, 0.05), p.yaw);
};

/** She 15 m to the left of the unit's car, off its way, facing it or with her back to it. */
const beside = (sim: Simulation, facing: boolean): void => {
  const { position: c, yaw } = carOf(sim)!;
  const at = ground(c.x - Math.cos(yaw) * 15, c.z + Math.sin(yaw) * 15, 0.05);
  teleportPlayer(sim, at, Math.atan2(c.x - at.x, c.z - at.z) + (facing ? 0 : Math.PI));
};

/** A call near her from its first step until the unit is back on its beat, a save loaded half a second into each stage; on its way back she watches it for 12 s, past its way's end. */
export const callScene = (seed: number): Scene => {
  const sim = called(seed);
  const t = traceOf(sim);
  const loaded: Record<string, Golden> = {};
  let [was, held] = [undefined as PoliceStage | undefined, 0];
  for (let i = 0; i < 90 * 60 && (i === 0 || unitOf(sim)); i++) {
    if (stage(sim) === "return" && carOf(sim)) beside(sim, held < 12 * 60);
    sim.step();
    t.take();
    held = stage(sim) === was ? held + 1 : 0;
    was = stage(sim);
    if (was && held === 30) loaded[was] = loadedTrace(sim, 90);
  }
  return { played: t.end(), loaded };
};

/** A call on Szkolna, off every beat, 1.5 km to drive back from: she two kilometres off (no body), by its way (a body), off and by it again while it drives there and back. */
export const farScene = (seed: number): Scene => {
  const sim = called(seed);
  const p = lanePose(SZKOLNA, SZKOLNA.length / 2, 0);
  sim.session.police.calls = [{ at: ground(p.x, p.z, 0), kind: "secure", seconds: 1 }];
  stand(sim, FAR, 30, 6);
  const t = traceOf(sim);
  const loaded: Record<string, Golden> = {};
  let back = 0;
  for (let i = 0; i < 80 * 60 && back < 12 * 60 && (i === 0 || unitOf(sim)); i++) {
    const u = unitOf(sim);
    if (u && (i === 60 || i === 180 || back === 120)) {
      const q = poseOn(u.path, u.along + 20);
      // By its way, 20 m on and 30 m to the side, her back to it.
      teleportPlayer(sim, ground(q.x + q.tz * 30, q.z - q.tx * 30, 0.05), Math.atan2(q.tz, -q.tx));
    }
    if (i === 120 || i === 10 * 60 || back === 6 * 60) stand(sim, FAR, 30, 6);
    sim.step();
    t.take();
    if (stage(sim) === "return") back++;
    if (i === 40 || back === 60 || back === 200) loaded[`${stage(sim)}@${i + 1}`] = loadedTrace(sim, 60);
  }
  return { played: t.end(), loaded };
};

/** A call's unit with nobody left to drive it two seconds on its way (G-1896), and so loaded: it stands there through its stages till she looks away. By hand: in the game its crew dies only out of it, and it never drives off with none. */
export const desertedScene = (seed: number): Scene => {
  const sim = called(seed);
  const t = traceOf(sim);
  let loaded: Golden | null = null;
  for (let i = 0; i < 80 * 60 && (i === 0 || unitOf(sim)); i++) {
    if (i === 120) unitOf(sim)!.seats = ["gone", "gone"];
    if (carOf(sim)) beside(sim, stage(sim) !== "return");
    if (i === 130) loaded = loadedTrace(sim, 60);
    sim.step();
    t.take();
  }
  return { played: t.end(), loaded: loaded ? { deserted: loaded } : {} };
};

/** The call's unit stopped by sedans side by side across its lane, she behind its back or (`facing`) watching it for 9 s first: stuck, it gives up its body unseen, drives on with none and gets one again. */
export const stuckScene = (seed: number, facing: boolean): Scene => {
  const sim = called(seed);
  sim.step();
  const u = unitOf(sim)!;
  const q = poseOn(u.path, u.along + 25);
  const yaw = Math.atan2(q.tx, q.tz) + Math.PI / 2;
  for (const k of [-2, -1, 0, 1, 2]) {
    const [x, z] = [q.x + q.tz * k * 5, q.z - q.tx * k * 5];
    const car = carAt(sim, "sedan", x, z, yaw);
    placeEntity(sim.world.add({ id: 9_990_010 + k, position: { ...car.pos }, prevPosition: { ...car.pos }, yaw, prevYaw: yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car }) as Parameters<typeof placeEntity>[0], car);
  }
  const t = traceOf(sim);
  let loaded: Golden | null = null;
  let still = 0;
  for (let i = 0; i < 25 * 60; i++) {
    if (carOf(sim) && u.stage === "respond") beside(sim, facing && still < 9 * 60);
    sim.step();
    t.take();
    if (u.stuck > 0) still++;
    if (!loaded && u.ghost > 0) loaded = loadedTrace(sim, 30);
  }
  return { played: t.end(), loaded: loaded ? { ghost: loaded } : {} };
};

/** A call 120 m off the beat, from where there is no way back to it: done, the unit waits where it stands while she watches it, and goes as she looks away. */
export const noWayBackScene = (seed: number): Scene => {
  const sim = called(seed);
  const side = lanePose(ROUTE, patrolAt(seed, GRAFA.unit, sim.clock).s + 60, 120);
  sim.session.police.calls = [{ at: ground(side.x, side.z, 0), kind: "secure", seconds: 1 }];
  const t = traceOf(sim);
  let waited = 0;
  for (let i = 0; i < 70 * 60 && (i === 0 || unitOf(sim)); i++) {
    if (carOf(sim)) beside(sim, waited < 90);
    else if (unitOf(sim)) stand(sim, ROUTE, 0, 0);
    sim.step();
    t.take();
    if (stage(sim) === "remount" && unitOf(sim)!.crew.length === 0 && unitOf(sim)!.acts.length === 0) waited++;
  }
  return { played: t.end(), loaded: {} };
};

/** Tessen hunting her on foot at level 2: its cars come, their crews get out; she is seen 120 m on and they go after her; then the hunt is over and they go back. */
export function* huntScene(seed: number): Generator<"engaged" | "called off", Scene> {
  const sim = load({ ...tenOClock(), seed });
  stand(sim, ROUTE, 240, 7);
  sim.step();
  const t = traceOf(sim);
  const at = (s: number): Vec3 => {
    const p = lanePose(ROUTE, s, 7);
    return ground(p.x, p.z, 0.05);
  };
  const loaded: Record<string, Golden> = {};
  const units = () => sim.session.police.units;
  // Each phase from when the one before is done: all at their places, one of them on its way again.
  let [engaged, sentOn, calmed] = [0, 0, 0];
  for (let i = 0; i < 80 * 60 && (i < 60 || units().length > 0); i++) {
    if (sentOn > 2 * 60) calm(sim);
    else hunted(sim, at(engaged > 60 ? 360 : 240), 2);
    sim.step();
    t.take();
    if (engaged > 60 && units().some((u) => u.stage === "respond")) sentOn++;
    if (engaged > 0 || (units().length === 2 && units().every((u) => u.stage === "engage"))) engaged++;
    if (engaged === 120) {
      loaded.leaving = loadedTrace(sim, 60);
      yield "engaged";
    }
    if (sentOn === 60) loaded.sentOn = loadedTrace(sim, 60);
    if (sentOn > 2 * 60 && ++calmed === 25 * 60) yield "called off";
  }
  return { played: t.end(), loaded };
}

const calm = (sim: Simulation): void => {
  hunted(sim, { x: 0, y: 0, z: 0 });
  const holder = (sim as unknown as { holder: { domain: { heat: HeatState } } }).holder;
  holder.domain = { ...holder.domain, heat: NO_HEAT };
};

/** Level 3 after her car, three units, the third into the junction ahead of her: the road block. A straight a seed. */
export const roadBlockScene = (seed: number): Scene => {
  const s = blockScene(BLOCK_STRAIGHTS[seed % BLOCK_STRAIGHTS.length]!, { seed });
  const t = traceOf(s.sim);
  let blocked = 0;
  let loaded: Golden | null = null;
  for (let i = 0; i < 12 * 60; i++) {
    s.step();
    t.take();
    if (s.blocks().length > 0 && ++blocked === 60) loaded = loadedTrace(s.sim, 60);
  }
  return { played: t.end(), loaded: loaded ? { blocking: loaded } : {} };
};

/** Level 3 after her car, one unit in the column behind her: it draws up to her and turns her round (PIT). */
export const pitScene = (seed: number): Scene => {
  const s = approachScene(BLOCK_STRAIGHTS[0]!, { seed, speed: 12 });
  const t = traceOf(s.sim);
  let pit = 0;
  let loaded: Golden | null = null;
  for (let i = 0; i < 12 * 60; i++) {
    s.step();
    t.take();
    if (s.pits().length > 0 && ++pit === 5) loaded = loadedTrace(s.sim, 60);
  }
  return { played: t.end(), loaded: loaded ? { turning: loaded } : {} };
};

type Take = "call" | "pullUp" | "pullUpShort" | "joinHunt" | "stopHer" | "huntCar";
export const TAKES: readonly Take[] = ["call", "pullUp", "pullUpShort", "joinHunt", "stopHer", "huntCar"];

/** Grafa's patrol on the street behind her, taken off its beat where it drives in each of the ways there are: 8 s of it, then the hunt over till it is back. */
export const takeScene = (seed: number, take: Take): Scene => {
  const sim = load({ ...tenOClock(), seed });
  const s = (k: number) => patrolAt(seed, GRAFA.unit, { seconds: sim.clock.seconds + k * 60 }).s;
  const k = Array.from({ length: 60 }, (_, i) => i).find((i) => s(i) > 60 && s(i) < ROUTE.length - 240)!;
  if (k > 0) sim.enqueue({ type: "wait", minutes: k });
  sim.step();
  stand(sim, ROUTE, s(0) + 60, 7);
  const patrol = (): Entity | undefined => sim.world.with("vehicle").entities.find((e) => e.id === patrolId(GRAFA.unit));
  for (let i = 0; i < 900 && !patrol(); i++) sim.step();
  const p = patrol();
  if (!p) throw new Error("no patrol on the street");
  stand(sim, ROUTE, p.vehicle!.s + 50, 7);
  const her = sim.player()!;
  const t = traceOf(sim);
  const ctx = ctxOf(sim);
  const goal = nearestLanePoint(her.position.x, her.position.z)!;
  if (take === "call") sim.session.police.calls.push({ at: { ...her.position }, kind: "secure", seconds: 2 });
  if (take === "pullUp") pullUp(ctx, p, her.position);
  // Her shot from 18 m ahead, 6 m off its lane: short of her, not past its stop (`SHORT_OF_HER`).
  const ahead = lanePose(ROUTE, p.vehicle!.s + 18, 6);
  if (take === "pullUpShort") pullUp(ctx, p, ground(ahead.x, ahead.z, 0.05));
  if (take === "joinHunt") joinHunt(ctx, p, her);
  if (take === "stopHer") stopHer(ctx, p, her);
  if (take === "huntCar") raise(sim, tessenHuntCarFlag(huntCar(ctx, her, goal)!.id));
  // Taken already: a second time brings nothing.
  pullUp(ctx, p, her.position);
  joinHunt(ctx, p, her);
  let on: Golden | null = null;
  for (let i = 0; i < 60 * 60 && sim.session.police.units.length > 0; i++) {
    if (i >= 8 * 60) calm(sim);
    else if (take !== "call" && take !== "stopHer") hunted(sim, her.position);
    sim.step();
    t.take();
    if (i === 8 * 60) on = loadedTrace(sim, 60);
  }
  return { played: t.end(), loaded: on ? { on } : {} };
};
