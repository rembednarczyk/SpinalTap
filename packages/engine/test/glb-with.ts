/** A binary glTF with something more in its JSON, as the generator writes it, for the parts no file of the game has yet (ADR-0132 E3d, E3f). */
export interface GltfJson {
  scene?: number;
  scenes: { nodes: number[] }[];
  nodes: { name?: string; children?: number[]; translation?: number[] }[];
  extras?: Record<string, unknown>;
}

export const glbWith = (file: Uint8Array, change: (json: GltfJson) => void): Uint8Array<ArrayBuffer> => {
  const bytes = new Uint8Array(file);
  const long = new DataView(bytes.buffer).getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + long))) as GltfJson;
  change(json);
  const text = new TextEncoder().encode(JSON.stringify(json));
  const padded = Math.ceil(text.length / 4) * 4;
  const rest = bytes.subarray(20 + long);
  const out = new Uint8Array(20 + padded + rest.length).fill(0x20);
  out.set(bytes.subarray(0, 20));
  out.set(text, 20);
  out.set(rest, 20 + padded);
  const head = new DataView(out.buffer);
  head.setUint32(8, out.length, true);
  head.setUint32(12, padded, true);
  return out;
};
