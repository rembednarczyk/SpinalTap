import type { AbstractMesh, TransformNode } from "../babylon";

/**
 * Screen-door fade of single meshes (G-275): the player's figure close in front of the TPP
 * camera is drawn as a halftone of dots instead of solid. Pixels are discarded, nothing is
 * blended, so the draw calls and their order stay as they are. The toon materials read it per mesh.
 */
const amounts = new WeakMap<AbstractMesh, number>();

/** Share of each dot cell left out, 0 (solid) .. 1 (gone). */
export const setDither = (mesh: AbstractMesh, amount: number): void => {
  if (amount > 0) amounts.set(mesh, Math.min(1, amount));
  else amounts.delete(mesh);
};

export const ditherOf = (mesh: AbstractMesh): number => amounts.get(mesh) ?? 0;

/** Meshes whose outline the fade turned off, to turn it back on. */
const outlined = new WeakSet<AbstractMesh>();

const fadeMesh = (m: AbstractMesh, amount: number): void => {
  setDither(m, amount);
  // The outline's dark hull behind the figure would show through the holes.
  if (amount > 0 && m.renderOutline) {
    outlined.add(m);
    m.renderOutline = false;
  } else if (amount <= 0 && outlined.has(m)) {
    outlined.delete(m);
    m.renderOutline = true;
  }
};

/** The figures faded now, by root: what is put on one of them later fades with it. */
const faded = new WeakMap<TransformNode, number>();

/** Fades every mesh under `root` (a figure, its model and its weapons); 0 makes it solid again. */
export const fadeFigure = (root: TransformNode, amount: number): void => {
  if (amount > 0) faded.set(root, amount);
  else faded.delete(root);
  for (const m of root.getChildMeshes(false)) fadeMesh(m, amount);
};

/** Meshes just put on a figure take its fade of now: `fadeFigure` comes again only once the fade changes (G-2031). */
export const fadeWithFigure = (meshes: readonly AbstractMesh[]): void => {
  for (const m of meshes) {
    let n: TransformNode | null = m;
    while (n && !faded.has(n)) n = n.parent as TransformNode | null;
    if (n) fadeMesh(m, faded.get(n)!);
  }
};
