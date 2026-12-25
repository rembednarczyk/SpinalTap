import { type AbstractMesh, type TransformNode, Vector3 } from "../babylon";

/**
 * How far (m) any part of a figure may reach from its root along the light's axes: lying, falling, knocked down, hanging
 * over a shoulder, with the longest weapon (`test/shadow-figure-reach.test.ts` measures it).
 */
export const FIGURE_REACH = 3;

/** The figures by their root; the function says the body is loose now (a ragdoll): not held to `FIGURE_REACH`, always drawn. */
const figures = new WeakMap<TransformNode, () => boolean>();

/** What hangs under `root` casts as one figure: left out of the shadow's maps while the figure is out of their square. */
export const castAsFigure = (root: TransformNode, loose: () => boolean = () => false): void => {
  figures.set(root, loose);
};

/**
 * The figure `mesh` is on now, asked of its parents each time: a pooled model dressed on another character changes it by
 * itself, and a weapon fallen from a hand has none.
 */
const figureOf = (mesh: AbstractMesh): TransformNode | null => {
  let n: TransformNode | null = mesh;
  while (n && !figures.has(n)) n = n.parent as TransformNode | null;
  return n;
};

/**
 * The square of the ground's light the moon shadow's maps cover, in the light camera's own axes (ADR-0079 E3b, stage 2).
 * Not a circle round the focus: on the ground the square reaches 34 m along an axis and 44 m to a corner.
 */
export class ShadowSquare {
  private x = 0;
  private y = 0;
  private half = 0;
  /** This frame's answers, a figure asked once for its dozen meshes. */
  private readonly asked = new Map<TransformNode, boolean>();

  /** `right` and `up`: the light camera's axes in the world. */
  constructor(
    private readonly right: Vector3,
    private readonly up: Vector3,
  ) {}

  /** Centre along the axes and half the side (m). */
  set(x: number, y: number, half: number): void {
    this.x = x;
    this.y = y;
    this.half = half;
  }

  /**
   * The meshes of `list` to draw, put in `out`: all but those of figures wholly out of the square. A mesh of no figure
   * (the city, a metro car, a weapon on the ground) always stays, wherever its middle is.
   */
  within(list: readonly AbstractMesh[] | null, out: AbstractMesh[]): AbstractMesh[] {
    this.asked.clear();
    out.length = 0;
    for (const mesh of list ?? []) {
      const figure = figureOf(mesh);
      if (!figure || this.holds(figure)) out.push(mesh);
    }
    return out;
  }

  private holds(figure: TransformNode): boolean {
    let held = this.asked.get(figure);
    if (held === undefined) {
      const at = figure.getAbsolutePosition();
      const reach = this.half + FIGURE_REACH;
      held = figures.get(figure)!() || (Math.abs(Vector3.Dot(at, this.right) - this.x) <= reach && Math.abs(Vector3.Dot(at, this.up) - this.y) <= reach);
      this.asked.set(figure, held);
    }
    return held;
  }
}
