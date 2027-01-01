import { EMPTY_INPUT, type InputFrame, WEAPON_CATALOG, hm } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { TAKE_CAR_PROMPT } from "../src/world/vehicle/car-boarding";
import { EXIT_CAR_PROMPT } from "../src/world/vehicle/car-seat";
import { lanePose } from "../src/world/traffic";
import { onTheWay } from "../src/world/vehicle/car-act";
import { firesFromCar } from "../src/world/vehicle/drive-by";
import { deathRisk, harmShare } from "../src/world/vehicle/strike-risk";
import { teleportPlayer, armedSim } from "./helpers";

/**
 * Taking a car from the street's traffic (ADR-0097 §3): she stands in a car's way, it stops, the
 * prompt offers it, the key takes it; the throttle drives it along the street, the key gets her
 * out beside it when it is slow, and the car stays where she left it.
 */
type Car = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

const TYSIACLECIA = ground(820, 352);
/** How far from the car's lane 20 m ahead any other vehicle is when it is picked (m): the road she drives it on is clear. */
const CLEAR = 25;
const press = (over: Partial<InputFrame>): InputFrame => ({ ...EMPTY_INPUT, ...over });

/**
 * Rush hour on Aleja Tysiąclecia at 8:11 with her standing 6 m ahead of a driving car, in its lane. At 8:00
 * the car she takes drove into a trolleybus standing at its stop by the market (route 11), which the stops
 * of Niecała's import delay up the line (#1859); with main's G-1512 and G-1350 streets merged in, 8:03 had
 * another vehicle 15 m from its lane 20 m on; with the lanes that turn on at their ends (G-2288) 8:08 has one 4.7 m from
 * it, and 8:10-8:12 none within `CLEAR` (25 m).
 */
const inTheWay = (): { sim: Simulation; car: Car } => {
  const sim = armedSim({ seed: 3, crowd: "off", traffic: "high" });
  const now = Math.floor((sim.clock.seconds % 86400) / 60);
  sim.enqueue({ type: "wait", minutes: (hm(8, 11) - now + 1440) % 1440 });
  sim.step();
  teleportPlayer(sim, TYSIACLECIA, 0);
  for (let i = 0; i < 200; i++) {
    sim.step();
    const car = [...sim.world].filter((e): e is Car => e.vehicle !== undefined && e.vehicle.v > 4 && e.view?.kind === "vehicle" && e.view.model !== "trolleybus").sort((a, b) => a.id - b.id)[0];
    if (car) {
      const pose = lanePose(TRAFFIC_ROUTES[car.vehicle.route]!, car.vehicle.s + car.vehicle.half.l + 6);
      const on = lanePose(TRAFFIC_ROUTES[car.vehicle.route]!, car.vehicle.s + 20);
      const others = [...sim.world].filter((o) => o !== car && o.vehicle !== undefined).map((o) => Math.hypot(o.position.x - on.x, o.position.z - on.z));
      expect(Math.min(...others), "the nearest other vehicle to its lane ahead").toBeGreaterThan(CLEAR);
      teleportPlayer(sim, { x: pose.x, y: car.position.y, z: pose.z }, car.yaw + Math.PI);
      return { sim, car };
    }
  }
  throw new Error("no car on the avenue");
};

const playerOf = (sim: Simulation): Entity => [...sim.world].find((e) => e.player)!;

/** Steps until her getting in or out is through (the clip's span at its pace, under 3 s); the steps it took. */
const untilActDone = (sim: Simulation): number => {
  let n = 0;
  while (sim.session.carAct && n < 400) {
    sim.step();
    n++;
  }
  return n;
};

/** She takes the car in her way, drives it a little and brakes it to a stop; the car she sits in. */
const takenAndStopped = (): { sim: Simulation; mine: () => Entity } => {
  const { sim } = inTheWay();
  for (let i = 0; i < 300 && sim.session.focusPrompt !== TAKE_CAR_PROMPT; i++) sim.step();
  sim.step(press({ interact: true }));
  untilActDone(sim);
  const mine = () => [...sim.world].find((e) => e.id === sim.session.driving)!;
  for (let i = 0; i < 60; i++) sim.step(press({ moveZ: 1 }));
  // Brake to a stop and let go (held on, the brake would put it in reverse).
  const speed = () => Math.hypot(mine().velocity?.x ?? 0, mine().velocity?.z ?? 0);
  for (let i = 0; i < 240 && speed() > 0.5; i++) sim.step(press({ moveZ: -1 }));
  for (let i = 0; i < 30; i++) sim.step();
  return { sim, mine };
};

/** The clip table's spots (`door-approach.ts`): the getting-in clip starts her 1.24 m out of the driver's hips to the car's left and 0.155 m back; getting out leaves her 1.23 m out. */
const fromSeat = (pose: NonNullable<Entity["carPose"]>, out: number, back: number) => ({
  x: pose.seat.x - Math.cos(pose.yaw) * out - Math.sin(pose.yaw) * back,
  z: pose.seat.z + Math.sin(pose.yaw) * out - Math.cos(pose.yaw) * back,
});

describe("getting in and out without a freeze or a jump (user's notes of 3.12)", () => {
  it("walks her to the door while the driver is pulled out, plays the clip on from there without a still frame, and leaves her where the clip ends", () => {
    const { sim } = inTheWay();
    for (let i = 0; i < 300 && sim.session.focusPrompt !== TAKE_CAR_PROMPT; i++) sim.step();
    const p = playerOf(sim);
    let last = { ...p.position };
    let longestStep = 0;
    let atClip: { x: number; z: number } | null = null;
    let lastT = -1;
    let stillFrames = 0;
    sim.step(press({ interact: true }));
    for (let n = 0; sim.session.carAct && n < 600; n++) {
      if (!p.carPose) {
        longestStep = Math.max(longestStep, Math.hypot(p.position.x - last.x, p.position.z - last.z));
        last = { ...p.position };
      } else if (p.carPose.act === "enter") {
        atClip ??= fromSeat(p.carPose, 1.24, 0.155);
        if (p.carPose.t === lastT) stillFrames++;
        lastT = p.carPose.t;
      }
      sim.step();
    }
    // On her feet she walks, no step farther than a brisk walk's; the clip starts where she stopped.
    expect(longestStep).toBeLessThan(0.1);
    expect(atClip).not.toBeNull();
    expect(Math.hypot(atClip!.x - last.x, atClip!.z - last.z)).toBeLessThan(0.1);
    // The clip runs on every step: no frame held while the driver is pulled out (it held 89 steps).
    expect(stillFrames).toBe(0);
    // Out: she stands where the clip of getting out leaves her.
    for (let i = 0; i < 30; i++) sim.step();
    sim.step(press({ interact: true }));
    let pose = p.carPose!;
    while (sim.session.carAct) {
      pose = p.carPose ?? pose;
      sim.step();
    }
    const out = fromSeat(pose, 1.23, 0);
    expect(Math.hypot(out.x - p.position.x, out.z - p.position.z)).toBeLessThan(0.1);
  });

  it("pulls the driver out once she is at the door, through the door up, and tells of the entry then (verifier, 3.12)", () => {
    // As GTA's enter-vehicle task: the driver sits on at the wheel while she walks round to the door.
    const { sim } = inTheWay();
    for (let i = 0; i < 300 && sim.session.focusPrompt !== TAKE_CAR_PROMPT; i++) sim.step();
    const entered: number[] = [];
    sim.bus.on("VehicleEntered", () => entered.push(sim.tick));
    sim.step(press({ interact: true }));
    const driver = () => [...sim.world].find((e) => e.ejected !== undefined);
    const car = () => [...sim.world].find((e) => e.car !== undefined && e.id === sim.session.driving)!;
    let walked = 0;
    for (; sim.session.carAct && onTheWay(sim.session.carAct) && walked < 600; walked++) {
      expect(driver()?.ejected).toMatchObject({ phase: "pulled", t: 0 });
      expect(entered).toEqual([]);
      sim.step();
    }
    // The way round the car's front to its left takes a while.
    expect(walked).toBeGreaterThan(30);
    sim.step();
    expect(entered).toHaveLength(1);
    // Pulled out through the open door: up once he is half out of the seat (the clip's first second).
    let pulled = 0;
    for (let n = 0; driver()?.ejected?.phase === "pulled" && n < 600; n++) {
      if (driver()!.ejected!.t >= 1) {
        expect(car().car!.door).toBe(1);
        pulled++;
      }
      sim.step();
    }
    expect(pulled).toBeGreaterThan(30);
  });
});

/**
 * A post where she would step out of the car's `side` (-1 left, 1 right): 0.5 m square, 3 m tall,
 * 1.6 m from the car's middle and 0.4 m ahead of it, clear of the body whatever the car's heading.
 */
const postBeside = (sim: Simulation, car: Entity, side: number, id: number): void => {
  const [tx, tz] = [Math.sin(car.yaw), Math.cos(car.yaw)];
  // The car's right in the world (left-handed, y up): its heading (sin, cos) turned to (cos, -sin).
  const c = { x: car.position.x + tz * side * 1.6 + tx * 0.4, y: car.position.y, z: car.position.z - tx * side * 1.6 + tz * 0.4 };
  sim.world.add({
    id,
    position: { ...c, y: c.y + 1.5 },
    prevPosition: { ...c, y: c.y + 1.5 },
    yaw: 0,
    prevYaw: 0,
    pitch: 0,
    view: { kind: "block", size: { x: 0.5, y: 3, z: 0.5 }, material: "metal" },
    solid: { min: { x: c.x - 0.25, y: c.y, z: c.z - 0.25 }, max: { x: c.x + 0.25, y: c.y + 3, z: c.z + 0.25 } },
  });
};

/** Which side of the car she stands on: positive right, negative left. */
const sideOf = (car: Entity, p: Entity["position"]): number => {
  const [tx, tz] = [Math.sin(car.yaw), Math.cos(car.yaw)];
  return (p.x - car.position.x) * tz - (p.z - car.position.z) * tx;
};

describe("taking a car from the traffic (ADR-0097)", () => {
  it("stops for her, offers itself, and drives off with her at the wheel; she gets out beside it", () => {
    const { sim, car } = inTheWay();
    let offered = false;
    for (let i = 0; i < 300 && !offered; i++) {
      sim.step();
      offered = sim.session.focusPrompt === TAKE_CAR_PROMPT;
    }
    expect(offered).toBe(true);
    sim.step(press({ interact: true }));
    expect(sim.session.driving).not.toBeNull();
    expect([...sim.world].some((e) => e.id === car.id)).toBe(false);
    // She gets in with the clip (ADR-0097, 21.11): first on her feet to the door (6 m ahead of the car, round
    // its front), the car standing meanwhile and the throttle waiting; then the clip.
    expect(sim.session.carAct?.kind).toBe("enter");
    sim.step(press({ moveZ: 1 }));
    expect(playerOf(sim).carPose).toBeUndefined();
    const steps = untilActDone(sim);
    // To the door (about 2 s round the car's front), waiting there while its driver is pulled out (1.5 s,
    // from her arrival: 3.12), then in (2.7 s).
    expect(steps).toBeGreaterThan(340);
    expect(steps).toBeLessThan(420);
    expect(playerOf(sim).carPose?.act).toBe("drive");
    const mine = () => [...sim.world].find((e) => e.id === sim.session.driving)!;
    const from = { ...mine().position };
    for (let i = 0; i < 180; i++) sim.step(press({ moveZ: 1 }));
    const driven = Math.hypot(mine().position.x - from.x, mine().position.z - from.z);
    expect(driven).toBeGreaterThan(15);
    // She sits in it, her view follows its heading.
    expect(Math.hypot(playerOf(sim).position.x - mine().position.x, playerOf(sim).position.z - mine().position.z)).toBeLessThan(0.01);
    // Brake to a stop and get out on the left.
    const moving = () => Math.hypot(mine().velocity?.x ?? 0, mine().velocity?.z ?? 0);
    for (let i = 0; i < 240 && moving() > 0.5; i++) sim.step(press({ moveZ: -1 }));
    for (let i = 0; i < 30; i++) sim.step();
    const left = mine();
    sim.step(press({ interact: true }));
    // Out with the clip: seated through it, then by the door.
    expect(sim.session.carAct?.kind).toBe("exit");
    expect(untilActDone(sim)).toBeGreaterThan(100);
    expect(sim.session.driving).toBeNull();
    expect(playerOf(sim).carPose).toBeUndefined();
    const p = playerOf(sim).position;
    const off = Math.hypot(p.x - left.position.x, p.z - left.position.z);
    expect(off).toBeGreaterThan(1);
    expect(off).toBeLessThan(2.5);
    expect(sideOf(left, p)).toBeLessThan(-1);
    // The car stays, asleep, where she left it.
    for (let i = 0; i < 120; i++) sim.step();
    expect([...sim.world].some((e) => e.id === left.id && e.car)).toBe(true);
  });

  it("takes the street car's damage with it: a car hit past its weakening stays as hit (ADR-0130 stage 3)", () => {
    const { sim, car } = inTheWay();
    car.vehicle.damage = 0.7;
    for (let i = 0; i < 300 && sim.session.focusPrompt !== TAKE_CAR_PROMPT; i++) sim.step();
    sim.step(press({ interact: true }));
    untilActDone(sim);
    const mine = [...sim.world].find((e) => e.id === sim.session.driving);
    expect(mine?.car?.damage).toBe(0.7);
  });

  it("opens its driver's door upward while she gets in and out, and shuts it once she sits or stands clear (scissor doors, 21.11)", () => {
    const { sim } = inTheWay();
    for (let i = 0; i < 300 && sim.session.focusPrompt !== TAKE_CAR_PROMPT; i++) sim.step();
    sim.step(press({ interact: true }));
    const mine = () => [...sim.world].find((e) => e.id === sim.session.driving)!;
    const car = mine();
    // Shut while she walks to the door (3.12: it went up as she set off, seconds before she got there), up once she is there.
    let walking = 0;
    for (; sim.session.carAct && onTheWay(sim.session.carAct) && walking < 600; walking++) {
      expect(car.car!.door).toBe(0);
      sim.step();
    }
    expect(walking).toBeGreaterThan(30);
    for (let i = 0; i < 35; i++) sim.step();
    expect(car.car!.door).toBe(1);
    expect(sim.session.carAct?.kind).toBe("enter");
    // Down before the clip of getting in ends: she is sat and has pulled it shut.
    untilActDone(sim);
    for (let i = 0; i < 30; i++) sim.step();
    expect(car.car!.door).toBe(0);
    // Out: up while she gets out, down after she stands clear.
    sim.step(press({ interact: true }));
    for (let i = 0; i < 45; i++) sim.step();
    expect(sim.session.carAct?.kind).toBe("exit");
    expect(car.car!.door).toBe(1);
    untilActDone(sim);
    expect(car.car!.door).toBeGreaterThan(0.5);
    for (let i = 0; i < 40; i++) sim.step();
    expect(car.car!.door).toBe(0);
  });

  it("keeps her step's start at the wheel as the car's, so she is drawn between the steps with it (user's notes of 21.11: the camera shook)", () => {
    const { sim, mine } = takenAndStopped();
    for (let i = 0; i < 90; i++) sim.step(press({ moveZ: 1, moveX: -0.5 }));
    const car = mine();
    const her = playerOf(sim);
    // Moving: her step's start is the car's, not her step's end.
    expect(Math.hypot(car.position.x - car.prevPosition.x, car.position.z - car.prevPosition.z)).toBeGreaterThan(0.05);
    expect(her.prevPosition.x).toBeCloseTo(car.prevPosition.x, 6);
    expect(her.prevPosition.z).toBeCloseTo(car.prevPosition.z, 6);
    // Her heading turns between the steps as the car's does.
    expect(her.prevYaw).not.toBe(her.yaw);
  });

  it("gets back into the car she left: it offers itself again, she sits in it and drives it on (user notes of 21.11)", () => {
    const { sim, mine } = takenAndStopped();
    const left = mine();
    sim.step(press({ interact: true }));
    untilActDone(sim);
    expect(sim.session.driving).toBeNull();
    // Out beside it, still in reach of its side: the prompt offers her own car, not a street one.
    let offered = false;
    for (let i = 0; i < 30 && !offered; i++) {
      sim.step();
      offered = sim.session.focusPrompt === TAKE_CAR_PROMPT && sim.session.focusId === left.id;
    }
    expect(offered).toBe(true);
    const cars = [...sim.world].filter((e) => e.car).length;
    sim.step(press({ interact: true }));
    expect(sim.session.driving).toBe(left.id);
    expect(sim.session.carAct?.kind).toBe("enter");
    untilActDone(sim);
    // The same car, no new one taken from the street.
    expect([...sim.world].filter((e) => e.car)).toHaveLength(cars);
    const from = { ...mine().position };
    for (let i = 0; i < 120; i++) sim.step(press({ moveZ: 1 }));
    expect(Math.hypot(mine().position.x - from.x, mine().position.z - from.z)).toBeGreaterThan(5);
  });

  it("gets out on the right when a post stands at the driver's side, and by its front with both sides shut (G-1972)", () => {
    const { sim, mine } = takenAndStopped();
    const car = mine();
    // A post where the driver's door opens: she gets out on the other side.
    postBeside(sim, car, -1, 4_990_001);
    sim.step(press({ interact: true }));
    expect(sim.session.driving).toBeNull();
    expect(sideOf(car, playerOf(sim).position)).toBeGreaterThan(1);

    const second = takenAndStopped();
    const car2 = second.mine();
    postBeside(second.sim, car2, -1, 4_990_001);
    postBeside(second.sim, car2, 1, 4_990_002);
    second.sim.step(press({ interact: true }));
    expect(second.sim.session.driving).toBeNull();
    expect(Math.abs(sideOf(car2, playerOf(second.sim).position))).toBeLessThan(0.1);
    expect(Math.hypot(playerOf(second.sim).position.x - car2.position.x, playerOf(second.sim).position.z - car2.position.z)).toBeGreaterThan(2.5);
  });

  it("honks once a press, with the clip of the hand on the horn while it is held", () => {
    const { sim, mine } = takenAndStopped();
    const honks: unknown[] = [];
    sim.bus.on("VehicleHorn", (e) => honks.push(e));
    for (let i = 0; i < 20; i++) sim.step(press({ horn: true }));
    expect(playerOf(sim).carPose?.act).toBe("horn");
    sim.step();
    expect(playerOf(sim).carPose?.act).toBe("drive");
    sim.step(press({ horn: true }));
    expect(honks).toHaveLength(2);
    expect(mine().id).toBe(sim.session.driving);
  });

  it("pulls its driver out, throws him onto the road, and he gets up and runs off out of the way", () => {
    const { sim, car } = inTheWay();
    for (let i = 0; i < 300 && sim.session.focusPrompt !== TAKE_CAR_PROMPT; i++) sim.step();
    sim.step(press({ interact: true }));
    const driver = () => [...sim.world].find((e) => e.ejected !== undefined);
    const d = driver()!;
    expect(d).toBeDefined();
    expect(d.key).toBeUndefined();
    // A driver of the drivers' pool: short enough for the low sports car (user's decision of 3.12).
    expect(d.view).toMatchObject({ kind: "npc", preset: "civilian", driver: true });
    const seen = new Set<string>();
    let far = 0;
    // He sits on till she is round at the door (about 2 s), then the pull, the fall, the getting up and the run.
    for (let i = 0; i < 60 * 20 && driver(); i++) {
      sim.step();
      const e = driver();
      if (!e) break;
      seen.add(e.carPose?.act ?? "run");
      far = Math.max(far, Math.hypot(e.position.x - car.position.x, e.position.z - car.position.z));
    }
    expect([...seen]).toEqual(["pulled", "thrown", "getup", "run"]);
    expect(far).toBeGreaterThan(25);
    // Out of the way, he leaves the world: nothing of him in a save.
    expect(driver()).toBeUndefined();
  });

  it("throws someone it runs into along the planned track (ADR-0118), the old clip laid along it, and they get up where it ends", () => {
    const { sim, mine } = takenAndStopped();
    const car = mine();
    const [fx, fz] = [Math.sin(car.yaw), Math.cos(car.yaw)];
    // Someone standing 12 m ahead of the middle; full throttle into them.
    const at = { x: car.position.x + fx * 12, y: car.position.y, z: car.position.z + fz * 12 };
    const walker = sim.world.add({ id: 4_990_100, position: { ...at }, prevPosition: { ...at }, yaw: 0, prevYaw: 0, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, body: { radius: 0.38, height: 1.8 }, view: { kind: "npc", preset: "civilian", look: 0 } });
    const ranOver: unknown[] = [];
    sim.bus.on("VehicleRanOver", (e) => ranOver.push(e));
    for (let i = 0; i < 300 && !walker.struck; i++) sim.step(press({ moveZ: 1 }));
    expect(walker.struck).toBeDefined();
    expect(ranOver).toHaveLength(1);
    const hit = { ...walker.position };
    const rest = walker.struck!.run!.plan.rest.at;
    sim.step();
    expect(walker.carPose?.act).toBe("thrown");
    const acts = new Set<string>();
    for (let i = 0; i < 60 * 8 && walker.struck; i++) {
      sim.step();
      acts.add(walker.carPose?.act ?? "up");
    }
    expect(walker.struck).toBeUndefined();
    expect(walker.carPose).toBeUndefined();
    expect([...acts]).toContain("getup");
    // Up where the track ends, metres on from where they were hit (the old clip carried them 1.6 m whatever the speed).
    expect(Math.hypot(walker.position.x - rest.x, walker.position.z - rest.z)).toBeLessThan(1e-9);
    expect(Math.hypot(walker.position.x - hit.x, walker.position.z - hit.z)).toBeGreaterThan(2.5);
  });

  it("offers to get out while the car is slow (the phone's Use button), not at speed nor while getting in or out", () => {
    const { sim, mine } = takenAndStopped();
    const prompts: (string | null)[] = [];
    sim.bus.on("InteractionFocusChanged", (e) => prompts.push(e.prompt));
    sim.step();
    expect(sim.session.focusPrompt).toBe(EXIT_CAR_PROMPT);
    expect(sim.session.focusId).toBe(mine().id);
    // Driving off: gone above 3 m/s, back once it has stopped.
    for (let i = 0; i < 90; i++) sim.step(press({ moveZ: 1 }));
    expect(sim.session.focusPrompt).toBeNull();
    const speed = () => Math.hypot(mine().velocity?.x ?? 0, mine().velocity?.z ?? 0);
    for (let i = 0; i < 300 && speed() > 0.5; i++) sim.step(press({ moveZ: -1 }));
    for (let i = 0; i < 30; i++) sim.step();
    expect(sim.session.focusPrompt).toBe(EXIT_CAR_PROMPT);
    // The key gets her out: no prompt while the clip of getting out plays, nor after.
    sim.step(press({ interact: true }));
    sim.step();
    expect(sim.session.carAct?.kind).toBe("exit");
    expect(sim.session.focusPrompt).toBeNull();
    untilActDone(sim);
    expect(sim.session.driving).toBeNull();
    expect(prompts).toContain(EXIT_CAR_PROMPT);
  });

  it("saves her cars: loaded, she is at the wheel of the one she drove and it drives on as the saved game does; the one she left stands where it was", () => {
    const { sim, mine } = takenAndStopped();
    for (let i = 0; i < 40; i++) sim.step(press({ moveZ: 1, moveX: 0.3 }));
    const snap = JSON.parse(JSON.stringify(sim.snapshot(null, "t", ""))) as ReturnType<Simulation["snapshot"]>;
    expect(snap.cars).toHaveLength(1);
    expect(snap.cars![0]!.driving).toBe(true);
    const loaded = Simulation.fromSnapshot(snap, undefined, "off", "high");
    expect(loaded.session.driving).toBe(sim.session.driving);
    expect(playerOf(loaded).seated).toBe(loaded.session.driving);
    const drivenIn = (s: Simulation) => [...s.world].find((e) => e.id === s.session.driving)!;
    // The same body: the same place, then the same way on under the same keys.
    expect(drivenIn(loaded).position.x).toBeCloseTo(mine().position.x, 9);
    for (let i = 0; i < 60; i++) {
      sim.step(press({ moveZ: 1, moveX: -0.4 }));
      loaded.step(press({ moveZ: 1, moveX: -0.4 }));
    }
    expect(drivenIn(loaded).position.x).toBeCloseTo(drivenIn(sim).position.x, 6);
    expect(drivenIn(loaded).position.z).toBeCloseTo(drivenIn(sim).position.z, 6);
    // Out of it and saved again: it stands where she left it, hers to take again, and a new car takes an id of its own.
    for (let i = 0; i < 240 && Math.hypot(drivenIn(loaded).velocity?.x ?? 0, drivenIn(loaded).velocity?.z ?? 0) > 0.5; i++) loaded.step(press({ moveZ: -1 }));
    for (let i = 0; i < 30; i++) loaded.step();
    const left = drivenIn(loaded);
    loaded.step(press({ interact: true }));
    for (let i = 0; i < 240 && loaded.session.carAct; i++) loaded.step();
    expect(loaded.session.driving).toBeNull();
    const again = Simulation.fromSnapshot(JSON.parse(JSON.stringify(loaded.snapshot(null, "t", ""))) as ReturnType<Simulation["snapshot"]>, undefined, "off", "high");
    const standing = [...again.world].filter((e) => e.car);
    expect(standing).toHaveLength(1);
    expect(standing[0]!.id).toBe(left.id);
    expect(Math.hypot(standing[0]!.position.x - left.position.x, standing[0]!.position.z - left.position.z)).toBeLessThan(0.05);
    expect(again.session.driving).toBeNull();
    expect(playerOf(again).seated).toBeUndefined();
  });

  it("fires a one-handed gun out of the driver's window, along her look, and never a long one (ADR-0097 §3)", () => {
    const { sim, mine } = takenAndStopped();
    const shots: { from: { x: number; y: number; z: number }; to: { x: number; y: number; z: number } }[] = [];
    sim.bus.on("ShotFired", (e) => shots.push(e));
    // The pistol of her start drawn, then the trigger with her look turned to the car's left.
    sim.step(press({ weaponSlot: 2 }));
    for (let i = 0; i < 60; i++) sim.step();
    for (let i = 0; i < 10; i++) sim.step(press({ lookYaw: -0.1 }));
    for (let i = 0; i < 30 && shots.length === 0; i++) sim.step(press({ fire: true }));
    expect(shots.length).toBeGreaterThan(0);
    const car = mine();
    const [lx, lz] = [-Math.cos(car.yaw), Math.sin(car.yaw)];
    const seat = playerOf(sim).position;
    const out = (p: { x: number; z: number }) => (p.x - seat.x) * lx + (p.z - seat.z) * lz;
    // Out of the window on the left, at a seated shoulder's height, and away to the left.
    expect(out(shots[0]!.from)).toBeGreaterThan(0.3);
    expect(shots[0]!.from.y - seat.y).toBeLessThan(0.8);
    expect(out(shots[0]!.to)).toBeGreaterThan(1);
  });

  it("knows which guns fire one-handed from a car", () => {
    const byClass = (c: string) => Object.values(WEAPON_CATALOG).find((w) => w.class === c)!.id;
    expect(["pistol", "revolver", "smg"].map((c) => firesFromCar(byClass(c)))).toEqual([true, true, true]);
    expect(["rifle", "shotgun", "blade"].map((c) => firesFromCar(byClass(c)))).toEqual([false, false, false]);
    expect(firesFromCar(null)).toBe(false);
  });

  it("takes damage driving into a wall, keeps it in the save, and smokes in the picture past half (ADR-0097 §5)", () => {
    const { sim, mine } = takenAndStopped();
    const car = mine();
    // A wall 12 m ahead across the car's way.
    const [tx, tz] = [Math.sin(car.yaw), Math.cos(car.yaw)];
    const c = { x: car.position.x + tx * 12, y: car.position.y, z: car.position.z + tz * 12 };
    sim.world.add({
      id: 4_990_010,
      position: { ...c, y: c.y + 1.5 },
      prevPosition: { ...c, y: c.y + 1.5 },
      yaw: 0,
      prevYaw: 0,
      pitch: 0,
      view: { kind: "block", size: { x: 6, y: 3, z: 6 }, material: "metal" },
      solid: { min: { x: c.x - 3, y: c.y, z: c.z - 3 }, max: { x: c.x + 3, y: c.y + 3, z: c.z + 3 } },
    });
    const hits: number[] = [];
    sim.bus.on("VehicleHit", (e) => hits.push(e.energy));
    for (let i = 0; i < 240 && hits.length === 0; i++) sim.step(press({ moveZ: 1 }));
    expect(hits.length).toBeGreaterThan(0);
    expect(mine().car!.damage).toBeGreaterThan(0);
    expect(mine().car!.damage).toBeLessThan(1);
    const snap = JSON.parse(JSON.stringify(sim.snapshot(null, "t", ""))) as ReturnType<Simulation["snapshot"]>;
    expect(snap.cars![0]!.damage).toBeCloseTo(mine().car!.damage, 9);
    const loaded = Simulation.fromSnapshot(snap, undefined, "off", "high");
    expect([...loaded.world].find((e) => e.id === loaded.session.driving)!.car!.damage).toBeCloseTo(mine().car!.damage, 9);
  });

  describe("hurts someone it strikes by the risk at the speed (ADR-0118)", () => {
    const strike = (ahead: number) => {
      const { sim, mine } = takenAndStopped();
      const car = mine();
      // The rush hour's other vehicles off the street: on another seed one stood in her 45 m run-up
      // and she hit the walker at 7.4 m/s (30.11, the review of single seeds). The speed is the test.
      for (const v of [...sim.world].filter((e) => e.vehicle !== undefined && e.id !== car.id)) sim.world.remove(v);
      const [fx, fz] = [Math.sin(car.yaw), Math.cos(car.yaw)];
      const at = { x: car.position.x + fx * ahead, y: car.position.y, z: car.position.z + fz * ahead };
      const walker = sim.world.add({ id: 4_990_200, position: { ...at }, prevPosition: { ...at }, yaw: 0, prevYaw: 0, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, body: { radius: 0.38, height: 1.8 }, health: { current: 100, max: 100 }, view: { kind: "npc", preset: "civilian", look: 0 } });
      const hits: { speed: number }[] = [];
      const harm: number[] = [];
      sim.bus.on("VehicleRanOver", (e) => hits.push(e));
      sim.bus.on("DamageDealt", (e) => {
        if (e.targetId === walker.id) harm.push(e.amount);
      });
      for (let i = 0; i < 400 && hits.length === 0; i++) sim.step(press({ moveZ: 1 }));
      return { walker, hits, harm, player: playerOf(sim) };
    };
    // Each run-up once, in the first test that asks for it (the two in one took up to 83% of the limit in CI).
    const struck = new Map<number, ReturnType<typeof strike>>();
    const runInto = (ahead: number) => struck.get(ahead) ?? struck.set(ahead, strike(ahead)).get(ahead)!;
    // The harm of a blow whose risk of death is Tefft's at its speed (a wall after the flight adds to it).
    const least = (speed: number) => Math.round(100 * harmShare(deathRisk(speed * 3.6)));

    it("slow, a little", () => {
      const slow = runInto(9);
      expect(slow.hits).toHaveLength(1);
      expect(slow.harm[0]).toBeGreaterThanOrEqual(least(slow.hits[0]!.speed));
      expect(slow.walker.health!.current).toBeGreaterThan(0);
      expect(slow.walker.health!.current).toBeLessThan(100);
      expect(slow.walker.struck?.run).toBeDefined();
    });

    it("fast, much, and the blow is hers", () => {
      const fast = runInto(45);
      expect(fast.hits[0]!.speed).toBeGreaterThan(12);
      expect(fast.harm[0]).toBeGreaterThanOrEqual(least(fast.hits[0]!.speed));
      expect(fast.harm[0]).toBeGreaterThan(runInto(9).harm[0]!);
      expect(fast.walker.lastHitBy).toBe(fast.player.id);
    });
  });
});
