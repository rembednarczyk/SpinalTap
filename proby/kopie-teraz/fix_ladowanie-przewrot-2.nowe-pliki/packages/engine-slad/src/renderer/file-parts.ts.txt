import { type HungMeshes, type SheetSpec, hungMeshes, readSheets } from "./sheet-file";
import { type TissueSpec, readTissue } from "./tissue-file";
import { type VrmExpressions, type VrmSprings, isVrm, readGlbJson, readVrmExpressions, readVrmSprings } from "./vrm-meta";

/** What a character's file says of itself beside its meshes, read once from the JSON of a binary file. */
export interface FileParts {
  readonly springs: VrmSprings | null;
  readonly sheets: readonly SheetSpec[];
  /** The meshes of those clothes, and the light each has at its outline. */
  readonly hung: HungMeshes;
  readonly tissue: TissueSpec | null;
  readonly expressions: VrmExpressions | null;
  readonly vrm: boolean;
}

export const NO_PARTS: FileParts = { springs: null, sheets: [], hung: new Map(), tissue: null, expressions: null, vrm: false };

export const readFileParts = (bytes: ArrayBuffer): FileParts => {
  const json = readGlbJson(bytes);
  if (!json) return NO_PARTS;
  const sheets = readSheets(json);
  return { springs: readVrmSprings(json), sheets, hung: hungMeshes(json, sheets), tissue: readTissue(json), expressions: readVrmExpressions(json), vrm: isVrm(json) };
};
