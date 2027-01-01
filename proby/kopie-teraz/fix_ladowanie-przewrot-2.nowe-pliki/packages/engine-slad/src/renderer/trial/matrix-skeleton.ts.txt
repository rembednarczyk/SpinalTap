import { type AbstractMesh, RawTexture, type Scene, Skeleton } from "../../babylon";

/** Matrices in a row of the texture: 256 of 4 texels, so 1024 wide, under every WebGL2 device's limit. */
export const MATRICES_PER_ROW = 256;

/** The texture's size for `count` matrices and the identity after them, as Babylon keeps one after a skeleton's bones. */
export const matrixTextureSize = (count: number): { readonly width: number; readonly height: number } => ({ width: MATRICES_PER_ROW * 4, height: Math.ceil((count + 1) / MATRICES_PER_ROW) });

/**
 * A skeleton of many people (the crowd trial T0): one array of matrices and one texture for a whole mesh, without a
 * `Bone` object each (three thousand of them a frame is what Babylon's own would walk). A vertex names the matrix of its
 * person: number of the person × bones a person + bone. The colour, the outline, the shadow and the line art's geometry
 * buffer all take the bones from here (`getTransformMatrixTexture`, `_textureWidth`), so they draw the same pose.
 *
 * Babylon's `prepare`, `getTransformMatrices` and `getTransformMatrixTexture` are replaced. `_computeTextureSize` is
 * private to Babylon and is not called here: `crowd-trial.test.ts` fails when a new version stops working this way.
 */
export class MatrixSkeleton extends Skeleton {
  /** Every matrix, 16 numbers each, as the shader reads them (the axes' images, then the place). */
  readonly matrices: Float32Array;
  private texture: RawTexture | null = null;
  /** The control of the trial's pictures: the geometry buffer's pose stopped while the rest moves (`stopPose`). */
  private stopped: RawTexture | null = null;
  private inStoppedPass = false;

  constructor(
    name: string,
    readonly count: number,
    private readonly scene: Scene,
  ) {
    super(name, name, scene);
    const { width, height } = matrixTextureSize(count);
    this._textureWidth = width;
    this._textureHeight = height;
    this.matrices = new Float32Array(width * height * 4);
    for (let i = 0; i <= count; i++) for (const k of [0, 5, 10, 15]) this.matrices[i * 16 + k] = 1;
  }

  /** The matrices written this frame to the card, once, before anything draws. */
  upload(): void {
    if (!this.isUsingTextureForMatrices) return;
    if (this.texture) this.texture.update(this.matrices);
    else this.texture = this.newTexture();
  }

  /** Bytes of the matrices' texture. */
  get bytes(): number {
    return this.matrices.byteLength;
  }

  /** Nothing to compute: the matrices are written by the crowd before the frame. */
  override prepare(): void {
    if (!this.texture) this.upload();
  }

  override getTransformMatrices(): Float32Array {
    return this.matrices;
  }

  // Babylon calls it with the mesh: every mesh of this skeleton takes the same texture.
  override getTransformMatrixTexture(_mesh: AbstractMesh): RawTexture | null {
    return this.inStoppedPass && this.stopped ? this.stopped : this.texture;
  }

  /**
   * The trial's control picture: from now on the passes between `enter` and `leave` draw the pose of this moment, so a
   * line art read from them parts from the figure. Null puts it back.
   */
  stopPose(pass: { readonly enter: (run: () => void) => void; readonly leave: (run: () => void) => void } | null): void {
    this.stopped?.dispose();
    this.stopped = pass ? this.newTexture() : null;
    pass?.enter(() => (this.inStoppedPass = true));
    pass?.leave(() => (this.inStoppedPass = false));
  }

  override dispose(): void {
    this.texture?.dispose();
    this.stopped?.dispose();
    super.dispose();
  }

  private newTexture(): RawTexture {
    return RawTexture.CreateRGBATexture(this.matrices, this._textureWidth, this._textureHeight, this.scene, false, false, 1, 1);
  }
}
