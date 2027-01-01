/**
 * The materials of the character files whose textures have holes (ADR-0132 E0). VRoid exports every
 * cloth, hair and skin as glTF MASK, but only 15 of the 49 such materials have a texel under the
 * edge, and the back of the hair (BLEND there, cut by the engine); the rest are opaque throughout.
 * Testing those costs the texture's read in the shadow and the line art's buffer and the early
 * depth test in all three passes, and changes no pixel. `model-holes.test.ts` holds the list
 * against the files' own texels.
 */
const HOLED: Readonly<Record<string, RegExp>> = {
  "base-female.vrm": /EyeIris|HairBack/,
  "civilian.vrm": /EyeIris|HairBack|_Body_/,
  "ganger.vrm": /EyeIris|HairBack|_Bottoms_/,
  "kaito.vrm": /EyeIris|HairBack|_Body_|_Bottoms_/,
  "kurosawa.vrm": /EyeIris|HairBack|_Bottoms_/,
  "mori.vrm": /EyeIris|HairBack|_Onepice_|_Shoes_/,
  "seki.vrm": /EyeIris|HairBack|_Body_|Eye_Mech/,
};

/** Whether a file's cut-out material may have holes; a file not measured always may. */
export const mayHaveHoles = (url: string, material: string): boolean => {
  // A file may come as megabytes of `data:`: no pattern over the whole of it.
  const file = url.startsWith("data:") ? "" : url.slice(url.lastIndexOf("/") + 1).split(/[?#]/)[0]!;
  return Object.hasOwn(HOLED, file) ? HOLED[file]!.test(material) : true;
};
