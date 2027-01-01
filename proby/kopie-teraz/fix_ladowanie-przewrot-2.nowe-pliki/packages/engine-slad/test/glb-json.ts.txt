interface GlbJson {
  readonly nodes: { name: string; translation?: number[]; scale?: number[] }[];
}

/** A copy of a `.glb` or `.vrm` file with its JSON chunk edited; the binary chunk stays as it is. */
export const rewriteGlbJson = (file: Uint8Array, edit: (json: GlbJson) => void): Uint8Array => {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  const length = view.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(file.subarray(20, 20 + length))) as GlbJson;
  edit(json);
  const text = new TextEncoder().encode(JSON.stringify(json));
  const padded = Math.ceil(text.length / 4) * 4;
  const rest = file.subarray(20 + length);
  const out = new Uint8Array(20 + padded + rest.length).fill(0x20, 20, 20 + padded);
  out.set(file.subarray(0, 12));
  out.set(text, 20);
  out.set(rest, 20 + padded);
  const head = new DataView(out.buffer);
  head.setUint32(8, out.length, true);
  head.setUint32(12, padded, true);
  head.setUint32(16, 0x4e4f534a, true);
  return out;
};
