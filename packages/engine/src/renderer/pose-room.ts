import { type AbstractMesh, Vector3 } from "../babylon";

/**
 * How far past its box at rest a mesh gets in anything a figure does, across, up and ahead or behind (m in the file's own
 * size, G-2131): of the body, whose legs a sprint, a kick and the way out of a car swing 0.9 m off its trunk and whom a
 * car throws about its hips (0.40, 0.32 and 1.04 m), and of what hangs on the head alone, the hair on its springs most of
 * all (0.21, 0.13 and 0.30 m). The figure built of parts, which stands in while its file is on the way, falls and flies
 * within its box (1.58, 1.46 and 1.68 m). The same on either side, so the see-through ones are sorted as they were.
 */
const ROOM = { body: new Vector3(0.45, 0.4, 1.15), head: new Vector3(0.25, 0.2, 0.35), parts: new Vector3(1.75, 1.6, 1.85) } as const;

/** Widens the box of a skinned mesh, as it is at rest, by what its figure's poses take. Once, as it is made: nothing measures it again. */
export const roomToMove = (mesh: AbstractMesh, of: keyof typeof ROOM = "body"): void => {
  const { minimum, maximum } = mesh.getBoundingInfo();
  mesh.buildBoundingInfo(minimum.subtract(ROOM[of]), maximum.add(ROOM[of]), mesh.worldMatrixFromCache);
};
