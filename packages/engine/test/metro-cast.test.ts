import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { CAST_KEYS, METRO_ARCHETYPES, METRO_BENCH_PLACES, METRO_CAR_PLACES, type MetroRider } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Scene, Vector3 } from "../src/babylon";
import { CameraRig } from "../src/camera/camera-rig";
import { NIGHT_RIG } from "../src/npr/lighting";
import { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { METRO_PLACES, RIDER_LOOKS, castRiders } from "../src/renderer/metro-cast";
import { BENCH_TOP, CAR, CAR_BAYS, RIDER_EYE, RIDER_LOOK } from "../src/renderer/metro-plan";
import { CAR_ORIGIN, MetroRide, type RideCast, rideCastOf } from "../src/renderer/metro-ride";
import { CharacterActivities } from "../src/renderer/character-activities";
import { CharacterViews } from "../src/renderer/character-views";
import { readModelFile } from "./game-models";

/** The car stages a ride's cast (ADR-0117 §6): each place in view of the seat, each archetype a model of the game. */

const GAME = JSON.parse(new TextDecoder().decode(readModelFile("manifest.json"))) as { cast: Record<string, unknown> };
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
  it("dresses every archetype in a look of the game's models, never a lead of the story", () => {
    const leads = ["kaito", "mori", "ume", "hana", "genzo", "ren", "kurosawa", "fumiko", "kenta", "goro", "oyaji", "sachiko"];
    for (const [archetype, { cast }] of Object.entries(RIDER_LOOKS)) {
      expect(cast.length, archetype).toBeGreaterThan(0);
      for (const key of cast) {
        expect(CAST_KEYS, `${archetype}: ${key}`).toContain(key);
        expect(GAME.cast[key], `${archetype}: ${key} in models/manifest.json`).toBeDefined();
        expect(leads, `${archetype}: ${key}`).not.toContain(key);
      }
    }
    expect([...Object.keys(RIDER_LOOKS), "ganger"].sort()).toEqual([...METRO_ARCHETYPES].sort());
  });

  it("stages each rider in its place with its activity, no two riders in the same look, the ganger from the gangs' pool", () => {
    const cast: MetroRider[] = [
      { archetype: "mother", activity: "sit", place: "bench", look: 0 },
      { archetype: "student", activity: "phone", place: "aisle", look: 2 },
      { archetype: "night_worker", activity: "sleep", place: "bench_far", look: 0 },
      { archetype: "mother", activity: "idle", place: "door", look: 0 },
      { archetype: "ganger", activity: "idle", place: "aisle_far", look: 41 },
    ];
    const riders = castRiders(cast);
    expect(riders.map((r) => r.activity)).toEqual(["sit", "phone", "sleep", "idle", "idle"]);
    expect(riders.map((r) => r.at)).toEqual(cast.map((c) => METRO_PLACES[c.place].at));
    const keys = riders.map((r) => (r.view.kind === "npc" ? r.view.cast : undefined)).filter((k) => k !== undefined);
    expect(new Set(keys).size).toBe(keys.length);
    expect(riders[0]!.view).toEqual({ kind: "npc", preset: "civilian", umbrella: false, cast: "koi-regular-2" });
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
    expect([...spawned.values()]).toEqual(["kiku"]);
    expect([...acts.values()]).toEqual(["sleep"]);
    ride.set({ from: "targ", to: "kanal", seconds: 7, cast: [] });
    expect(spawned.size).toBe(0);
    expect(ride.riderCount).toBe(0);
    ride.set({ from: "targ", to: "kanal", seconds: 7 });
    expect(spawned.size).toBeGreaterThanOrEqual(2);
  });
});
