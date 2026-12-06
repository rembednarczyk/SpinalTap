import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { METRO_ARCHETYPES, METRO_BENCH_PLACES, METRO_CAR_PLACES, type MetroArchetype, type MetroRider } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Scene, Vector3 } from "../src/babylon";
import { CameraRig } from "../src/camera/camera-rig";
import { NIGHT_RIG } from "../src/npr/lighting";
import { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { METRO_PLACES, RIDER_BODIES, castRiders, riderView } from "../src/renderer/metro-cast";
import { isBackgroundLook, modelChoiceOf, resolveModel } from "../src/renderer/model-cast";
import type { CharacterModelManifest } from "../src/renderer/model-library";
import { backgroundVariantOf, isAgedVariant } from "../src/renderer/model-variant";
import { BENCH_TOP, CAR, CAR_BAYS, RIDER_EYE, RIDER_LOOK } from "../src/renderer/metro-plan";
import { CAR_ORIGIN, MetroRide, type RideCast, rideCastOf } from "../src/renderer/metro-ride";
import { CharacterActivities } from "../src/renderer/character-activities";
import { CharacterViews } from "../src/renderer/character-views";
import { readModelFile } from "./game-models";

/** The car stages a ride's cast (ADR-0117 §6): each place in view of the seat, each archetype an anonymous look of the game's models. */

const GAME = JSON.parse(new TextDecoder().decode(readModelFile("manifest.json"))) as CharacterModelManifest;
/** Half the horizontal field of view at 16:9 (80°), less a margin for the figure's width. */
const IN_VIEW = (33 * Math.PI) / 180;

describe("metro car places", () => {
  it("puts every place inside the car, in view of the player's seat, apart from the others", () => {
    const look = { x: RIDER_LOOK.x - RIDER_EYE.x, z: RIDER_LOOK.z - RIDER_EYE.z };
    for (const id of METRO_CAR_PLACES) {
      const { at } = METRO_PLACES[id];
      expect(Math.abs(at.x), id).toBeLessThan(CAR.width / 2 - 0.2);
      expect(Math.abs(at.z), id).toBeLessThan(CAR.length / 2 - 0.5);
      const to = { x: at.x - RIDER_EYE.x, z: at.z - RIDER_EYE.z };
      const angle = Math.acos((to.x * look.x + to.z * look.z) / Math.hypot(to.x, to.z) / Math.hypot(look.x, look.z));
      expect(angle, `${id}: ${((angle * 180) / Math.PI).toFixed(1)}°`).toBeLessThan(IN_VIEW);
      expect(Math.hypot(to.x, to.z), id).toBeGreaterThan(1.2);
      for (const other of METRO_CAR_PLACES) {
        if (other === id) continue;
        const b = METRO_PLACES[other].at;
        expect(Math.hypot(at.x - b.x, at.z - b.z), `${id}-${other}`).toBeGreaterThan(0.8);
      }
    }
  });

  it("seats the bench places on a bench, under a window and not in a doorway", () => {
    const windows = CAR_BAYS.filter((b) => b.kind === "window");
    for (const id of METRO_BENCH_PLACES) {
      const { at } = METRO_PLACES[id];
      expect(windows.some((b) => at.z - 0.3 > b.z0 && at.z + 0.3 < b.z1), id).toBe(true);
    }
  });
});

describe("metro cast looks", () => {
  const archetypes = METRO_ARCHETYPES.filter((a) => a !== "ganger");
  const WOMEN = ["mother", "granny", "student", "night_worker"];
  const MEN = ["docker", "corpo", "busker", "preacher", "commuter"];

  it("dresses every rider as an anonymous passer-by, never a character of the story (ADR-0076 decision 6)", () => {
    expect([...Object.keys(RIDER_BODIES), "ganger"].sort()).toEqual([...METRO_ARCHETYPES].sort());
    for (const archetype of METRO_ARCHETYPES) {
      for (let look = 0; look < 200; look++) {
        const view = riderView({ archetype, activity: "sit", place: "bench", look });
        expect(view.kind === "npc" ? view.cast : undefined, `${archetype} ${look}`).toBeUndefined();
        expect(view.kind === "npc" ? view.preset : "ganger", `${archetype} ${look}`).toMatch(/^(civilian|ganger)$/);
        // The model the game resolves is a pool's file in a background variant, never a named one's.
        const choice = modelChoiceOf(view);
        const spec = resolveModel(GAME, choice);
        expect(spec, `${archetype} ${look}`).toBeDefined();
        expect(isBackgroundLook(spec!, choice), `${archetype} ${look}: ${spec!.url}`).toBe(true);
      }
    }
  });

  it("gives a woman's role a woman's file, a man's a man's, a child the children's pool", () => {
    const files = (body: string) => new Set(GAME.pools!.civilian!.filter((p) => p.body === body).map((p) => p.url));
    expect(files("woman").size).toBeGreaterThan(0);
    expect(files("man").size).toBeGreaterThan(0);
    for (const archetype of archetypes) {
      for (let look = 0; look < 100; look++) {
        const spec = resolveModel(GAME, modelChoiceOf(riderView({ archetype, activity: "sit", place: "bench", look })))!;
        if (WOMEN.includes(archetype)) expect(files("woman"), `${archetype} ${look}`).toContain(spec.url);
        if (MEN.includes(archetype)) expect(files("man"), `${archetype} ${look}`).toContain(spec.url);
        if (archetype === "child") expect(spec.scale ?? 1, `${archetype} ${look}`).toBeLessThan(0.8);
      }
    }
  });

  it("makes the old woman old and the mother, the student and the child young, by the seed alone", () => {
    const variant = (archetype: MetroArchetype, look: number): number => {
      const view = riderView({ archetype, activity: "sit", place: "bench", look });
      return backgroundVariantOf(view.kind === "npc" ? view.look! : 0);
    };
    for (let look = 0; look < 200; look++) {
      expect(isAgedVariant(variant("granny", look)), `granny ${look}`).toBe(true);
      for (const young of ["mother", "student", "child", "night_worker"] as const) expect(isAgedVariant(variant(young, look)), `${young} ${look}`).toBe(false);
      expect(riderView({ archetype: "granny", activity: "sit", place: "bench", look })).toEqual(riderView({ archetype: "granny", activity: "sit", place: "bench", look }));
    }
  });

  it("stages each rider in its place with its activity, the ganger from the gangs' pool", () => {
    const cast: MetroRider[] = [
      { archetype: "mother", activity: "sit", place: "bench", look: 0 },
      { archetype: "student", activity: "phone", place: "aisle", look: 2 },
      { archetype: "night_worker", activity: "sleep", place: "bench_far", look: 0 },
      { archetype: "mother", activity: "idle", place: "door", look: 5 },
      { archetype: "ganger", activity: "idle", place: "aisle_far", look: 41 },
    ];
    const riders = castRiders(cast);
    expect(riders.map((r) => r.activity)).toEqual(["sit", "phone", "sleep", "idle", "idle"]);
    expect(riders.map((r) => r.at)).toEqual(cast.map((c) => METRO_PLACES[c.place].at));
    expect(riders[0]!.view).toMatchObject({ kind: "npc", preset: "civilian", umbrella: false, body: "woman" });
    expect(riders[4]!.view).toEqual({ kind: "enemy", preset: "ganger", look: 41 });
  });
});

describe("riders on the bench", () => {
  it("sit on its cushion, not sunk into it nor over it, whatever their height; the standing stay on the floor", () => {
    const scene = new Scene(new NullEngine());
    const materials = new ToonMaterials(scene);
    const camera = new CameraRig(scene, materials, () => false);
    const cam = new Vector3(0, 1.6, -4);
    const activities = new CharacterActivities(scene, materials, () => cam);
    const characters = new CharacterViews({
      scene,
      materials,
      shadow: { addCaster: () => undefined } as unknown as MoonShadow,
      camera,
      cameraTarget: () => null,
      lift: () => 0,
      pose: (id, rig, speed, dt, retarget, clock) => activities.apply(id, rig, speed, dt, retarget, clock),
    });
    const ride = new MetroRide({ scene, materials, shadow: new MoonShadow(scene, NIGHT_RIG, 28, 256), camera, cast: rideCastOf(characters, activities) });
    const frame = () => {
      ride.update(1 / 30);
      camera.update(null, 1 / 30);
      characters.update(1 / 30);
    };
    const cast: MetroRider[] = [
      { archetype: "granny", activity: "sit", place: "bench", look: 0 },
      { archetype: "docker", activity: "sleep", place: "bench_far", look: 0 },
      { archetype: "ganger", activity: "sit", place: "bench_near", look: 3 },
      { archetype: "corpo", activity: "phone", place: "aisle", look: 0 },
    ];
    ride.set({ from: "kanal", to: "doki", seconds: 9, cast });
    for (let i = 0; i < 40; i++) frame();
    cast.forEach((r, i) => {
      const rig = characters.rigOf(-9000 - i)!;
      // Where the pose puts the seat under the hips (the stool's height in `ActivityProps.update`), over the car's floor.
      const seat = rig.root.position.y - CAR_ORIGIN.y + rig.legL.position.y + rig.body.position.y - 0.1;
      if (r.activity === "phone") expect(rig.root.position.y, r.archetype).toBeCloseTo(CAR_ORIGIN.y, 5);
      else expect(Math.abs(seat - BENCH_TOP), `${r.archetype} ${r.activity}: seat ${seat.toFixed(3)} root ${rig.root.position.y.toFixed(3)} leg ${rig.legL.position.y.toFixed(3)} body ${rig.body.position.y.toFixed(3)}`).toBeLessThan(0.02);
    });
  });
});

describe("MetroRide with a cast", () => {
  it("seats the cast instead of the stock riders, nobody for an empty night car", () => {
    const scene = new Scene(new NullEngine());
    const materials = new ToonMaterials(scene);
    const camera = new CameraRig(scene, materials, () => false);
    const spawned = new Map<number, string>();
    const acts = new Map<number, string | null>();
    const cast: RideCast = {
      spawn: (id, view) => spawned.set(id, view.kind === "npc" ? (view.cast ?? view.preset) : view.kind),
      setAppearance: () => undefined,
      holster: () => undefined,
      setActivity: (id, a) => acts.set(id, a),
      despawn: (id) => spawned.delete(id),
    };
    const ride = new MetroRide({ scene, materials, shadow: new MoonShadow(scene, NIGHT_RIG, 28, 256), camera, cast });
    ride.set({ from: "kanal", to: "targ", seconds: 7, cast: [{ archetype: "granny", activity: "sleep", place: "bench", look: 1 }] });
    expect([...spawned.values()]).toEqual(["civilian"]);
    expect([...acts.values()]).toEqual(["sleep"]);
    ride.set({ from: "targ", to: "kanal", seconds: 7, cast: [] });
    expect(spawned.size).toBe(0);
    expect(ride.riderCount).toBe(0);
    ride.set({ from: "targ", to: "kanal", seconds: 7 });
    expect(spawned.size).toBeGreaterThanOrEqual(2);
  });
});
