import { ATRIUM, MALL_LEVELS } from "./mall-plan";
import { type Piece, box, outlined, piece } from "./plan";

/**
 * The glass roof over the atrium (decision of the user of 30.11: „dodaj szklany dach nad Alchemią”;
 * not in the investor's 2026 plan, the base since 6.11; the glass roof of the 2009 vision, S3, was
 * over a gallery across Lubartowska, in the Bramowa–Szambelańska–Olejna block, not here; ADR-0093
 * „Zmiana 30.11”). Pattern: the flat lantern skylight on a steel grid of atria (a glazed upstand round
 * the opening, a flat glazed top on glazing bars, a ridge beam), drawn as the gallery's glass is: its
 * frame only, so the sky and the neon show through. On the
 * roof's slab inside the atrium's balustrade, so nobody walks on it; not solid, the balustrade stops a
 * body before it, and the rain stops under it (`hallRoofOver`).
 */
export const SKYLIGHT = { ...ATRIUM, y0: MALL_LEVELS.roof, y1: MALL_LEVELS.roof + 1.8 } as const;

/** The glazing bars' section and spacing over the top (m). */
const BAR = 0.08;
const BAR_EVERY = 1.4;
const RIDGE = 0.16;

/** A thin glazed upstand along an edge, from a to b (counter-clockwise round the opening). */
const upstand = (ax: number, az: number, bx: number, bz: number): Piece => {
  const len = Math.hypot(bx - ax, bz - az);
  const [nx, nz] = [(-(bz - az) / len) * 0.05, ((bx - ax) / len) * 0.05];
  return outlined(
    [
      { x: ax, z: az },
      { x: bx, z: bz },
      { x: bx + nx, z: bz + nz },
      { x: ax + nx, z: az + nz },
    ],
    SKYLIGHT.y0,
    SKYLIGHT.y1,
    "pane",
    false,
  );
};

/** The skylight's pieces: four glazed upstands, a ring beam, the ridge along its length and the bars of its flat top. */
export const skylightPieces = (): Piece[] => {
  const { x0, x1, z0, z1, y1 } = SKYLIGHT;
  const out: Piece[] = [upstand(x0, z0, x1, z0), upstand(x1, z0, x1, z1), upstand(x1, z1, x0, z1), upstand(x0, z1, x0, z0)];
  const bar = (bx0: number, bx1: number, bz0: number, bz1: number, h = BAR) => piece(box(bx0, bx1, bz0, bz1, y1 - h, y1), "frame", false, false);
  // The ring beam the top rests on.
  out.push(bar(x0, x1, z0, z0 + BAR * 2), bar(x0, x1, z1 - BAR * 2, z1), bar(x0, x0 + BAR * 2, z0, z1), bar(x1 - BAR * 2, x1, z0, z1));
  // The ridge along the long side and the bars across it.
  const zm = (z0 + z1) / 2;
  out.push(bar(x0, x1, zm - RIDGE / 2, zm + RIDGE / 2, RIDGE));
  const n = Math.round((x1 - x0) / BAR_EVERY);
  for (let k = 1; k < n; k++) {
    const x = x0 + ((x1 - x0) * k) / n;
    out.push(bar(x - BAR / 2, x + BAR / 2, z0, z1));
  }
  // Two purlins along it either side of the ridge.
  for (const z of [z0 + (zm - z0) / 2, zm + (z1 - zm) / 2]) out.push(bar(x0, x1, z - BAR / 2, z + BAR / 2));
  return out;
};
