import type { Transform } from "@seki/core";
import { type AbstractMesh, type Scene, type Skeleton, Vector3 } from "../babylon";
import type { ToonMaterials } from "../npr/toon-material";
import { handsInSight, handsViewOf } from "./character-lod";
import type { CharacterRig } from "./characters";
import { stepRoom } from "./figure-room";
import { drawnMeshes } from "./hair-under";
import type { Loadouts } from "./loadout";
import { type ModelChoice, donorFiles, hasStillBody, isBackgroundLook, isChild, manifestFiles, modelPoolKey, resolveModel, startFiles } from "./model-cast";
import { packShelfOf } from "./backpack";
import { type Donors, type WornVariant, dressVariant, lends } from "./model-dress";
import type { CharacterModelManifest, CharacterModelSpec, ModelInstance, ModelLibrary } from "./model-library";
import { type ModelFilesNow, ModelMemory } from "./model-memory";
import { skeletonsOf } from "./pose-room";
import { HumanoidRetarget, skeletonProblem } from "./model-rig";
import { type ModelVariant, VariantBudget, backgroundLookOf, backgroundVariantOf, childLookOf, variantOf } from "./model-variant";
import { laidOf, wearLying } from "./clips/lying-lift";
import { wearSoles } from "./soles";
import { mayFull, noFull } from "./full-reach";
import { SheetChains } from "./sheet-chains";
import { SkirtSides } from "./skirt-sides";
import { fitUpper, giveChest, givesAt, pressCloth, readFigure, unfitUpper } from "./upper-fit";
import { SpringBones, humanoidColliders } from "./spring-bones";
import { TissueBones } from "./tissue-bones";

/** An imported model dressed over a procedural rig, which keeps animating invisibly. */
export interface Dressed {
  readonly model: ModelInstance;
  /** Its file (ADR-0076 stage 4b: a file nobody wears may be let go of). */
  readonly url: string;
  /** The files its variant may borrow from, in memory as long as it wears them (G-591). */
  readonly lenders: readonly string[];
  readonly retarget: HumanoidRetarget;
  /** Its meshes' and those of all it wears. */
  readonly skeletons: readonly Skeleton[];
  /** Hair and cloth secondary motion, if the model has such bones. */
  readonly springs: SpringBones | null;
  readonly skirt: SkirtSides | null;
  /** The loose sheets of its clothes (ADR-0132 E3f); no file of the game has one yet. */
  readonly sheets: readonly SheetChains[];
  /** The soft tissue of a grown figure (ADR-0132 E3d); no file of the game has one yet. */
  readonly tissue: TissueBones | null;
  /** Pool key: the model file with its scale, turn and variant (`modelPoolKey`). */
  readonly poolKey: string;
  /** The variant it wears (ADR-0076), taken off before the model goes back to the pool. */
  readonly worn: WornVariant;
  /** Its number, and the file whose background budget counts it (null for a named character's). */
  readonly variant: number;
  readonly budget: string | null;
}

/** The variant a character wears: its number, its look, and the file whose background budget counts it. */
interface Wearing {
  readonly id: number;
  readonly look: ModelVariant;
  readonly budget: string | null;
}

interface Attach {
  readonly url: string;
  readonly lenders: readonly string[];
  readonly poolKey: string;
  readonly who: string;
  readonly name: string;
  readonly wearing: Wearing;
  readonly donors: Donors;
  /** A child's or Seki's body, whose springs are left out (`hasStillBody`). */
  readonly stillBody: boolean;
  /** Shows every bone of the clips that have them: a grown one's (`full-reach.ts`). */
  readonly full: boolean;
}

const NO_DONORS: Donors = { torso: [], legs: [] };

/**
 * The files that may lend `spec`'s variants cloth: the donors but itself and the heroine, by name. Her clothes are her
 * own body's (ADR-0132 E8s), painted for its faces alone, though their materials carry a VRoid cut's name.
 */
const lendersOf = (manifest: CharacterModelManifest, spec: CharacterModelSpec): CharacterModelSpec[] =>
  donorFiles(manifest)
    .filter((f) => f.url !== spec.url && f.url !== manifest.heroine?.url)
    .sort((a, b) => (a.url < b.url ? -1 : a.url > b.url ? 1 : 0));

export interface CharacterModelsDeps {
  readonly library: ModelLibrary;
  readonly loadouts: Loadouts;
  readonly addCaster: (mesh: AbstractMesh) => void;
  /** For the variants' materials and accessories (ADR-0076). */
  readonly scene: Scene;
  readonly materials: ToonMaterials;
  /** Character model files in memory at once (`QualityTier.modelFiles`, ADR-0076 stage 4b); default 11. */
  readonly modelFiles?: number;
  /** Metres from the camera within which a loose sheet moves as cloth (`QualityTier.sheetReach`); default none. */
  readonly sheetReach?: number;
  /** Metres from the camera within which the clothes give way under an arm (`QualityTier.dentReach`); default none. */
  readonly dentReach?: number;
  /** The grown figures show every bone of the clips that have them (`full-reach.ts`). */
  readonly fullMotion?: boolean;
}

/** What the scanner lights of a character: its model as drawn, or the rig without one, the `hats` of its look and its variant's (G-2033), and its backpack. */
export const scannedMeshes = (rig: CharacterRig, dressed: Dressed | undefined, hats: readonly AbstractMesh[]): AbstractMesh[] => {
  const cap = dressed?.worn.hat?.mesh;
  const pack = dressed?.worn.pack?.mesh;
  return [...(dressed ? drawnMeshes(dressed.model.meshes) : rig.meshes), ...hats, ...(cap?.isEnabled(false) ? [cap] : []), ...(pack ? [pack] : [])];
};

/**
 * Imported models over the characters' procedural rigs (ADR-0031 part behind `CharacterViews`):
 * the manifest, loading in the background, the dressed rigs, their variants (ADR-0076) and a
 * pool of released models per file, so a cleared scene (new game, load, streaming) dresses the
 * next characters at once. The loading screen waits for the files of the scene round the start
 * only; until its file has loaded a character stands as its procedural rig (ADR-0076 stage 4a).
 */
export class CharacterModels {
  private manifest: CharacterModelManifest = {};
  /** Every file a manifest has named: one replaced leaves its files to be let go of (G-591). */
  private readonly named = new Set<string>();
  private readonly dressed = new Map<CharacterRig, Dressed>();
  /** How far the procedural build's arms lean out, of each dressed rig, given back with the model. */
  private readonly builtArms = new WeakMap<CharacterRig, CharacterRig["armsOut"]>();
  /** The procedural build's gait of each dressed rig, given back with the model. */
  private readonly builtMasculine = new WeakMap<CharacterRig, boolean | undefined>();
  /** The procedural build's held left arm (Ume's umbrella) of each dressed rig, given back with the model. */
  private readonly builtLeftHold = new WeakMap<CharacterRig, CharacterRig["leftHold"]>();
  /** Rigs whose model is still loading, with its file and its donors', so a manifest arriving meanwhile does not dress them twice. */
  private readonly loading = new Map<CharacterRig, Pick<Dressed, "url" | "lenders">>();
  /** Rigs whose hands were out of sight last frame (`handsInSight`). */
  private readonly handsHidden = new WeakSet<CharacterRig>();
  private readonly pool = new Map<string, ModelInstance[]>();
  /** Background variants dressed per file (at most four different ones, ADR-0076 §3). */
  private readonly budget = new VariantBudget();
  /** Tops and trousers the other files of a file's base lend it, loading and loaded. */
  private readonly donors = new Map<string, Promise<Donors>>();
  private readonly donorsReady = new Map<string, Donors>();
  /** Which files nobody wears to let go of (ADR-0076 stage 4b). */
  private readonly memory: ModelMemory;
  /** Seconds of frames since the last sweep: files are looked over once a second, not every frame. */
  private unswept = 0;

  constructor(private readonly deps: CharacterModelsDeps) {
    this.memory = new ModelMemory(deps.modelFiles ?? 11);
  }

  /** Characters dressed in an imported model. */
  get dressedCount(): number {
    return this.dressed.size;
  }

  /** Models still loading for characters in the scene (tests wait for none before measuring). */
  get loadingCount(): number {
    return this.loading.size;
  }

  /** Garments on their way to the dressed models. */
  get garmentsLoading(): number {
    return this.deps.loadouts.dress.loading;
  }

  /**
   * A skinned garment of this character is on its way: its file, or before it the model it goes on,
   * dressed once its own file and the donors' are in. Not once one of them was lost: the loading
   * screen, which asks, waits for the first try alone (G-2132).
   */
  garmentComing(rig: CharacterRig): boolean {
    const { library, loadouts } = this.deps;
    const model = this.loading.get(rig);
    if (!model) return loadouts.dress.firstComing(rig);
    return loadouts.wantsSkinned(rig) && ![model.url, ...model.lenders].some((url) => library.retries.lost(url));
  }

  /** Model files in memory now, weapons' too (ADR-0076 stage 4b). */
  loadedFiles(): string[] {
    return this.deps.library.loadedFiles();
  }

  /** The model a rig wears, if it has one. */
  of(rig: CharacterRig): Dressed | undefined {
    return this.dressed.get(rig);
  }

  /** Different background variants of a file dressed now. */
  variantsOf(url: string): number {
    return this.budget.countOf(url);
  }

  /** Takes a new manifest; the caller dresses the characters already on screen. */
  setManifest(manifest: CharacterModelManifest): void {
    this.manifest = manifest;
    for (const f of manifestFiles(manifest)) this.named.add(f.url);
    this.donors.clear();
    this.donorsReady.clear();
  }

  /**
   * Starts loading the files the start needs, one promise per file (ADR-0057): the heroine's always,
   * in every view (her body in TPP, her hands in FPP; the user's decision of 13.11), and those
   * `choices` (the characters in the scene) wear. Not every file of the manifest (G-547).
   */
  preload(choices: Iterable<ModelChoice | null>): Promise<unknown>[] {
    const files = startFiles(this.manifest, choices);
    // A new scene (new game, loaded save): the old one's files nobody wears now go (ADR-0076 stage 4b).
    this.sweep(0, files.map((f) => f.url));
    // The backpack comes along, unwaited for: asked for only by its first wearer, it left that one standing as the figure of parts meanwhile.
    if (files.length > 0) void packShelfOf(this.deps.scene).load();
    return files.map((spec) => this.deps.library.preload(spec));
  }

  /**
   * Loads the donors' files (`donorFiles`: the background roles' among them) the start did not, one
   * after another, so the game on screen takes one file's work at a time (ADR-0076 stage 4a).
   * Failures are skipped; it stops before the next file once `live` says no (a newer start or the
   * title took over).
   */
  async prefetch(live: () => boolean = () => true): Promise<void> {
    const { library } = this.deps;
    for (const spec of donorFiles(this.manifest)) {
      if (!live()) return;
      if (!library.isLoaded(spec.url)) await library.preload(spec).catch(() => undefined);
    }
  }

  /** Loads the model in the background and swaps it in once ready, if the rig still exists. */
  dress(rig: CharacterRig, choice: ModelChoice | null, name: string): void {
    const spec = choice ? resolveModel(this.manifest, choice) : undefined;
    // A rig whose model is still on its way is dressed once: a manifest arriving meanwhile must
    // not start a second model, nor count its variant twice in the budget.
    if (!spec || !choice || this.loading.has(rig)) return;
    const poolKey = modelPoolKey(spec);
    const who = choice.cast ?? choice.fallback;
    const stillBody = hasStillBody(spec, choice);
    const full = this.deps.fullMotion === true && !isChild(spec, choice);
    const wearing = this.wearing(spec, choice, rig.aiming);
    const needs = wearing.look.topFrom !== null || wearing.look.bottomFrom !== null;
    const { library } = this.deps;
    const { manifest } = this;
    const lenders = needs ? lendersOf(manifest, spec).map((f) => f.url) : [];
    const ready = needs ? this.donorsReady.get(spec.url) : NO_DONORS;
    // A donor that failed is asked for by its file's clock, not by every borrower that walks in (G-1940).
    if (!ready && lenders.some((url) => library.retries.waits(url))) {
      this.giveBack(wearing);
      return this.again(rig, choice, name, [spec.url, ...lenders]);
    }
    // A model released by a cleared scene (new game, load, streaming) is reused at once.
    const pooled = this.pool.get(poolKey)?.pop();
    const packs = wearing.look.accessories.some((a) => a.id === "bag") ? packShelfOf(this.deps.scene) : null;
    if (pooled && ready && packs?.ready !== false) {
      this.attach(rig, pooled, { url: spec.url, lenders, poolKey, who, name, wearing, donors: ready, stillBody, full });
      return;
    }
    this.loading.set(rig, { url: spec.url, lenders });
    const own = pooled ? Promise.resolve(pooled) : library.instantiate(spec, `${name}-m`);
    const files = [spec.url, ...lenders];
    const report = (err: unknown): void => {
      const failed = files.find((url) => library.retries.waits(url)) ?? spec.url;
      console.warn(`[models] ${failed} failed to load, asking again in ${library.retries.failed(failed)} s`, err);
    };
    const retry = (): void => {
      this.loading.delete(rig);
      this.giveBack(wearing);
      this.again(rig, choice, name, manifest === this.manifest ? files : []);
    };
    Promise.all([own, needs ? this.donorsOf(spec) : NO_DONORS, packs?.load()])
      .then(([model, donors]) => {
        this.loading.delete(rig);
        // Gone, or a new manifest came meanwhile (G-576): the model is for the next one, a rig still here is dressed anew.
        if (rig.root.isDisposed() || manifest !== this.manifest) {
          this.giveBack(wearing);
          this.pooled(model, poolKey);
          return this.again(rig, choice, name, []);
        }
        this.attach(rig, model, { url: spec.url, lenders, poolKey, who, name, wearing, donors, stillBody, full });
      }, async (err: unknown) => {
        report(err);
        // A donor failed, not the model: that goes to the pool for the next try. The next try waits for one still on its
        // way, or it would find the pool empty and make a second (G-1940).
        await own.then((model) => this.pooled(model, poolKey), () => undefined);
        retry();
      })
      .catch((err: unknown) => {
        report(err);
        retry();
      });
  }

  /** Returns the rig's model, if any, to the pool; the loadout must be off its bones first. */
  release(rig: CharacterRig): void {
    const d = this.dressed.get(rig);
    if (d) {
      d.worn.undo();
      this.giveBack({ id: d.variant, budget: d.budget });
      this.pooled(d.model, d.poolKey);
    }
    this.dressed.delete(rig);
    rig.reach = null;
    delete rig.hips;
    unfitUpper(rig);
    rig.chest?.dispose();
    delete rig.chest;
    delete rig.headY;
    wearSoles(rig, null);
    noFull(rig);
    rig.armsOut = this.builtArms.get(rig) ?? rig.armsOut;
    if (this.builtMasculine.has(rig)) rig.masculine = this.builtMasculine.get(rig);
    if (this.builtLeftHold.has(rig)) rig.leftHold = this.builtLeftHold.get(rig) ?? null;
  }

  /** Follows the rigs: retargeted bones, springs and faces of the models on screen; lets go of files nobody wears. */
  update(dt: number, clock: number): void {
    this.unswept += dt;
    if (this.unswept >= 1) this.sweep(this.unswept);
    this.deps.library.retries.update(dt);
    const { scene } = this.deps;
    const camera = scene.activeCamera;
    const sight = handsViewOf(camera, camera ? scene.getEngine().getAspectRatio(camera) : 1);
    for (const [rig, d] of this.dressed) {
      if (!d.model.root.isEnabled()) continue;
      // Fingers move only where they are seen; come into sight, they are at once where they should be.
      const seen = handsInSight(rig.root.position, sight);
      d.retarget.update(!seen ? 0 : this.handsHidden.has(rig) ? Infinity : dt);
      const off = camera ? Vector3.Distance(camera.globalPosition, rig.root.position) : 0;
      pressCloth(rig, d.retarget, givesAt(off, this.deps.dentReach ?? 0));
      if (seen) this.handsHidden.delete(rig);
      else this.handsHidden.add(rig);
      d.springs?.update(dt, laidOf(rig));
      d.skirt?.update();
      const reach = this.deps.sheetReach ?? 0;
      d.tissue?.update(dt, off, reach);
      for (const s of d.sheets) s.update(dt, off, reach);
      d.model.face?.update(clock);
    }
  }

  /** Dresses the rig once none of the `files` waits after a failure (G-807), unless it is gone or dressed by then. */
  private again(rig: CharacterRig, choice: ModelChoice, name: string, files: readonly string[]): void {
    void this.deps.library.retries.due(files).then(() => {
      if (!rig.root.isDisposed() && !this.dressed.has(rig)) this.dress(rig, choice, name);
    });
  }

  /**
   * The variant of a character: a named one's from the manifest (with its hand-made `dress`),
   * a background one's from its look within the file's budget, the file's own for the rest.
   */
  private wearing(spec: CharacterModelSpec, choice: ModelChoice, armed: boolean): Wearing {
    const worn = (look: ModelVariant): ModelVariant => (isChild(spec, choice) ? childLookOf(look) : look);
    if (choice.look === undefined || !isBackgroundLook(spec, choice)) {
      const id = spec.variant ?? 0;
      return { id, look: worn(variantOf(id, spec.dress)), budget: null };
    }
    const id = this.budget.take(spec.url, backgroundVariantOf(choice.look));
    return { id, look: worn(backgroundLookOf(id, choice.pool, armed, spec.url)), budget: spec.url };
  }

  private giveBack(w: { readonly id: number; readonly budget: string | null }): void {
    if (w.budget !== null) this.budget.give(w.budget, w.id);
  }

  /**
   * The tops and trousers the donor files (`lendersOf`: the background roles' and those marked `lends`)
   * of `spec`'s VRoid base lend it; Seki's clothes are hers alone. The set is fixed by the manifest,
   * not by what has loaded, so a look wears the same cloth in every scene (ADR-0076 §3, G-560): the
   * dressing waits for those files, which the start loads when its scene borrows (`startFiles`),
   * and a file that fails fails the whole set until it comes: a shorter one would be other cloth (G-1940).
   */
  private donorsOf(spec: CharacterModelSpec): Promise<Donors> {
    const pending = this.donors.get(spec.url);
    if (pending) return pending;
    const { library } = this.deps;
    const files = lendersOf(this.manifest, spec);
    const asked: Promise<Donors> = Promise.all([library.clothOf(spec), ...files.map((f) => library.clothOf(f))]).then(([own, ...cloth]) => {
      const donors: Donors = {
        torso: cloth.flatMap((c) => (c.torso && lends(c, own, "torso") ? [c.torso] : [])),
        legs: cloth.flatMap((c) => (c.legs && lends(c, own, "legs") ? [c.legs] : [])),
      };
      // A new manifest has its own donors: these came too late (G-576).
      if (this.donors.get(spec.url) === asked) this.donorsReady.set(spec.url, donors);
      return donors;
    });
    this.donors.set(spec.url, asked);
    // As the library forgets a file that failed: the next try asks again.
    asked.catch(() => this.donors.delete(spec.url));
    return asked;
  }

  private attach(rig: CharacterRig, model: ModelInstance, at: Attach): void {
    model.root.setEnabled(true);
    giveChest(rig);
    const retarget = HumanoidRetarget.create(rig, model.root, model.prefix);
    if (!retarget) {
      console.warn(`[models] ${at.poolKey}: ${skeletonProblem(model.root, model.prefix)}; keeping the procedural ${at.who}`);
      this.giveBack(at.wearing);
      model.dispose();
      return;
    }
    for (const m of rig.meshes) m.setEnabled(false);
    if (at.full) mayFull(rig, at.who === "heroine");
    // Before the look: its apron and its vest are cut of the clothes that give way.
    const bare = readFigure(model.meshes);
    // A smaller or taller model gets smaller or bigger accessories, within reason (as the loadouts' add-ons).
    const ratio = retarget.headHeight / (rig.head.position.y || 1);
    const fit = Number.isFinite(ratio) && ratio > 0 ? Math.min(1.25, Math.max(0.8, ratio)) : 1;
    const worn = dressVariant(this.deps, `${at.name}-v`, model.meshes, { retarget, body: rig.root, fit, rig, model, url: at.url }, at.wearing.look, at.donors);
    for (const m of drawnMeshes(model.meshes)) if (m.getTotalVertices() > 0) this.deps.addCaster(m);
    const springs = SpringBones.create(model.root, { vrm: model.springs, prefix: model.prefix, stillBody: at.stillBody, steady: at.who === "heroine", colliders: humanoidColliders(model.root, model.prefix) });
    const skirt = model.armsOut?.noSkirt ? null : SkirtSides.create(rig, model.root, model.prefix);
    const sheets = SheetChains.allOf(model.root, model.sheets, model.prefix);
    const tissue = TissueBones.create(model.root, model.tissue, { prefix: model.prefix, stillBody: at.stillBody });
    this.dressed.set(rig, { model, url: at.url, lenders: at.lenders, retarget, skeletons: skeletonsOf(model.meshes), springs, skirt, sheets, tissue, poolKey: at.poolKey, worn, variant: at.wearing.id, budget: at.wearing.budget });
    // The rig solves a two-handed hold for the model's arms, which it no longer shows itself.
    rig.reach = retarget.reach;
    // Its hips sit where its own legs put them (seated at a car's wheel, `poseAtCar`).
    rig.hips = retarget.hipHeight;
    rig.headY = retarget.headHeight;
    if (bare) fitUpper(rig, { bare, meshes: model.meshes, retarget, look: at.wearing.look, skirt: worn.skirt, shells: worn.shells });
    wearLying(rig, at.who);
    // It stands on the model's boots (G-2061), at the size and the build the look gave it.
    wearSoles(rig, retarget.soles(model.soles));
    this.builtArms.set(rig, rig.armsOut);
    if (model.armsOut) rig.armsOut = { ...model.armsOut, figure: { build: at.wearing.look.figure.build, ...retarget.shouldersMoved() }, ...(skirt ? { skirt: skirt.sides } : {}) };
    // The model's build decides the gait (a woman on a man's file walks as a man, and the other way).
    this.builtMasculine.set(rig, rig.masculine);
    rig.masculine = retarget.masculine;
    // The umbrella is a mesh of the rig, hidden with the rest: its hold would keep the model's
    // empty left hand up at the face, walking and on a bench (G-1154). The arm goes free.
    if (!this.builtLeftHold.has(rig)) this.builtLeftHold.set(rig, rig.leftHold);
    rig.leftHold = null;
    // The gun in the model's hand and the garment add-ons on its bones.
    this.deps.loadouts.setModel(rig, { retarget, meshes: model.meshes, hat: worn.hat });
  }

  /** Detaches a model, resets its pose and keeps it for the next character of the same look. */
  private pooled(model: ModelInstance, poolKey: string): void {
    model.root.parent = null;
    model.root.setEnabled(false);
    model.resetPose();
    const pool = this.pool.get(poolKey) ?? [];
    pool.push(model);
    this.pool.set(poolKey, pool);
  }

  /**
   * Lets go of the character files nobody in the scene wears (ADR-0076 stage 4b, `ModelMemory`):
   * their pooled models first, then the file. Seki's and the donors' stay. `wanted` are a new
   * scene's files: then every other unused file goes at once.
   */
  private sweep(dt: number, wanted?: readonly string[]): void {
    const { library } = this.deps;
    this.unswept = 0;
    const used = new Set<string>([...[...this.loading.values()].map((l) => l.url), ...[...this.dressed.values()].flatMap((d) => [d.url, ...d.lenders]), ...(wanted ?? [])]);
    const kept = new Set(donorFiles(this.manifest).map((f) => f.url));
    const loaded = [...this.named].filter((url) => library.isLoaded(url));
    const files: ModelFilesNow = { loaded, used, kept };
    for (const url of this.memory.sweep(dt, files, wanted !== undefined)) {
      for (const [key, models] of this.pool) {
        if (!key.startsWith(`${url}|`)) continue;
        for (const m of models) m.dispose();
        this.pool.delete(key);
      }
      this.donors.delete(url);
      this.donorsReady.delete(url);
      library.release(url);
    }
  }
}

/** Gives a posed figure's own meshes and those of the model it wears the room its pose takes (`stepRoom`); `t` is null for a dead one. */
export const roomFor = (models: CharacterModels, rig: CharacterRig, t: Transform | null, dt: number): void => stepRoom(rig, t, models.of(rig)?.skeletons, dt);
