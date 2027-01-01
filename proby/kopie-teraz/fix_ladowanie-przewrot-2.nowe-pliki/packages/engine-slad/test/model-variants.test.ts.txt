import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { EntityId } from "@seki/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type AbstractMesh, type Mesh, type ShaderMaterial, Scene, Vector3, VertexBuffer } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterModels } from "../src/renderer/character-models";
import { CharacterViews } from "../src/renderer/character-views";
import { buildCivilian } from "../src/renderer/characters";
import { crowdLook } from "../src/renderer/crowd-look";
import { Loadouts } from "../src/renderer/loadout";
import { BONE_OF } from "../src/renderer/model-accessories";
import { skinMultiplier } from "../src/renderer/model-dress";
import { type CharacterModelManifest, ModelLibrary, toonSourceOf } from "../src/renderer/model-library";
import { BACKGROUND_VARIANTS, type ModelVariant, OWN_LOOK, VARIANTS_PER_FILE, VariantBudget, backgroundLookOf, backgroundVariantOf, type VariantDress, variantOf, variantText } from "../src/renderer/model-variant";
import { WeaponMounts } from "../src/renderer/weapon-mount";
import { readModelFile, serveModels } from "./game-models";

const STAND = { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 };

/** The game's manifest: its URLs are the file names `serveModels` reads. */
const GAME = JSON.parse(new TextDecoder().decode(readModelFile("manifest.json"))) as CharacterModelManifest;

const viewsOn = (scene: Scene) =>
  new CharacterViews({
    scene,
    materials: new ToonMaterials(scene),
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: new Vector3(2, 1.6, 2) } } as unknown as CameraRig,
    cameraTarget: () => 1,
    lift: () => 0,
  });

const settled = async (views: CharacterViews) => {
  for (let i = 0; i < 4000 && views.modelCounts.loading > 0; i++) await new Promise((ok) => setTimeout(ok, 0));
  expect(views.modelCounts.loading).toBe(0);
};

/** The dressed model's meshes of a character, by what they paint. */
const meshesOf = (views: CharacterViews, id: EntityId): AbstractMesh[] => {
  let out: readonly AbstractMesh[] = [];
  views.scanTargets((who, _scan, meshes) => {
    if (who === id) out = meshes();
  });
  return out.filter((m) => m.getTotalVertices() > 0);
};
const materialOf = (views: CharacterViews, id: EntityId, part: string) => meshesOf(views, id).find((m) => toonSourceOf(m)?.source.part === part)?.material?.name;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("model variants (ADR-0076 §3)", () => {
  it("are the same look for the same number, the file's own for 0, with a named character's changes over the seed", () => {
    expect(variantOf(0)).toEqual(OWN_LOOK);
    expect(variantOf(7)).toEqual(variantOf(7));
    const looks = new Set(Array.from({ length: BACKGROUND_VARIANTS }, (_, i) => variantText(variantOf(i + 1))));
    expect(looks.size).toBe(BACKGROUND_VARIANTS);
    const dressed = variantOf(7, { hair: "#c9c9cf", top: null, accessories: ["glasses", { id: "apron", color: "#e8e4da" }] });
    expect(dressed).toMatchObject({ hair: "#c9c9cf", top: null, skin: variantOf(7).skin, bottom: variantOf(7).bottom });
    expect(dressed.accessories.map((a) => a.id)).toEqual(["glasses", "apron"]);
    expect(dressed.accessories[0]!.color).toMatch(/^#[0-9a-f]{6}$/);
    // Unknown accessories from a manifest are dropped.
    expect(variantOf(7, { accessories: ["crown" as "cap"] }).accessories).toEqual([]);
  });

  it("put a seeded accessory on one bone at most, so a background character costs one mesh more at most", () => {
    for (let id = 1; id <= 400; id++) expect(new Set(variantOf(id).accessories.map((a) => BONE_OF[a.id])).size).toBeLessThanOrEqual(1);
  });

  it("draw a background variant from the look, spread over all of them", () => {
    const ids = new Set<number>();
    for (let look = 0; look < 400; look++) ids.add(backgroundVariantOf(look * 7919));
    expect([...ids].sort((a, b) => a - b)).toEqual(Array.from({ length: BACKGROUND_VARIANTS }, (_, i) => i + 1));
    expect(backgroundVariantOf(123456)).toBe(backgroundVariantOf(123456));
  });

  it("dress at most four background variants of a file at once; a fifth character takes the nearest", () => {
    const budget = new VariantBudget();
    expect([1, 5, 9, 13].map((v) => budget.take("a.vrm", v))).toEqual([1, 5, 9, 13]);
    expect(budget.take("a.vrm", 6)).toBe(5);
    expect(budget.take("a.vrm", 16)).toBe(13);
    expect(budget.take("b.vrm", 6)).toBe(6);
    expect(budget.countOf("a.vrm")).toBe(VARIANTS_PER_FILE);
    budget.give("a.vrm", 1);
    expect(budget.take("a.vrm", 2)).toBe(2);
    // Variant 5 is worn twice: it stays until both are given back.
    budget.give("a.vrm", 5);
    expect(budget.take("a.vrm", 3)).toBe(2);
    budget.give("a.vrm", 5);
    expect(budget.take("a.vrm", 3)).toBe(3);
  });

  it("scale VRoid skin to the palette's colour, the lightest close to the file's own", () => {
    expect(skinMultiplier("#f6e2d6")).toBe("#FFFFFF");
    expect(skinMultiplier("#6a4330")).not.toBe("#FFFFFF");
  });
});

describe("variants on the game's models (ADR-0076 stage 2)", () => {
  it("dress Hideo unlike Kaito on Kaito's file, and the ripperdoc's role, which stands in for Mori, as a man in glasses and an apron", async () => {
    serveModels();
    const scene = new Scene(new NullEngine());
    const views = viewsOn(scene);
    views.setCharacterModels(GAME);
    views.spawn(2, { kind: "npc", preset: "fixer", cast: "kaito" }, STAND);
    // Kurosawa wore Kaito's file until stage 3 (model-kurosawa.test.ts); Hideo still does.
    views.spawn(3, { kind: "npc", preset: "fixer", cast: "hideo" }, STAND);
    views.spawn(4, { kind: "npc", preset: "ripperdoc" }, STAND);
    await settled(views);
    expect(views.modelCounts.dressed).toBe(3);
    for (const part of ["hair", "torso", "legs", "skin"]) expect(materialOf(views, 3, part), part).not.toBe(materialOf(views, 2, part));
    // Kaito wears his file as it is: no accessory.
    expect(scene.meshes.filter((m) => m.name.startsWith("e2-v-"))).toEqual([]);
    expect(scene.getMeshByName("e3-v-head")).not.toBeNull();
    // The ripperdoc: Base_Male (M00), glasses on the head and the apron over his cloth, nothing hung on the chest.
    expect(meshesOf(views, 4).some((m) => toonSourceOf(m)?.source.family === "M00")).toBe(true);
    expect(scene.getMeshByName("e4-v-head")?.parent?.name).toBe("e4-v-head-variant");
    expect(scene.getMeshByName("e4-v-chest")).toBeNull();
    expect(scene.getMeshByName("e4-v-apron")).not.toBeNull();
  });

  it("lay the apron on the body: a skinned shell of the cloth's front, a centimetre out, chest to crotch", async () => {
    serveModels();
    const scene = new Scene(new NullEngine());
    const views = viewsOn(scene);
    views.setCharacterModels(GAME);
    views.spawn(4, { kind: "npc", preset: "ripperdoc" }, STAND);
    views.spawn(5, { kind: "npc", preset: "civilian", cast: "fumiko" }, STAND);
    await settled(views);
    for (const id of [4, 5]) {
      const apron = scene.getMeshByName(`e${id}-v-apron`) as Mesh | null;
      expect(apron, `e${id}`).not.toBeNull();
      const top = meshesOf(views, id).find((m) => toonSourceOf(m)?.source.part === "torso") as Mesh;
      // On the cloth's skeleton: it bends with the body, a seated keeper's thighs too.
      expect(apron!.skeleton).toBe(top.skeleton);
      expect(apron!.isVerticesDataPresent(VertexBuffer.MatricesWeightsKind)).toBe(true);
      // It lies on the front of the cloth (STAND faces +Z), within a few centimetres of its surface.
      const zOf = (m: Mesh) => {
        const world = m.computeWorldMatrix(true);
        const pos = m.getVerticesData(VertexBuffer.PositionKind)!;
        const out: { z: number[]; y: number[] } = { z: [], y: [] };
        for (let i = 0; i < pos.length; i += 3) {
          const p = Vector3.TransformCoordinates(new Vector3(pos[i]!, pos[i + 1]!, pos[i + 2]!), world);
          out.z.push(p.z);
          out.y.push(p.y);
        }
        return out;
      };
      const cloth = zOf(top);
      const centre = (Math.min(...cloth.z) + Math.max(...cloth.z)) / 2;
      const { z: zs, y: ys } = zOf(apron!);
      const median = [...zs].sort((a, b) => a - b)[zs.length >> 1]!;
      expect(median, `e${id} behind the centre`).toBeGreaterThan(centre);
      expect(Math.max(...zs), `e${id} off the body`).toBeLessThan(Math.max(...cloth.z) + 0.03);
      // From about the chest to the crotch of a 1.5-1.8 m figure.
      expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(0.35);
      expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(0.6);
    }
  });

  it("cut the apron and the vest along straight edges, not by whole triangles (ADR-0132 E0)", { timeout: 60_000 }, async () => {
    serveModels();
    const scene = new Scene(new NullEngine());
    const views = viewsOn(scene);
    // Mori in the look of the role that stands in for him: his own file has its apron in it.
    views.setCharacterModels({ ...GAME, cast: { ...GAME.cast, mori: GAME.ripperdoc! } });
    const who = [["akane", "apron"], ["mori", "apron"], ["barman", "apron"], ["tomo", "vest"]] as const;
    who.forEach(([key], i) => views.spawn(i + 2, { kind: "npc", preset: "civilian", umbrella: false, cast: key }, STAND));
    await settled(views);
    for (const [i, [key, id]] of who.entries()) {
      const shell = scene.getMeshByName(`e${i + 2}-v-${id}`) as Mesh;
      const pos = shell.getVerticesData(VertexBuffer.PositionKind)!;
      const idx = shell.getIndices()!;
      // The highest and the widest point of the shell in strips a centimetre wide, along its triangles' edges.
      const top = new Map<number, number>();
      const side = new Map<number, number>();
      const most = (m: Map<number, number>, k: number, v: number) => m.set(k, Math.max(m.get(k) ?? -Infinity, v));
      // Every triangle is there twice, once a side: one of the two is enough.
      for (let t = 0; t + 5 < idx.length; t += 6)
        for (const [a, b] of [[0, 1], [1, 2], [2, 0]] as const)
          for (let s = 0; s < 1; s += 0.1) {
            const at = (k: number) => pos[idx[t + a]! * 3 + k]! * (1 - s) + pos[idx[t + b]! * 3 + k]! * s;
            most(top, Math.round(at(0) * 100), at(1));
            most(side, Math.round(at(1) * 100), at(0));
          }
      const bib = [...top].filter(([x]) => Math.abs(x) <= 7).map(([, y]) => y);
      expect(bib.length, key).toBe(15);
      expect(Math.max(...bib) - Math.min(...bib), `${key}: the bib is one straight edge`).toBeLessThan(0.012);
      const rows = [...side].sort(([a], [b]) => a - b).map(([, x]) => x);
      expect(rows.length, key).toBeGreaterThan(35);
      // The apron on the front half alone, the vest round the body.
      const cloth = (meshesOf(views, i + 2).find((m) => toonSourceOf(m)?.source.part === "torso") as Mesh).getVerticesData(VertexBuffer.PositionKind)!;
      const depths = (data: ArrayLike<number>) => Array.from({ length: data.length / 3 }, (_, k) => data[k * 3 + 2]!);
      const centre = depths(cloth).reduce((a, z) => a + z, 0) / (cloth.length / 3);
      const [near, far] = [Math.min(...depths(pos)) - centre, Math.max(...depths(pos)) - centre];
      const behind = Math.min(Math.abs(near), Math.abs(far));
      if (id === "apron") expect(behind, key).toBeLessThan(0.03);
      else expect(behind, key).toBeGreaterThan(0.05);
      // Inside the arms at its sides, and no wider than the body where a skirt flares.
      expect(Math.max(...rows), key).toBeGreaterThan(0.14);
      expect(Math.max(...rows), key).toBeLessThan(0.185);
      const steps = rows.slice(1).map((x, k) => Math.abs(x - rows[k]!));
      // Under the armpits: above them the vest is cut across the root of the sleeve.
      expect(Math.max(...steps.slice(1, -9)), `${key}: no teeth down the side`).toBeLessThan(0.016);
    }
  });

  it("give a man of the background a tie in the colour of his outfit, and leave a woman's bow and a tie named in the manifest (ADR-0132 E0)", { timeout: 60_000 }, async () => {
    for (let id = 1; id <= 16; id++) {
      const look = variantOf(id);
      expect(look.tie, `${id}`).toBeNull();
      expect(look.necktie, `${id}`).toBe(look.top ?? "#4a4e6a");
      expect(variantOf(id).necktie, `${id}`).toBe(look.necktie);
    }
    expect(OWN_LOOK.necktie).toBeNull();
    expect(variantOf(3, { hair: "#111111" }).necktie).toBe(variantOf(3).necktie);
    expect(variantOf(3, { tie: null }).necktie).toBeNull();
    serveModels();
    const scene = new Scene(new NullEngine());
    const views = viewsOn(scene);
    for (const [url, dyed] of [["ganger.vrm", true], ["kaito.vrm", true], ["civilian.vrm", false]] as const) {
      views.setCharacterModels({ pools: { civilian: [{ url }] } });
      for (const look of [1, 2, 3, 4]) views.spawn(look, { kind: "npc", preset: "civilian", umbrella: false, look: look * 7 }, STAND);
      await settled(views);
      for (const look of [1, 2, 3, 4]) {
        const ties = meshesOf(views, look).filter((m) => toonSourceOf(m)?.source.part === "tie");
        expect(ties.length, url).toBeGreaterThan(0);
        for (const m of ties) expect((m.material as ShaderMaterial).options.defines.includes("TINT"), `${url} ${look}`).toBe(dyed);
        views.despawn(look, false);
      }
    }
  });

  it("dress a rig once while its model loads: a second manifest neither starts a second model nor counts the variant twice", async () => {
    serveModels();
    const scene = new Scene(new NullEngine());
    const materials = new ToonMaterials(scene);
    const library = new ModelLibrary(scene, materials);
    const loadouts = new Loadouts(scene, materials, new WeaponMounts(library), () => {});
    const models = new CharacterModels({ library, loadouts, addCaster: () => {}, scene, materials });
    models.setManifest({ civilian: { url: "civilian.vrm" }, pools: { civilian: [{ url: "civilian.vrm" }] } });
    const rig = buildCivilian(scene, materials, "c", false);
    const choice = { fallback: "civilian", pool: "civilian", look: 7919 } as const;
    models.dress(rig, choice, "c");
    models.dress(rig, choice, "c");
    for (let i = 0; i < 4000 && models.loadingCount > 0; i++) await new Promise((ok) => setTimeout(ok, 0));
    expect(models.dressedCount).toBe(1);
    expect(models.variantsOf("civilian.vrm")).toBe(1);
    expect(scene.transformNodes.filter((n) => n.name.startsWith("c-m-")).length).toBeGreaterThan(0);
    expect(new Set(scene.meshes.filter((m) => m.name.startsWith("c-m-")).map((m) => m.name)).size).toBe(scene.meshes.filter((m) => m.name.startsWith("c-m-")).length);
    models.release(rig);
    expect(models.variantsOf("civilian.vrm")).toBe(0);
  });

  it("share materials between characters of one variant and give the file's own back to the pool", async () => {
    serveModels();
    const scene = new Scene(new NullEngine());
    const views = viewsOn(scene);
    views.setCharacterModels(GAME);
    views.spawn(2, { kind: "npc", preset: "fixer", cast: "hideo" }, STAND);
    await settled(views);
    const hideo = materialOf(views, 2, "hair");
    const materials = scene.materials.length;
    views.despawn(2, false);
    // The same file again, as Kaito: his own hair, not Hideo's, and five new materials: his tie's, brows' and three of hair (ADR-0132 E0).
    views.spawn(3, { kind: "npc", preset: "fixer", cast: "kaito" }, STAND);
    await settled(views);
    expect(materialOf(views, 3, "hair")).not.toBe(hideo);
    expect(scene.materials.length).toBe(materials + 5);
    views.despawn(3, false);
    views.spawn(4, { kind: "npc", preset: "fixer", cast: "hideo" }, STAND);
    await settled(views);
    expect(materialOf(views, 4, "hair")).toBe(hideo);
    expect(scene.materials.length).toBe(materials + 5);
    expect(scene.meshes.filter((m) => m.name.startsWith("e2-v-") || m.name.startsWith("e3-v-"))).toEqual([]);
  });

  it("give the background of one file at most four looks at once, from its look seeds", async () => {
    serveModels();
    const scene = new Scene(new NullEngine());
    const views = viewsOn(scene);
    views.setCharacterModels({ civilian: { url: "civilian.vrm" }, pools: { civilian: [{ url: "civilian.vrm" }] } });
    const ids = Array.from({ length: 12 }, (_, i) => 10 + i);
    for (const id of ids) views.spawn(id, { kind: "npc", preset: "civilian", look: id * 7919 }, STAND);
    await settled(views);
    expect(views.modelCounts.dressed).toBe(12);
    const looks = new Set(ids.map((id) => ["skin", "hair", "torso", "legs"].map((p) => materialOf(views, id, p)).join()));
    expect(looks.size).toBeGreaterThan(1);
    expect(looks.size).toBeLessThanOrEqual(VARIANTS_PER_FILE);
    // A background character costs one accessory mesh at most.
    for (const id of ids) expect(scene.meshes.filter((m) => m.name.startsWith(`e${id}-v-`)).length).toBeLessThanOrEqual(1);
  });

  it("borrow the top or trousers of another file of the same base, never Seki's (ADR-0132 E8s)", async () => {
    serveModels();
    const scene = new Scene(new NullEngine());
    const views = viewsOn(scene);
    views.setCharacterModels({ heroine: { url: "seki.vrm" }, civilian: { url: "civilian.vrm" }, ganger: { url: "ganger.vrm" }, fixer: { url: "kaito.vrm" }, pools: { civilian: [{ url: "civilian.vrm" }], ganger: [{ url: "ganger.vrm" }] } });
    // Background looks whose variants borrow a top (Kaito's for Base_Male; none for Shino, Seki's clothes are hers).
    const borrowing = (want: "topFrom" | "bottomFrom") => {
      for (let look = 0; look < 5000; look++) if (variantOf(backgroundVariantOf(look))[want] !== null) return look;
      throw new Error("no such look");
    };
    views.spawn(2, { kind: "enemy", preset: "ganger", look: borrowing("topFrom") }, STAND);
    views.spawn(3, { kind: "npc", preset: "civilian", look: borrowing("topFrom") }, STAND);
    views.spawn(4, { kind: "npc", preset: "civilian", look: borrowing("bottomFrom") }, STAND);
    // Donors are the loaded files (ADR-0076 stage 4a): Seki and Kaito are in the scene.
    views.spawn(5, { kind: "heroine" }, STAND);
    views.spawn(6, { kind: "npc", preset: "fixer" }, STAND);
    await settled(views);
    /** The texture a character's part is drawn with, and the one its own file gave it. */
    const textures = (id: EntityId, part: string) => {
      const m = meshesOf(views, id).find((x) => toonSourceOf(x)?.source.part === part)!;
      const drawn = (m.material as unknown as { getActiveTextures(): unknown[] }).getActiveTextures();
      return { drawn, own: toonSourceOf(m)!.source.texture };
    };
    // Base_Male wears Kaito's top.
    expect(textures(2, "torso").drawn).not.toContain(textures(2, "torso").own);
    // Shino has nothing to borrow here: Seki's top and trousers are painted for her own body (`model-donors.test.ts` has who lends).
    expect(textures(3, "torso").drawn).toContain(textures(3, "torso").own);
    expect(textures(4, "legs").drawn).toContain(textures(4, "legs").own);
  });
});

describe("background looks of fighters (user notes of 25.11, the gangs' groups)", () => {
  const ids = Array.from({ length: BACKGROUND_VARIANTS }, (_, i) => i + 1);

  it("gives no fighter a backpack: the long gun is across the back, the jacket over it", () => {
    const bags = (armed: boolean) => ids.filter((id) => backgroundLookOf(id, "ganger", armed).accessories.some((a) => a.id === "bag"));
    expect(bags(false).length).toBeGreaterThan(0);
    expect(bags(true)).toEqual([]);
  });

  it("nor a backpack on the body of mori.vrm, whose sleeve goes through it as she turns; the rest of her look stays (G-2149)", () => {
    for (const id of ids) {
      const [on, other] = [backgroundLookOf(id, "civilian", false, "./models/mori.vrm"), backgroundLookOf(id, "civilian", false, "./models/memori.vrm")];
      expect(on).toEqual({ ...other, accessories: other.accessories.filter((a) => a.id !== "bag") });
      expect(backgroundLookOf(id, "civilian", false, "mori.vrm")).toEqual(on);
      expect(other).toEqual(variantOf(id));
    }
  });

  it("keeps a fighter's other accessories, colours and figure as the variant's", () => {
    for (const id of ids) {
      const armed = backgroundLookOf(id, "ganger", true);
      const own = variantOf(id, undefined, false);
      expect({ ...armed, accessories: [] }).toEqual({ ...own, accessories: [] });
      expect(armed.accessories).toEqual(own.accessories.filter((a) => a.id !== "bag"));
    }
  });

  it("ages only the street's people, never a fighter", () => {
    expect(ids.some((id) => backgroundLookOf(id, "civilian", false).figure.stoop > 0)).toBe(true);
    for (const id of ids) expect(backgroundLookOf(id, "civilian", true).figure.stoop).toBe(0);
  });
});

describe("the backpack's fifth colour (G-2149)", () => {
  const cast = (GAME as unknown as { cast: Record<string, { variant?: number; dress?: VariantDress }> }).cast;
  // Mori has a file of his own since (ADR-0132 E7); what he wore then is the role's that stands in for him.
  const looks = [...Object.values({ ...cast, mori: GAME.ripperdoc! }).map((c) => variantOf(c.variant ?? 0, c.dress)), ...Array.from({ length: BACKGROUND_VARIANTS + 1 }, (_, i) => variantOf(i))];
  const hashOf = (v: unknown): number => [...JSON.stringify(v)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0, 0x811c9dc5);

  it("rolls nothing else of anyone anew: the cast, the street's looks and the crowd are as with four, but for the pack's colour", () => {
    // Worked out on the code before it.
    expect(hashOf(looks.map((v) => ({ ...v, accessories: v.accessories.map((a) => (a.id === "bag" ? a.id : a)) })))).toBe(2025411947);
    expect(hashOf(Array.from({ length: 300 }, (_, i) => crowdLook(i * 7919)).map((l) => ({ ...l, colors: { ...l.colors, bag: "" } })))).toBe(3054377666);
  });

  it("the same people wear a pack as before: Hina in cherry, Nao in graphite, three looks of the street", () => {
    const colour = (v: ModelVariant): string | undefined => v.accessories.find((a) => a.id === "bag")?.color;
    expect(Object.entries(cast).flatMap(([who, c]) => colour(variantOf(c.variant ?? 0, c.dress)) ? [[who, colour(variantOf(c.variant ?? 0, c.dress))]] : [])).toEqual([["hina", "#5a1f2a"], ["nao", "#45474d"]]);
    expect(Array.from({ length: BACKGROUND_VARIANTS + 1 }, (_, i) => i).filter((i) => colour(variantOf(i)))).toEqual([4, 6, 14]);
  });
});
