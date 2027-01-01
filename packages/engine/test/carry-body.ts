import { Vector3 } from "../src/babylon";
import type { CarryFigure } from "../src/renderer/carry-fit";
import { CarrySurface, type Shares } from "../src/renderer/carry-surface";

/* A figure of plain tubes for the belts' measures (ADR-0132 E14i): how far its clothes lie is known to a tenth of a millimetre. */

export const HIPS = 0;
export const CHEST = 1;
export const only = (bone: number): Shares => new Map([[bone, 1]]);

export interface Skin {
  readonly from: number;
  readonly to: number;
  /** Half its width and depth at a height and a way round (0 ahead, a quarter of a turn to the right). */
  readonly size: (y: number, turn: number) => readonly [number, number];
  readonly outer?: boolean;
  readonly row?: number;
  readonly on?: (y: number) => Shares;
  /** Left out there. */
  readonly open?: (turn: number, y: number) => boolean;
}

/** A tube of clothes, a point every 3 degrees. */
export const wrap = (surface: CarrySurface, { from, to, size, outer = false, row = 0.01, on = () => only(HIPS), open = () => false }: Skin): void => {
  const columns = 120;
  const rows = Math.round((to - from) / row);
  const points = Array.from({ length: (rows + 1) * columns }, (_, i) => {
    const [y, turn] = [from + Math.floor(i / columns) * row, ((i % columns) / columns) * 2 * Math.PI];
    const [x, z] = size(y, turn);
    return { at: new Vector3(Math.sin(turn) * x, y, Math.cos(turn) * z), on: on(y), outer };
  });
  const triangles: [number, number, number][] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < columns; c++) {
      if (open((c / columns) * 2 * Math.PI, from + r * row)) continue;
      const [a, b] = [r * columns + c, r * columns + ((c + 1) % columns)];
      triangles.push([a, b, b + columns], [a, b + columns, a + columns]);
    }
  surface.add(points, triangles);
};

/** A trunk 30 cm wide and 20 cm deep on straight legs of the same width. */
export const trunk = (over: Partial<Skin> = {}): CarrySurface => {
  const surface = new CarrySurface();
  wrap(surface, { from: 0.4, to: 1.5, size: () => [0.15, 0.1], on: (y) => only(y < 1.1 ? HIPS : CHEST), ...over });
  return surface;
};

export const FIGURE: CarryFigure = { hips: new Vector3(0, 0.95, 0), armR: new Vector3(0.16, 1.4, 0), armL: new Vector3(-0.16, 1.4, 0), coat: false, onHips: only(HIPS), onChest: only(CHEST) };
