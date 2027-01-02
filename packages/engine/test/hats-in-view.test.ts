import type { AppearanceDescriptor, EntityId, GarmentMeshId } from "@seki/core";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { type AbstractMesh, Bone, Matrix, MeshClass, Quaternion, Skeleton, TransformNode, Vector3, VertexData } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import { ditherOf, fadeFigure } from "../src/npr/body-dither";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterViews } from "../src/renderer/character-views";
import { fitHat } from "../src/renderer/hat-shell";
import { OUTLINE_COLOR } from "../src/npr/outline";
import { type CharacterModelManifest, type CharacterModelSpec, toonSourceOf } from "../src/renderer/model-library";
import { CAP, SCARF } from "../src/renderer/model-accessories";
import { backgroundLookOf, backgroundVariantOf } from "../src/renderer/model-variant";
import { ScanHighlight } from "../src/renderer/scan-highlight";
import { disposeModelScenes, modelScene, readModelFile, serveModels } from "./game-models";

/** What goes on a head, on the characters as the game shows them: scanned, faded, dressed in a variant. */

const GAME = JSON.parse(new TextDecoder().decode(readModelFile("manifest.json"))) as CharacterModelManifest;
const STAND = { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 };
const PLAYER = 1;

const wearing = (mesh?: GarmentMeshId): AppearanceDescriptor => ({
  weapons: { primary: null, secondary: "pistol", melee: null, active: "secondary" },
  garments: mesh ? { head: { attachments: [{ point: "head", mesh }] } } : {},
  implants: [],
});

const stage = (manifest: CharacterModelManifest = GAME) => {
  const scene = modelScene();
  const views = new CharacterViews({
    scene,
    materials: new ToonMaterials(scene),
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: new Vector3(2, 1.6, 2) }, setHeldWeapon: () => undefined, setPlaceholders: () => undefined } as unknown as CameraRig,
    cameraTarget: () => PLAYER,
    lift: () => 0,
  });
  views.setCharacterModels(manifest);
  return { scene, views };
};

const spawn = async (views: CharacterViews, id: EntityId, view: Parameters<CharacterViews["spawn"]>[1]): Promise<void> => {
  views.spawn(id, view, STAND);
  for (let i = 0; i < 4000 && views.modelCounts.loading > 0; i++) await new Promise((ok) => setTimeout(ok, 0));
  expect(views.modelCounts.loading).toBe(0);
};

/** The hair a character draws now. */
const hairOf = (views: CharacterViews, id: EntityId): AbstractMesh[] =>
  views.rigOf(id)!.root.getChildMeshes(false).filter((m) => toonSourceOf(m)?.source.part === "hair" && m.getTotalVertices() > 0 && m.isEnabled());

beforeAll(serveModels);
afterEach(disposeModelScenes);

describe("the scanner on an enemy in a helmet (G-2030)", () => {
  const ENEMY = 7;

  it("lights the hair under it and leaves nothing lit after", async () => {
    const { scene, views } = stage();
    await spawn(views, ENEMY, { kind: "enemy", preset: "ganger" });
    views.setAppearance(ENEMY, wearing());
    const drawnLit = () => scene.meshes.filter((m) => m.renderOverlay || (toonSourceOf(m) !== null && m.renderOutline && !m.outlineColor.equals(OUTLINE_COLOR)));
    expect(drawnLit()).toEqual([]);
    const lit = new ScanHighlight();
    /** One frame of the scanner with the enemy in focus, as `ScreenFx` runs it. */
    const scan = () => {
      const keep = new Set<AbstractMesh>();
      views.scanTargets((_, cls, meshesOf) => {
        lit.mark(meshesOf(), cls!, true, 1);
        for (const m of meshesOf()) keep.add(m);
      });
      lit.release(keep);
    };
    const whole = hairOf(views, ENEMY);
    scan();
    // Put on while the scanner is on it.
    views.setAppearance(ENEMY, wearing("helmet"));
    scan();
    const cut = hairOf(views, ENEMY);
    expect(cut.length).toBeGreaterThan(0);
    for (const m of cut) {
      expect(whole).not.toContain(m);
      expect(m.renderOverlay && m.renderOutline).toBe(true);
    }
    // The scanner off, the helmet still on.
    lit.release();
    expect(drawnLit()).toEqual([]);
    scan();
    views.setAppearance(ENEMY, wearing());
    scan();
    expect(hairOf(views, ENEMY)).toEqual(whole);
    for (const m of whole) expect(m.renderOverlay).toBe(true);
    lit.release();
    expect(lit.marked).toBe(0);
    expect(drawnLit()).toEqual([]);
  });
});

it("brings a cap's rim down no further than over a head too wide for its crown at any size (G-2034)", () => {
  const scene = modelScene();
  const node = new TransformNode("head", scene);
  const anchor = new TransformNode("anchor", scene);
  anchor.parent = node;
  anchor.rotationQuaternion = Quaternion.Identity();
  const skin = new MeshClass("skin", scene);
  skin.skeleton = new Skeleton("s", "s", scene);
  new Bone("head", skin.skeleton, null, Matrix.Identity()).linkTransformNode(node);
  skin.metadata = { toonSource: { source: { part: "skin" } } };
  // One point, wide beside the head at the height of the ears' tops: the crown rises as it grows and never reaches it.
  const [y, height] = [0.16, CAP.at[1] * Math.cos(CAP.tilt) + CAP.at[2] * Math.sin(CAP.tilt)];
  const at = new VertexData();
  at.positions = [0.4, y, 0, 0.4, y, 0, 0.4, y, 0];
  at.indices = [0, 1, 2];
  at.applyToMesh(skin);
  expect(fitHat(anchor, CAP, [skin], 1).size).toBeCloseTo((y * Math.cos(CAP.tilt)) / height, 3);
});

describe("the scanner on what is worn on the head (G-2033)", () => {
  const WHO = 8;
  const HEAD = /-(helmet|hat-head)$/;
  /** One frame of the scanner with `WHO` in focus, as `ScreenFx` runs it. */
  const scan = (views: CharacterViews, lit: ScanHighlight): AbstractMesh[] => {
    const keep = new Set<AbstractMesh>();
    views.scanTargets((id, cls, meshesOf) => {
      if (id !== WHO) return;
      const meshes = meshesOf();
      lit.mark(meshes, cls!, true, 1);
      for (const m of meshes) keep.add(m);
    });
    lit.release(keep);
    return [...keep];
  };
  const hats = (views: CharacterViews) => views.rigOf(WHO)!.root.getChildMeshes(false).filter((m) => HEAD.test(m.name) && m.isEnabled());
  const wearer = (accessory: string) => ({ ...GAME, pools: {}, ganger: { ...GAME.ganger!, dress: { accessories: [accessory] } } }) as CharacterModelManifest;

  it.each(["cap", "headscarf"])("lights a %s and the helmet over it, each only while it is worn", async (accessory) => {
    const { scene, views } = stage(wearer(accessory));
    const lit = new ScanHighlight();
    const all = () => scene.meshes.filter((m) => HEAD.test(m.name) && m.renderOverlay);
    for (let round = 0; round < 2; round++) {
      // The second time on the model given back to the pool, which was lit when it went.
      await spawn(views, WHO, { kind: "enemy", preset: "ganger" });
      expect(all()).toEqual([]);
      for (const mesh of [undefined, "helmet", undefined] as const) {
        views.setAppearance(WHO, wearing(mesh));
        const lights = scan(views, lit);
        expect(hats(views).map((m) => m.name)).toEqual([mesh ? expect.stringMatching(/-helmet$/) : expect.stringMatching(/-hat-head$/)]);
        expect(all()).toEqual(hats(views));
        for (const m of lights) expect(m.isEnabled(), m.name).toBe(true);
      }
      views.despawn(WHO, false);
      scan(views, lit);
      expect(all()).toEqual([]);
    }
  });

  it("gives them their own line back: none to a cap, its ink to a helmet", async () => {
    const { views } = stage(wearer("cap"));
    await spawn(views, WHO, { kind: "enemy", preset: "ganger" });
    const lit = new ScanHighlight();
    for (const [mesh, inked] of [[undefined, false], ["helmet", true]] as const) {
      views.setAppearance(WHO, wearing(mesh));
      const [hat] = hats(views);
      const width = hat!.outlineWidth;
      scan(views, lit);
      expect(hat!.renderOutline).toBe(true);
      lit.release();
      expect([hat!.renderOutline, hat!.renderOverlay, hat!.outlineWidth]).toEqual([inked, false, width]);
    }
  });

  it("adds the hat alone of what hangs on a figure", async () => {
    const { views } = stage(wearer("cap"));
    await spawn(views, WHO, { kind: "enemy", preset: "ganger" });
    const bare = scan(views, new ScanHighlight()).filter((m) => !HEAD.test(m.name)).length;
    const attachments = [{ point: "head", mesh: "helmet" }, { point: "eyes", mesh: "visor" }] as const;
    views.setAppearance(WHO, { ...wearing(), garments: { head: { attachments }, torso: { attachments: [{ point: "chest", mesh: "vest-plate" }] } } });
    const lights = scan(views, new ScanHighlight()).map((m) => m.name);
    expect(lights.filter((n) => /-(helmet|visor|vest-plate)$/.test(n))).toEqual([expect.stringMatching(/-helmet$/)]);
    expect(lights).toHaveLength(bare + 1);
  });

  it("lights the helmet on the rig of one without a model", () => {
    const { views } = stage({});
    views.spawn(WHO, { kind: "enemy", preset: "ganger" }, STAND);
    views.setAppearance(WHO, wearing("helmet"));
    const lights = scan(views, new ScanHighlight());
    expect(hats(views).map((m) => m.renderOverlay)).toEqual([true]);
    // And the figure under it.
    const { meshes } = views.rigOf(WHO)!;
    expect(meshes.length).toBeGreaterThan(0);
    for (const m of meshes) {
      expect(lights, m.name).toContain(m);
      expect(m.renderOverlay, m.name).toBe(true);
    }
  });
});

describe("what is put on while the player's figure is faded (G-2031)", () => {
  const drawn = (views: CharacterViews): AbstractMesh[] => views.rigOf(PLAYER)!.root.getChildMeshes(false).filter((m) => m.getTotalVertices() > 0);
  /** Every garment add-on, the visible implants and a weapon change: each of them makes new meshes. */
  const DRESSED: AppearanceDescriptor = {
    weapons: { primary: null, secondary: null, melee: "baton", active: "melee" },
    garments: {
      head: { attachments: [{ point: "head", mesh: "helmet" }, { point: "eyes", mesh: "visor" }] },
      torso: { attachments: [{ point: "chest", mesh: "vest-plate" }, { point: "chest", mesh: "jacket-techwear" }] },
    },
    implants: ["optics", "arms"],
  };
  /** The skinned jacket (ADR-0086) comes once its file has loaded. */
  const settledJacket = async (views: CharacterViews) => {
    for (let i = 0; i < 4000 && !drawn(views).some((m) => /techwear/.test(m.name)); i++) await new Promise((ok) => setTimeout(ok, 0));
  };

  it("takes the fade of now at once, and is solid again with the rest", async () => {
    const { views } = stage();
    await spawn(views, PLAYER, { kind: "heroine" });
    views.setAppearance(PLAYER, wearing());
    const root = views.rigOf(PLAYER)!.root;
    const had = new Set(drawn(views));
    fadeFigure(root, 0.6);
    views.setAppearance(PLAYER, DRESSED);
    await settledJacket(views);
    const added = drawn(views).filter((m) => !had.has(m));
    for (const part of ["helmet", "visor", "vest-plate", "techwear", "-under", "optics", "baton"]) expect(added.map((m) => m.name).join()).toContain(part);
    for (const m of drawn(views)) expect([m.name, ditherOf(m), m.renderOutline ?? false]).toEqual([m.name, 0.6, false]);
    fadeFigure(root, 0);
    for (const m of drawn(views)) expect(ditherOf(m)).toBe(0);
    const inked = added.filter((m) => m.renderOutline).map((m) => m.name).join();
    for (const part of ["helmet", "visor", "vest-plate"]) expect(inked).toContain(part);
    // Not faded any more: nor is what comes next.
    views.setAppearance(PLAYER, wearing("helmet"));
    for (const m of drawn(views)) expect(ditherOf(m)).toBe(0);
  });

  it("fades her model too when it arrives over the rig", async () => {
    const { views } = stage();
    views.spawn(PLAYER, { kind: "heroine" }, STAND);
    fadeFigure(views.rigOf(PLAYER)!.root, 0.6);
    for (let i = 0; i < 4000 && views.modelCounts.loading > 0; i++) await new Promise((ok) => setTimeout(ok, 0));
    const model = drawn(views).filter((m) => toonSourceOf(m) !== null);
    expect(model.length).toBeGreaterThan(0);
    for (const m of model) expect(ditherOf(m)).toBe(0.6);
  });

  it.each([
    ["held before the fade", false],
    ["drawn during it", true],
  ])("leaves the weapon she lets fall solid, %s", async (_, during) => {
    const { views } = stage();
    await spawn(views, PLAYER, { kind: "heroine" });
    const rig = views.rigOf(PLAYER)!;
    const armed = () => views.setAppearance(PLAYER, { ...wearing(), weapons: { primary: null, secondary: null, melee: "baton", active: "melee" } });
    if (!during) armed();
    fadeFigure(rig.root, 0.6);
    if (during) armed();
    rig.drawn = 1;
    const held = drawn(views).filter((m) => /baton/.test(m.name));
    views.move(PLAYER, { ...STAND, dead: true });
    const fallen = held.filter((m) => !m.isDisposed() && !m.isDescendantOf(rig.root));
    expect(fallen.length).toBeGreaterThan(0);
    // No fade of the figure reaches it any more; her body keeps its own.
    for (const m of fallen) expect([ditherOf(m), m.renderOutline]).toEqual([0, true]);
    for (const m of drawn(views)) expect(ditherOf(m)).toBe(0.6);
  });
});

describe("a cap of the model's variant under a helmet (G-2027)", () => {
  const GUARD = 9;
  /** The variant's accessories on the head that show now: the hat, and what else it wears there. */
  const worn = (views: CharacterViews) => {
    const all = views.rigOf(GUARD)!.root.getChildMeshes(false).filter((m) => /-v(-hat)?-head$/.test(m.name));
    return { hat: all.some((m) => /-hat-/.test(m.name) && m.isEnabled()), rest: all.some((m) => !/-hat-/.test(m.name) && m.isEnabled()), meshes: all.length };
  };

  it("goes under the helmet of a street's guard and comes back without it", async () => {
    const { views } = stage();
    // A guard of the game's own, whose look drew a cap.
    let look = 0;
    while (!backgroundLookOf(backgroundVariantOf(look), "corpo", true).accessories.some((a) => a.id === "cap")) look++;
    await spawn(views, GUARD, { kind: "enemy", preset: "corpo", look });
    expect(worn(views)).toEqual({ hat: true, rest: false, meshes: 1 });
    for (const garments of ["helmet", "helmet", undefined, "visor", "helmet", undefined] as const) {
      views.setAppearance(GUARD, wearing(garments));
      expect(worn(views).hat).toBe(garments !== "helmet");
    }
  });

  it("keeps the glasses beside it, and is off from the start when the helmet was there before the model", async () => {
    const { views } = stage({ ...GAME, pools: {}, ganger: { ...GAME.ganger!, dress: { accessories: ["glasses", "cap"] } } } as CharacterModelManifest);
    views.spawn(GUARD, { kind: "enemy", preset: "ganger" }, STAND);
    views.setAppearance(GUARD, wearing("helmet"));
    for (let i = 0; i < 4000 && views.modelCounts.loading > 0; i++) await new Promise((ok) => setTimeout(ok, 0));
    expect(worn(views)).toEqual({ hat: false, rest: true, meshes: 2 });
    views.setAppearance(GUARD, wearing());
    expect(worn(views)).toEqual({ hat: true, rest: true, meshes: 2 });
  });
});

const ID = 11;
const shown = (views: CharacterViews) => views.rigOf(ID)!.root.getChildMeshes(false).filter((m) => m.isEnabled() && m.getTotalVertices() > 0);
const hatOf = (views: CharacterViews) => shown(views).find((m) => /-hat-head$/.test(m.name))!;

/** Of the skin and the hair a character draws over the rim of its cap or scarf: how far out each point is, 1 on the shell, and how high the hair goes. */
const under = (views: CharacterViews, shell = SCARF) => {
  const hat = hatOf(views);
  const fresh = (n: TransformNode): Matrix => {
    if (n.parent) fresh(n.parent as TransformNode);
    return n.computeWorldMatrix(true);
  };
  const toHat = Matrix.Invert(fresh(hat));
  const { at, half, tilt, slice } = shell;
  const rim = half[1] * Math.cos(Math.PI * slice);
  const read = (part: string) =>
    shown(views)
      .filter((m) => toonSourceOf(m)?.source.part === part)
      .flatMap((m) => {
        const place = fresh(m).multiply(toHat);
        m.skeleton?.prepare(true);
        const v = m.getPositionData(true, false)!;
        return [...new Set(m.getIndices()!)].map((i) => {
          const p = Vector3.TransformCoordinates(new Vector3(v[i * 3]!, v[i * 3 + 1]!, v[i * 3 + 2]!), place).subtractFromFloats(...at);
          const [y, z] = [p.y * Math.cos(tilt) + p.z * Math.sin(tilt), p.z * Math.cos(tilt) - p.y * Math.sin(tilt)];
          return { over: y - rim, out: Math.hypot(p.x / half[0], y / half[1], z / half[2]) };
        });
      });
  const [skin, hair] = [read("skin").filter((p) => p.over > 0), read("hair")];
  expect(skin.length).toBeGreaterThan(100);
  return { skin: Math.max(...skin.map((p) => p.out)), hair: Math.max(...hair.map((p) => p.over)) };
};

describe("a headscarf over the hair (G-2028)", () => {
  it.each(["kiku", "setsuko"])("holds the head of %s, with no hair drawn over its rim", async (cast) => {
    const { scene, views } = stage();
    await spawn(views, ID, { kind: "npc", preset: "civilian", umbrella: false, cast } as Parameters<CharacterViews["spawn"]>[1]);
    const { skin, hair } = under(views);
    // The shell is drawn flat between its vertices, up to a hundredth inside its curve.
    expect(skin).toBeLessThan(0.985);
    expect(skin).toBeGreaterThan(0.96);
    expect(hair).toBeLessThan(0.002);
    expect(hair).toBeGreaterThan(0.0008);
    // The model goes back to its pool with its own hair.
    views.despawn(ID, false);
    expect(scene.meshes.filter((m) => /-under$/.test(m.name))).toEqual([]);
    await spawn(views, ID, { kind: "npc", preset: "civilian", umbrella: false, cast } as Parameters<CharacterViews["spawn"]>[1]);
    expect(under(views)).toEqual({ skin, hair });
  });

  it("gives the hair to a helmet put over it and takes it back", async () => {
    const { views } = stage({ ...GAME, pools: {}, ganger: { ...GAME.ganger!, dress: { accessories: ["headscarf"] } } } as CharacterModelManifest);
    await spawn(views, ID, { kind: "enemy", preset: "ganger" });
    const drawn = () => hairOf(views, ID).map((m) => m.getTotalIndices());
    const scarf = drawn();
    for (let i = 0; i < 2; i++) {
      views.setAppearance(ID, wearing("helmet"));
      expect(hatOf(views)).toBeUndefined();
      const helmet = drawn();
      expect(helmet).toHaveLength(scarf.length);
      expect(helmet).not.toEqual(scarf);
      views.setAppearance(ID, wearing());
      expect(hatOf(views)).toBeDefined();
      expect(drawn()).toEqual(scarf);
    }
  });
});

describe("a cap of the model's variant on the skull (G-2034)", () => {
  const cap = (spec: CharacterModelSpec | undefined): CharacterModelManifest =>
    ({ ...GAME, cast: { ...GAME.cast, hana: { ...spec, dress: { accessories: ["cap"] } } } }) as CharacterModelManifest;

  it.each([
    ["sabu", GAME],
    ["genzo", GAME],
    ["tomo", GAME],
    ["gull-guard", GAME],
    // The women's heads of the crowd, whose looks draw caps too.
    ["hana", cap(GAME.civilian)],
    ["hana", cap(GAME.cast?.hana)],
  ])("sits on the head of %s, with no hair drawn through it", async (cast, manifest) => {
    const { views } = stage(manifest);
    await spawn(views, ID, { kind: "npc", preset: "civilian", umbrella: false, cast } as Parameters<CharacterViews["spawn"]>[1]);
    const { skin, hair } = under(views, CAP);
    expect(skin).toBeLessThan(0.985);
    expect(skin).toBeGreaterThan(0.96);
    expect(hair).toBeLessThan(0.002);
  });
});
