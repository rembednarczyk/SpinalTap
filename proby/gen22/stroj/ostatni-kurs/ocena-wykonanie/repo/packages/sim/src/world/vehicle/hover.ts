import type { HoverSpec } from "@seki/core";
import { AIR, GRAVITY, inertia, integrateBody } from "./body";
import { enginePower } from "./damage";
import { type V3, FORWARD, RIGHT, UP, add, cross, dot, length, scale, sub, toBody, toWorld, v3 } from "./frame";
import type { CarState } from "./state";
import type { HoverState } from "./hover-state";
import type { CarGround } from "./car-ground";
import { groundHit } from "./suspension";

/*
 * A car on repulsors (ADR-0116 §3): the raycast vehicle of `suspension.ts` (Bullet's
 * `btRaycastVehicle`) with a repulsor at the end of each ray instead of a wheel and its tyre. Each
 * pod's ray measures its gap to the ground; the repulsor pushes along the body's axis as the hover
 * controller of the user's PodRcr (`HoverModel`): its share of the weight, a spring to the hover and a
 * damper, pushing only. Thrust, the side force and the yaw act on the body, not through a contact.
 * Differences from PodRcr: a force on each of four pods instead of one vertical axis (pitch and roll
 * come of their difference), the Earth's gravity, the stiffness from a natural frequency, no bob
 * (the renderer's), anisotropic friction saturated at a limit instead of an exponential decay of the
 * slide, and a lean of a few degrees into a bend instead of 80°.
 */

type Push = (at: V3, force: V3) => void;

/**
 * The weight a pod carries standing level (N): its axle's share by the lever rule, split evenly among the pods on its
 * side of the centre of mass (the patrol car's two a side, the three-wheeler's one ahead and two behind: ADR-0116
 * stage 7a). A share each by count would tip a body whose centre of mass is off the middle of its pods, and it would
 * drift on the tilt.
 */
const podWeight = (spec: HoverSpec, i: number): number => {
  const pods = spec.repulsors.pods;
  const z = pods[i]?.z ?? 0;
  const own = Math.abs(z);
  const other = Math.abs(pods.find((p) => p.z >= 0 !== z >= 0)?.z ?? 0);
  return (spec.mass * GRAVITY * other) / (own + other || 1) / pods.filter((p) => p.z >= 0 === z >= 0).length;
};

/**
 * The repulsors: from each pod's underside a ray down the body's axis, as long as the hover and the
 * reach. Its force along the body's axis `m·g·share + k·(h₀ − t) + c·ẋ`, clamped to `0..m·g·maxG/n` (n pods),
 * the target `h₀` the hover with someone at the stick, the idle hover without. Returns the least gap
 * seen (Infinity with every pod out of reach) and how many pods saw none.
 */
const repulsorForces = (car: CarState, hover: HoverState, spec: HoverSpec, g: CarGround, manned: boolean, dt: number, push: Push): { lowest: number; out: number } => {
  const r = spec.repulsors;
  const up = toWorld(car.q, UP);
  const down = scale(up, -1);
  const n = r.pods.length;
  const k = (spec.mass * (2 * Math.PI * r.frequency) ** 2) / n;
  const c = (2 * r.damping * Math.sqrt(k * n * spec.mass)) / n;
  const most = ((spec.mass * GRAVITY) / n) * r.maxG;
  const target = manned ? r.hover : r.idle;
  let lowest = Infinity;
  let out = 0;
  r.pods.forEach((p, i) => {
    const mount = add(car.pos, toWorld(car.q, v3(p.x, p.y, p.z)));
    const hit = groundHit(g, mount, down, r.hover + r.reach);
    const before = hover.repulsors[i] ?? null;
    if (!hit) {
      hover.repulsors[i] = null;
      out++;
      return;
    }
    lowest = Math.min(lowest, hit.t);
    const x = r.hover - hit.t;
    // Back within reach after a flight: no rate yet, the spring alone this substep.
    const rate = before === null ? 0 : (x - before) / dt;
    hover.repulsors[i] = x;
    push(mount, scale(up, Math.min(most, Math.max(0, podWeight(spec, i) + k * (target - hit.t) + c * rate))));
  });
  return { lowest, out };
};

/**
 * The pods' trim (ADR-0116, stage 1): with pods out of reach the body is turned back level (pitch and
 * roll, a spring and a damper on the tilt), in the share of the pods out of reach. Off an edge the front
 * loses the ground first and the rear's push would pitch the nose into the landing; PodRcr keeps its pod
 * level in flight as well (its pitch only drawn).
 */
const trimTorque = (car: CarState, spec: HoverSpec, out: number): V3 => {
  const share = out / spec.repulsors.pods.length;
  if (share <= 0) return v3(0, 0, 0);
  const I = inertia(spec);
  const tilt = toBody(car.q, cross(toWorld(car.q, UP), UP));
  const wb = toBody(car.q, car.ang);
  const { stiffness: k, damping: c } = spec.trim;
  return toWorld(car.q, v3(share * I.x * (k * tilt.x - c * wb.x), 0, share * I.z * (k * tilt.z - c * wb.z)));
};

/**
 * The hard stop (ADR-0116 §3 pkt 3): no pod's underside comes nearer the ground than `floor`; the body
 * is lifted to it and its fall stopped, the speed of the approach kept for the hit.
 */
const hardStop = (car: CarState, hover: HoverState, spec: HoverSpec, lowest: number): void => {
  const short = spec.repulsors.floor - lowest;
  if (!(short > 0)) return;
  car.pos = v3(car.pos.x, car.pos.y + short, car.pos.z);
  if (car.vel.y >= 0) return;
  hover.hard = Math.max(hover.hard, -car.vel.y);
  car.vel = v3(car.vel.x, 0, car.vel.z);
};

/**
 * Thrust along the body under the power's limit (`a = throttle·min(a_max, P/(m·v))`, no engine curve or
 * gears), reverse thrust braking, and at a crawl backing up to its top speed (not on the air brake: a
 * driver holding the car still); the damage weakens the thrust as a car's engine. Drag `½ρ·Cd·A·v²`
 * and linear drag against the velocity, times the air brake's.
 */
const thrustForces = (car: CarState, hover: HoverState, spec: HoverSpec, near: number, manned: boolean, push: Push): void => {
  const c = car.controls;
  const t = spec.thrust;
  const fwd = toWorld(car.q, FORWARD);
  const vf = dot(car.vel, fwd);
  const power = enginePower(car.damage);
  let a = c.throttle * power * Math.min(t.accel, t.power / spec.mass / Math.max(1, Math.abs(vf)));
  if (vf > 0.5) a -= c.brake * t.brake;
  else if (!c.handbrake) a -= c.brake * power * t.reverse * Math.min(1, Math.max(0, 1 + vf / t.reverseTop));
  push(car.pos, scale(fwd, a * spec.mass));
  const v = length(car.vel);
  const brake = 1 + (spec.airBrake.drag - 1) * hover.airBrake;
  push(car.pos, scale(car.vel, -(0.5 * AIR * spec.drag.area * v + spec.drag.linear * spec.mass) * brake));
  holdForce(car, hover, spec, near, manned, push);
};

/**
 * The air brake near the ground brakes the slide along it as a wheel's brake (ADR-0116 §3 pkt 8): drag
 * alone is weaker than a slope's pull, so a pushed or set-down car would slide on past the parking
 * anchor's catch (`holdStill`). It brakes in proportion to the speed, up to `hold.accel`. Parked (nobody
 * at the stick) or held (`HELD`, the brake pedal down with it) it brakes at any speed, as locked wheels;
 * a driver on the air brake alone gets it only below `hold.below`, gone by twice that, so a handbrake
 * turn keeps its slide.
 */
const holdForce = (car: CarState, hover: HoverState, spec: HoverSpec, near: number, manned: boolean, push: Push): void => {
  const h = spec.airBrake.hold;
  const flat = v3(car.vel.x, 0, car.vel.z);
  const speed = length(flat);
  // Held (the brake pedal down with it) it brakes at any speed: from half the pedal to all of it the
  // share grows with the pedal, so the keyboard's eased pedal brings it in without a jump (stage 3).
  const held = manned ? Math.min(1, Math.max(0, 2 * car.controls.brake - 1)) : 1;
  const fade = Math.max(held, Math.min(1, Math.max(0, 2 - speed / h.below)));
  if (hover.airBrake <= 0 || near <= 0 || fade <= 0 || speed <= 0) return;
  const a = Math.min(h.accel, h.damping * speed) * hover.airBrake * near * fade;
  push(car.pos, scale(flat, (-a * spec.mass) / speed));
};

/**
 * The side force (anisotropic friction): the slide across damped at `grip` up to the limit, weaker the
 * farther the ground (`s(h)` from `air` at the end of the reach to all of it at the hover), weaker over
 * water. It acts `bankArm` over the centre of mass, so the body leans into the bend. The air brake
 * takes some of the rear's away: the tail steps out, a controlled slide.
 */
const sideForces = (car: CarState, hover: HoverState, spec: HoverSpec, near: number, push: Push): void => {
  const l = spec.lateral;
  const right = toWorld(car.q, RIGHT);
  const vr = dot(car.vel, right);
  const s = (l.air + (1 - l.air) * near) * (hover.water ? l.water : 1);
  const f = scale(right, -Math.sign(vr) * Math.min(Math.abs(vr) * l.grip, l.limit) * s * spec.mass);
  const at = add(car.pos, toWorld(car.q, v3(0, spec.bankArm, 0)));
  push(at, f);
  if (hover.airBrake <= 0) return;
  const rear = car.assist === "full" ? spec.airBrake.assisted : spec.airBrake.rearGrip;
  const back = spec.repulsors.pods[spec.repulsors.pods.length - 1]?.z ?? 0;
  push(add(at, toWorld(car.q, v3(0, 0, back))), scale(f, (-(1 - rear) * hover.airBrake) / 2));
};

/**
 * The yaw from the stick (ADR-0116 §3 pkt 6), its authority from `still` at a standstill to all of it
 * at `speed`, less in the air. With the steering assist (`full`, `abs`) the stick asks for a turn rate
 * the side force holds (`share·limit/v`, as `steerLimit` keeps a car's front within its tyres' grip),
 * reached by a proportional controller; without it (`off`) a torque straight from the stick.
 */
const yawTorque = (car: CarState, spec: HoverSpec, airborne: boolean): V3 => {
  const y = spec.yaw;
  const vf = Math.abs(dot(car.vel, toWorld(car.q, FORWARD)));
  const wb = toBody(car.q, car.ang);
  const authority = Math.min(1, Math.max(y.still, vf / y.speed)) * (airborne ? y.air : 1);
  const steer = car.controls.steer;
  const iy = inertia(spec).y;
  const t =
    car.assist === "off"
      ? iy * (-steer * y.accel * authority - y.damping * wb.y)
      : iy * y.gain * (-steer * Math.min(y.rate, (y.share * spec.lateral.limit) / Math.max(3, vf)) * authority - wb.y);
  return toWorld(car.q, v3(0, t, 0));
};

/** One substep of a car on repulsors: the repulsors and the hard stop, thrust and drag, the side force, the yaw, then the body. */
export const hoverSubstep = (car: CarState, hover: HoverState, spec: HoverSpec, g: CarGround, manned: boolean, dt: number): void => {
  let f = v3(0, -GRAVITY * spec.mass, 0);
  let torque = v3(0, 0, 0);
  const push: Push = (at, force) => {
    f = add(f, force);
    torque = add(torque, cross(sub(at, car.pos), force));
  };
  const { lowest, out } = repulsorForces(car, hover, spec, g, manned, dt, push);
  hardStop(car, hover, spec, lowest);
  const r = spec.repulsors;
  const near = lowest === Infinity ? 0 : Math.min(1, Math.max(0, 1 - (lowest - r.hover) / r.reach));
  thrustForces(car, hover, spec, near, manned, push);
  sideForces(car, hover, spec, near, push);
  torque = add(add(torque, yawTorque(car, spec, lowest === Infinity)), trimTorque(car, spec, out));
  integrateBody(car, spec, f, torque, dt);
};

/**
 * A 60 Hz step of a car on repulsors in `substeps`: the air brake follows the handbrake, the water
 * under it is looked up once, then the substeps.
 */
export const stepHover = (car: CarState, hover: HoverState, spec: HoverSpec, g: CarGround, manned: boolean, dt: number, substeps: number): void => {
  hover.hard = 0;
  hover.manned = manned;
  const to = car.controls.handbrake ? 1 : 0;
  const move = spec.airBrake.rate * dt;
  hover.airBrake = Math.abs(to - hover.airBrake) <= move ? to : hover.airBrake + Math.sign(to - hover.airBrake) * move;
  hover.water = g.waterAt?.(car.pos.x, car.pos.z, car.pos.y) ?? false;
  const h = dt / substeps;
  for (let k = 0; k < substeps; k++) hoverSubstep(car, hover, spec, g, manned, h);
};
