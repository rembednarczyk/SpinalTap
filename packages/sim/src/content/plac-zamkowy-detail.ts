import { ROOM_DETAIL_SHAPES, type StreetPropItem, roomDetailShape } from "@seki/core";
import { type StaticProp, v } from "./builders";
import { PAVILION as PAVILION_SIZE } from "./metro-pavilion";
import { METRO_ENTRANCE_SITES } from "./metro";
import { turnLocal } from "./lublin/furniture";
import { groundY, restingPlane, surfaceY } from "./lublin/terrain";
import { streetPropsNear } from "./street-props";
import { lazy, lazyArray, lazyFields } from "./lazy";

/*
 * Plac Zamkowy's flea market after its card (`docs/lokacje/plac-zamkowy.md`, ADR-0102 point 5). Pattern: environmental
 * storytelling (Smith and Worch, GDC 2010). Every stall of the import's furniture on the square gets what its card asks
 * of the market (Blender, `tools/blender/rooms/plac_zamkowy.py`): a blanket of electronics and implants before its
 * counter, a festoon of warm bulbs between its front posts (§13: the warm light of trade, drawn only), what the day
 * leaves round it; the metro pavilion's opening gets its green lamp (§13: the way down marked).
 */

/**
 * The square between the castle's slope and the tenements' arc, where the market stands: all its 23 stalls (x 705..763,
 * z 177..289, the card's); till 24.11 only the northern end by the metro (6 stalls).
 */
export const PLAC_ZAMKOWY_AREA = { minX: 690, maxX: 770, minZ: 170, maxZ: 300 } as const;
/**
 * The metro pavilion on the square (entrance A of Targ, ADR-0071): its outline; it opens to the north (+z). From its spot
 * alone (ADR-0115 B3c3b): no pavilion is built for it, the quay's neither; the scene is made on its first read
 * (B3b3b2c), as the stalls are the map's furniture.
 */
const PAVILION = lazy(() => METRO_ENTRANCE_SITES.find((e) => e.name === "Plac Zamkowy")!.outline);
/** Over the pavilion's opening, on its front, facing out of it. */
export const PLAC_ZAMKOWY_METRO: { readonly at: { readonly x: number; readonly z: number }; readonly yaw: number } = lazyFields(["at", "yaw"], () => {
  const p = PAVILION();
  return { at: { x: (p.minX + p.maxX) / 2, z: p.maxZ + 0.02 }, yaw: 0 };
});

/** The market's stalls on the square, the import's (`WORLD_STREET_PROPS`), in its chunks' order. */
export const PLAC_ZAMKOWY_STALLS: readonly StreetPropItem[] = lazyArray(() =>
  streetPropsNear(PLAC_ZAMKOWY_AREA).filter((i) => i.prop === "market-stall" && i.x > PLAC_ZAMKOWY_AREA.minX && i.x < PLAC_ZAMKOWY_AREA.maxX && i.z > PLAC_ZAMKOWY_AREA.minZ && i.z < PLAC_ZAMKOWY_AREA.maxZ),
);

/** The middle of a stall's blanket of goods before its counter, in its frame (`rd-pz-blanket`'s foot). */
const BLANKET_Z = 1.75;
/**
 * The steepest paving a blanket of goods is laid on (rise per metre, some 17 degrees, as a parked bike's tilt): past it
 * the goods would slide off. Stall (753.1; 189.0) stands on the castle's slope, 54 cm/m under its blanket (G-1507).
 */
const LAID_STEEPEST = 0.3;

/**
 * How deep the paving may press into a blanket's cloth (1.2 cm thick) between its corners (m): half of it. Its plane
 * lifted over a paving's edge it bridges hung up to 9.1 cm over the ground past the edge (G-1517).
 */
const CLOTH_GIVE = 0.006;

/**
 * A stall's blanket of goods on the paving drawn over the ground before its counter, not on the ground with the stall's
 * solid (G-1503: the paving and the square's slope stood up to 30 cm over it there), resting on it as the plane of the
 * paving under it goes (`laid`, G-1507), its corners on the paving and the paving pressed into its cloth by `CLOTH_GIVE`
 * at most between them, none on paving too steep for one.
 */
const blanketOf = (s: StreetPropItem): StreetPropItem[] => {
  const d = turnLocal(s.yaw, 0, BLANKET_Z);
  const [x, z] = [s.x + d.x, s.z + d.z];
  const variant = roomDetailShape("rd-pz-blanket");
  const half = ROOM_DETAIL_SHAPES[variant]!.laid!;
  const plane = restingPlane(x, z, s.yaw, half);
  const corners = [-1, 1].flatMap((u) => [-1, 1].map((w) => turnLocal(s.yaw, u * half.x, w * half.z)));
  const y = Math.max(plane.y - CLOTH_GIVE, ...corners.map((c) => surfaceY(x + c.x, z + c.z) - plane.gx * c.x - plane.gz * c.z));
  return Math.hypot(plane.gx, plane.gz) > LAID_STEEPEST ? [] : [{ prop: "room-detail", x, y, z, yaw: s.yaw, variant }];
};

/**
 * The butts and the cup round a blanket (`rd-pz-butts`, `draped`), at its foot on the paving drawn there: laid with the
 * cloth's plane they hung up to 8.5 cm over the paving where the cloth bridges a paving's edge (G-1517).
 */
const buttsOf = (b: StreetPropItem): StreetPropItem => ({ ...b, y: surfaceY(b.x, b.z), variant: roomDetailShape("rd-pz-butts") });

export const PLAC_ZAMKOWY_DETAIL: readonly StreetPropItem[] = lazyArray(() => {
  const blankets = PLAC_ZAMKOWY_STALLS.flatMap(blanketOf);
  return [
    ...PLAC_ZAMKOWY_STALLS.map((s): StreetPropItem => ({ prop: "room-detail", x: s.x, y: s.y, z: s.z, yaw: s.yaw, variant: roomDetailShape("rd-pz-stall") })),
    { prop: "room-detail", x: PLAC_ZAMKOWY_METRO.at.x, y: groundY(PLAC_ZAMKOWY_METRO.at.x, PLAC_ZAMKOWY_METRO.at.z), z: PLAC_ZAMKOWY_METRO.at.z, yaw: PLAC_ZAMKOWY_METRO.yaw, variant: roomDetailShape("rd-pz-metro-lamp") },
    // After the lamp, and the butts after the blankets, so the scene's pieces before keep their places.
    ...blankets,
    ...blankets.map(buttsOf),
  ];
});

/** The pavilion's roof slab over its walls (`metro-pavilion.ts`): the sign stands on it. */
const ROOF_SLAB = 0.2;
/**
 * The market's neon on the metro pavilion (§13 of the card: the accent of the square, the backlog's „neon targu przy
 * pawilonie”): TARG ZAMKOWY on the pavilion's roof, two-sided as the roofs' signs are, one at the roof's south edge
 * facing the market (all its stalls stand south of the pavilion) and one at its north edge over the opening and the
 * green lamp, facing the pavement (the curator's review of #1059). Their own fitting, the roof they stand on: no light
 * from nowhere. In the pink of the neon strips over the market (`festoon-signs.ts`). Lublin's signs are Polish, as the
 * map's names (ADR-0056 counts no sign: no Polish letter here).
 */
const sign = (z: number, facing: "z+" | "z-"): StaticProp => ({
  center: v(PLAC_ZAMKOWY_METRO.at.x, groundY(PLAC_ZAMKOWY_METRO.at.x, PLAC_ZAMKOWY_METRO.at.z) + PAVILION_SIZE.height + ROOF_SLAB + 0.35, z),
  view: { kind: "neon", size: v(2.8, 0.6, 0.15), color: "#ff3fa4", label: "TARG ZAMKOWY", facing },
  solid: false,
});
export const PLAC_ZAMKOWY_SIGNS: readonly StaticProp[] = lazyArray(() => [sign(PAVILION().minZ + 0.25, "z-"), sign(PAVILION().maxZ - 0.25, "z+")]);
