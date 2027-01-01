import { type AbstractMesh, VertexBuffer } from "../src/babylon";
import { plainWeights } from "../src/npr/cloth-dent";

/** The shares of a mesh's bones as its file has them (a dressed model's clothes carry their room to give way in them too); null for one with no bones. */
export const weightsOf = (mesh: AbstractMesh): Float32Array | null => {
  const weights = mesh.getVerticesData(VertexBuffer.MatricesWeightsKind);
  return weights && plainWeights(weights);
};
