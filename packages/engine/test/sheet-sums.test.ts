import { afterEach, beforeAll, expect, it } from "vitest";
import { ToonMaterials } from "../src/npr/toon-material";
import { ModelLibrary, toonSourceOf } from "../src/renderer/model-library";
import { disposeModelScenes, modelScene, serveModels } from "./game-models";

/**
 * What the sheet shading works out of a file as it is read (ADR-0142 C4), as a sum: the shade's maps and the normals of the head. The pictures were approved with these; a change of
 * the sums is a change of every face's look, to be seen before it is written here. The neck of a head in the body's skin (`seki.vrm`), fringes, lips and glasses (the others).
 */

beforeAll(serveModels);
afterEach(disposeModelScenes);

/** FNV-1a over whole numbers. */
const sum = (values: Iterable<number>): string => {
  let h = 0x811c9dc5;
  for (const v of values) h = Math.imul(h ^ (v & 0xffff), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, "0");
};

/** The sums of one file: its maps, then the normals of each of its meshes, to a ten-thousandth. */
const sumsOf = async (url: string): Promise<string> => {
  const scene = modelScene(), model = await new ModelLibrary(scene, new ToonMaterials(scene, undefined, null, undefined, true, true)).instantiate({ url }, "m");
  const meshes = model.meshes.filter((m) => m.getTotalVertices() > 0);
  const maps = [...new Set(meshes.map((m) => toonSourceOf(m)?.source.shade).filter((t) => !!t))].map((t) => (t!.getInternalTexture() as unknown as { _bufferView: Uint8Array })._bufferView);
  const normals = [...new Set(meshes.map((m) => m.getVerticesData("normal")!))].map((n) => Array.from(n, (v) => Math.round(v * 1e4)));
  return `${maps.map(sum).join(" ")} | ${normals.map(sum).join(" ")}`;
};

it("has the maps and the normals of the game's files as they were approved", async () => {
  const sums: Record<string, string> = {};
  for (const url of ["seki.vrm", "kaito.vrm", "ripperdoc.vrm"]) sums[url] = await sumsOf(url);
  expect(sums).toMatchInlineSnapshot(`
    {
      "kaito.vrm": "2484fcbd 72cd7b79 | 80a546c2 17717335 80a546c2 80a546c2 80a546c2 17717335 80a546c2 80a546c2 3c9a0f4e 3c9a0f4e 3c9a0f4e 3c9a0f4e 3c9a0f4e 0ed5aca0 3a80548f",
      "ripperdoc.vrm": "a4bddda1 | 91fe2c74 c6ce9809 29936d53 1b580494 c132847d 56e34e47 f1963805 ea686ccb",
      "seki.vrm": " | d16786c6 79ced2d8 620c0581 12ade316 0106107f 38f60b74 6816c20a f711bcf7",
    }
  `);
});
