import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { METRO_STATION_IDS } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Scene, Vector3 } from "../src/babylon";
import { CameraRig } from "../src/camera/camera-rig";
import { NIGHT_RIG } from "../src/npr/lighting";
import { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterActivities } from "../src/renderer/character-activities";
import { CharacterViews } from "../src/renderer/character-views";
import { RIDERS, ridersFor } from "../src/renderer/metro-plan";
import { MetroRide, rideCastOf } from "../src/renderer/metro-ride";

/*
 * G-1119: the riders of the metro car wear an empty loadout, but the armed presets (the ganger, the
 * Tessen guard) kept the pose of a drawn pistol, an empty hand held out at low ready over the sitting
 * or the phone. In the car every rider stands, sits or sleeps with the hands of its activity.
 */
describe("metro riders (G-1119)", () => {
  it("carry no drawn weapon: the armed presets ride holstered, with the arms of their activity", () => {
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
    // One frame of the car: the camera on the bench, the riders in view of it animated.
    const frame = () => {
      ride.update(1 / 30);
      camera.update(null, 1 / 30);
      characters.update(1 / 30);
    };
    // The riders of every trip: the corpo rides each time, the ganger on most.
    expect(RIDERS.slice(0, 2).some((r) => r.view.kind === "enemy" && r.view.preset === "corpo")).toBe(true);
    const presets = new Set<string>();
    for (const [from, to] of METRO_STATION_IDS.flatMap((a) => METRO_STATION_IDS.filter((b) => b !== a).map((b) => [a, b] as const))) {
      ride.set({ from, to, seconds: 9 });
      ridersFor(from, to).forEach((r) => presets.add(r.view.kind === "heroine" ? "heroine" : r.view.preset));
      for (let i = 0; i < 40; i++) frame();
      const ids = Array.from({ length: ride.riderCount }, (_, i) => -9000 - i);
      for (const id of ids) {
        const rig = characters.rigOf(id)!;
        expect(rig, `${from}>${to} rider ${id}`).not.toBeNull();
        // An activity keeps the right arm of a rig that aims with a drawn weapon (`applyActivityPose`).
        expect(rig.aiming && rig.drawn > 0.5, `${from}>${to} rider ${id}: drawn ${rig.drawn.toFixed(2)}`).toBe(false);
        expect(rig.aim, `${from}>${to} rider ${id}`).toBe(0);
      }
      ride.set(null);
    }
    expect([...presets]).toEqual(expect.arrayContaining(["ganger", "corpo"]));
    // A ride's cast (ADR-0117 §6): a Hebi ganger in every way of riding.
    const ways = ["sit", "phone", "idle", "sleep"] as const;
    const places = ["bench", "aisle", "door", "bench_far"] as const;
    ride.set({ from: "kanal", to: "doki", seconds: 9, cast: ways.map((activity, i) => ({ archetype: "ganger", activity, place: places[i]!, look: i })) });
    for (let i = 0; i < 40; i++) frame();
    expect(ride.riderCount).toBe(4);
    for (let i = 0; i < 4; i++) {
      const rig = characters.rigOf(-9000 - i)!;
      expect(rig.aiming && rig.drawn > 0.5, `ganger ${ways[i]}`).toBe(false);
    }
  });
});
