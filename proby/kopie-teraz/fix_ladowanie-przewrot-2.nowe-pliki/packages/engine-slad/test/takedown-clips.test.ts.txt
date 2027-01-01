import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { type GrabPhase, MELEE_KNOCKDOWN, type Transform } from "@seki/core";
import { WAKE_RISE } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { Scene, type TransformNode, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterViews } from "../src/renderer/character-views";
import { startStagger } from "../src/renderer/characters";

const HEROINE = 1;
const GUARD = 2;
const DT = 1 / 60;
const at = (x: number, z: number, more: Partial<Transform> = {}): Transform => ({ position: { x, y: 0, z }, yaw: 0, pitch: 0, speed: 0, ...more });

const setup = () => {
  const scene = new Scene(new NullEngine());
  const views = new CharacterViews({
    scene,
    materials: new ToonMaterials(scene),
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: new Vector3(3, 1.6, 3) }, handsBusy: false, setHeldWeapon: () => undefined, setPlaceholders: () => undefined } as unknown as CameraRig,
    cameraTarget: () => HEROINE,
    lift: () => 0,
  });
  views.spawn(HEROINE, { kind: "heroine" }, at(0, 0, { crouch: 1 }));
  views.spawn(GUARD, { kind: "enemy", preset: "corpo" }, at(0.3, 1.2));
  last = null;
  return views;
};
const world = (node: TransformNode): Vector3 => {
  const chain: TransformNode[] = [];
  for (let n: TransformNode | null = node; n; n = n.parent as TransformNode | null) chain.unshift(n);
  for (const n of chain) n.computeWorldMatrix(true);
  return Vector3.TransformCoordinates(Vector3.Zero(), node.getWorldMatrix());
};
const grab = (views: CharacterViews, phase: GrabPhase | null, guard: Partial<Transform> = {}) => {
  views.move(HEROINE, at(0, 0, { crouch: 1, ...(phase ? { grab: phase } : {}) }));
  views.move(GUARD, at(0.3, 1.2, { ...(phase ? { grab: phase } : {}), ...guard }));
};

const rigOf = (views: CharacterViews, id: number) => views.rigOf(id)!;
/** Where the chest's front points (world): down lying on its face, ahead standing. */
const front = (r: ReturnType<typeof rigOf>): Vector3 => {
  world(r.body);
  return r.body.getDirection(Vector3.Forward());
};

/** The guard's head after the last frame played (a move puts the root back until the next update). */
let last: Vector3 | null = null;

/** Runs the views `seconds`, calling `each` after every frame with the guard's head and how far it moved since the last. */
const play = (views: CharacterViews, seconds: number, each: (head: Vector3, moved: number) => void = () => undefined) => {
  const r = rigOf(views, GUARD);
  for (let t = 0; t < seconds - 1e-9; t += DT) {
    views.update(DT);
    const head = world(r.head);
    each(head, last ? Vector3.Distance(head, last) : 0);
    last = head;
  }
};

describe("the takedown from the clips (ADR-0125 etap 3c)", () => {
  it("held, it struggles bent forward in her arms, goes down onto its knees and falls on its face, without a jump", () => {
    const views = setup();
    const r = rigOf(views, GUARD);
    const her = rigOf(views, HEROINE);
    play(views, 0.5);
    grab(views, "hold");
    // Pulled in front of her first (the grab's ease, ADR-0075), then the clip.
    play(views, 0.4);
    let lean = 0;
    play(views, 2.6, (head, moved) => {
      expect(head.y).toBeGreaterThan(1.5);
      expect(Vector3.Distance(world(her.wristR), head)).toBeLessThan(0.2);
      expect(moved).toBeLessThan(0.05);
      lean = Math.min(lean, front(r).y);
    });
    // "Stealth Assassination" bends the seized one forward (the old pose leant it back into her).
    expect(lean).toBeLessThan(-0.2);
    grab(views, "choke");
    play(views, 1.2, (_, moved) => expect(moved).toBeLessThan(0.08));
    expect(world(r.kneeL).y).toBeLessThan(0.2);
    expect(world(r.head).y).toBeLessThan(1.35);
    expect(Vector3.Distance(world(her.wristR), world(r.head))).toBeLessThan(0.25);
    grab(views, null, { unconscious: true });
    play(views, 2, (_, moved) => expect(moved).toBeLessThan(0.1));
    // On its face, the head ahead of the root along its facing (+Z), where the simulation has it.
    const head = world(r.head);
    expect(head.y).toBeLessThan(0.3);
    expect(head.z - r.root.position.z).toBeGreaterThan(0.4);
    expect(r.root.position.z).toBeCloseTo(1.2, 3);
    expect(front(r).y).toBeLessThan(-0.95);
  });

  it("a choke cut short (Quick Takedown, 0.72 s) falls on from where it was, without a jump", () => {
    const views = setup();
    const r = rigOf(views, GUARD);
    grab(views, "hold");
    play(views, 1);
    grab(views, "choke");
    play(views, 0.72);
    grab(views, null, { unconscious: true });
    play(views, 2, (_, moved) => expect(moved).toBeLessThan(0.1));
    expect(world(r.head).y).toBeLessThan(0.3);
    expect(front(r).y).toBeLessThan(-0.95);
  });

  it("grabbed while knocked down and let go, it gets up over its place: both shifts of a frame come off (G-2236)", () => {
    const views = setup();
    const r = rigOf(views, GUARD);
    play(views, 0.5);
    const standing = r.body.position.x;
    startStagger(r, MELEE_KNOCKDOWN);
    play(views, 1.5);
    grab(views, "hold");
    play(views, 0.4);
    grab(views, null);
    play(views, MELEE_KNOCKDOWN);
    expect(Math.abs(r.body.position.x - standing)).toBeLessThan(0.05);
  });

  it("woken, it gets up off its chest over the simulation's WAKE_RISE, without a jump, and stands as before", () => {
    const views = setup();
    const r = rigOf(views, GUARD);
    play(views, 0.5);
    const standing = world(r.head);
    views.move(GUARD, at(0.3, 1.2, { unconscious: true }));
    play(views, 2);
    expect(front(r).y).toBeLessThan(-0.9);
    views.move(GUARD, at(0.3, 1.2));
    const heights: number[] = [];
    play(views, WAKE_RISE + 0.4, (head, moved) => {
      heights.push(head.y);
      expect(moved).toBeLessThan(0.06);
    });
    const at_ = (s: number) => heights[Math.round(s / DT) - 1]!;
    // Still face down a moment in, on hands and knees halfway (the old rise stood in 1.4 s), up by the end.
    expect(at_(0.4)).toBeLessThan(0.5);
    expect(at_(WAKE_RISE * 0.5)).toBeLessThan(1);
    expect(at_(WAKE_RISE - 0.2)).toBeGreaterThan(standing.y - 0.15);
    expect(Math.abs(heights.at(-1)! - standing.y)).toBeLessThan(0.05);
    expect(r.body.rotation.x).toBeLessThan(0.3);
  });

  it("woken, its hands go under it over a quarter of a second, not at once", () => {
    const views = setup();
    const r = rigOf(views, GUARD);
    views.move(GUARD, at(0.3, 1.2, { unconscious: true }));
    play(views, 3);
    views.move(GUARD, at(0.3, 1.2));
    let [was, most] = [world(r.wristR), 0];
    play(views, 0.5, () => {
      const now = world(r.wristR);
      most = Math.max(most, Vector3.Distance(now, was));
      was = now;
    });
    // In a sixtieth of a second.
    expect(most).toBeLessThan(0.1);
  });

  it("knocked out again while getting up, it goes down again", () => {
    const views = setup();
    const r = rigOf(views, GUARD);
    views.move(GUARD, at(0.3, 1.2, { unconscious: true }));
    play(views, 2);
    views.move(GUARD, at(0.3, 1.2));
    play(views, WAKE_RISE * 0.6);
    views.move(GUARD, at(0.3, 1.2, { unconscious: true }));
    play(views, 2);
    expect(world(r.head).y).toBeLessThan(0.45);
    expect(front(r).y).toBeLessThan(-0.9);
  });
});
