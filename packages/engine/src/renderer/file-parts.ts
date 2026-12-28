import { type SheetSpec, readSheets } from "./sheet-file";
import { type TissueSpec, readTissue } from "./tissue-file";
import { type VrmExpressions, type VrmSprings, isVrm, readGlbJson, readVrmExpressions, readVrmSprings } from "./vrm-meta";

/** What a character's file says of itself beside its meshes, read once from the JSON of a binary file. */
export interface FileParts {
  readonly springs: VrmSprings | null;
  readonly sheets: readonly SheetSpec[];
  readonly tissue: TissueSpec | null;
  readonly expressions: VrmExpressions | null;
  readonly vrm: boolean;
}

export const NO_PARTS: FileParts = { springs: null, sheets: [], tissue: null, expressions: null, vrm: false };

export const readFileParts = (bytes: ArrayBuffer): FileParts => {
  const json = readGlbJson(bytes);
  return json ? { springs: readVrmSprings(json), sheets: readSheets(json), tissue: readTissue(json), expressions: readVrmExpressions(json), vrm: isVrm(json) } : NO_PARTS;
};
