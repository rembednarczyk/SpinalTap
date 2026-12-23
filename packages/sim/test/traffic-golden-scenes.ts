import { ABILITY_CATALOG, type InputFrame, type SaveSnapshot, type VehicleModel, hm } from "@seki/core";
import { type Entity, Simulation, ground } from "../src";
import { TRAFFIC_ROUTES, TRAFFIC_ROWS, projectOn } from "../src/content/traffic";
import { SIM_DT } from "../src/step-rate";
import { patrolAt, patrolBeats } from "../src/world/police-patrol";
import { CIVIL } from "../src/world/driver-profile";
import { halfSize, lanePose } from "../src/world/traffic";
import { placeEntity } from "../src/world/vehicle/world-car";
import { carAt, input, teleportPlayer } from "./helpers";
import { ROUTE, atWheel, called, carOf } from "./police-crew-scene";
import { type Golden, carsOf, traceOf } from "./traffic-trace";

/*
 * The scenes of `traffic-golden.test.ts` (ADR-0050, ADR-0133, H5), each a function of the seed: the street's traffic round
 * her in the morning rush by the junctions, bends and lanes its rules were made for, and what upsets it (she in its lane, a
 * wreck, her car, a shot, a jump of hers, the world slowed, a siren). Together every rule of `lookAhead`, every way to come
 * and go and every turn of a vehicle's step.
 */

type Car = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

const seconds = (s: number): number => Math.round(s / SIM_DT);

let rush: SaveSnapshot | null = null;
/** The city at 8:00, made once. */
export const eight = (): SaveSnapshot => {
  if (rush) return rush;
  const base = Simulation.create({ seed: 1, crowd: "off", traffic: "off" });
  base.enqueue({ type: "wait", minutes: (hm(8) - Math.floor((base.clock.seconds % 86400) / 60) + 1440) % 1440 });
  base.step();
  return (rush = base.snapshot(null, "t", ""));
};

const loadOf = (save: SaveSnapshot): Simulation => Simulation.fromSnapshot(JSON.parse(JSON.stringify(save)) as SaveSnapshot, undefined, "off", "high");

/** The morning rush of `seed`, she at (x, z) facing `yaw`. */
const street = (seed: number, x: number, z: number, yaw = 0, save = eight()): Simulation => {
  const sim = loadOf({ ...save, seed });
  teleportPlayer(sim, ground(x, z, 0.05), yaw);
  return sim;
};

const play = (sim: Simulation, s: number, each: (i: number) => InputFrame | void = () => undefined): Golden => {
  const t = traceOf(sim);
  for (let i = 0; i < seconds(s); i++) {
    sim.step(each(i) ?? input());
    t.take();
  }
  return t.end();
};

/** The rush for `s` seconds, she 25 m south of (x, z) looking at it, as `traffic-drive.ts`. */
const rushBy = (x: number, z: number, s: number) => (seed: number): Golden => play(street(seed, x, z - 25), s);

/** The lane whose id starts with `id`, or else has it farther on. */
const laneOf = (id: string): number => {
  const starts = TRAFFIC_ROWS.findIndex((r) => r.id.startsWith(id));
  const route = starts >= 0 ? starts : TRAFFIC_ROWS.findIndex((r) => r.id.includes(id));
  if (route < 0) throw new Error(`no lane ${id}`);
  return route;
};

/** `v` put on lane `route` at `s`, driving at `speed`: a guest (no timetable) unless `over` says else. */
const put = (v: Car, route: number, s: number, speed: number, over: Partial<Car["vehicle"]> = {}): void => {
  const p = lanePose(TRAFFIC_ROUTES[route]!, s);
  Object.assign(v.vehicle, { route, index: 0, s, v: speed, aside: 0, blocked: 0, horn: 0, panic: null, damage: 0, guest: true, driver: CIVIL, bend: null, ...over });
  v.position = v.prevPosition = { ...ground(p.x, p.z) };
  v.yaw = v.prevYaw = p.yaw;
};

/** The first `n` vehicles of the street round her, no patrol, by their ids; stepped until there are. */
const some = (sim: Simulation, n: number): Car[] => {
  for (let i = 0; i < seconds(20); i++) {
    sim.step();
    const found = carsOf(sim).filter((v) => !v.vehicle.patrol && (v.view as { model?: string }).model !== "trolleybus");
    if (found.length >= n) return found.sort((a, b) => a.id - b.id).slice(0, n);
  }
  throw new Error(`no ${n} vehicles`);
};

/** Only `keep` left on the street, before a step. */
const alone = (sim: Simulation, keep: readonly Car[]): void => {
  for (const v of [...carsOf(sim)]) if (!keep.includes(v)) sim.world.remove(v);
};

const PRUSA = laneOf("Bolesława Prusa#czechowka-0-2.0:b>");
const AVENUE = laneOf("Aleja Solidarności#podzamcze-0-0.1:0");
const RUSKA = laneOf("Ruska#podzamcze-2-1.2:0>Lwowska#podzamcze-2-0.10:0");
const MOHYLY = laneOf("Rondo Metropolity Piotra Mohyły#podzamcze-2-1.6:0");
const ANDERSA = laneOf("Aleja Władysława Andersa#nabrzeze-0-1.0:0");
const ANDERSA_RIGHT = laneOf("Aleja Władysława Andersa#nabrzeze-0-1.0:1");
const ANDERSA_BUS = laneOf("Aleja Władysława Andersa#nabrzeze-0-1.0:t");
const TURYSTYCZNA = laneOf("Turystyczna#nabrzeze-0-1.18:0>");
const TURYSTYCZNA_RIGHT = laneOf("Turystyczna#nabrzeze-0-1.18:1>");

const MELGIEWSKA_BUS = laneOf("Mełgiewska#nabrzeze-1-0.10:t>");
const MELGIEWSKA_RIGHT = laneOf("Mełgiewska#nabrzeze-0-0.0:1>Emanuela Grafa");

const end = (route: number): readonly [number, number] => TRAFFIC_ROUTES[route]!.points.at(-1)! as unknown as readonly [number, number];

/** One of a pair: its lane, a place on it, how far back from there (m), its speed and body. */
type Put = readonly [route: number, x: number, z: number, before: number, speed: number, model?: VehicleModel];

/** Two vehicles alone by a junction, put there anew every `each` seconds: `a` the lower id's place, or with `swap` the higher's; she stands at (x, z). */
interface Pair {
  readonly her: readonly [number, number];
  readonly a: Put;
  readonly b: Put;
  readonly swap?: true;
}

const pairs = (list: readonly Pair[], each: number) => (seed: number): Golden => {
  const sim = street(seed, ...list[0]!.her);
  const cars = some(sim, 2) as [Car, Car];
  sim.setTraffic("low");
  return play(sim, list.length * each, (i) => {
    if (i % seconds(each) === 0) {
      const { her, a, b, swap } = list[i / seconds(each)]!;
      teleportPlayer(sim, ground(her[0], her[1], 0.05), 0);
      [a, b].forEach(([route, x, z, before, speed, model = "sedan"], k) => {
        put(cars[swap ? 1 - k : k]!, route, projectOn(TRAFFIC_ROUTES[route]!.points, x, z).s - before, speed, { half: halfSize(model) });
      });
    }
    alone(sim, cars);
  });
};

/** By the crossing of Prusa's lane and Aleja Solidarności's (G-1657), each so far short of it: a tie, each way round by the ids; the one nearer; one standing on it. */
const crossing = (prusa: number, avenue: number, speed = 8): Pair => ({ her: [60, 490], a: [PRUSA, 84, 513.5, prusa, 8], b: [AVENUE, 84, 513.5, avenue, speed] });
export const crossingPairs = pairs([crossing(20, 20), { ...crossing(20, 20), swap: true }, crossing(17, 22), { ...crossing(14, 1, 0), swap: true }], 3.5);

/** Two lanes going the same way at a bend: one ahead over the other's turn (G-999), a bus and a van beside it (G-1640), a bus coming up beside a car, one the crossing holds for the other (G-1578), one standing for the other's body at a merge (G-1597), one stood at its lane's end before one coming (G-1646). */
export const bendPairs = pairs(
  [
    { her: [1081, 423], a: [RUSKA, 1075, 449.6, 0, 0], b: [MOHYLY, 1080.8, 449.1, 0, 0, "taxi"] },
    { her: [2401, 257], a: [ANDERSA_BUS, 2366.7, 319.7, 0, 0, "trolleybus"], b: [ANDERSA_RIGHT, 2371.1, 315.7, 0, 0, "delivery"], swap: true },
    { her: [2401, 257], a: [MELGIEWSKA_RIGHT, 2388.5, 281.3, 0, 3.7], b: [ANDERSA_BUS, 2397.7, 282.3, 0, 7.45, "trolleybus"] },
    { her: [2480, 250], a: [MELGIEWSKA_BUS, 2492.854, 289.991, 0, 0, "trolleybus"], b: [TURYSTYCZNA_RIGHT, 2488.196, 298.879, 0, 0] },
    { her: [2445, 225], a: [TURYSTYCZNA, 2464.6, 251, 0, 3.65, "taxi"], b: [TURYSTYCZNA_RIGHT, 2467, 247.8, 0, 0, "van"] },
    { her: [2401, 257], a: [TRAFFIC_ROUTES[ANDERSA]!.then!.route, ...end(ANDERSA), 30, 10], b: [ANDERSA, ...end(ANDERSA), 0.5, 0] },
  ],
  2.5,
);

const RADZIWILLOWSKA = laneOf("Radziwiłłowska#krakowskie-0-1.2:f");
const BACK = laneOf("Radziwiłłowska#krakowskie-0-1.2:b");

/** She stands in a car's lane left of its middle, then right of it with one oncoming, then beside its way: it stops, sounds the horn and goes round her, a second car behind it. At last she is at a wheel there, and it drives into where she is. */
export const inHerWay = (seed: number): Golden => {
  const lane = TRAFFIC_ROUTES[RADZIWILLOWSKA]!;
  const near = lanePose(lane, 200, 9);
  const sim = street(seed, near.x, near.z, near.yaw + Math.PI);
  const cars = some(sim, 3) as [Car, Car, Car];
  sim.setTraffic("low");
  const phases = [[0, -0.3, 330], [9, 0.4, 245], [19, 2.1, 330]] as const;
  const last = seconds(23);
  return play(sim, 24, (i) => {
    const phase = phases.find(([at]) => i === seconds(at));
    if (phase) {
      const her = lanePose(lane, 200, phase[1]);
      teleportPlayer(sim, ground(her.x, her.z), her.yaw + Math.PI);
      put(cars[0], RADZIWILLOWSKA, 185, 8);
      put(cars[1], RADZIWILLOWSKA, 173, 8);
      put(cars[2], BACK, TRAFFIC_ROUTES[BACK]!.length - phase[2], 8);
    }
    if (i === last) {
      const her = lanePose(lane, 260, 0.5);
      teleportPlayer(sim, ground(her.x, her.z), her.yaw);
      atWheel(sim);
      put(cars[0], RADZIWILLOWSKA, 256, 4);
    }
    alone(sim, cars);
  });
};

/** She between two cars stood nose to tail, both holding the one behind to a standstill at once: it is she who is named, and it sounds its horn. Then she stands in its footprint, and it pushes her out. */
export const between = (seed: number): Golden => {
  const lane = TRAFFIC_ROUTES[RADZIWILLOWSKA]!;
  const near = lanePose(lane, 200, 9);
  const sim = street(seed, near.x, near.z, near.yaw + Math.PI);
  const cars = some(sim, 2) as [Car, Car];
  sim.setTraffic("low");
  const [front, back] = cars;
  const nose = 200 + back.vehicle.half.l;
  return play(sim, 4, (i) => {
    if (i === 0) {
      put(back, RADZIWILLOWSKA, 200, 0);
      put(front, RADZIWILLOWSKA, nose + 2 + front.vehicle.half.l, 0, { panic: { kind: "stop", left: 1e6 } });
    }
    if (i === 0 || i === seconds(3)) {
      const her = lanePose(lane, i === 0 ? nose + 1 : nose - 0.2, 0.3);
      teleportPlayer(sim, ground(her.x, her.z), her.yaw + Math.PI);
    }
    alone(sim, cars);
  });
};

/** She stands on Alchemia's ramp, walls either side of the car coming down (ADR-0074); then a car comes to the end of the deptak's ring, in her sight on round it, out of it gone (G-1008). */
export const rampAndRing = (seed: number): Golden => {
  const ramp = laneOf("alchemia-p1:in");
  const ring = TRAFFIC_ROUTES.findIndex((r) => r.ring);
  const s = TRAFFIC_ROUTES[ramp]!.ownWay![0]![0] + 30;
  const at = lanePose(TRAFFIC_ROUTES[ramp]!, s);
  const sim = street(seed, at.x, at.z);
  const [car] = some(sim, 1) as [Car];
  sim.setTraffic("low");
  return play(sim, 7, (i) => {
    if (i === 0) {
      const her = lanePose(TRAFFIC_ROUTES[ramp]!, s, 0.6);
      teleportPlayer(sim, { x: her.x, y: ground(her.x, her.z).y, z: her.z }, her.yaw + Math.PI);
      put(car, ramp, s - 9, 4);
    }
    if (i === seconds(4)) {
      const p = lanePose(TRAFFIC_ROUTES[ring]!, 0, 9);
      teleportPlayer(sim, ground(p.x, p.z), p.yaw - Math.PI / 2);
      put(car, ring, TRAFFIC_ROUTES[ring]!.length - 3, 4);
    }
    if (i === seconds(5.5)) {
      teleportPlayer(sim, sim.player()!.position, sim.player()!.yaw + Math.PI);
      put(car, ring, TRAFFIC_ROUTES[ring]!.length - 3, 4);
    }
    alone(sim, [car]);
  });
};

/** Passers-by step out before a car: one within its stopping distance, one 15 m on, one on a deck over the street. */
export const passersBy = (seed: number): Golden => {
  const sim = street(seed, 820, 352);
  const t = traceOf(sim);
  let car: Car | undefined;
  for (let i = 0; i < seconds(4); i++) {
    if (!car && i >= seconds(0.5)) {
      car = carsOf(sim).filter((v) => v.vehicle.v >= 5 && !v.vehicle.patrol).sort((a, b) => a.id - b.id)[0];
      const [st, y] = [car!.vehicle, car!.position.y];
      const body = (id: number, ahead: number, up: number): void => {
        const p = lanePose(TRAFFIC_ROUTES[st.route]!, st.s + st.half.l + 0.38 + ahead);
        const at = { x: p.x + p.tz * 0.2, y: y + up, z: p.z - p.tx * 0.2 };
        sim.world.add({ id, position: at, prevPosition: at, yaw: 0, prevYaw: 0, pitch: 0, body: { radius: 0.38, height: 1.8 }, velocity: { x: 0, y: 0, z: 0 } });
      };
      body(9_900_002, 0.5, 0);
      body(9_900_003, 0.5, 4);
      body(9_900_004, 15, 0);
    }
    // They step back off the street.
    if (i === seconds(3)) for (const e of [...sim.world.with("body")]) if (e.id >= 9_900_002 && e.id <= 9_900_004) sim.world.remove(e);
    sim.step();
    t.take();
  }
  return t.end();
};

const SOLIDARNOSCI = laneOf("Aleja Solidarności#podzamcze-0-1.3:0");
const SOLIDARNOSCI_RIGHT = laneOf("Aleja Solidarności#podzamcze-0-1.3:1");
const PROBOSTWO = laneOf("Probostwo#czechowka-1-2.2:f");

/** A wreck on the lane `route` at `s`, more of them on along it, a car coming up behind it, she looking at it; then the street fills anew round her (`first` s on), and she looks away. */
const wreckOn = (seed: number, route: number, s: number, first: number, aside = 0): Golden => {
  const lane = TRAFFIC_ROUTES[route]!;
  const [at, w0] = [lanePose(lane, s + 18, 6), lanePose(lane, s)];
  const yaw = Math.atan2(w0.x - at.x, w0.z - at.z);
  const sim = street(seed, at.x, at.z, yaw);
  const [wreck, next, ...more] = some(sim, 6) as [Car, Car, ...Car[]];
  put(wreck, route, s, 0, { guest: false, damage: 1 });
  put(next, route, s - 14, 6, { aside });
  more.forEach((v, k) => put(v, route, (s + 60 + 30 * k) % lane.length, 0, { guest: false, damage: 1 }));
  return play(sim, first + 2, (i) => {
    if (i === seconds(first)) teleportPlayer(sim, ground(lanePose(lane, s + 65, 6).x, lanePose(lane, s + 65, 6).z), yaw);
    if (i === seconds(first + 1)) teleportPlayer(sim, sim.player()!.position, yaw + Math.PI);
  });
};
export const wreckTwoLanes = (seed: number): Golden => wreckOn(seed, SOLIDARNOSCI, 400, 6.5);
export const wreckNarrow = (seed: number): Golden => wreckOn(seed, PROBOSTWO, 100, 4, 0.5);

/** Her cars left standing in a lane before the street fills, passers-by standing in the lane beside, the lane's cars coming up behind one of them. */
export const herCar = (seed: number): Golden => {
  const lane = TRAFFIC_ROUTES[SOLIDARNOSCI]!;
  const her = lanePose(lane, 400, 8);
  const sim = street(seed, her.x, her.z, her.yaw + Math.PI);
  for (let k = 0; k < 8; k++) {
    const p = lanePose(lane, 400 - k * 45);
    const car = carAt(sim, "sedan", p.x, p.z, p.yaw);
    placeEntity(sim.world.add({ id: 9_990_010 + k, position: { ...car.pos }, prevPosition: { ...car.pos }, yaw: p.yaw, prevYaw: p.yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car }) as Parameters<typeof placeEntity>[0], car);
  }
  for (let k = 0; k < 16; k++) {
    const p = lanePose(TRAFFIC_ROUTES[SOLIDARNOSCI_RIGHT]!, 380 - k * 22);
    const at = ground(p.x, p.z);
    sim.world.add({ id: 9_900_010 + k, position: at, prevPosition: at, yaw: 0, prevYaw: 0, pitch: 0, body: { radius: 0.38, height: 1.8 }, velocity: { x: 0, y: 0, z: 0 } });
  }
  const t = traceOf(sim);
  sim.step();
  t.take();
  put(carsOf(sim).find((v) => !v.vehicle.patrol)!, SOLIDARNOSCI, 375, 9);
  for (let i = 0; i < seconds(4); i++) {
    sim.step();
    t.take();
  }
  return t.end();
};

/** Shots by the market in the rush: some stop dead, some speed off, a second volley while they do. */
export const shots = (seed: number): Golden => {
  const sim = street(seed, 1081, 423);
  return play(sim, 6, (i) => {
    if (i !== seconds(0.5) && i !== seconds(1) && i !== seconds(2)) return;
    const { position, id } = sim.player()!;
    // The first is no shot: nobody takes fright.
    sim.bus.emit("Disturbance", { kind: i === seconds(0.5) ? "fight" : "gunshot", at: { ...position }, radius: 60, sourceId: id });
  });
};

/** A car alone on a street with nobody ahead, frightened by a shot: it gets to the fastest it flees at, then slows to its pace. */
export const fleeing = (seed: number): Golden => {
  const p = lanePose(TRAFFIC_ROUTES[RADZIWILLOWSKA]!, 150, 9);
  const sim = street(seed, p.x, p.z, p.yaw);
  const [car] = some(sim, 1) as [Car];
  sim.setTraffic("low");
  return play(sim, 7, (i) => {
    if (i === 0) put(car, RADZIWILLOWSKA, 120, 8, { panic: { kind: "flee", left: 5 } });
    alone(sim, [car]);
  });
};

/** The street filling at once by Rondo Cybulskiego, one vehicle's way closing in on another's some 10 m ahead (`APPEAR_AHEAD`): it does not come. */
export const filling = (seed: number): Golden => play(street(seed + 6, 2401, 257), 0.5);

/** She moves on along the avenue, the street filling before her and emptying behind; turns round; a minute goes by, then fifteen hours; the density falls; she jumps a kilometre. */
export const comings = (seed: number): Golden => {
  const lane = TRAFFIC_ROUTES[SOLIDARNOSCI]!;
  const p = lanePose(lane, 60, 8);
  const sim = street(seed, p.x, p.z, p.yaw);
  return play(sim, 8, (i) => {
    const k = Math.floor(i / 20);
    if (i % 20 === 0 && k > 0 && k <= 10) {
      const q = lanePose(lane, Math.min(lane.length, 60 + k * 34), 8);
      teleportPlayer(sim, ground(q.x, q.z), q.yaw + (k > 7 ? Math.PI : 0));
    }
    // Every timetable far ahead at once: each lands on it where she does not see.
    if (i === seconds(4)) sim.enqueue({ type: "wait", minutes: 1 });
    if (i === seconds(5)) sim.enqueue({ type: "wait", minutes: 15 * 60 });
    if (i === seconds(6)) sim.setTraffic("low");
    if (i === seconds(7)) teleportPlayer(sim, ground(-105, 65), 0);
  });
};

/** Saved in the rush and loaded: the street fills at once round her, then a jump of hers fills it again; 41 m is a jump, 39 m none. At last she is dead, and it goes. */
export const loaded = (seed: number): Golden => {
  const first = street(seed, -298, -220);
  for (let i = 0; i < 60; i++) first.step();
  const sim = loadOf(first.snapshot(null, "t", ""));
  return play(sim, 5, (i) => {
    const at = sim.player()?.position;
    if (i === seconds(4) + 10) sim.session.gameOver = true;
    if (!at) return;
    if (i === seconds(1) + 3) teleportPlayer(sim, ground(at.x + 39, at.z), 0);
    if (i === seconds(2) + 3) teleportPlayer(sim, ground(at.x + 41, at.z), 0);
    if (i === seconds(3) + 3) teleportPlayer(sim, ground(at.x + 200, at.z + 260), 0);
  });
};

/** The overdrive slows the street, then its clock catches up with the day's. */
export const slowed = (seed: number): Golden => {
  const save = eight();
  const character = { ...save.domain.character, cyberware: { ...save.domain.character.cyberware, nervous: "kairos_overclock" as const } };
  const sim = street(seed, -105, 65, 0, { ...save, domain: { ...save.domain, character } });
  for (let i = 0; i < 60; i++) sim.step();
  return play(sim, ABILITY_CATALOG.reflex_overdrive.duration + 11, (i) => (i === 0 ? input({ ability: true }) : undefined));
};

/** A patrol answers a call among the street's traffic, its siren on: the car put before it pulls over, the street's own stop short of its way or drive on. */
export const siren = (seed: number): Golden => {
  const sim = called(seed);
  sim.setTraffic("high");
  const [first] = some(sim, 1) as [Car];
  return play(sim, 6, (i) => {
    if (i !== seconds(0.5)) return;
    const { x, z } = carOf(sim)!.position;
    put(first, TRAFFIC_ROUTES.indexOf(ROUTE), projectOn(ROUTE.points, x, z).s + 14, 7);
  });
};

/**
 * Grafa's patrol on its beat among the street's traffic, Tessen wary of her: it comes up behind her, sees her and keeps
 * behind her, no faster than its watch lets it (`cap`); then a shot by it, which frightens the street's cars and not its crew.
 */
export const patrol = (seed: number): Golden => {
  const { unit } = patrolBeats().find((b) => TRAFFIC_ROUTES[b.route] === ROUTE)!;
  const save = eight();
  const sim = loadOf({ ...save, seed, domain: { ...save.domain, reputation: { ...save.domain.reputation, tessen: -30 } } });
  // The first minute its timetable has it with the lane before it.
  const due = (k: number): number => patrolAt(seed, unit, { seconds: sim.clock.seconds + k * 60 }).s;
  const k = Array.from({ length: 60 }, (_, i) => i).find((i) => due(i) > 60 && due(i) < ROUTE.length - 240)!;
  if (k > 0) sim.enqueue({ type: "wait", minutes: k });
  sim.step();
  const find = (): Car | undefined => carsOf(sim).find((v) => v.vehicle.patrol?.unit === unit && TRAFFIC_ROUTES[v.vehicle.route] === ROUTE);
  const stand = (s: number, right: number): void => {
    const p = lanePose(ROUTE, s, right);
    teleportPlayer(sim, ground(p.x, p.z, 0.05), p.yaw);
  };
  stand(due(0) + 60, 7);
  for (let i = 0; i < seconds(10) && !find(); i++) sim.step();
  const p = find();
  if (!p) throw new Error("no patrol on its beat");
  return play(sim, 5.5, (i) => {
    if (i === 0) stand(p.vehicle.s + 30, 0);
    if (i !== seconds(4)) return;
    // What the scene is for: she lives, the patrol is on the street by her and keeping behind her, a car of the street by it.
    const { position, id } = sim.player()!;
    const by = (v: Car): boolean => Math.hypot(v.position.x - position.x, v.position.z - position.z) < 40;
    if (sim.session.gameOver || find() !== p || !by(p)) throw new Error("no patrol by her at the shot");
    if (p.vehicle.patrol!.cap === Infinity) throw new Error("the patrol does not keep behind her");
    if (!carsOf(sim).some((v) => !v.vehicle.patrol && by(v))) throw new Error("no car by her at the shot");
    sim.bus.emit("Disturbance", { kind: "gunshot", at: { ...position }, radius: 60, sourceId: id });
  });
};

/** The turns and merges of the rush: the street's two lanes at right angles crossing, one lane shifting into the lane beside, a sharp bend with bodies side by side, the trolleybuses merging. */
export const RUSH = {
  merge: rushBy(-105, 90, 5),
  bend: rushBy(-298, -195, 3),
  shift: rushBy(-108, -150, 3),
  market: rushBy(1081, 448, 4),
  trolley: rushBy(2401, 282, 7),
  avenue: rushBy(820, 377, 3),
} as const;
