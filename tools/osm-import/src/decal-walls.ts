/**
 * The walls of Lublin's buildings the decals of ADR-0058 stage 6 may go on, as the renderer draws
 * them: each building framed as the map city frames it (`cityFrames`), with what the rules need of
 * every wall that is drawn (not hidden by a neighbour): its ends, outward normal, the stretch of it
 * left in view over a neighbour, its ground floor and top, whether the facade shader paints any
 * glass on it at all, the venues' boards on it and whether a holo-ad may hang on it. It reads the
 * renderer's modules: Node loads it through Vite's module runner (`props-build.ts`), the tests directly.
 */
import { TERRITORIES } from "../../../packages/core/src/world/territories";
import { TERRITORY_GROUPS } from "../../../packages/sim/src/content/territory-groups";
import { type FacadeFrame, type Wall, frameWallMeta, metaStorey, plinthBand, trimBands } from "../../../packages/engine/src/renderer/mapcity/facade-frame";
import { groundGlass } from "../../../packages/engine/src/renderer/mapcity/door-slots";
import { MeshSink } from "../../../packages/engine/src/renderer/mesh-sink";
import { cellKey } from "../../../packages/engine/src/renderer/mapcity/map-index";
import { PROP_BLOCK } from "../../../packages/engine/src/renderer/mapcity/prop-shapes";
import { isPoleLamp } from "../../../packages/engine/src/renderer/mapcity/utility-poles";
import { holoMayHang } from "../../../packages/engine/src/renderer/mapcity/sign-plan";
import { planShopfronts, wallPoint } from "../../../packages/engine/src/renderer/mapcity/facade-props";
import { planWallClutter } from "../../../packages/engine/src/renderer/mapcity/wall-clutter";
import { MAP_CHUNKS } from "../../../packages/sim/src/content/lublin/sites";
/** The game's passages with their widths (hand-made and the map's), which the wall decals keep off. */
export { PASSAGES } from "../../../packages/sim/src/content/lublin/sites";
import { WORLD_SCENERY } from "../../../packages/sim/src/content/world-map";
import type { DecalWall, WallPane } from "./props-decals.ts";
import { type DrawnView, cityFrames, framedBoards } from "./venue-boards.ts";

/**
 * Does the facade shader paint no glass anywhere on the wall? `facadeGlass` returns nothing for a
 * wall whose storey decodes under 0.05 (`facadeDecode`): the plan bakes that for a wall without
 * bays (`wallMeta`: a garage's, a firewall's, one too short for a window). Its first test, not the
 * mask. The glitch scan checks the decals against the mask's shared port (`shaderGlass` in
 * `packages/engine/test/facade-glass-mask.ts`, ADR-0058 stage 9), and `facade-glass-pin.test.ts`
 * pins the GLSL this rule reads.
 */
export const glassFree = (f: FacadeFrame, w: Wall): boolean => metaStorey(frameWallMeta(f, w)[0]) < 0.05;

/**
 * The ground floor of a glazed wall as the shader paints it (`groundGlass`, the slots of the doors'
 * port, ADR-0058 stage 9): its panes, and its height over the ground floor's line, the shader's
 * `storey * 1.25` (`facadeDecode`). Undefined on a wall without glass and where `groundGlass` gives no
 * pane on a glazed wall (a church's lancets, a hidden wall): the rules take no pier there.
 */
export const wallGround = (f: FacadeFrame, w: Wall): { panes: WallPane[]; height: number } | undefined => {
  if (glassFree(f, w)) return undefined;
  const panes = groundGlass(f, w).map(({ u0, u1, y0, y1 }) => ({ u0, u1, y0, y1 }));
  return panes.length > 0 ? { panes, height: metaStorey(frameWallMeta(f, w)[0]) * 1.25 } : undefined;
};

/** The map's building of a view, by its centre (`chunkBuildings` puts the view's entity there). */
const buildingIds = (): Map<string, { id: string; district: string }> => {
  const out = new Map<string, { id: string; district: string }>();
  for (const c of MAP_CHUNKS)
    for (const b of c.buildings)
      out.set(`${b.x.toFixed(2)},${b.z.toFixed(2)}`, {
        id: b.id,
        district: c.district,
      });
  return out;
};

/** How light a `#rrggbb` paint is, linear 0 to 1. */
const lightOf = (hex: string): number => {
  const ch = (at: number): number => (parseInt(hex.slice(at, at + 2), 16) / 255) ** 2.2;
  return 0.2126 * ch(1) + 0.7152 * ch(3) + 0.0722 * ch(5);
};

/** What is bolted on a building's walls (`planWallClutter`: pipes, air conditioners, scaffolds), face by face, as stretches of the wall `w` (world y). */
const boltedOn = (sink: MeshSink, w: Wall): DecalWall["fixtures"] => {
  const [dx, dz, p] = [(w.b.x - w.a.x) / w.length, (w.b.z - w.a.z) / w.length, sink.positions];
  const out: { u0: number; u1: number; bottom: number; top: number }[] = [];
  for (let i = 0; i + 11 < p.length; i += 12) {
    const at = [0, 3, 6, 9].map((k) => ({ x: p[i + k]! - w.a.x, y: p[i + k + 1]!, z: p[i + k + 2]! - w.a.z }));
    if (at.some((q) => { const off = q.x * w.nx + q.z * w.nz; const u = q.x * dx + q.z * dz; return off < -0.05 || off > 1.6 || u < -0.3 || u > w.length + 0.3; })) continue;
    const [us, ys] = [at.map((q) => q.x * dx + q.z * dz), at.map((q) => q.y)];
    out.push({ u0: Math.min(...us), u1: Math.max(...us), bottom: Math.min(...ys), top: Math.max(...ys) });
  }
  return out;
};

/** The venues' fronts (`planShopfronts`) stand this far out over what is under them: seen from the pavement they hide so much of it (m). */
const FRONT_HIDES = 0.25;

/** The venues' fronts of a building on its wall `w`, with what they hide under them (world y). */
const frontsOn = (f: FacadeFrame, w: Wall): DecalWall["fronts"] => {
  const out: { u0: number; u1: number; bottom: number; top: number }[] = [];
  planShopfronts(f, ({ at, out: n, width = 0, height = 0 }) => {
    const foot = wallPoint(w, 0, at.y);
    const u = ((at.x - foot.x) * (w.b.x - w.a.x) + (at.z - foot.z) * (w.b.z - w.a.z)) / w.length;
    const off = (at.x - foot.x) * w.nx + (at.z - foot.z) * w.nz;
    if (Math.abs(off) < 0.05 && n.x * w.nx + n.z * w.nz > 0.99 && u > 0 && u < w.length) out.push({ u0: u - width / 2, u1: u + width / 2, bottom: at.y - FRONT_HIDES, top: at.y + height });
    return true;
  });
  return out;
};

/** Every drawn wall of the buildings among `views` (landmarks marked, lifted parts left out). */
export const cityDecalWalls = (views: readonly DrawnView[]): DecalWall[] => {
  const ids = buildingIds();
  return cityFrames(views).flatMap((b) => {
    if (b.view.soffit !== undefined) return [];
    const f = b.frame;
    const own = ids.get(`${b.at.x.toFixed(2)},${b.at.z.toFixed(2)}`);
    const boards = b.landmark ? [] : framedBoards(b);
    const bolted = new MeshSink();
    if (!b.landmark) planWallClutter(bolted, f);
    const building = `${b.at.x.toFixed(1)},${b.at.z.toFixed(1)}`;
    return f.walls.flatMap((w): DecalWall[] => {
      // A wall on the map's edge faces nothing: no decal there (G-556). A blind wall a neighbour covers at
      // its three samples (`coveredTo`) takes none either: a decal's spot along it may lie within the
      // neighbour, though the renderer draws the open stretches of such a wall (`hiddenWall`, G-959).
      if ((w.blind && w.coveredTo >= f.top - 0.1) || w.edge) return [];
      const ground = wallGround(f, w);
      return [
        {
          building,
          osm: own?.id ?? "",
          district: own?.district ?? "",
          use: b.view.use,
          landmark: b.landmark,
          a: w.a,
          b: w.b,
          nx: w.nx,
          nz: w.nz,
          length: w.length,
          base: f.b.base,
          top: f.top,
          from: w.blind ? Math.max(w.coveredTo, f.b.foot) : f.b.foot,
          blind: w.blind,
          glassFree: glassFree(f, w),
          ...(ground ? { ground } : {}),
          holo: holoMayHang(f, w),
          light: { wall: lightOf(f.style.plaster), band: lightOf(f.style.plinth) },
          fixtures: boltedOn(bolted, w),
          fronts: b.landmark ? [] : frontsOn(f, w),
          trims: b.landmark ? [] : trimBands(f).map((q) => ({ bottom: q.bottom, top: q.top })),
          band: plinthBand(f.b),
          passages: (f.b.passages?.length ?? 0) + (f.b.doorways?.length ?? 0) > 0,
          neighbourTop: (x, z) => f.neighbour(x, z, f.b.id),
          boards: boards
            .filter((v) => v.wall === w)
            .map((v) => ({
              u0: v.u - v.width / 2,
              u1: v.u + v.width / 2,
              bottom: v.y - v.height / 2,
              top: v.y + v.height / 2,
            })),
        },
      ];
    });
  });
};

/** The height of the paving the renderer draws (ADR-0045) and of the shaped terrain the game puts the furniture on. */
export { groundY, surfaceY } from "../../../packages/sim/src/content/lublin/terrain";

/** The renderer's 256 m block of the street furniture a point is in (`StreetProps`: one mesh each). */
export const furnitureBlock = (p: { readonly x: number; readonly z: number }): string => cellKey(p.x, p.z, PROP_BLOCK);

/** Is a road lamp at p drawn as a utility pole's model (ADR-0063)? No stickers on it. */
export const poleLampAt = (p: { readonly x: number; readonly z: number }): boolean =>
  isPoleLamp({
    prop: "lamp-road",
    x: p.x,
    y: 0,
    z: p.z,
    yaw: 0,
    shape: 0,
    scale: 1,
  });

/** The venues' boards of Lublin (`venue-boards.ts`), for `props-build.ts` to load through one module runner with the walls. */
export { lublinVenueBoards } from "./venue-boards.ts";
/** The doors' walls of Lublin (ADR-0058 stage 9), through the same runner: one framing of the city. */
export { lublinDoorWalls } from "./door-walls.ts";

/** The decal walls of Lublin as the game draws it. */
export const lublinDecalWalls = (): DecalWall[] => cityDecalWalls(WORLD_SCENERY);

/** The houses the game builds higher than the map (`rise`, the superstructures of 2077): outline and top with what stands on the roof (world y). */
export const raisedHouses = (): { ring: { x: number; z: number }[]; top: number }[] =>
  cityFrames(WORLD_SCENERY).flatMap(({ frame: f }) => ((f.b.rise ?? 0) > 0 ? [{ ring: f.walls.map((w) => ({ x: w.a.x, z: w.a.z })), top: f.top + (f.b.rise ?? 0) }] : []));

/** Where the people of Hebi stand (`TERRITORY_GROUPS`), for the gang's marks. */
export const hebiPlaces = (): { x: number; z: number }[] => TERRITORY_GROUPS.filter((g) => TERRITORIES[g.territory].faction === "hebi").map((g) => ({ x: g.core.x, z: g.core.z }));
