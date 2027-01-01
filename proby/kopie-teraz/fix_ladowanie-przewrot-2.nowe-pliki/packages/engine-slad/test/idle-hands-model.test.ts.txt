import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { EntityId, Transform } from "@seki/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Scene, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterActivities } from "../src/renderer/character-activities";
import { type CharacterDescriptor, CharacterViews } from "../src/renderer/character-views";
import { figureSeed } from "../src/renderer/clips/pose-lay";
import type { CharacterModelManifest } from "../src/renderer/model-library";
import { isGenerated, readModelFile, serveModels } from "./game-models";

/*
 * G-1154: passers-by on the imported models walked and sat on the benches with the left hand up
 * at the face. An outdoor civilian is built with Ume's umbrella and its arm's hold; the model
 * hides the rig's meshes, the umbrella with them, and the hold stayed. Walking and seated, no
 * hand is at the face or over the shoulder; on the phone the hand is at the ear while it lasts.
 */

const GAME = JSON.parse(new TextDecoder().decode(readModelFile("manifest.json"))) as CharacterModelManifest;
const FPS = 30;
/** Nearer than this to the head bone (at the base of the skull) a hand is at the face (m); a hand hanging or on the lap is 0.38 m and more away. */
const FACE = 0.3;
/** On the phone at the ear the hand is 0.15 m from it. */
const EAR = 0.22;
afterEach(() => vi.unstubAllGlobals());

/** One civilian on each file of the cast, as the simulation spawns one outdoors (the umbrella not left at home). */
const castByFile = new Map<string, string>();
// Mori's own file after the others, who keep their numbers.
const byFile = Object.entries(GAME.cast ?? {}).sort(([, a], [, b]) => Number(isGenerated(a.url)) - Number(isGenerated(b.url)));
for (const [key, spec] of byFile) if (!castByFile.has(spec.url)) castByFile.set(spec.url, key);

const stage = () => {
  serveModels();
  const scene = new Scene(new NullEngine());
  const cam = new Vector3(0, 1.6, -4);
  const acts = new CharacterActivities(scene, new ToonMaterials(scene), () => cam);
  const views = new CharacterViews({
    scene,
    materials: new ToonMaterials(scene),
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: cam }, handsBusy: false, setHeldWeapon: () => undefined, setPlaceholders: () => undefined } as unknown as CameraRig,
    cameraTarget: () => 999,
    lift: () => 0,
    pose: (id, rig, speed, dt, retarget, clock) => acts.apply(id, rig, speed, dt, retarget, clock),
  });
  views.setCharacterModels(GAME);
  return { scene, acts, views };
};

interface Hands {
  /** Each hand's height over its shoulder (m). */
  readonly over: readonly [number, number];
  /** Each hand's distance from the head bone (m). */
  readonly fromHead: readonly [number, number];
}

const handsOf = (scene: Scene, id: EntityId): Hands => {
  const at = (bone: string) => scene.getTransformNodeByName(`e${id}-m-J_Bip_${bone}`)!.computeWorldMatrix(true).getTranslation();
  const head = at("C_Head");
  const side = (s: "L" | "R") => {
    const hand = at(`${s}_Hand`);
    return [hand.y - at(`${s}_UpperArm`).y, Vector3.Distance(hand, head)] as const;
  };
  const [l, r] = [side("L"), side("R")];
  return { over: [l[0], r[0]], fromHead: [l[1], r[1]] };
};

const expectHandsDown = (h: Hands, what: string): void => {
  for (const i of [0, 1]) {
    const s = i === 0 ? "left" : "right";
    expect(h.over[i], `${what}: ${s} hand ${h.over[i]!.toFixed(2)} m over the shoulder`).toBeLessThan(0);
    expect(h.fromHead[i], `${what}: ${s} hand ${h.fromHead[i]!.toFixed(2)} m from the head`).toBeGreaterThan(FACE);
  }
};

/**
 * The cast's files two to a test, every third (G-1816: the six in one test went past 75% of the 20 s limit on CI): each
 * figure keeps its number, its place and its legs as when all six walked together, and none touches another's (each
 * file its own model, clips and springs). Every third file, each pair has one of the three that talk on the phone.
 */
const PAIRS = [0, 1, 2].map((k) => [...castByFile].map(([url, cast], f) => ({ url, cast, n: f + 1 })).filter((_, f) => f % 3 === k));

describe("hands of the passers-by on the models (G-1154)", () => {
  it.each(PAIRS.map((pair) => [pair.map((f) => f.url).join(" and "), pair] as const))("walking and on a bench no hand is at the face; on the phone one is at the ear only while it lasts (%s)", async (_, files) => {
    const { scene, acts, views } = stage();
    const at = (n: EntityId, z: number, speed: number): Transform => ({ position: { x: (n - 3) * 1.2, y: 0, z }, yaw: Math.PI, pitch: 0, speed });
    for (const { cast, n } of files) views.spawn(n, { kind: "npc", preset: "civilian", cast } as CharacterDescriptor, at(n, 0, 0));
    for (let i = 0; i < 4000 && views.modelCounts.loading > 0; i++) await new Promise((ok) => setTimeout(ok, 0));
    expect(views.modelCounts.dressed).toBe(files.length);
    // A third of the figures on the phone talk into it (the first of its three clips), a third type on it, a third pace as they talk.
    // Mori's file is his alone, and he is at the clinic's terminal, never on the phone (`actor-activities.ts`): his hand stays 22.4 cm from the head's bone (G-2254).
    const talkers = files.filter((f) => !isGenerated(f.url)).map((f) => f.n).filter((n) => Math.floor(figureSeed(views.rigOf(n)!) * 3) !== 1);
    expect(talkers.length).toBeGreaterThan(0);
    const ear = new Map<EntityId, number>();
    // Each leg 1.2 s: walking (the phone asked for and held out by the walk), on the phone, walking on, seated on a bench.
    const LEGS = [
      { what: "walking with the phone put away", activity: "phone", speed: 1.4 },
      { what: "on the phone", activity: "phone", speed: 0 },
      { what: "walking after the phone", activity: null, speed: 1.4 },
      { what: "on a bench", activity: "sit", speed: 0 },
    ] as const;
    let z = 0;
    for (let frame = 0; frame < FPS * 1.2 * LEGS.length; frame++) {
      const t = frame / FPS;
      const leg = LEGS[Math.floor(t / 1.2)]!;
      z -= leg.speed / FPS;
      for (const { n } of files) {
        if (acts.activityOf(n) !== leg.activity) acts.set(n, leg.activity, { seat: "scene" });
        views.move(n, at(n, z, leg.speed));
      }
      views.update(1 / FPS);
      // Half a second to settle into each leg (an activity blends in and out over 0.3 s); from the ear the hand comes down in
      // about nine tenths of one, not 25 cm in a frame (G-2096).
      if (t % 1.2 < (leg.what === "walking after the phone" ? 1 : 0.5)) continue;
      for (const { url, n } of files) {
        const h = handsOf(scene, n);
        if (leg.what === "on the phone") ear.set(n, Math.min(ear.get(n) ?? 9, h.fromHead[1]));
        else expectHandsDown(h, `${url} ${leg.what} at ${t.toFixed(2)} s`);
      }
    }
    for (const n of talkers) expect(ear.get(n), `e${n} ${files.find((f) => f.n === n)!.url}: the right hand on the phone ${ear.get(n)?.toFixed(2)} m from the head`).toBeLessThan(EAR);
    scene.dispose();
  });
});
