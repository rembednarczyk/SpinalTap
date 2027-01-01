import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene, type TransformNode, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import type { WallProbe } from "../src/renderer/body-lay";
import type { CharacterRig } from "../src/renderer/character-rig";
import { CharacterViews } from "../src/renderer/character-views";
import { buildCivilian } from "../src/renderer/characters";
import { poseAtCar } from "../src/renderer/clips/car-clips";
import { type Ragdoll, type RagdollWorld, STEP, advance, energyOf, hipsMid, ragdollOf } from "../src/renderer/ragdoll/drive";
import { poseRig } from "../src/renderer/ragdoll/pose-rig";
import { GETUP_EASE, Ragdolls } from "../src/renderer/ragdoll/ragdolls";
import { J, PARTICLES } from "../src/renderer/ragdoll/skeleton";
import { toesUp, turnToes } from "../src/renderer/toes-up";
import { type Plan, centreAt, planThrow, struckAt, struckTransform } from "./struck-plan";

/*
 * The struck's ragdoll led by the simulation's track (ADR-0118 stage 2, ADR-0075 §4): the hips on
 * the track while carried, flying and sliding; free after the rest and asleep on the ground with the
 * head the plan's way; getting up eased into the clip; dead, lying where it stopped and sinking
 * later; at most 6 (3 on phones) running; no NaN nor a burst link with long frames or by a wall.
 * The car heads +Z from the origin; the road is flat at `floor` unless the picture's ground says
 * otherwise.
 */

const scene = new Scene(new NullEngine());
const materials = new ToonMaterials(scene);
let made = 0;
const civilian = (): CharacterRig => buildCivilian(scene, materials, `c${made++}`, false);

const viewsOn = (s: Scene, ground?: (x: number, z: number) => number | null, wall?: WallProbe) =>
  new CharacterViews({
    scene: s,
    materials: new ToonMaterials(s),
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: new Vector3(0, 4, -6) } } as unknown as CameraRig,
    cameraTarget: () => 1,
    lift: () => 0,
    ...(ground ? { ragdolls: { ground } } : {}),
    ...(wall ? { wall } : {}),
  });

const worldAt = (rig: CharacterRig, n: TransformNode, local = Vector3.Zero()): Vector3 => {
  rig.root.computeWorldMatrix(true);
  return Vector3.TransformCoordinates(local, n.computeWorldMatrix(true));
};
/** The rig's hips' middle in the world (the body turns about them, `poseRig`). */
const hipsOf = (rig: CharacterRig): Vector3 => worldAt(rig, rig.body, new Vector3(0, rig.hips ?? rig.legL.position.y, 0));
const jointsOf = (rig: CharacterRig): TransformNode[] => [rig.head, rig.kneeL, rig.kneeR, rig.elbowL, rig.elbowR, rig.wristL, rig.wristR];

const BUMPS = (x: number, z: number): number => 0.06 * Math.sin(x * 3) * Math.cos(z * 2);
const worldOf = (iterations = 8, wall?: WallProbe, ground: (x: number, z: number) => number | null = BUMPS): RagdollWorld => ({ iterations, ground, ...(wall ? { wall } : {}) });

/** A wall across the way at z = `w` for the rays (`WallProbe`). */
const wallAt =
  (w: number): WallProbe =>
  (o, d, max) => {
    if (d.z <= 1e-6 || o.z > w) return null;
    const t = (w - o.z) / d.z;
    return t <= max ? t : null;
  };

/** Runs a body over `plan` in frames of `dt` until `until` s from the contact; `each` sees it every frame. */
const run = (plan: Plan, world: RagdollWorld, dt: number, until: number, each?: (rd: Ragdoll, t: number) => void, up?: number): Ragdoll => {
  const rd = ragdollOf(civilian(), struckAt(plan, 0, up), 0, world);
  for (let t = dt; t <= until + 1e-9; t += dt) {
    advance(rd, world, dt, struckAt(plan, t, up));
    each?.(rd, t);
  }
  return rd;
};

const particle = (rd: Ragdoll, i: number): Vector3 => new Vector3(rd.p.pos[i * 3]!, rd.p.pos[i * 3 + 1]!, rd.p.pos[i * 3 + 2]!);

/** The most a bone or a brace is stretched or squeezed against its length (share); with `limits`, the joints' limits too. */
const worstLink = (rd: Ragdoll, limits = false): number => {
  let worst = 0;
  for (const l of rd.links) {
    if (l.min && !limits) continue;
    const d = Vector3.Distance(particle(rd, l.a), particle(rd, l.b));
    if (l.min && d >= l.len) continue;
    worst = Math.max(worst, Math.abs(d - l.len) / l.len);
  }
  return worst;
};

describe("the struck's hips on the simulation's track (ADR-0118 stage 2)", () => {
  it("carried, flying and sliding, the rig's hips are where the track has them", () => {
    for (const [speed, spin] of [[12, 0], [20, -4]] as const) {
      const plan = planThrow({ speed, spin });
      const views = viewsOn(new Scene(new NullEngine()), BUMPS);
      views.spawn(5, { kind: "npc", preset: "civilian", look: 2 }, struckTransform(plan, 0));
      const rig = views.rigOf(5)!;
      let worst = 0;
      let frames = 0;
      // Frames of 1/45 s against the simulation's steps of 1/60 s: the picture's time is the simulation's.
      for (let t = 1 / 60; t < plan.rest.t; t += 1 / 60) {
        if (Math.round(t * 60) % 4 === 3) continue;
        views.move(5, struckTransform(plan, t));
        views.update(1 / 45);
        const c = centreAt(plan, t);
        worst = Math.max(worst, Vector3.Distance(hipsOf(rig), new Vector3(c.x, c.y, c.z)));
        frames++;
      }
      expect(frames).toBeGreaterThan(30);
      expect(worst, `${speed} m/s`).toBeLessThan(0.05);
    }
  });
});

describe("the rig on the ragdoll (no new meshes: its joints)", () => {
  it("puts the hips, the knees, the shoulders and the elbows on their particles, in the air and lying", () => {
    const plan = planThrow({ speed: 15, spin: -4 });
    const rig = civilian();
    const pairs: [TransformNode, number][] = [
      [rig.legL, J.hipL],
      [rig.legR, J.hipR],
      [rig.kneeL, J.knL],
      [rig.kneeR, J.knR],
      [rig.armL, J.shL],
      [rig.armR, J.shR],
      [rig.elbowL, J.elL],
      [rig.elbowR, J.elR],
    ];
    let worst = 0;
    let frames = 0;
    run(plan, worldOf(), 1 / 30, plan.rest.t + 2, (rd, t) => {
      if (Math.round(t * 30) % 5 !== 0) return;
      poseRig(rig, rd.p.pos, rd.build, 0.7, { x: 0, y: 0, z: 0 });
      for (const [n, i] of pairs) worst = Math.max(worst, Vector3.Distance(worldAt(rig, n), particle(rd, i)));
      frames++;
    });
    expect(frames).toBeGreaterThan(10);
    expect(worst).toBeLessThan(0.02);
  });
});

describe("free after the rest", () => {
  it("falls asleep on the ground: no particle under it, the energy down to nothing, the head the plan's way", () => {
    for (const turn of [0.3, -2.2]) {
      const plan = planThrow({ speed: 14, turn });
      const world = worldOf();
      let asleep = -1;
      let under = 0;
      const rd = run(plan, world, 1 / 60, plan.rest.t + 4, (r, t) => {
        // Sliding over the bumps a particle may dip by a step's slope; asleep none is under.
        const tol = r.mode === "asleep" ? 0.005 : 0.02;
        for (let i = 0; i < PARTICLES; i++) under = Math.min(under, r.p.pos[i * 3 + 1]! - r.p.radius[i]! - BUMPS(r.p.pos[i * 3]!, r.p.pos[i * 3 + 2]!) + tol);
        if (asleep < 0 && r.mode === "asleep") asleep = t;
      });
      expect(asleep, `turn ${turn}`).toBeGreaterThan(plan.rest.t);
      expect(asleep - plan.rest.t).toBeLessThanOrEqual(3.05);
      expect(energyOf(rd)).toBe(0);
      expect(under).toBeGreaterThanOrEqual(0);
      const m = hipsMid(rd.p);
      const neck = particle(rd, 1);
      const way = Math.atan2(neck.x - m.x, neck.z - m.z);
      const off = Math.abs(Math.atan2(Math.sin(way - turn), Math.cos(way - turn)));
      expect(off, `turn ${turn}`).toBeLessThan(0.35);
      // Lying, not standing: the head and the hips low over the road.
      expect(particle(rd, 0).y).toBeLessThan(0.35);
      expect(m.y).toBeLessThan(0.3);
    }
  });
});

describe("lying on a slope", () => {
  it("stands on a camber of 1 in 8 (Coulomb's friction): no creeping down it", () => {
    const plan = planThrow({ speed: 12 });
    const slope = (x: number): number => 0.125 * x;
    let at: { x: number; z: number } | null = null;
    let most = 0;
    const rd = run(plan, worldOf(8, undefined, slope), 1 / 60, plan.rest.t + 4, (r, t) => {
      if (t < plan.rest.t + 0.3) return;
      const m = hipsMid(r.p);
      at ??= { x: m.x, z: m.z };
      most = Math.max(most, Math.hypot(m.x - at.x, m.z - at.z));
    });
    expect(rd.mode).toBe("asleep");
    expect(most).toBeLessThan(0.03);
  });
});

describe("getting up (`up`)", () => {
  it("eases from the ragdoll's pose into the get-up clip: no joint jumps", () => {
    const plan = planThrow({ speed: 12 });
    const up = plan.rest.t + 1.2;
    const views = viewsOn(new Scene(new NullEngine()));
    views.spawn(6, { kind: "npc", preset: "civilian", look: 4 }, struckTransform(plan, 0, up));
    const rig = views.rigOf(6)!;
    let before: Vector3[] | null = null;
    let worst = 0;
    for (let t = 1 / 30; t < up + 1; t += 1 / 30) {
      views.move(6, struckTransform(plan, t, up));
      views.update(1 / 30);
      const now = [hipsOf(rig), ...jointsOf(rig).map((n) => worldAt(rig, n))];
      if (before && t > up - 0.2 && t < up + GETUP_EASE + 0.2) worst = Math.max(worst, ...now.map((p, i) => Vector3.Distance(p, before![i]!)));
      before = now;
    }
    // The clip's own rising moves a wrist up to 0.34 m a frame here; straight into the clip, without the ease, a joint jumps 2 m.
    expect(worst).toBeLessThan(0.4);
  });
});

describe("killed on the throw (`fatal`)", () => {
  it("lies where it stopped after its removal, the head not rising, then sinks and goes", () => {
    const plan = planThrow({ speed: 16 });
    const views = viewsOn(new Scene(new NullEngine()), BUMPS);
    views.spawn(9, { kind: "npc", preset: "civilian", look: 3 }, struckTransform(plan, 0));
    const rig = views.rigOf(9)!;
    let t = 0;
    for (; t < plan.rest.t + 0.1; t += 1 / 30) {
      views.move(9, struckTransform(plan, t));
      views.update(1 / 30);
    }
    const head = worldAt(rig, rig.head);
    views.despawn(9, true);
    let highest = -Infinity;
    let farthest = 0;
    const rest = plan.rest.at;
    for (let i = 0; i < 6 * 30; i++) {
      views.update(1 / 30);
      highest = Math.max(highest, worldAt(rig, rig.head).y);
      const h = hipsOf(rig);
      farthest = Math.max(farthest, Math.hypot(h.x - rest.x, h.z - rest.z));
    }
    expect(highest - head.y).toBeLessThan(0.05);
    expect(farthest).toBeLessThan(0.25);
    for (let i = 0; i < 3 * 30; i++) views.update(1 / 30);
    expect(rig.root.isDisposed()).toBe(true);
  });
});

describe("the budget (ADR-0075 §4)", () => {
  it("a computer runs 6: the 7th freezes the oldest; a phone runs 3: the 4th does", () => {
    for (const [bodies, iterations] of [[6, 8], [3, 4]] as const) {
      const ragdolls = new Ragdolls({ budget: { bodies, iterations } });
      const plan = planThrow({ speed: 14 });
      const rigs: CharacterRig[] = [];
      for (let n = 0; n <= bodies; n++) {
        const rig = civilian();
        rigs.push(rig);
        // Each struck a little after the last; all in the air at once.
        for (const [i, r] of rigs.entries()) {
          const t = (rigs.length - 1 - i) * 0.05 + 0.05;
          const tr = struckTransform(plan, t);
          if (tr.car) poseAtCar(r, tr.car);
          turnToes(r, -0.3, 0.2);
          ragdolls.follow(r, tr, 1 / 60);
          // The feet stood on the ground in the pose under it: on the ragdoll they are stiff on the shins.
          expect(toesUp(r).map(Math.abs)).toEqual([0, 0]);
        }
        expect(ragdolls.running, `${bodies}: ${n + 1} struck`).toBe(Math.min(n + 1, bodies));
      }
      expect(ragdolls.modeOf(rigs[0]!)).toBe("frozen");
      for (const r of rigs.slice(1)) expect(ragdolls.modeOf(r)).toBe("live");
    }
  });
});

describe("stability", () => {
  it("long frames (0.1 s) and a wall across the way: no NaN, no link burst, nothing through the wall", () => {
    // A computer's 8 passes hold the links closer than a phone's 4 against the blows and the wall.
    for (const [dt, wallZ, iterations, most] of [[0.1, undefined, 4, 0.2], [1 / 60, 6, 8, 0.25], [1 / 60, 6, 4, 0.5], [0.1, 6, 4, 0.5]] as const) {
      const plan = planThrow({ speed: 18, ...(wallZ !== undefined ? { wallZ } : {}) });
      const world = worldOf(iterations, wallZ !== undefined ? wallAt(wallZ) : undefined);
      let worst = 0;
      let through = -Infinity;
      let finite = true;
      const rd = run(plan, world, dt, plan.rest.t + 3.5, (r) => {
        for (const v of r.p.pos) finite &&= Number.isFinite(v);
        worst = Math.max(worst, worstLink(r));
        if (wallZ !== undefined) for (let i = 0; i < PARTICLES; i++) through = Math.max(through, r.p.pos[i * 3 + 2]! + r.p.radius[i]! - wallZ);
      });
      const label = `dt ${dt} wall ${wallZ} passes ${iterations}`;
      expect(finite, label).toBe(true);
      // Stretched a while by a blow or the wall, never burst; at rest every link holds.
      expect(worst, label).toBeLessThan(most);
      expect(rd.mode, label).toBe("asleep");
      expect(worstLink(rd, true), label).toBeLessThan(0.05);
      if (wallZ !== undefined) expect(through, label).toBeLessThan(0.02);
    }
  });

  it("steps fixed: the same plan in other frames lies the same", () => {
    const plan = planThrow({ speed: 13 });
    const a = run(plan, worldOf(), 1 / 60, plan.rest.t + 4);
    const b = run(plan, worldOf(), 1 / 30, plan.rest.t + 4);
    expect(STEP).toBeCloseTo(1 / 60, 9);
    for (let i = 0; i < PARTICLES; i++) expect(Vector3.Distance(particle(a, i), particle(b, i))).toBeLessThan(1e-9);
  });
});
