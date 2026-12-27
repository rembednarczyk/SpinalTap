import { type BaseTexture, Constants, RawTexture, type Scene, Texture } from "../babylon";
import { fileRetriesOf } from "../file-retry";
import { DETAIL_FILES, DETAIL_SAMPLERS, type DetailTexture } from "./detail-layers";

/** What a material binds: the sampler name and the texture of each detail file. */
export type DetailBinding = readonly (readonly [sampler: string, texture: BaseTexture])[];

const KINDS = Object.keys(DETAIL_FILES) as DetailTexture[];

/**
 * The detail textures of the toon shader (ADR-0092). Until `load` and while the files load, every
 * sampler reads a 1×1 grey of 0.5, the layers' mean: the surfaces look as they did without them.
 * When a file has loaded, `onSwap` hands it to the materials that sample it.
 */
export class DetailTextures {
  private readonly current = new Map<DetailTexture, BaseTexture>();
  private readonly neutral: RawTexture;
  private onSwap: (sampler: string, texture: BaseTexture) => void = () => {};
  private loading: Promise<unknown> = Promise.resolve();

  constructor(private readonly scene: Scene) {
    this.neutral = new RawTexture(new Uint8Array([128, 128, 128, 128]), 1, 1, Constants.TEXTUREFORMAT_RGBA, scene, false, false, Constants.TEXTURE_NEAREST_SAMPLINGMODE);
    for (const k of KINDS) this.current.set(k, this.neutral);
  }

  /** The samplers and textures a material compiled with DETAIL binds now. */
  get binding(): DetailBinding {
    return KINDS.map((k) => [DETAIL_SAMPLERS[k], this.current.get(k) ?? this.neutral] as const);
  }

  /** Every file has loaded or failed; at once without `load`. The start waits for it with the city kit. */
  get ready(): Promise<unknown> {
    return this.loading;
  }

  /** Called with each file once it has loaded, for the materials that sample it. */
  setSwap(swap: (sampler: string, texture: BaseTexture) => void): void {
    this.onSwap = swap;
  }

  /** Loads the files from `base` (a folder URL ending in `/`); repeating, trilinear, mipmapped. */
  load(base: string): void {
    const retries = fileRetriesOf(this.scene.getEngine());
    const files = KINDS.map((k) => {
      const url = new URL(DETAIL_FILES[k], base).href;
      // A file that fails leaves its grey: the surfaces look as they did before the layers, until it
      // comes (G-2130). The start does not wait for the next tries.
      return this.fetch(k, url).catch(() => {
        retries.failed(url);
        void retries.again(url, () => this.fetch(k, url), () => !this.scene.isDisposed);
      });
    });
    this.loading = Promise.all(files);
  }

  /** One try at a file; rejects when it fails (an image does not say why: a missing one is asked for as a lost one). No limit of time: Babylon hands out no image to abort (G-2138). */
  private fetch(k: DetailTexture, url: string): Promise<void> {
    let failed: Texture | undefined;
    return new Promise<void>((done, fail) => {
      const tex = (failed = new Texture(url, this.scene, {
        noMipmap: false,
        invertY: false,
        samplingMode: Texture.TRILINEAR_SAMPLINGMODE,
        onLoad: () => {
          this.current.set(k, tex);
          this.onSwap(DETAIL_SAMPLERS[k], tex);
          done();
        },
        onError: (message) => fail(new Error(message)),
      }));
      tex.wrapU = Texture.WRAP_ADDRESSMODE;
      tex.wrapV = Texture.WRAP_ADDRESSMODE;
      tex.anisotropicFilteringLevel = 4;
    }).catch((err: unknown) => {
      // The failed one goes: the engine would hand it to the next try by its address.
      failed?.dispose();
      throw err;
    });
  }
}
