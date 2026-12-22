import { type StreetPropItem, roomDetailShape } from "@seki/core";
import { type SceneLampGroup, lampGroup } from "./scene-lamp";
import { lazyArray } from "./lazy";
import { turnLocal } from "./lublin/furniture";
import { groundY, surfaceY } from "./lublin/terrain";

/*
 * Plac po Farze after its card (`docs/lokacje/plac-po-farze.md`, ADR-0102 point 5). Pattern: environmental
 * storytelling (Smith and Worch, GDC 2010). The coin-op viewing telescope on the square's east side looking over the
 * escarpment to the Castle, its AR screen lit (Blender, `tools/blender/rooms/plac_po_farze.py`), and two benches by it
 * (the card: one bench on the terrace today): the game's furniture with their solids.
 */

/** The telescope on the square's open east side (4.6 m off the nearest wall), its view to the east. */
export const FARA_TELESCOPE = { x: 690, z: 55, yaw: Math.PI / 2 } as const;

const at = (prop: StreetPropItem["prop"], x: number, z: number, yaw: number, variant: number): StreetPropItem => ({ prop, x, y: groundY(x, z), z, yaw, variant });

/** The benches either side of the telescope, facing the view. */
export const FARA_BENCHES: readonly StreetPropItem[] = lazyArray(() => [at("bench", 688.6, 52.2, Math.PI / 2, 1), at("bench", 688.6, 57.8, Math.PI / 2, 1)]);

/**
 * The bare bulb on its pole in a concrete-filled bucket (`rd-targ-bulb-pole`, `dzielnica_targ.py`) at the head of the
 * steps down to Zaułek Panasa (their top flight from (696; 49) east): the way down lit (§13, the card's debt), off the
 * flight's south side on the terrace, its arm over the first tread. No wall within 4 m there, so a pole.
 */
export const FARA_STEPS_BULB = { x: 694.6, z: 47.4, yaw: Math.PI / 2 } as const;

/** A model only drawn, no solid under it: on the drawn paving over the ground, where its foot sat (G-1492). */
const laid = (key: string, f: { readonly x: number; readonly z: number; readonly yaw: number }): StreetPropItem => ({ prop: "room-detail", x: f.x, y: surfaceY(f.x, f.z), z: f.z, yaw: f.yaw, variant: roomDetailShape(key) });

/** The square's furniture and detail (the church's hologram over its foundations is light in the map's signs: `fara-holo.ts`). */
export const PO_FARZE_DETAIL: readonly StreetPropItem[] = lazyArray(() => [
  laid("rd-fara-telescope", FARA_TELESCOPE),
  ...FARA_BENCHES,
  laid("rd-targ-bulb-pole", FARA_STEPS_BULB),
]);

/** A light in its fitting's frame, from the fitting's foot `f` (on the paving, as its model) turned by its yaw. */
const inFitting = (f: { readonly x: number; readonly z: number; readonly yaw: number }, y: number, z: number) => {
  const d = turnLocal(f.yaw, 0, z);
  return { x: f.x + d.x, y: surfaceY(f.x, f.z) + y, z: f.z + d.z };
};

/**
 * The square's lights of the game (the night measure of 24.11: 87% base, 0.2% accent): the telescope's AR screen as
 * the accent (§13, its cyan panel on the hood's back, `plac_po_farze.py`: y 0.98-1.13, z -0.38) and the bulb at the
 * head of the steps as the way's light (`rd-targ-bulb-pole`: the bulb at y 2.52, 0.5 m out on the arm). On within
 * 60 m of the square (`SceneLamps`).
 */
export const PO_FARZE_LAMPS: SceneLampGroup = lampGroup("po-farze", { x: 680, z: 50 }, 60, () => [
  { key: "po-farze-screen", at: inFitting(FARA_TELESCOPE, 1.055, -0.45), color: "#2ee6ff", range: 2.5, intensity: 0.45 },
  { key: "po-farze-steps", at: inFitting(FARA_STEPS_BULB, 2.52, 0.5), color: "#ffe2b8", range: 6, intensity: 0.6 },
]);
