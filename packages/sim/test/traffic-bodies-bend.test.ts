import { describe, expect, it } from "vitest";
import { drive } from "./traffic-drive";

/**
 * Bodies of a street's two lanes coming round a sharp bend at right angles (G-1578). Karłowicza
 * turns by 86 degrees at (-298; -195), its lanes 3.5 m apart, and the two halves of its loop (f+b)
 * reach the corner heading across each other: read as crossing traffic, their ways keep apart and
 * neither gave way; the bodies were read only once one had turned oncoming, too late to stop, and the
 * front of one swinging round the corner met the other. Measured over seeds 1-24 with the player at
 * the bend before the fix: seeds 12 and 15 met there (from Kołłątaja's bend, `traffic-bodies-shifted`,
 * 12, 15, 28, 31, 32 and 38).
 */

describe("bodies of a street's two lanes at a sharp bend, at right angles (G-1578)", () => {
  // The seeds that met there, and a few that never did.
  it.each([12, 15, 1, 3])("by Karłowicza's bend, seed %i: no two vehicles meet", (seed) => {
    expect(drive(seed, -298, -195).collisions).toBe(0);
  });
});
