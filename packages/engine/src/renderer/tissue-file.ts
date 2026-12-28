type Point = readonly [number, number, number];

/** Where on the body a garment holds what is under it: the game's slots (`GarmentSlot`) that have soft tissue. */
export type TissuePlace = "tors" | "nogi";

/** One bone of soft tissue (`tools/blender/characters/tkanki.py`): a mass on a spring at the bone's tip. */
export interface TissueBone {
  readonly bone: string;
  /** From the bone to the layer's outermost point, in the bone's own frame (m). */
  readonly tip: Point;
  readonly at: TissuePlace;
  /** Of the layer (kg), of its spring (N/m), and its damping (Ns/m), without clothes. */
  readonly mass: number;
  readonly stiffness: number;
  readonly damping: number;
  /** The farthest the tip goes from its place (m), without clothes. */
  readonly limit: number;
}

/** The soft tissue of a grown figure of the generator's (ADR-0132 E3d); the game's own files have none. */
export interface TissueSpec {
  /** 0..1: how much of the movement the file's clothes take away at each place. */
  readonly support: Readonly<Record<TissuePlace, number>>;
  readonly bones: readonly TissueBone[];
}

type Json = Record<string, unknown>;
const isShare = (v: unknown): v is number => typeof v === "number" && v >= 0 && v < 1;
const isBone = (v: unknown): v is TissueBone => {
  const b = v as TissueBone;
  return !!b && typeof b.bone === "string" && Array.isArray(b.tip) && b.tip.length === 3 && b.tip.every(Number.isFinite) && Math.hypot(...b.tip) > 0.01 && (b.at === "tors" || b.at === "nogi") && [b.mass, b.stiffness, b.damping, b.limit].every((x) => Number.isFinite(x) && x > 0);
};

/** The soft tissue of a file, from its glTF JSON; null without one, or when any of it is not whole. */
export const readTissue = (gltf: Json): TissueSpec | null => {
  const t = (gltf.extras as Json | undefined)?.tissue as TissueSpec | undefined;
  return t && Array.isArray(t.bones) && t.bones.length > 0 && t.bones.every(isBone) && isShare(t.support?.tors) && isShare(t.support?.nogi) ? t : null;
};
