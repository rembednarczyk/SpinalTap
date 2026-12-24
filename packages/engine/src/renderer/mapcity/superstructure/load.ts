/**
 * What a superstructure of 2077 says of itself while it is drawn (ADR-0143, P3b): its bearing pieces with their own
 * triangles, its storeys, its light. Only a test keeps one; the game draws without it, so it costs nothing there. The
 * checks read the pieces' triangles, not what a type claims of them.
 */

export type Pt = readonly [number, number, number];

export type Tri = readonly [Pt, Pt, Pt];

/** A piece that carries: a footing, a post, a girder, a bracket, a strut, a rod, an arch. */
export interface Bearing {
  readonly kind: string;
  readonly triangles: Tri[];
}

/** A storey or a deck: its rectangle along the front and out to the street, its foot and its top over the roof. */
export interface Layer {
  readonly u0: number;
  readonly u1: number;
  readonly w0: number;
  readonly w1: number;
  readonly v0: number;
  readonly v1: number;
}

/** A lit face: the piece it belongs to, its triangle, its colour at each corner (0..1). */
export interface LitFace {
  readonly part: string;
  readonly tri: Tri;
  readonly colors: readonly (readonly [number, number, number])[];
}

/** A pane of light in the order drawn: the room it lights (`Design.heart` or one of the type's lesser lights), its colour before the shade of the floor and its strength. */
export interface Pane {
  readonly room: string;
  readonly color: string;
  readonly strength: number;
}

export class Ledger {
  readonly bearings: Bearing[] = [];
  readonly layers: Layer[] = [];
  readonly lit: LitFace[] = [];
  readonly panes: Pane[] = [];
  /** Triangles by the piece's name, the glow's in the sign mesh among them. */
  readonly count = new Map<string, number>();
  /** Every corner drawn, with whether it may stand over the building's rise (masts and small tanks). */
  readonly corners: { readonly p: Pt; readonly over: boolean; readonly part: string }[] = [];
  /** Every solid triangle with its piece's name, for what it may not run into. */
  readonly faces: { readonly part: string; readonly tri: Tri }[] = [];

  get triangles(): number {
    let n = 0;
    for (const k of this.count.values()) n += k;
    return n;
  }
}
