import { Constants, RawTexture, type Scene } from "../babylon";
import { FileGone, fetchFile, fileRetriesOf, readable } from "../file-retry";

/**
 * The patterns of the painted and the worn walls (ADR-0143 P1d, P3a-3) as files: `paintBytes` and `wearPattern` made them
 * from their noises at every start of the game, about a second of its main thread (G-2282). The files are the bytes of the
 * texture as they are, no pictures: the alpha is a pattern as well, and a browser may change the colours under it as it reads one.
 * `WALL_FILES=write pnpm exec vitest run packages/engine/test/wall-files.test.ts` writes them.
 */
export interface WallFile {
  readonly file: string;
  /** Texels to a side. */
  readonly size: number;
  /** What stands in every texel until the file is there: the mean of each pattern, no crack and no net. */
  readonly rest: readonly [number, number, number, number];
}
export const WALL_FILES = {
  /** 4 cm of a wall to a texel in the patches, 1.2 cm in the broad strokes; 0.35 MB on the graphics card with its mipmaps. */
  paint: { file: "wall-paint.bin", size: 256, rest: [139, 135, 157, 120] },
  /** 1.4 MB with its mipmaps, and a phone's 0.35 MB. */
  wear: { file: "wall-wear.bin", size: 512, rest: [166, 139, 0, 0] },
  wearLow: { file: "wall-wear-low.bin", size: 256, rest: [166, 139, 0, 0] },
} as const satisfies Readonly<Record<string, WallFile>>;

/** The texture of a pattern, tiled, made once for a scene's materials; its file is read from `folder`, and the start of the game waits for it. */
export const wallTexture = (scene: Scene, folder: string | null, { file, size, rest }: WallFile): RawTexture => {
  const blank = new Uint8Array(4 * size * size);
  for (let i = 0; i < blank.length; i++) blank[i] = rest[i % 4]!;
  const t = new RawTexture(blank, size, size, Constants.TEXTUREFORMAT_RGBA, scene, true, false, Constants.TEXTURE_TRILINEAR_SAMPLINGMODE);
  t.name = file;
  t.wrapU = Constants.TEXTURE_WRAP_ADDRESSMODE;
  t.wrapV = Constants.TEXTURE_WRAP_ADDRESSMODE;
  t.anisotropicFilteringLevel = 4;
  if (folder) void fill(scene, t, new URL(file, folder).href, blank.length);
  return t;
};

const fill = async (scene: Scene, t: RawTexture, url: string, length: number): Promise<void> => {
  const retries = fileRetriesOf(scene.getEngine());
  // A scene that is let go of lets go of its textures too.
  const live = (): boolean => t.getInternalTexture() !== null;
  const load = async (): Promise<void> => {
    const got = await fetchFile(url);
    const bytes = readable(() => {
      if (got.byteLength !== length) throw new Error(`${url}: ${got.byteLength} bytes, not ${length}`);
      return new Uint8Array(got);
    });
    if (live()) t.update(bytes);
  };
  const token = {};
  scene.addPendingData(token);
  try {
    await load();
  } catch (err: unknown) {
    console.warn(`[walls] ${url} failed to load, the walls keep their plain colours`, err);
    if (err instanceof FileGone) return;
    // The start does not wait for the next tries.
    retries.failed(url);
    void retries.again(url, load, live);
  } finally {
    scene.removePendingData(token);
  }
};
