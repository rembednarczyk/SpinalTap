/** Strips the instance prefix, exporter prefixes and separators: "e3-J_Bip_L_UpperLeg" -> "lupperleg". */
export const normaliseBoneName = (name: string, prefix = ""): string =>
  (name.startsWith(prefix) ? name.slice(prefix.length) : name)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .replace(/^(jbip|mixamorig\d*|def|bip0?1|armature)/, "");

/** The head's normalised names in VRoid/VRM, Mixamo and Blender (Rigify-like) exports. */
export const HEAD: readonly string[] = ["head", "chead"];

/** Whether a bone is the head, by its name in the file. */
export const isHeadBone = (name: string): boolean => HEAD.includes(normaliseBoneName(name));
