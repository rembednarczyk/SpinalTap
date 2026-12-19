/**
 * A scanline's crossings with a ring's edges, kept from row to row and ring to ring by the bare
 * ground's rasters (`landuse-bare`, `kerb-gap-bare`, `frontage-bare`): an array a row, and the city's
 * ground copied four times over for its hairlines, made a heap the whole scan collected again and
 * again (G-1689).
 */

type Pt = { readonly x: number; readonly z: number };

/** Sorts the first `n` values ascending in place: a row crosses a ring a few times, those with no array made. */
export const sortFirst = (xs: Float64Array, n: number): void => {
  if (n > 16) {
    xs.subarray(0, n).sort();
    return;
  }
  for (let k = 1; k < n; k++) {
    const v = xs[k]!;
    let m = k - 1;
    for (; m >= 0 && xs[m]! > v; m--) xs[m + 1] = xs[m]!;
    xs[m + 1] = v;
  }
};

export class Scanline {
  xs = new Float64Array(64);
  n = 0;
  /** The crossings at `z` of the ring moved by (dx, dz) (`xs`, the first `n`), ascending. */
  cross(ring: readonly Pt[], z: number, dx = 0, dz = 0): void {
    if (this.xs.length < ring.length) this.xs = new Float64Array(2 * ring.length);
    const xs = this.xs;
    let n = 0;
    for (let k = 0, m = ring.length - 1; k < ring.length; m = k++) {
      const ax = ring[m]!.x + dx;
      const az = ring[m]!.z + dz;
      const bx = ring[k]!.x + dx;
      const bz = ring[k]!.z + dz;
      if (az > z !== bz > z) xs[n++] = ax + ((z - az) * (bx - ax)) / (bz - az);
    }
    sortFirst(xs, n);
    this.n = n;
  }
}

/** The one scanline of the rasters: they fill a ring at a time, a row at a time. */
export const SCANLINE = new Scanline();
