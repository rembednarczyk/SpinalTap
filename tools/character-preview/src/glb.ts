interface GlbJson {
  readonly nodes?: readonly { readonly name?: string; readonly mesh?: number }[];
  readonly meshes?: readonly { readonly primitives: readonly { readonly material?: number }[] }[];
  readonly materials?: readonly { readonly name?: string }[];
}

/** The JSON chunk of a `.glb` or `.vrm` file; null when it is not one. */
export const glbJson = (file: Uint8Array): GlbJson | null => {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  if (file.byteLength < 20 || view.getUint32(0, true) !== 0x46546c67) return null;
  return JSON.parse(new TextDecoder().decode(file.subarray(20, 20 + view.getUint32(12, true)))) as GlbJson;
};

/**
 * The file's material behind each mesh as the loader names it: the node, with `_primitive<n>` when its mesh has
 * several. Two nodes with one material keep the node's name in front.
 */
export const partLabels = (json: GlbJson): Record<string, string> => {
  const parts: [string, string][] = [];
  for (const { name = "", mesh } of json.nodes ?? []) {
    if (mesh === undefined) continue;
    const primitives = json.meshes?.[mesh]?.primitives ?? [];
    primitives.forEach((p, i) => parts.push([primitives.length > 1 ? `${name}_primitive${i}` : name, json.materials?.[p.material ?? -1]?.name ?? name]));
  }
  const times = new Map<string, number>();
  for (const [, label] of parts) times.set(label, (times.get(label) ?? 0) + 1);
  return Object.fromEntries(parts.map(([part, label]) => [part, times.get(label)! > 1 ? `${part}: ${label}` : label]));
};
