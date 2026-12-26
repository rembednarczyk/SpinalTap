import { Constants, RawTexture3D, type Scene, type ShaderMaterial } from "../babylon";
import { NEON_FIELD, NeonField, type NeonSolid } from "./neon-field";
import { NEON_SAMPLER } from "./neon-look";

/** What of the graphics card writes a block of a 3D texture, which Babylon only takes whole (the tools' types know no WebGL). */
interface Card {
  readonly TEXTURE_3D: number;
  readonly RGBA: number;
  readonly UNSIGNED_BYTE: number;
  readonly UNPACK_ALIGNMENT: number;
  readonly UNPACK_ROW_LENGTH: number;
  readonly UNPACK_IMAGE_HEIGHT: number;
  pixelStorei(name: number, value: number): void;
  texSubImage3D(target: number, level: number, x: number, y: number, z: number, width: number, height: number, depth: number, format: number, type: number, data: Uint8Array, offset: number): void;
}

/** Seconds the light takes to come up where the eye has jumped to. */
const RISE = 0.4;

/**
 * The light of the neons for the facades (ADR-0143 P1d-2, `neon-look.ts`): the grid of light in the air as a texture on the
 * graphics card, written block by block, and the uniform that says where it lies. Kept apart from `ToonMaterials`
 * (ADR-0031), as the dusk's share is.
 */
export class ToonNeon {
  readonly field: NeonField | null;
  private readonly at = { x: 0, y: 0, z: 0, w: 0 };
  private texture: RawTexture3D | null = null;
  /** The buildings of the map city, once there is one. */
  solids: (minX: number, minZ: number, maxX: number, maxZ: number) => readonly NeonSolid[] = () => [];

  constructor(
    private readonly scene: Scene,
    on: boolean,
    lite: boolean,
  ) {
    this.field = on ? new NeonField(lite, (...box) => this.solids(...box), (x, z) => this.upload(x, z)) : null;
  }

  apply(m: ShaderMaterial): void {
    if (!this.field) return;
    // Without a graphics card (tests) there is no texture to write.
    if (this.gl) m.setTexture(NEON_SAMPLER, (this.texture ??= this.made(this.field)));
    m.setVector4("neonAt", this.at);
  }

  /** A building came or went over a box. */
  touch(b: { readonly minX: number; readonly minZ: number; readonly maxX: number; readonly maxZ: number }): void {
    this.field?.touch(b.minX, b.minZ, b.maxX, b.maxZ);
  }

  /** Blocks of the light still to be written: the player does not wait for them. */
  get waiting(): number {
    return this.field?.pending ?? 0;
  }

  /** Follows the eye over a street this high and writes for `slice` ms (Infinity: all of it, and the light is up at once). */
  update(dt: number, eye: { readonly x: number; readonly z: number }, street: number, slice: number, now: () => number): void {
    const { field, at } = this;
    if (!field) return;
    if (field.aim(eye.x, eye.z, street)) at.w = 0;
    const end = now() + slice;
    field.write(Number.isFinite(slice) ? () => now() >= end : () => false);
    Object.assign(at, { x: eye.x, y: field.floor + NEON_FIELD.tall / 2, z: eye.z });
    if (field.pending === 0) at.w = Number.isFinite(slice) ? Math.min(1, at.w + dt / RISE) : 1;
  }

  private get gl(): Card | undefined {
    return (this.scene.getEngine() as unknown as { _gl?: Card })._gl;
  }

  private made(field: NeonField): RawTexture3D {
    const t = new RawTexture3D(field.data, field.cells, field.high, field.cells, Constants.TEXTUREFORMAT_RGBA, this.scene, false, false, Constants.TEXTURE_BILINEAR_SAMPLINGMODE);
    t.name = "neon-field";
    t.wrapU = t.wrapV = t.wrapR = Constants.TEXTURE_WRAP_ADDRESSMODE;
    return t;
  }

  /** One block of the grid to the card: the whole texture again would be 10 MB for each. */
  private upload(cx: number, cz: number): void {
    const { field, texture } = this;
    const held = texture?.getInternalTexture();
    const engine = this.scene.getEngine() as unknown as { _bindTextureDirectly(target: number, t: unknown, update?: boolean, force?: boolean): boolean; _unpackFlipY(flip: boolean): void };
    const { gl } = this;
    if (!field || !held || !gl) return;
    engine._bindTextureDirectly(gl.TEXTURE_3D, held, true);
    engine._unpackFlipY(false);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, field.cells);
    gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT, field.high);
    const { side, high, cells, data } = field;
    gl.texSubImage3D(gl.TEXTURE_3D, 0, cx, 0, cz, side, high, side, gl.RGBA, gl.UNSIGNED_BYTE, data, 4 * (cz * high * cells + cx));
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
    gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT, 0);
    engine._bindTextureDirectly(gl.TEXTURE_3D, null);
  }
}
