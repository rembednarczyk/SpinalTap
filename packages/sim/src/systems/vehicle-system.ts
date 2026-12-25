import { type EntityId, wallEnergy, wreckEnergy } from "@seki/core";
import type { SimContext, System } from "../world/context";
import { forwardSpeed } from "../world/vehicle/state";
import { HELD, doorTarget, stepDoor } from "../world/vehicle/car-act";
import { partPlayer } from "../world/vehicle/push-player";
import { scale } from "../world/vehicle/frame";
import { crewDoors } from "../world/police-crew";
import { stepEjectedDrivers } from "../world/vehicle/ejected-driver";
import { stepStruckBodies } from "../world/vehicle/struck";
import { bumpyGround, lyingNear, runOverLying } from "../world/vehicle/run-over";
import { driveCar, wake } from "../world/vehicle/step";
import { carPace, realVelocity } from "../world/vehicle/car-pace";
import { FootZoneWatch } from "../world/vehicle/foot-zones";
import { HIT_SPEED, addDamage, takeHit } from "../world/vehicle/damage";
import { type TrafficHit, catchFallen, collideBodies, collideSolids, collideTraffic, placeEntity, worldGround } from "../world/vehicle/world-car";
import { keepPoliceCar, runLocator } from "../world/vehicle/police-car";
import { crashIntoParked } from "../world/vehicle/parked-crash";
import { droveOff } from "../world/vehicle/break-in";
import { rammedPolice } from "../world/vehicle/police-ram";
import { parkedCrashDeed, trafficCrashDeed } from "../world/vehicle/crash-deeds";
import { collideCars } from "../world/vehicle/car-pair";
import { crashPace, settle } from "../world/vehicle/rammed";
import { heardAsHers, struckPair } from "../world/vehicle/pair-struck";
import { toTheDoor, useCar } from "../world/vehicle/car-boarding";
import { type Car, freshWheel, placeSeat, stepWheel } from "../world/vehicle/car-seat";

/** From this speed into a wall or a car (m/s) a touch is heard, a tap at a crawl (22.11); the body takes a hit only past `HIT_SPEED`. */
const TAP_SPEED = 0.8;

/**
 * The traffic's vehicle's side of a car's crash into it (ADR-0130 §3, §5): its share of the energy as its damage past
 * `HIT_SPEED`, and its own `VehicleHit` past `TAP_SPEED`, struck, before the car's in the step (the app plays one sound
 * for the two shares); `VehicleWrecked` when its share wrecks it (true then). Its driving reads the damage from the next step on.
 */
const struckVehicle = (ctx: SimContext, hit: TrafficHit, by: EntityId): boolean => {
  const v = hit.vehicle;
  if (!v || hit.other === null || hit.speed <= TAP_SPEED) return false;
  ctx.bus.emit("VehicleHit", { vehicleId: hit.other, other: by, energy: hit.theirs, at: { ...v.at }, struck: true });
  const wrecked = hit.speed > HIT_SPEED && addDamage(v.st, hit.theirs, wreckEnergy(v.model));
  if (wrecked) ctx.bus.emit("VehicleWrecked", { vehicleId: hit.other, at: { ...v.at } });
  return wrecked;
};

/**
 * The cars with physics (ADR-0097 §2): after the movement (the player's body does not move while
 * she drives, `movementSystem` and `playerControlSystem` leave her be), before the traffic, which
 * sees the car where this step left it. The one she drives goes by the step's time, the others by the world's (`carPace`).
 * Enter and leave with the interact key, when nothing else holds the prompt; four substeps of 240 Hz for each car awake;
 * the body against the city.
 */
export const createVehicleSystem = (): System => {
  const wheel = freshWheel();
  /** Her driving where feet belong (deptaki, pavements): a trespass after a stretch of it. */
  const feet = new FootZoneWatch();
  return {
    name: "vehicle",
    run(ctx) {
      stepEjectedDrivers(ctx);
      stepStruckBodies(ctx);
      keepPoliceCar(ctx);
      const player = ctx.world.with("player").first ?? null;
      if (!player || ctx.session.gameOver) return;
      const driving = ctx.session.driving !== null ? ((ctx.world.with("car").entities.find((c) => c.id === ctx.session.driving) as Car | undefined) ?? null) : null;
      if (ctx.session.driving !== null && !driving) {
        ctx.session.driving = null;
        ctx.session.carAct = null;
        delete player.seated;
        delete player.carPose;
      }
      if (ctx.input.interact && !ctx.session.carAct) useCar(ctx, player, driving, wheel);
      if (!driving) feet.reset();
      const ground = worldGround(ctx);
      const cars = [...ctx.world.with("car").entities].sort((a, b) => a.id - b.id) as Car[];
      const stood = new Map(cars.map((e) => [e.id, { pos: e.car.pos, q: e.car.q }]));
      // Car into car, from where they stood (ADR-0116 §3 pkt 11, stage 6e): before they drive, the walls the last word.
      // One her crash threw in the slowed world goes on at the speed seen as the world is unslowed (ADR-0136 stage 4b).
      const paceOf = (id: EntityId): number => carPace(ctx, id);
      for (const e of cars) settle(e.car, paceOf(e.id));
      const pairs = collideCars(cars, paceOf);
      // Her car as the step began: she may get out of it in its turn (`endAct`), its crash still hers.
      const hers = ctx.session.driving;
      for (const e of cars) {
        const mine = e.id === ctx.session.driving;
        // Hers goes by her time, every other by the world's, slowed with it (ADR-0136 stage 4a, G-1863).
        const dt = ctx.dt * carPace(ctx, e.id);
        // Her assists while she drives it; a car left standing keeps all of them.
        e.car.assist = mine ? ctx.session.drivingAssist : (e.police?.assist ?? "full");
        // Tessen's time to find her by it, a limit of the game's in her time, at its wheel or off it.
        runLocator(e.car, ctx.dt);
        // The lying on the road are bumps under its wheels (ADR-0118).
        const lying = lyingNear(ctx, e.car);
        // A patrol car on a call is driven by its driver's controls (ADR-0116 stage 5a); one left standing by nobody.
        driveCar(e.car, mine ? (ctx.session.carAct ? HELD : ctx.input) : (e.police?.input ?? null), bumpyGround(ground, lying), dt);
        catchFallen(ctx, e.car);
        // One her crash threw hits at the speed it is seen at (ADR-0136 stage 4b).
        const counts = crashPace(e.car, carPace(ctx, e.id));
        const before = scale(e.car.vel, counts);
        const wall = collideSolids(ctx, e.car) * counts;
        // A hit into a parked car is shared by the two bodies' masses (ADR-0130 §4): the car's energy, null for a wall.
        const parked = wall > HIT_SPEED ? crashIntoParked(ctx, e.car, e.id, { wall, before, past: HIT_SPEED }) : null;
        // Hers at the speed she hit it with, it is vandalism before witnesses (ADR-0130 §6; wedged, G-1750).
        if (mine && parked) parkedCrashDeed(ctx, parked, parked.speed);
        const traffic = collideTraffic(ctx, e.car, e.id, counts);
        // Her car into a patrol car of Tessen's hard enough is ramming it (ADR-0116 stage 8c2).
        if (mine) rammedPolice(ctx, traffic, { ...e.car.pos });
        const wreckedIt = struckVehicle(ctx, traffic, e.id);
        // Hers into a car with a driver: vandalism before witnesses; a patrol car of Tessen's wrecked costs Tessen (ADR-0130 §6).
        if (mine) trafficCrashDeed(ctx, traffic, wreckedIt);
        collideBodies(ctx, e.car, e.id, counts);
        runOverLying(ctx, e.car, e.id, lying, ground, dt, counts);
        // On repulsors a drop onto the hard stop hits as a wall does (ADR-0116 §3 pkt 3).
        const hard = Math.max(wall, e.car.hover?.hard ?? 0);
        // Another car with physics harder than the rest: its share of that crash (stage 6e).
        const pair = pairs.get(e.id);
        const byCar = pair !== undefined && pair.speed > Math.max(hard, traffic.speed);
        const speed = byCar ? pair.speed : Math.max(hard, traffic.speed);
        // A wall's energy at the body's mass in a crash (ADR-0130 §2), not its driving's; a vehicle's, the car's share
        // of the crash at the speed between them (ADR-0130 §1).
        const energy = byCar ? pair.energy : traffic.other !== null && traffic.speed >= hard ? traffic.energy : parked !== null && wall >= hard ? parked.energy : wallEnergy(e.car.model, speed);
        const other = byCar ? pair.other : traffic.speed >= wall ? traffic.other : (parked?.other ?? null);
        // Hers into another car with physics: that car struck as a vehicle of the traffic, before her hit (ADR-0130 §5).
        if (mine) struckPair(ctx, pairs, e.id, TAP_SPEED);
        const heard = byCar && heardAsHers(pairs, e.id, hers);
        if (speed > TAP_SPEED && !heard) ctx.bus.emit("VehicleHit", { vehicleId: e.id, other, energy, at: { ...e.position } });
        if (speed > HIT_SPEED) {
          wake(e.car);
          // The body takes the hit (ADR-0097 §5): past a wreck's worth the engine dies.
          if (takeHit(e.car, energy)) ctx.bus.emit("VehicleWrecked", { vehicleId: e.id, at: { ...e.position } });
        }
        placeEntity(e, e.car, realVelocity(ctx, e));
        if (mine && ctx.session.carAct && toTheDoor(ctx, player, e, ctx.session.carAct)) {
          // On her feet by the car: the car held still, the door up for her.
        } else if (mine) {
          placeSeat(player, e, false);
          feet.step(ctx, e.position, Math.abs(forwardSpeed(e.car)), ctx.dt);
          if (!ctx.session.carAct) droveOff(ctx, e);
          stepWheel(ctx, player, e, wheel);
        }
        // The driver's door up while she gets in or out of it, down after (the picture only); a patrol car's both, by its crew's clips (ADR-0116 stage 5b2).
        const crew = e.police ? crewDoors(e.police) : null;
        stepDoor(e.car, crew ? crew[0] : doorTarget(e.id === ctx.session.driving ? ctx.session.carAct : null), dt);
        if (crew) stepDoor(e.car, crew[1], dt, true);
      }
      // Her on foot and the cars apart (G-1088), once each has driven.
      partPlayer(ctx, player, cars, stood);
    },
  };
};
