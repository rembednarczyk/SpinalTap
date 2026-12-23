/**
 * The file of the trial's people (`tools/crowd_trial.py`): two bodies in four levels, the atlas, the points of the
 * Rynek. Pure: bytes in, typed arrays over them out.
 */

/** Bytes of a vertex: position 3f, normal 3f, uv 2f, colour 4 bytes (the dye's slot in the alpha), bones 4 u16, weights 4 bytes. */
export const VERTEX_BYTES = 48;
/** Where a vertex keeps its parts (bytes). */
export const AT = { position: 0, normal: 12, uv: 24, color: 32, bones: 36, weights: 44 } as const;

/** Bones a person on L0 and on the others. */
export const NEAR_BONES = 60;
export const FAR_BONES = 24;

type Triple = readonly [number, number, number];

export interface TrialLevel {
  readonly vertices: Uint8Array;
  readonly vertexCount: number;
  readonly indices: Uint16Array;
}

export interface TrialBody {
  readonly name: string;
  /** The humanoid joints of the rest pose (m), in Babylon's axes. */
  readonly joints: Readonly<Record<string, Triple>>;
  readonly levels: readonly TrialLevel[];
}

export type TrialAct = "walk" | "stand" | "talk" | "sit" | "cower";

/** A person's point: `d` m of the walk there and back along `yaw`; the act. */
export interface TrialPlace {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly act: TrialAct;
  readonly d?: number;
}

export interface TrialPlaces {
  /** Where the player stands and looks. */
  readonly spot: { readonly x: number; readonly z: number; readonly yaw: number };
  /** 128 points: the first 5 are the crowd on low (2 in L0, 3 in L1), the first 46 the one on high, all of them the most. */
  readonly people: readonly TrialPlace[];
}

export interface TrialLibrary {
  readonly bodies: readonly TrialBody[];
  readonly places: TrialPlaces;
  readonly atlas: { readonly bytes: Uint8Array; readonly type: string; readonly width: number; readonly height: number };
}

interface Header {
  readonly bones: readonly [number, number];
  readonly bodies: readonly { readonly name: string; readonly joints: TrialBody["joints"]; readonly levels: readonly { readonly vertices: readonly [number, number]; readonly indices: readonly [number, number] }[] }[];
  readonly places: TrialPlaces;
  readonly atlas: { readonly at: number; readonly bytes: number; readonly type: string; readonly width: number; readonly height: number };
}

/** Reads the file; throws on one that is not the trial's or was made for other bones. */
export const readLibrary = (file: ArrayBuffer): TrialLibrary => {
  const view = new DataView(file);
  if (view.getUint32(0) !== 0x544c554d) throw new Error("crowd trial: not a TLUM file");
  const length = view.getUint32(4, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 8, length))) as Header;
  if (head.bones[0] !== NEAR_BONES || head.bones[1] !== FAR_BONES) throw new Error(`crowd trial: a file of ${head.bones.join(" and ")} bones`);
  const from = 8 + length;
  return {
    places: head.places,
    bodies: head.bodies.map((b) => ({
      name: b.name,
      joints: b.joints,
      levels: b.levels.map((l) => ({
        vertices: new Uint8Array(file, from + l.vertices[0], l.vertices[1] * VERTEX_BYTES),
        vertexCount: l.vertices[1],
        indices: new Uint16Array(file, from + l.indices[0], l.indices[1]),
      })),
    })),
    atlas: { ...head.atlas, bytes: new Uint8Array(file, from + head.atlas.at, head.atlas.bytes) },
  };
};
