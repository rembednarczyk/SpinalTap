import type { Vec3 } from "@seki/core";
import type { Cell } from "./map-cells";
import { distanceToBox } from "./polygon";

/** Distances (m, from the camera to a cell) per quality: detail, any building, ground, signs. */
export interface MapLod {
  readonly near: number;
  readonly far: number;
  readonly ground: number;
  readonly signs: number;
}

/** Near meshes built per frame at most: streaming detail in never stalls a frame for long. */
const NEAR_BUILDS_PER_FRAME = 2;

const distance = (cell: Cell, eye: Vec3): number => Math.hypot(distanceToBox(eye.x, eye.z, cell.bounds), Math.max(eye.y - 2, 0));

/**
 * Levels of detail of the cells from the camera (ADR-0044): near meshes built a few per frame
 * and dropped far behind, the rest shown by distance. A cell's water also only as far as it shows
 * through the fog (`waterReach`, `MapWaterMaterial.reach`): further its every pixel is the fog's
 * colour, as the terrain's under it, and it would cost a draw call for nothing (G-1522: the brooks
 * of Czechówka 380 m off the building site at Zielona 5A). `perFrame`: near meshes built at most (Infinity in a game
 * stepped by hand: every one due in one frame). Returns the near cells still waiting.
 */
export const streamCells = (cells: Iterable<Cell>, eye: Vec3, lod: MapLod, buildNear: (cell: Cell) => void, waterReach = Infinity, perFrame = NEAR_BUILDS_PER_FRAME): number => {
  let builds = 0;
  let waiting = 0;
  for (const cell of cells) {
    const d = distance(cell, eye);
    const wantNear = d < lod.near + (cell.lod === "near" ? 15 : 0);
    // A cell waiting to build again (`MapCity.flush`) builds its detail from its new frames, not its old ones.
    if (wantNear && (cell.nearDirty || !cell.near) && cell.frames.length > 0 && !cell.dirty) {
      if (builds < perFrame) {
        buildNear(cell);
        builds++;
      } else waiting++;
    }
    if (!wantNear && cell.near && d > lod.near * 2) {
      cell.near.dispose(false, false);
      cell.near = null;
    }
    const near = wantNear && cell.near !== null && !cell.nearDirty;
    cell.lod = near ? "near" : d < lod.far ? "far" : "off";
    cell.near?.setEnabled(near);
    cell.far?.setEnabled(cell.lod === "far");
    cell.signs?.setEnabled(d < lod.signs);
    cell.ground?.setEnabled(d < lod.ground);
    cell.water?.setEnabled(d < lod.ground && (cell.waterBox === null || distanceToBox(eye.x, eye.z, cell.waterBox) < waterReach));
  }
  return waiting;
};

/**
 * The cells as the camera at `eye` would have built them from scratch (G-1599): the near meshes it does not want go,
 * not kept as those left behind in play are (up to twice `lod.near`), and no cell is near by the margin of one that was.
 * After a clear whose views came back as built (G-1121), so the game does not keep what the title's camera had built.
 */
export const forgetNear = (cells: Iterable<Cell>, eye: Vec3, lod: MapLod): void => {
  for (const cell of cells) {
    cell.lod = "off";
    if (!cell.near || distance(cell, eye) < lod.near) continue;
    cell.near.dispose(false, false);
    cell.near = null;
  }
};
