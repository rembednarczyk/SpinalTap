import type { SuperColors, SuperType } from "../colors";
import type { SuperFrame } from "../frame";
import type { AdWall } from "../parts";

/** What every type of superstructure is asked for (ADR-0143, P3b). */

/** The part of a type's measures all types share: how high it goes (the building's `rise`, a storey every 3 m), its windows' step along the front and how deep it may go. */
export interface SuperSize {
  readonly rise: number;
  readonly bay: number;
  readonly depth: number;
}

/** A flat top for the roof's gear: its rectangle and its height over the roof. `big`: where the ground station's dish stands, when the type keeps a place for it alone. */
export interface RoofPad {
  readonly u0: number;
  readonly u1: number;
  readonly w0: number;
  readonly w1: number;
  readonly v: number;
  readonly big?: { readonly u: number; readonly w: number };
}

/** What others hang or stand on a superstructure. */
export interface Envelope {
  readonly adWall: AdWall | null;
  readonly roofPad: RoofPad | null;
}

export interface SuperKind<O extends SuperSize = SuperSize> {
  readonly type: SuperType;
  /** The one lit place of the house, or null: a quiet one. */
  heart(o: O): string | null;
  /** The lesser lights it is allowed: rooms by name. */
  readonly lesser: readonly string[];
  draw(fr: SuperFrame, m: SuperColors, o: O): void;
  envelope(length: number, m: SuperColors, o: O): Envelope;
}

export const storeysOf = (o: SuperSize): number => Math.round(o.rise / 3);
