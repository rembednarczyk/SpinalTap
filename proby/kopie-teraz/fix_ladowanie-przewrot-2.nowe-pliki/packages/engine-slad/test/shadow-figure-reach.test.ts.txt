import { MELEE_KNOCKDOWN, type AppearanceDescriptor, type Transform } from "@seki/core";
import { afterEach, beforeAll, expect, it } from "vitest";
import { type Matrix, type TransformNode, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import { NIGHT_RIG } from "../src/npr/lighting";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { FIGURE_REACH } from "../src/npr/shadow-square";
import { ToonMaterials } from "../src/npr/toon-material";
import { startStagger } from "../src/renderer/characters";
import { CharacterViews } from "../src/renderer/character-views";
import type { CharacterModelManifest } from "../src/renderer/model-library";
import { disposeModelScenes, modelScene, readModelFile, serveModels } from "./game-models";

/**
 * The 3 m the moon shadow keeps round its square (ADR-0079 E3b, stage 2; the critic's point 3): a figure in its model,
 * armed, lying, falling, knocked down or over a shoulder, turned any way, has no vertex farther from its root along the
 * light's axes, so none it leaves out would have cast into the square.
 */

const GAME = JSON.parse(new TextDecoder().decode(readModelFile("manifest.json"))) as CharacterModelManifest;
const ARMED: AppearanceDescriptor = { weapons: { primary: "rifle", secondary: "pistol", melee: "blade", active: "primary" }, garments: {}, implants: [] };
const HER = 1;
const NPC = 7;
const DT = 1 / 30;
const HERE = { x: 40, y: 2, z: -30 };
const STANDING: Transform = { position: HERE, yaw: 0.6, pitch: 0, speed: 0 };

beforeAll(serveModels);
afterEach(disposeModelScenes);

const stage = async (): Promise<CharacterViews> => {
  const scene = modelScene();
  const views = new CharacterViews({
    scene,
    materials: new ToonMaterials(scene),
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: new Vector3(HERE.x, 4, HERE.z - 6) }, setHeldWeapon: () => undefined, setPlaceholders: () => undefined } as unknown as CameraRig,
    cameraTarget: () => HER,
    lift: () => 0,
    ragdolls: { ground: () => HERE.y },
  });
  views.setCharacterModels(GAME);
  views.spawn(HER, { kind: "heroine" }, STANDING);
  views.spawn(NPC, { kind: "enemy", preset: "ganger" }, { ...STANDING, position: { ...HERE, x: HERE.x + 2 } });
  views.setAppearance(NPC, ARMED);
  for (let i = 0; i < 4000 && views.modelCounts.loading > 0; i++) await new Promise((ok) => setTimeout(ok, 0));
  expect(views.modelCounts).toEqual({ dressed: 2, loading: 0 });
  for (let i = 0; i < 30; i++) views.update(DT);
  return views;
};

const placed = (n: TransformNode): Matrix => {
  if (n.parent) placed(n.parent as TransformNode);
  return n.computeWorldMatrix(true);
};

/** The light's `up` axis: how much of it lies along the ground and how much stands. */
const SUN = new Vector3(NIGHT_RIG.sunDir.x, NIGHT_RIG.sunDir.y, NIGHT_RIG.sunDir.z).normalize();
const UP = { flat: SUN.y, high: Math.hypot(SUN.x, SUN.z) };

/** How far the figure's drawn vertices lie from its root along the light's axes, whichever way it is turned. */
const reachOf = (views: CharacterViews): number => {
  const root = views.rigOf(NPC)!.root;
  const at = root.computeWorldMatrix(true).getTranslation();
  let reach = 0;
  for (const m of root.getChildMeshes(false)) {
    if (m.getTotalVertices() === 0 || !m.isEnabled()) continue;
    const place = placed(m);
    m.skeleton?.prepare(true);
    const v = m.getPositionData(true, false)!;
    const p = new Vector3();
    for (let i = 0; i < v.length; i += 9) {
      Vector3.TransformCoordinatesFromFloatsToRef(v[i]!, v[i + 1]!, v[i + 2]!, place, p);
      p.subtractInPlace(at);
      const flat = Math.hypot(p.x, p.z);
      reach = Math.max(reach, flat, flat * UP.flat + Math.abs(p.y) * UP.high);
    }
  }
  return reach;
};

/** The farthest over `seconds` of `t`, looked at every sixth frame. */
const farthest = (views: CharacterViews, t: Transform, seconds: number): number => {
  let reach = 0;
  for (let i = 0; i < seconds / DT; i++) {
    views.move(NPC, t);
    views.update(DT);
    if (i % 6 === 0) reach = Math.max(reach, reachOf(views));
  }
  return reach;
};

it.each([
  ["standing armed", async (v: CharacterViews) => farthest(v, STANDING, 0.5)],
  ["knocked out: the fall and the lying", async (v: CharacterViews) => farthest(v, { ...STANDING, unconscious: true }, 2)],
  ["dying: the fall and the lying", async (v: CharacterViews) => farthest(v, { ...STANDING, dead: true }, 4)],
  [
    "knocked down by a blow and up again",
    async (v: CharacterViews) => {
      startStagger(v.rigOf(NPC)!, MELEE_KNOCKDOWN);
      return farthest(v, STANDING, MELEE_KNOCKDOWN);
    },
  ],
  [
    "over a shoulder",
    async (v: CharacterViews) => {
      v.move(HER, STANDING);
      return farthest(v, { ...STANDING, unconscious: true }, 2);
    },
  ],
] as const)("%s: no vertex past the 3 m kept round the shadow's square", async (_, run) => {
  const reach = await run(await stage());
  expect(reach).toBeLessThan(FIGURE_REACH);
  // Measured at all: a person is a metre high, a lying one a body long.
  expect(reach).toBeGreaterThan(1);
});
