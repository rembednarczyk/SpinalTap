import type { BaseTexture, Material, Matrix, Scene, ShaderMaterial, Texture } from "../babylon";
import { type CityLook, shownLook } from "./city-look";
import { letClothGive } from "./cloth-dent";
import { mayCut } from "./cut-outs";
import { DetailTextures } from "./detail-textures";
import { PondClock } from "./koi-pond";
import { NIGHT_RIG, type LightingRig, type PointLightDef } from "./lighting";
import { drawSheetLinesBehind } from "./outline";
import { PRESETS, type PresetName, type ToonPreset } from "./presets";
import { type SheetTone, isWorn, presetTone } from "./sheet-tones";
import { ToonEnvironment, WET_PROBE_STRENGTH } from "./toon-environment";
import { type Leggings, type ToonMaterialSpec, createToonMaterial } from "./toon-material-factory";
import { ToonPointLights } from "./toon-point-lights";
import { type ShadowBinding, ToonSceneUniforms } from "./toon-scene-uniforms";
import { ToonDusk } from "./toon-dusk";
import { ToonNeon } from "./toon-neon";
import { LeafWind } from "./leaf-wind-clock";
import { ToonWetGround } from "./toon-wet-ground";
import { PAINT_SAMPLER } from "./wall-paint";
import { WALL_FILES, wallTexture } from "./wall-files";
import { GRAFFITI_SAMPLER, graffitiTexture } from "./wall-graffiti";
import { MURAL_SAMPLER, muralTexture, noMural } from "./wall-mural";
import { WEAR_SAMPLER } from "./wall-wear";

export type { CityLook } from "./city-look";
export type { ShadowBinding } from "./toon-scene-uniforms";

export interface ImportedMaterialOptions {
  /** Discard texels with alpha below 0.5 (glTF MASK and BLEND materials). */
  readonly alphaTest?: boolean;
  /** Real alpha blending (glTF BLEND), for thin layers over an opaque surface. Wins over alphaTest. */
  readonly alphaBlend?: boolean;
  readonly doubleSided?: boolean;
  /** Stacking order of coplanar face layers (eye white < iris < highlight); 0 for the rest, less than 0 behind them. */
  readonly layer?: number;
  /**
   * Garment colour (ADR-0015 E7): the texture only gives the brightness and `base` the hue,
   * so a dark or patterned cloth reads as the tint too. Needs a texture.
   */
  readonly tint?: boolean;
  /** Opaque cloth of this colour in the texture's cut-out part instead of holes; needs a texture, wins over alphaTest. */
  readonly lining?: string | null;
  /** Opaque cloth on the skin below a height of the rest pose; needs a texture. */
  readonly leggings?: Leggings | null;
  /** What it paints and the shade painted for it (the sheet shading, ADR-0142); without a tone the preset's. */
  readonly tone?: SheetTone | null;
  readonly shade?: Texture | null;
  /** Its picture is brighter than its drawing, for today's shading (`SHEET_FILM`). */
  readonly film?: boolean;
}

/** How far over the skin the hair of the sheet shading lies (ADR-0142), in steps of the depth buffer. */
const HAIR_OVER = 24;

/** How a surface of a character (`fill`) is shaded on the sheet; null for the rest and without the sheet shading. */
const sheetOf = (on: boolean, preset: PresetName, { tone = null, shade = null, film = false }: Pick<ImportedMaterialOptions, "tone" | "shade" | "film"> = {}): ToonMaterialSpec["sheet"] => {
  const p: ToonPreset = PRESETS[preset];
  return on && p.fill ? { tone: isWorn(preset) ? "cloth" : (tone ?? presetTone(preset)), shade, film } : null;
};

type ImportedInputs = Parameters<ToonMaterials["forImported"]>;
const importedOf = new WeakMap<object, ImportedInputs>();

/** An imported material's own look in another layer of depth (`ImportedMaterialOptions.layer`); any other material as it is. */
export const inLayer = (materials: Pick<ToonMaterials, "forImported">, material: Material | null, layer: number): Material | null => {
  const made = material && importedOf.get(material);
  return made ? materials.forImported(made[0], made[1], made[2], { ...made[3], layer }) : material;
};

/** Picks the cached materials `ToonMaterials.release` disposes, by cache key and material. */
export type MaterialDrop = (key: string, material: ShaderMaterial) => boolean;

/** The imported materials painted with these textures (`forImported`, key `imp:<preset>:<base>:<texture id>…`). */
export const importedWith = (textures: Iterable<BaseTexture>): MaterialDrop => {
  const ids = new Set<string>();
  for (const t of textures) ids.add(String(t.uniqueId));
  return (key) => key.startsWith("imp:") && ids.has(key.split(":")[3] ?? "");
};

/** One material of the cache, under whatever key it is held. */
export const theMaterial = (m: ShaderMaterial): MaterialDrop => (_key, held) => held === m;

/**
 * Owns all toon materials (one per preset, shared between meshes) and pushes the shared
 * light rig into them. Point lights are registered by key so they can be removed again.
 */
export class ToonMaterials {
  private readonly materials = new Map<string, ShaderMaterial>();
  private readonly lights = new ToonPointLights();
  private readonly env = new ToonEnvironment();
  /** The parts of the trial look of the city compiled in (ADR-0143). */
  readonly cityLook: CityLook;
  private readonly look: ToonSceneUniforms;
  /** Wet street tint and the lamps it mirrors (ADR-0084). */
  readonly wet = new ToonWetGround(this.materials);
  /** The wind in the leaves (ADR-0143 P3g-2). */
  readonly wind = new LeafWind(this.materials);
  /** The dusk of the trial look (ADR-0143 P1b). */
  readonly dusk: ToonDusk;
  /** The light of the neons on the walls (ADR-0143 P1d-2). */
  readonly neon: ToonNeon;
  /** The clock of the aquarium in Neon Koi's windows (ADR-0143 P4). */
  readonly pond = new PondClock(() => (this.cityLook.rooms ? (this.materials.get("facade") ?? null) : null));
  /** The detail layers of the city's facades and ground (ADR-0092). */
  readonly detail: DetailTextures;
  private readonly detailed = new Set<ShaderMaterial>();
  /** No pass can draw the wet street's reflections. */
  readonly mirrorsItself: boolean;
  /** The brush's patterns on the walls and the ground (ADR-0143 P1d-1), one texture for both. */
  private patterns: BaseTexture | null = null;

  constructor(
    private readonly scene: Scene,
    rig: LightingRig = NIGHT_RIG,
    /** The folder of the detail textures (ADR-0092); without it they stay grey. */
    private readonly folder: string | null = null,
    /** The parts of the trial look of the city compiled in (ADR-0143); without it today's. */
    look?: CityLook,
    /** The line-art pass draws over the materials, so the look's ink has who draws it. */
    lineArt = true,
    /** The characters in the sheet shading (ADR-0142), here the default of the whole engine; false: in the one from before (`?shading=dawne`). */
    readonly sheet = true,
  ) {
    letClothGive();
    if (sheet) drawSheetLinesBehind(scene, lineArt);
    this.mirrorsItself = !lineArt;
    this.cityLook = shownLook(look, lineArt);
    this.look = new ToonSceneUniforms(rig);
    this.dusk = new ToonDusk(this.cityLook.dusk);
    // A phone, which has no line art, has the coarser grid.
    this.neon = new ToonNeon(scene, this.cityLook.neons, !lineArt, this.cityLook.wet, this.cityLook.figures, sheet);
    this.detail = new DetailTextures(scene);
    this.detail.setSwap((sampler, tex) => {
      for (const m of this.detailed) m.setTexture(sampler, tex);
    });
    if (folder) this.detail.load(folder);
  }

  /** The light rig pushed into every material now (fog and colours of the look on screen). */
  get currentRig(): LightingRig {
    return this.look.rig;
  }

  get(preset: PresetName): ShaderMaterial {
    return this.cached(preset, () => {
      const p: ToonPreset = PRESETS[preset];
      const city = p.city !== undefined;
      const paint = city && (this.cityLook.paint || (this.cityLook.facades && p.city === "facade")) ? [[PAINT_SAMPLER, (this.patterns ??= wallTexture(this.scene, this.folder, WALL_FILES.paint))] as const] : [];
      // The wear of the fronts of 2077 (P3a-3): one material has it, so its texture is made with it.
      const wear = this.cityLook.facades && p.city === "facade" ? [[WEAR_SAMPLER, wallTexture(this.scene, this.folder, this.mirrorsItself ? WALL_FILES.wearLow : WALL_FILES.wear)] as const, [MURAL_SAMPLER, noMural(this.scene)] as const] : [];
      const m = createToonMaterial(this.scene, preset, p, { env: this.env.bindingFor(preset), detail: city ? [...this.detail.binding, ...paint, ...wear] : null, look: this.cityLook, sheet: sheetOf(this.sheet, preset), mirrorsItself: this.mirrorsItself });
      if (city) this.detailed.add(m);
      if (p.graffiti) m.setTexture(GRAFFITI_SAMPLER, noMural(this.scene));
      if (p.graffiti && this.folder) graffitiTexture(this.scene, this.folder, this.mirrorsItself, (tex) => m.setTexture(GRAFFITI_SAMPLER, tex));
      if (wear.length > 0 && this.folder) muralTexture(this.scene, this.folder, this.mirrorsItself, (tex) => m.setTexture(MURAL_SAMPLER, tex));
      return m;
    });
  }

  /**
   * Toon material for an imported mesh: base colour (and optional texture) from the source
   * material, everything else from a preset. Cached so equal inputs share one material.
   */
  forImported(base: string, texture: Texture | null, preset: PresetName = "importedCharacter", options: ImportedMaterialOptions = {}): ShaderMaterial {
    const blend = options.alphaBlend === true && texture !== null;
    const lining = texture !== null ? (options.lining ?? null) : null;
    const leggings = texture !== null ? (options.leggings ?? null) : null;
    const cut = !blend && !lining && options.alphaTest === true && texture !== null && mayCut(texture);
    const tint = options.tint === true && texture !== null;
    const sheet = sheetOf(this.sheet, preset, options);
    const key = `imp:${preset}:${base}:${texture?.uniqueId ?? "-"}${cut ? ":cut" : ""}${blend ? ":blend" : ""}${options.doubleSided ? ":2s" : ""}${options.layer ? `:L${options.layer}` : ""}${tint ? ":tint" : ""}${lining ? `:lined${lining}` : ""}${leggings ? `:legs${leggings.color}@${leggings.top}${leggings.bareOnly ? "b" : ""}` : ""}${sheet ? `:${sheet.tone}${sheet.film ? ":film" : ""}` : ""}`;
    return this.cached(key, () => {
      const alpha = cut ? "ALPHATEST" : blend ? "ALPHABLEND" : null;
      const m = createToonMaterial(this.scene, key, { ...PRESETS[preset], base }, { texture, alpha, tint, lining, leggings, env: this.env.bindingFor(key), look: this.cityLook, sheet });
      if (options.doubleSided) m.backFaceCulling = false;
      // Steps of the depth buffer: a tenth of a millimetre at a metre and a half, four at ten, where the skin of the crown came through the hair a millimetre over it.
      if (sheet?.tone === "hair" && !options.layer) m.zOffsetUnits = -HAIR_OVER;
      if (options.layer) {
        // Polygon offset, so the nearer layer wins the depth test whatever the draw order.
        m.zOffset = -options.layer;
        m.zOffsetUnits = -4 * options.layer;
      }
      importedOf.set(m, [base, texture, preset, options]);
      return m;
    });
  }

  /**
   * The city kit's material (ADR-0022): colour from the swatch palette, whose alpha marks
   * tinted walls (vertex colour) and self-lit swatches (windows, neon). One per palette.
   */
  forCityKit(palette: BaseTexture, codes: BaseTexture | null = null): ShaderMaterial {
    return this.cached(`city:${palette.uniqueId}`, () => {
      // The swatches' detail layers (ADR-0092 stage 2), when the kit has its code texture.
      const detail = codes ? [...this.detail.binding, ["detailKit", codes] as const] : null;
      const m = createToonMaterial(this.scene, "cityKit", PRESETS.cityKit, { texture: palette as Texture, extra: ["CITYKIT"], env: this.env.bindingFor("cityKit"), detail, look: this.cityLook });
      if (detail) this.detailed.add(m);
      m.setFloat("selfLit", 1);
      return m;
    });
  }


  /**
   * The static reflection probe the wet surfaces sample (ADR-0036). Call before the first
   * material of those presets is created: the reflection is compiled in, not toggled.
   */
  setEnvironment(texture: BaseTexture, presets: ReadonlySet<string>, strength = WET_PROBE_STRENGTH): void {
    this.env.set(texture, presets, strength);
    for (const [name, m] of this.materials) if (presets.has(name)) m.setTexture("envSampler", texture);
  }

  /** Brightness of the probe on wet surfaces, 0 while it holds nothing yet. */
  setEnvironmentStrength(strength: number): void {
    if (!this.env.setStrength(strength)) return;
    for (const [name, m] of this.materials) if (this.env.samples(name)) m.setFloat("envStrength", strength);
  }

  /** Materials compiled with the probe (debug, tests). */
  get reflectiveCount(): number {
    return [...this.materials.keys()].filter((k) => this.env.samples(k)).length;
  }

  /** Returns the shadow it replaces (the cost trial puts it back, `?koszt=`). */
  setShadow(shadow: ShadowBinding | null): ShadowBinding | null {
    const was = this.look.setShadow(shadow);
    for (const m of this.materials.values()) this.look.applyShadow(m);
    return was;
  }

  /** Muzzle flash light, pushed to every material while it is lit. */
  setFlash(x: number, y: number, z: number, intensity: number): void {
    if (!this.look.setFlash(x, y, z, intensity)) return;
    for (const m of this.materials.values()) this.look.applyFlash(m);
  }

  /** The light matrix moves with the player; only the matrix uniform changes. */
  setShadowMatrix(matrix: Matrix): void {
    if (!this.look.setShadowMatrix(matrix)) return;
    for (const m of this.materials.values()) this.look.applyShadowMatrix(m);
  }

  /**
   * Disposes the cached materials `drop` picks (`importedWith`: a model file let go of, ADR-0076
   * stage 4b; `theMaterial`: a vehicle look's skin let go with its close-up file, 4.12). Their
   * textures are the caller's. One method for both keeps the class within ADR-0031's limit.
   */
  release(drop: MaterialDrop): number {
    let released = 0;
    for (const [key, m] of this.materials) {
      if (!drop(key, m)) continue;
      this.materials.delete(key);
      this.detailed.delete(m);
      m.dispose(false, false);
      released++;
    }
    return released;
  }

  private cached(key: string, make: () => ShaderMaterial): ShaderMaterial {
    let m = this.materials.get(key);
    if (!m) {
      m = make();
      this.materials.set(key, m);
      this.look.applyRig(m);
      this.lights.apply(m);
      this.look.applyShadow(m);
      this.look.applyFlash(m);
      this.look.applyRimTint(m);
      this.wet.apply(key, m);
      this.wind.apply(m);
      this.dusk.apply(m);
      this.neon.apply(m);
      if (key === "facade" && this.cityLook.rooms) this.pond.apply(m);
    }
    return m;
  }

  /** District rim colour (ADR-0030), mixed over every preset's own rim by `weight`. */
  setRimTint(color: string, weight: number): void {
    if (!this.look.setRimTint(color, weight)) return;
    for (const m of this.materials.values()) this.look.applyRimTint(m);
  }

  /**
   * Registers a point light. Only MAX_POINT_LIGHTS fit the shader: the slots go to the most
   * important at the focus (what the camera follows), a light with a priority first, and a light
   * takes or leaves a slot by fading in time (`ToonPointLights`), so it never snaps on or off.
   */
  addLight(key: string, light: PointLightDef): void {
    if (this.lights.add(key, light)) this.pushLights();
  }

  removeLight(key: string): void {
    if (this.lights.remove(key)) this.pushLights();
  }

  /**
   * Moves the point slot selection to a new viewpoint, `dt` seconds of the renderer's clock after the
   * last, by which the slots cross-fade; null (the reference frame, a frozen world) settles them at
   * once. Cheap when nothing changes. With `scope`, only the lights whose key begins with it take a
   * slot (an interior's lamps, ADR-0082 §4); null: every light.
   */
  setLightFocus(x: number, z: number, scope: string | null = null, dt: number | null = null): void {
    const scoped = this.lights.setScope(scope);
    if (this.lights.setFocus(x, z, dt) || scoped) this.pushLights();
  }

  /** The point light registered under a key (tests, debug). */
  light(key: string): PointLightDef | undefined {
    return this.lights.get(key);
  }

  /** Lights currently bound to shader slots. */
  get lightCount(): number {
    return this.lights.count;
  }

  private pushLights(): void {
    for (const m of this.materials.values()) this.lights.apply(m);
  }

  setRig(rig: LightingRig): void {
    this.look.setRig(rig);
    for (const m of this.materials.values()) this.look.applyRig(m);
  }
}

export const presetHasOutline = (preset: PresetName): boolean => {
  const p = PRESETS[preset];
  return "outline" in p && p.outline;
};
