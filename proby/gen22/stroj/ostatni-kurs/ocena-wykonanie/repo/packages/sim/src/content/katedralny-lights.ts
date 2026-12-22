import { groundY } from "./lublin/terrain";
import { type SceneLamp, type SceneLampGroup, lampGroup } from "./scene-lamp";

/*
 * Plac Katedralny by night (the 60-30-10 measure of 24.11: base 83%, light 15%, accents 1.3%, the square too dark; the
 * backlog's „reflektory fasady przepisu”). The five floodlights (the fifth, the front's southern half, 26.11) of the map stand on the square (585; −140), (597.8;
 * −153.8), (602.1; −175.6) and (620; −198.5) (since K4 (581.5; −139.8) and (591; −154.5) by the tower's faces), but drew only
 * their own glow: their washes are lights of the scene now,
 * each a few metres off the face it lights, on the side of its floodlight (motivated lighting: the source in the frame).
 * Two wash the Trinitarian Tower (w66286371, its body to y 25.5 and spire to 58.6 since K4), one the cathedral's west front
 * from under the portico, behind its columns (w66286341, K1: the floodlight stands there) and one its south wall. The tower is a broadcast mast in 2077 (the card): a red obstruction light blinks on its helm, the
 * square's accent seen across the Old Town (ICAO Annex 14's red obstruction light, as on the building sites' cranes).
 */

/** The floodlights' warm white over stone, as the city's illuminations of monuments. */
const WASH = { color: "#ffe3b8", range: 14, intensity: 1.15 } as const;

const lamp = (key: string, x: number, z: number, over: number): SceneLamp => ({ key, at: { x, y: groundY(x, z) + over, z }, ...WASH });

/**
 * The washes: off the tower's north face and its south face, off the cathedral's west front (its two halves) and its
 * south wall. On the terrain, so placed on their first read (ADR-0115 B3b3b2c).
 */
export const KATEDRALNY_LAMPS: SceneLampGroup = lampGroup("kanal-plac-katedralny", { x: 600, z: -175 }, 80, () => [
  lamp("kat-wash-tower-north", 581.5, -138.6, 9),
  lamp("kat-wash-tower-south", 591.0, -156.5, 12),
  lamp("kat-wash-front", 599.5, -179.5, 8),
  // The front's southern half, from the second floodlight under the portico (604.2; −194.9), T-355.
  lamp("kat-wash-front-south", 601.5, -193.0, 8),
  lamp("kat-wash-south-wall", 620.0, -201.0, 10),
]);

/** The obstruction light at the tip of the tower's spire, on its mast's top at y 58.6 (T-353): its middle, world. */
export const KATEDRALNY_BEACON = { x: 586.4, y: 58.9, z: -147.3, color: "#ff2238" } as const;
