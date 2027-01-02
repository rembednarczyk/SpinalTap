p="packages/engine/src/npr/outline.ts"
s=open(p).read()
s=s.replace('''import { Color3, Material, Vector3, type AbstractMesh, type Mesh, type Scene } from "../babylon";''','''import { Color3, Material, Vector3, type AbstractMesh, type Mesh, type Node, type Scene } from "../babylon";''')
s=s.replace('''type Drawn = {''','''/**
 * The sheet's lines go out with the distance (ADR-0142 C4): each is two draws, and a line under a third of a pixel only makes the figure a shade darker.
 * In pixels of the line round the body: whole from `whole`, gone at `gone` and under. In a picture of 720 lines that is from some 8 to 13 m, farther with the sights up.
 */
const LINE_PX = { whole: 0.36, gone: 0.22 } as const;

type Drawn = {''',1)
s=s.replace('''/**
 * Babylon draws the hull with''','''/** How much of the sheet's lines is left on a figure `d` metres from the eye, 0..1; `lens`: the projection's scale up the picture, `lines`: the picture's height in pixels. */
export const lineShare = (d: number, lens: number, lines: number): number => {
  const t = Math.min(1, Math.max(0, ((SHEET_OUTLINE_WIDTH * lens * lines) / (2 * d) - LINE_PX.gone) / (LINE_PX.whole - LINE_PX.gone)));
  return t * t * (3 - 2 * t);
};

/** A coat with loose flaps has its line from afar too, in either shading. What is put on the figure in code (a plate on the coat) has no source and keeps its own as well. */
const fades = (mesh: AbstractMesh): boolean => {
  const source = (mesh.metadata as Drawn)?.toonSource;
  return !!source && source.preset !== "importedCoat";
};

/** The figure a mesh is of, with what it wears and holds: measured from its root, every line on it goes out at once. */
const figureOf = (mesh: AbstractMesh): Vector3 => {
  let n: Node = mesh;
  while (n.parent) n = n.parent;
  return (n as Mesh).absolutePosition ?? mesh.absolutePosition;
};

/**
 * Babylon draws the hull with''',1)
open(p,"w").write(s)
