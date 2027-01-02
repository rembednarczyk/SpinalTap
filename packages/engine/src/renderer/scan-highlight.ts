import type { HackTargetKind, ViewDescriptor } from "@seki/core";
import { type AbstractMesh, Color3 } from "../babylon";
import { OUTLINE_COLOR, hasSheetLine } from "../npr/outline";

/** What the scanner marks an entity as (ADR-0030): enemies, devices and cameras, bystanders. */
export type ScanClass = "hostile" | "device" | "civilian";

export const SCAN_COLORS: Readonly<Record<ScanClass, string>> = {
  hostile: "#ff3b4e",
  device: "#ffd23a",
  civilian: "#3fe8ff",
};

/** Scanner class from the look the simulation gave an entity; null for what the scanner ignores. */
export const scanClassOfView = (view: ViewDescriptor): ScanClass | null => {
  switch (view.kind) {
    case "enemy":
      return "hostile";
    case "npc":
      return "civilian";
    default:
      return null;
  }
};

/** Scanner class from the focus event's target kind (cameras and devices have no character look; Tessen's scout drone hunts her). */
export const scanClassOfTarget = (kind: HackTargetKind | undefined, view: ScanClass | null): ScanClass | null =>
  kind === "drone" ? "hostile" : kind === "camera" || kind === "device" ? "device" : (view ?? (kind === "person" ? "civilian" : null));

/** Outline weight while scanned, relative to the mesh's own; the focused target gets more. */
const WIDEN = 1.6;
const WIDEN_FOCUS = 2.2;
/** The focused target's outline is that of a mesh this wide at least (m): a line of three millimetres, widened, was no mark from ten metres. */
const FOCUS_LEAST = 0.02;

interface Saved {
  readonly outline: boolean;
  readonly width: number;
  /** It has an outline the scanner tints out of focus too: not the sheet shading's thin lines, which go out with the distance. */
  readonly tinted: boolean;
}

/**
 * Tints the outlines (the characters built in code, their plates and coats draw an inverted hull already, so the tint is free) and gives the focused
 * target a wide one and a faint fill. The lines of the sheet shading (ADR-0142) stay as they are out of focus: tinted they came back on every figure of
 * the square, two draws each, for a mark a fraction of a pixel wide. Every change is remembered and undone when the scanner leaves the mesh or closes.
 */
export class ScanHighlight {
  private readonly saved = new Map<AbstractMesh, Saved>();

  /** Marks `meshes` as `cls`; `focus` adds the fill and an outline even where there was none. */
  mark(meshes: readonly AbstractMesh[], cls: ScanClass, focus: boolean, strength: number): void {
    const color = Color3.FromHexString(SCAN_COLORS[cls]);
    for (const m of meshes) {
      if (m.isDisposed() || m.getTotalVertices() === 0) continue;
      const known = this.saved.get(m), s = known ?? { outline: m.renderOutline === true, width: m.outlineWidth, tinted: m.renderOutline === true && !hasSheetLine(m) };
      if (!s.tinted && !focus) {
        if (known) this.undo(m, s);
        continue;
      }
      this.saved.set(m, s);
      m.renderOutline = true;
      m.outlineWidth = focus ? Math.max(s.width, FOCUS_LEAST) * WIDEN_FOCUS : s.width * WIDEN;
      m.outlineColor = Color3.Lerp(OUTLINE_COLOR, color, strength);
      m.renderOverlay = focus;
      m.overlayColor = color;
      m.overlayAlpha = 0.16 * strength;
    }
  }

  /** Restores every mesh not in `keep`. */
  release(keep: ReadonlySet<AbstractMesh> = new Set()): void {
    for (const [m, s] of this.saved) if (!keep.has(m)) this.undo(m, s);
  }

  private undo(m: AbstractMesh, s: Saved): void {
    this.saved.delete(m);
    if (m.isDisposed()) return;
    m.renderOutline = s.outline;
    m.outlineWidth = s.width;
    m.outlineColor = OUTLINE_COLOR;
    m.renderOverlay = false;
  }

  get marked(): number {
    return this.saved.size;
  }
}
