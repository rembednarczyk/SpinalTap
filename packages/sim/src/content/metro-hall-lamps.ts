import { METRO_ENTRANCE_SITES, metroEntranceAt } from "./metro";
import { type SceneLampGroup, lampGroup } from "./scene-lamp";
import { lazyArray } from "./lazy";

/*
 * The light inside each metro pavilion (ADR-0071: a low glass pavilion). Its glass is see-through
 * (`pavilion-signs.ts`), so the stairs and the hall show at night lit by the cool strips under the
 * roof (`pavilion-dress.ts`), and the light spills onto the pavement round it: a way down marked by
 * its own light (§13), no light from nowhere. One light a pavilion, under the strips over the
 * stairs, on while the eye is near (the renderer's nearest `SCENE_LAMP_SLOTS`).
 */

/** Under the roof strips (the roof's underside some 3.1 m over the street). */
const UNDER_ROOF = 2.7;
/** The strips' cool white. */
const HALL_LIGHT = { color: "#e8f4ff", range: 6, intensity: 0.85 } as const;

/**
 * A group a pavilion, its id and centre from the pavilion's spot (ADR-0115 B3c3b): the list reads no terrain, and a
 * group's light, over the street at the opening, builds that one pavilion on its first read (`lampGroup`).
 */
export const METRO_HALL_LAMPS: readonly SceneLampGroup[] = lazyArray(() =>
  METRO_ENTRANCE_SITES.map((e, i) => {
    const key = `metro-hall-${e.station}-${e.label}`;
    const x = (e.outline.minX + e.outline.maxX) / 2;
    const z = (e.outline.minZ + e.outline.maxZ) / 2;
    return lampGroup(key, { x, z }, 40, () => [{ key, at: { x, y: metroEntranceAt(i).street + UNDER_ROOF, z }, ...HALL_LIGHT }]);
  }),
);
