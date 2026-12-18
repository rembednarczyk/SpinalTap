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

  // Not to a body the crossing holds for it: at Mełgiewska and Aleja Andersa two cars turning in gave way to
  // the body of one on route 93 that the crossing rule held for them, and it for them, for a minute and
  // more. Measured with the player 25 m south: seed 1 stood 217 vehicle-seconds (88.6 before G-1578's rule),
  // seed 5 170 (47.9); read only where the ways keep apart, seed 5 stood 404.
  it.each([1, 5])("by Mełgiewska and Aleja Andersa, seed %i: no two hold each other up (G-1578)", (seed) => {
    expect(drive(seed, 2401, 282).stood).toBeLessThanOrEqual(120);
  }, 60_000);
});
