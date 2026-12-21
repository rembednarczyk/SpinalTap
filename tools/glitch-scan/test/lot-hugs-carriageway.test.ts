import { describe, expect, it } from "vitest";
import { type LotPark, type LotStreet, lotsHuggingCarriageway } from "./lot-hugs-carriageway";

/** A street along x from -50 to 50 at z 0, its carriageway 3.5 m each side. */
const STREET: LotStreet = { name: "Prosta", line: [-50, 0, 50, 0], half: [3.5, 3.5, 3.5, 3.5] };
const park = (id: string, outline: number[], kind = "surface"): LotPark => ({ id, kind, outline });
/** A strip 20 x 2.5 m along the kerb: its near side on the carriageway's edge. */
const STRIP = [0, 3.5, 20, 3.5, 20, 6, 0, 6];

describe("a surface car park hugging a carriageway (lot-hugs-carriageway, G-1667)", () => {
  it("names a strip along the kerb and one over the carriageway, not a lot away from it or reached by its entrance only", () => {
    const found = lotsHuggingCarriageway(
      [
        park("w1", STRIP),
        park("w1", STRIP),
        park("w2", [30, 1, 45, 1, 45, 5, 30, 5]),
        park("w3", [0, 10, 20, 10, 20, 25, 0, 25]),
        // A yard 20 x 18 m, 8.5 m off the kerb, its 4 m entrance down to the carriageway.
        park("w4", [0, 12, 9, 12, 9, 3.5, 13, 3.5, 13, 12, 20, 12, 20, 30, 0, 30]),
        park("w5", STRIP, "street_side"),
      ],
      [STREET],
    );
    expect(found.map((f) => f.what.split(":")[0])).toEqual(["w1", "w2"]);
    expect(found[0]).toEqual({ at: "10.0,4.8", what: "w1: 51% of 45 m by Prosta" });
  });

  it("reads the reach on the side the lot is (right of the axis as the traffic's `projectOn`), and no street without one", () => {
    const right: LotStreet = { name: "Jednostronna", line: [-50, 0, 50, 0], half: [0, 3.5, 0, 3.5] };
    const mirrored = STRIP.map((v, i) => (i % 2 === 1 ? -v : v));
    expect(lotsHuggingCarriageway([park("w1", STRIP), park("w2", mirrored)], [right]).map((f) => f.what.split(":")[0])).toEqual(["w2"]);
    expect(lotsHuggingCarriageway([park("w1", STRIP)], [{ name: "Deptak", line: [-50, 0, 50, 0] }])).toEqual([]);
  });
});
