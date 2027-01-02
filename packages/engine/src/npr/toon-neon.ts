import { Constants, RawTexture, RawTexture3D, type Scene, type ShaderMaterial } from "../babylon";
import { FIGURE_NEON, FIGURE_NEON_CROWD, FigureNeon } from "./figure-neon";
import { FILM } from "./film-curve";
import { NEON_FIELD, NeonField, type NeonSolid } from "./neon-field";
import { within } from "./neon-tops";
import { NEON_AIR, NEON_AIR_LOOK, NEON_AIR_SAMPLER, NEON_STREET_SAMPLER } from "./neon-air";
import { KOI_GLOW, KoiGlow } from "./koi-glow";
import { MIST_TILES_SAMPLER } from "./mist-tiles";
import { MistTilesPass } from "./mist-tiles-pass";
import { NEON, NEON_SAMPLER } from "./neon-look";

/** What of the graphics card writes a block of a texture, which Babylon only takes whole (the tools' types know no WebGL). */
interface Card {
  readonly TEXTURE_2D: number;
  readonly TEXTURE_3D: number;
  readonly RGBA: number;
  readonly RED: number;
  readonly UNSIGNED_BYTE: number;
  readonly UNPACK_ALIGNMENT: number;
  readonly UNPACK_ROW_LENGTH: number;
  readonly UNPACK_IMAGE_HEIGHT: number;
  pixelStorei(name: number, value: number): void;
  texSubImage2D(target: number, level: number, x: number, y: number, width: number, height: number, format: number, type: number, data: Uint8Array, offset: number): void;
  texSubImage3D(target: number, level: number, x: number, y: number, z: number, width: number, height: number, depth: number, format: number, type: number, data: Uint8Array, offset: number): void;
}

interface Rgb {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

/** Seconds the street's height under the mist takes to follow the eye over a step or down a slope. */
const SETTLE = 1.5;

/** Seconds the light takes to go out to its end where the eye has jumped to. */
const RISE = 0.4;

/** How much more of a frame the light has until it is up: after a jump the street would stay grey for two seconds. */
const HURRY = 2.5;

/**
 * The light of the neons for the facades (ADR-0143 P1d-2, `neon-look.ts`): the grid of light in the air as a texture on the
 * graphics card, written block by block, and the uniform that says where it lies. Kept apart from `ToonMaterials`
 * (ADR-0031), as the dusk's share is.
 */
export class ToonNeon {
  readonly field: NeonField | null;
  /** The light on the people, when the look has it. */
  readonly figures: FigureNeon | null;
  /** The light of the carp of light over Krakowskie. */
  readonly koi = new KoiGlow();
  private readonly at = { x: 0, y: 0, z: 0, w: 0 };
  private readonly air: { x: number; y: number; z: number; w: number };
  private readonly steam = { x: 0, y: 0, z: 0, w: 0 };
  /** Whose eye the mist's tiles are of (w 1: they are drawn), and a pixel's share of the picture. */
  private readonly tilesEye = { x: 0, y: 0, z: 0, w: 0 };
  private readonly pixel = { x: 1, y: 1, z: 0, w: 0 };
  private tiles: MistTilesPass | null = null;
  private texture: RawTexture3D | null = null;
  private mist: RawTexture3D | null = null;
  private street: RawTexture | null = null;
  private hangs: RawTexture | null = null;
  /** Day 0 .. night 1. */
  night = 1;
  /** False only in the measurement (`?koszt=moc`): the picture without the mist. */
  misty = true;
  /** The buildings of the map city, once there is one. */
  solids: (minX: number, minZ: number, maxX: number, maxZ: number) => readonly NeonSolid[] = () => [];
  /** The street's height at a place of it, null where none is known. */
  heightAt: (x: number, z: number) => number | null = () => null;

  constructor(
    private readonly scene: Scene,
    on: boolean,
    lite: boolean,
    private readonly wet = false,
    figures = false,
    /** The figures take a second light, of another hue (the sheet shading, ADR-0142). */
    sides = false,
  ) {
    this.air = { x: 0, y: lite ? NEON_AIR_LOOK.steps.lite : NEON_AIR_LOOK.steps.full, z: 0, w: 0 };
    this.field = on ? new NeonField(lite, (...box) => this.solids(...box), (x, z) => this.upload(x, z), (x, z) => this.heightAt(x, z), wet) : null;
    this.figures = this.field && figures ? new FigureNeon(this.field, () => this.night, ({ x, y, z }) => this.solids(x, z, x, z).some(({ ring, top }) => y < top && within(ring, x, z)), sides, () => scene.activeCamera?.globalPosition ?? null) : null;
  }

  apply(m: ShaderMaterial): void {
    if (!this.field) return;
    // Without a graphics card (tests) there is no texture to write.
    const { field, gl } = this;
    const { defines } = m.options;
    const { figures } = this;
    if (figures && defines.includes(FIGURE_NEON)) {
      const crowd = defines.includes(FIGURE_NEON_CROWD);
      // Mesh by mesh: the figures share their materials.
      m.onBindObservable.add((mesh) => {
        const effect = m.getEffect();
        if (effect && crowd) figures.crowd.bind(effect);
        else if (effect) figures.bind(effect, mesh);
      });
    }
    if (defines.includes(NEON)) {
      if (gl && m.options.samplers.includes(NEON_SAMPLER)) m.setTexture(NEON_SAMPLER, this.grid!);
      if (gl && m.options.samplers.includes(NEON_STREET_SAMPLER)) m.setTexture(NEON_STREET_SAMPLER, (this.street ??= this.flat("neon-street", field.street, field.cells)));
      m.setVector4("neonAt", this.at);
      if (defines.includes(KOI_GLOW.define)) this.koi.apply(m);
    }
    if (!defines.includes(NEON_AIR)) return;
    const per = NEON_FIELD.mist;
    if (gl) {
      this.mist ??= this.made("neon-mist", field.mist, NEON_FIELD.size / per, NEON_FIELD.tall / per);
      this.tiles ??= new MistTilesPass(this.scene, this.mist, this.air, this.wet, this.tilesEye, this.pixel);
      m.setTexture(NEON_AIR_SAMPLER, this.mist);
      m.setTexture(MIST_TILES_SAMPLER, this.tiles.texture);
    }
    m.setVector4("neonAir", this.air);
    m.setVector4("neonSteam", this.steam);
    m.setVector4("neonEye", this.tilesEye);
    m.setVector4("neonPixel", this.pixel);
  }

  /** The grid as a texture, for a pass of its own; null without a graphics card. */
  get grid(): RawTexture3D | null {
    const { field } = this;
    return field && this.gl ? (this.texture ??= this.made("neon-field", field.data, field.cells, field.high)) : null;
  }

  /** Where lanterns and curtains hang over the ground (`NeonField.hung`), as a texture; null without a graphics card. */
  get hung(): RawTexture | null {
    const { field } = this;
    return field && this.gl ? (this.hangs ??= this.flat("neon-hung", field.hung, field.cells, Constants.TEXTUREFORMAT_RED)) : null;
  }

  /** A building came or went over a box. */
  touch(b: { readonly minX: number; readonly minZ: number; readonly maxX: number; readonly maxZ: number }): void {
    this.field?.touch(b.minX, b.minZ, b.maxX, b.maxZ);
  }

  /** The colour (the screen's) steam takes at a place from the light round it: by day and where no light is known its own `tint`. */
  steamAt(x: number, y: number, z: number, tint: Rgb): Rgb {
    const l = this.field?.lightAt(x, y, z);
    const share = this.air.z;
    if (!l || share <= 0) return tint;
    const S = NEON_AIR_LOOK.steam;
    const c = (i: 0 | 1 | 2): number => {
      const own = (parseInt(S.own.slice(1 + 2 * i, 3 + 2 * i), 16) / 255) ** FILM.gamma;
      return Math.min(1, ((l[i] / (1 + S.held * l[3])) * S.light + own * S.least) / S.over) ** (1 / FILM.gamma);
    };
    return { r: tint.r + (c(0) - tint.r) * share, g: tint.g + (c(1) - tint.g) * share, b: tint.b + (c(2) - tint.b) * share };
  }

  /** Blocks of the light still to be written: the player does not wait for them. */
  get waiting(): number {
    return this.field?.pending ?? 0;
  }

  /** Follows the eye over a street this high and writes for `slice` ms (Infinity: all of it, and the light is up at once). */
  update(dt: number, eye: { readonly x: number; readonly z: number }, street: number, slice: number, now: () => number): void {
    const { field, at, air } = this;
    if (!field) return;
    const jumped = field.aim(eye.x, eye.z, street);
    if (jumped) at.w = 0;
    const end = now() + slice * (at.w < 1 ? HURRY : 1);
    field.write(Number.isFinite(slice) ? () => now() >= end : () => false);
    Object.assign(at, { x: eye.x, y: field.floor + NEON_FIELD.tall / 2, z: eye.z });
    // From the eye outwards as the blocks are written, the nearest first: nobody waits for the whole window.
    const written = field.written() / NEON_FIELD.fade[1];
    at.w = Math.min(written, Number.isFinite(slice) ? at.w + dt / RISE : 1);
    air.x += (street - air.x) * (jumped || !Number.isFinite(slice) ? 1 : 1 - Math.exp(-dt / SETTLE));
    air.z = this.misty ? this.night : 0;
    this.tiles?.draw(air.z > 0);
    const C = NEON_AIR_LOOK.columns;
    const off = Math.min(...C.at.map(([x, z]) => Math.hypot(x - eye.x, z - eye.z)));
    this.steam.x = (this.steam.x + dt) % 600;
    this.steam.y = air.y < NEON_AIR_LOOK.steps.full ? 0 : Math.max(0, Math.min(1, (C.far[1] - off) / (C.far[1] - C.far[0])));
    // The mist looks no further than its own way: it is up long before the corners of the window are.
    const far = Math.min(NEON_AIR_LOOK.far, field.written(true));
    air.w = Number.isFinite(slice) ? Math.min(far, (jumped ? 0 : air.w) + (NEON_AIR_LOOK.far * dt) / RISE) : far;
  }

  private get gl(): Card | undefined {
    return (this.scene.getEngine() as unknown as { _gl?: Card })._gl;
  }

  private made(name: string, data: Uint8Array, cells: number, high: number): RawTexture3D {
    const t = new RawTexture3D(data, cells, high, cells, Constants.TEXTUREFORMAT_RGBA, this.scene, false, false, Constants.TEXTURE_BILINEAR_SAMPLINGMODE);
    t.name = name;
    t.wrapU = t.wrapV = t.wrapR = Constants.TEXTURE_WRAP_ADDRESSMODE;
    return t;
  }

  private flat(name: string, data: Uint8Array, cells: number, format: number = Constants.TEXTUREFORMAT_RGBA): RawTexture {
    const t = new RawTexture(data, cells, cells, format, this.scene, false, false, Constants.TEXTURE_BILINEAR_SAMPLINGMODE);
    t.name = name;
    t.wrapU = t.wrapV = Constants.TEXTURE_WRAP_ADDRESSMODE;
    return t;
  }

  /** One block of the grid, of its mean and of the street under it to the card: the whole texture again would be 10 MB for each. */
  private upload(cx: number, cz: number): void {
    const { field } = this;
    if (!field) return;
    this.send(this.texture, field.data, field.cells, field.high, field.side, cx, cz);
    const per = NEON_FIELD.mist / field.step;
    this.send(this.mist, field.mist, field.cells / per, field.high / per, field.side / per, cx / per, cz / per);
    this.sendFlat(this.street, field.street, field.cells, field.side, cx, cz);
    this.sendFlat(this.hangs, field.hung, field.cells, field.side, cx, cz, 1);
  }

  private sendFlat(texture: RawTexture | null, data: Uint8Array, cells: number, side: number, cx: number, cz: number, bytes: 1 | 4 = 4): void {
    this.bound(texture?.getInternalTexture(), (gl) => gl.TEXTURE_2D, cells, 0, (gl) => gl.texSubImage2D(gl.TEXTURE_2D, 0, cx, cz, side, side, bytes === 1 ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, data, bytes * (cz * cells + cx)));
  }

  private send(texture: RawTexture3D | null, data: Uint8Array, cells: number, high: number, side: number, cx: number, cz: number): void {
    this.bound(texture?.getInternalTexture(), (gl) => gl.TEXTURE_3D, cells, high, (gl) => gl.texSubImage3D(gl.TEXTURE_3D, 0, cx, 0, cz, side, high, side, gl.RGBA, gl.UNSIGNED_BYTE, data, 4 * (cz * high * cells + cx)));
  }

  /** Writes to a texture on the card out of an array so many cells wide and high, and leaves the card's settings as they were. */
  private bound(held: unknown, target: (gl: Card) => number, cells: number, high: number, write: (gl: Card) => void): void {
    const engine = this.scene.getEngine() as unknown as { _bindTextureDirectly(target: number, t: unknown, update?: boolean, force?: boolean): boolean; _unpackFlipY(flip: boolean): void };
    const { gl } = this;
    if (!held || !gl) return;
    engine._bindTextureDirectly(target(gl), held, true);
    engine._unpackFlipY(false);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, cells);
    gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT, high);
    write(gl);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
    gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT, 0);
    engine._bindTextureDirectly(target(gl), null);
  }
}
