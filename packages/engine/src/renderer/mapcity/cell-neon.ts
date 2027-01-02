import { districtAt } from "../../npr/district-palette";
import type { ToonMaterials } from "../../npr/toon-material";
import type { MeshSink } from "../mesh-sink";
import type { FacadeFrame } from "./facade-frame";
import { designOf } from "./facade2077/assigned";
import { pondHouse } from "./koi-wall";
import type { Cell } from "./map-cells";
import { neonOf, shopPanes, shopSources, signSources } from "./neon-sources";

/** The cell's lights to the light in the air (ADR-0143 P1d-2): its signs as they are drawn, and its shop fronts; its lit panes to the street that mirrors them (P1c). */
export const giveCellNeon = ({ neon, dusk, wet, cityLook }: ToonMaterials, cell: Cell, signs: MeshSink): void => {
  if (!neon.field) return;
  const b = cell.bounds;
  const district = districtAt((b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2);
  // The fronts of 2077 and those of the aquarium are counted on past a doorway (`planFarSolids`).
  const countsOn = (f: FacadeFrame): boolean => (cityLook.facades && designOf(f) !== null) || (cityLook.rooms && pondHouse(f));
  neon.field.give(cell.key, [...signSources(signs, dusk.on ? neonOf(district) : null), ...shopSources(cell.frames, cityLook.wet ? countsOn : null)]);
  if (cityLook.wet) wet.givePanes(cell.key, shopPanes(cell.frames, countsOn));
};
