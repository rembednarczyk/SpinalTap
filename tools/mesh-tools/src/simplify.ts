/**
 * The bakes' quadric simplifier (Garland and Heckbert 1997, as meshoptimizer implements it): an
 * indexed mesh in on stdin, its simplified index buffer out on stdout, both JSON. The vertices
 * carry the swatch of their faces, so the bake welds them by position and swatch: a seam between
 * two swatches is an attribute seam meshoptimizer collapses along without tearing.
 *
 *   in:  { "positions": [x, y, z, ...], "indices": [...], "target": triangles, "error": relative,
 *          "attributes"?: [a0, a1, ..., per vertex], "stride"?: floats per vertex, "weights"?: [...],
 *          "lock"?: [0 | 1 per vertex], "flags"?: ["LockBorder", ...], "sloppy"?: true }
 *   out: { "indices": [...], "error": relative error reached }
 *
 * With `attributes` (a close-up on its own skin, 4.12: normals and UVs) the error counts them too
 * (`simplifyWithAttributes`, Hoppe's attribute-aware quadrics), so a collapse that would smear the
 * skin's UVs across a seam costs what it moves; `lock` keeps vertices where they are. With `sloppy`,
 * vertex clustering (`simplifySloppy`) for a part whose holes hold edge collapse back (a grille's
 * slots: each slot's rim is a border the quadrics may not move off); its vertices keep their own
 * attributes.
 *
 * Used by `tools/city_qem.py`; the decision of the user of 20.11 to use meshoptimizer for the bakes.
 */
import { MeshoptSimplifier, type SimplifierFlags } from "meshoptimizer";

interface Job {
  readonly positions: number[];
  readonly indices: number[];
  readonly target: number;
  readonly error: number;
  readonly attributes?: number[];
  readonly stride?: number;
  readonly weights?: number[];
  readonly lock?: number[];
  readonly flags?: SimplifierFlags[];
  readonly sloppy?: boolean;
}

const read = async (): Promise<string> => {
  const chunks: Buffer[] = [];
  for await (const c of process.stdin) chunks.push(c as Buffer);
  return Buffer.concat(chunks).toString("utf8");
};

const job = JSON.parse(await read()) as Job;
await MeshoptSimplifier.ready;
const positions = new Float32Array(job.positions);
const indices = new Uint32Array(job.indices);
const target = Math.min(indices.length, job.target * 3);
const lock = job.lock ? Uint8Array.from(job.lock) : null;
const [out, error] = job.sloppy
  ? MeshoptSimplifier.simplifySloppy(indices, positions, 3, lock, target, job.error)
  : job.attributes && job.stride && job.weights
    ? MeshoptSimplifier.simplifyWithAttributes(
        indices,
        positions,
        3,
        new Float32Array(job.attributes),
        job.stride,
        job.weights,
        lock,
        target,
        job.error,
        job.flags ?? [],
      )
    : job.flags
      ? MeshoptSimplifier.simplify(indices, positions, 3, target, job.error, job.flags)
      : MeshoptSimplifier.simplify(indices, positions, 3, target, job.error);
process.stdout.write(JSON.stringify({ indices: Array.from(out), error }));
