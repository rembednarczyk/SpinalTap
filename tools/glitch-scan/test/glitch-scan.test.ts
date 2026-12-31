import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type GroundSurface, type StreetPropItem, VEHICLE_SIZE, pointInPairRingEvenOdd, siteCabinStacked, terrainHeightAt, segmentDistance } from "../../../packages/core/src";
import { lampWallLantern } from "../../../packages/engine/src/renderer/mapcity/prop-lamps";
import { facadeFrame } from "../../../packages/engine/src/renderer/mapcity/facade-frame";
import { planFarBuilding } from "../../../packages/engine/src/renderer/mapcity/facade-plan";
import { landmarkAt } from "../../../packages/engine/src/renderer/mapcity/landmarks";
import { LANDMARK_RECIPES } from "../../../packages/engine/src/renderer/mapcity/landmarks/recipes";
import { type BuildingSource, mapBuilding } from "../../../packages/engine/src/renderer/mapcity/map-building";
import { centroid, cleanRing, pointInRing } from "../../../packages/engine/src/renderer/mapcity/polygon";
import { stackTiers } from "../../../packages/engine/src/renderer/mapcity/vertical-plan";
import { MeshSink } from "../../../packages/engine/src/renderer/mesh-sink";
import { MAP_SIGN_KIND } from "../../../packages/engine/src/renderer/mapcity/sign-plan";
import { streetAxes } from "../../../packages/engine/src/renderer/drones/drone-world";
import { planDroneLanes } from "../../../packages/engine/src/renderer/drones/drone-lanes";
import type { PatrolLane } from "../../../packages/engine/src/renderer/drones/patrol-flight";
import { cityPatrolWorld } from "../../../packages/engine/src/renderer/drones/patrol-world";
import { decalChecks } from "./decal-pieces";
import { lublinDecalWorld } from "./decal-world";
import { doorChecks } from "./door-pieces";
import { droneChecks } from "./drone-pieces";
import { airMesh, scanProps } from "./patrol-mesh";
import { patrolChecks } from "./patrol-pieces";
import { deckPaint, mapGround } from "./deck-paint";
import { drawnPieces, laidPairs, pavingOverlapSteps } from "./paving-overlap";
import { grassUnderPavingFindings } from "./grass-under-paving";
import { cityStreamWorld, cityWaterWorld, streamHidden, waterUnderGrass } from "./water-under-grass";
import { groundRingSelfCross, groundStripGap, groundStripOverlap, stripRaster } from "./ground-strips";
import { entrancesWithoutDoor } from "./entrance-no-door";
import { osmBollardLineMissing, osmFurnitureMissing } from "./osm-furniture";
import { loadBollardLines, loadFurniture } from "../../osm-import/src/furniture.ts";
import { groundOverSteps } from "./ground-over-steps";
import { laneDeadEnds } from "./lane-dead-end";
import { addedGrassOffGreen, addedPavingOnGreen } from "./added-grass";
import { addedSolidOverWay } from "./added-solid-over-way";
import { CONTENT_CARS, cityLaneWorld, staticCarsOnLane } from "./static-car-on-lane";
import { albedoSurfaces, orthoPavingKeys, pavingAlbedoDrift, planToGrass, stepsAlbedoDrift } from "./paving-albedo";
import { readMedians } from "../../orto/src/albedo-medians.ts";
import { readCover } from "../../orto/src/cover.ts";
import { MAP_REGIONS } from "../../orto/src/region.ts";
import { cityRaisedGreenWorld, raisedGreenOnGround } from "./raised-green";
import { MOST, MOST_REGISTERED, isGroundSteps, isStreet, padOnRoadFindings } from "./pad-on-road";
import { gaps as sidewalkGaps, junctionTest, steps as sidewalkSteps, stretches as sidewalkStretches, surfacePatches as sidewalkPatches, widthJumps as sidewalkWidthJumps } from "./sidewalk-kinds";
import { pavingCoplanar } from "./paving-coplanar";
import { drawnPaving, poolSunk } from "./pool-paving";
import { patrolModelSpan, popSight, streetEyes } from "./patrol-sight";
import { doorsFacingUnderground } from "./door-streets";
import { marketChecks } from "./market-pieces";
import { vehicleChecks } from "./vehicle-pieces";
import { figureChecks } from "./figure-pieces";
import { type ScanDoor, barrierChecks, crownAt, facadeDoor } from "./barrier-pieces";
import { barrierCoverChecks } from "./barrier-cover";
import { inFootprint } from "../../../packages/sim/src/content/barrier-room";
import { alchemiaHidesLandmarks, frontFootprint, keptInGame, mallFootprint, mallHeight, osmBuildingsKept, padsUnregistered } from "./alchemia-checks";
import { arcadeRhythm, dipInGame, gamePiers, padDipUncovered } from "./arkady-checks";
import { glowsInGame, memorialNeonClear, remembrances, roofModelHeight } from "./alchemia-landmark-checks";
import { alchemiaOffGroundInGame } from "./alchemia-ground-world";
import { stairFootUnpaved } from "./stair-foot";
import { cityStairWorld } from "./stair-foot-world";
import { planPropsInGame } from "./plan-prop-under-game";
import { pavilionOnPaving, pavingInGame } from "./pavilion-checks";
import { levelExitsInGame, undergroundLevelExits } from "./level-exit-checks";
import { cutOnRoadInGame } from "./cut-on-road";
import { contractApproaches, contractSpawnsInSight } from "./contract-world";
import { signsInNeighbours } from "./sign-neighbours";
import { cityTrim, signsInCornice } from "./sign-cornice";
import { propsInBalconies, propsInCornice, propsInDoorFrames } from "./facade-solids";
import { DRAWN_WALLS, inBuilding, nearestWall } from "./drawn-walls";
import { neonsOffWall } from "./neon-off-wall";
import { laidCables, lowCables } from "./cable-spans";
import { type CoverageRegister, hitsPerCell, registerProblems } from "../src/map-coverage.ts";
import { type FoundKey, type KindDiff, accepted, describeKey, diffKind, fails, formatDiff, keysOf, pruned } from "../src/scan-keys.ts";
import { baseKinds, dropKind, readKind, writeKind } from "../src/scan-base.ts";
import { metroLineProtected } from "./metro-line";
import { lanePieces, segmentPieces } from "./world-samples";
import { metroBlocked, metroExitBare, metroInBuilding, metroNearHeritage, metroShaftOpen, metroShaftRay } from "./metro-entrances";
import { lanternsByPassages } from "./passage-lanterns";
import { bareOnCover } from "./bare-on-cover";
import { fillRemovedOnGreen } from "./fill-removed-on-green";
import { lampOnOrtoCarriageway } from "./lamp-on-orto-carriageway";
import { lotsHuggingCarriageway } from "./lot-hugs-carriageway";
import { beaconOffTip, sceneLampInSolid } from "./scene-lamps";
import { SCENE_LAMP_GROUPS } from "../../../packages/sim/src/content/district-targ";
import { KATEDRALNY_BEACON } from "../../../packages/sim/src/content/katedralny-lights";
import { fillAreaMismatch } from "./fill-area";
import { fillGap } from "./fill-gap";
import { fillOnGreen, lawnOnLeafOffPaving } from "./fill-on-green";
import { lanePlaceOnGreen } from "./lane-place-on-green";
import { withinReach } from "./lane-reach";
import { lawnStripOnPaving, mapLawns } from "./lawn-strip-on-paving";
import { groundUnderPlinth, steepWayCut } from "./terrain-cuts";
import { generatedCity } from "../../osm-import/test/city.ts";
import { cityLanduseWorld, landuseBare } from "./landuse-bare";
import { duplicateSolids } from "./building-duplicate";
import { buildingCutLoss, drawnAreas } from "./building-cut-loss";
import { DISTRICTS } from "../../osm-import/src/config.ts";
import { edgeBuildingsDropped, offMapAreas, osmBuildings } from "./edge-buildings";
import { constructionBuilt, lod1UnderSites, siteLandBuilt } from "./construction-built";
import { loadStructures } from "../../osm-import/src/props-osm.ts";
import { cityKerbWorld, kerbGapBare } from "./kerb-gap-bare";
import { cityFrontageWorld, frontageBare, squaresOf } from "./frontage-bare";
import { fillOnConstruction } from "./fill-construction";
import { siteBuildingsOf, siteChecks, siteGroundOf } from "./site-pieces";
import { crossingGlow, crossingKerb, crossingOffPath, crossingOverhang, crossingShortOfAsphalt, crossingSkew } from "./crossing-shape";
import { kerbFillFlicker } from "./kerb-fill-flicker";
import { kerbJag } from "./kerb-jag";
import { chainSeamEnds } from "./chain-seam-end";
import { uncoveredPieces } from "./chain-piece-uncovered";
import { tileOfChunk } from "../../osm-import/src/tile-files.ts";
import { kerbStripBare } from "./kerb-strip-bare";
import { markingSteps } from "./marking-step";
import { busStopOnFill, cityFillWorld, kerbFillWideEstimated } from "./kerb-fill";
import { canopyWithoutTree } from "./canopy-trees";
import { stallsOnPosts } from "./canopy-posts";
import { lampsInCrown } from "./lamp-crown";
import { drawnCrown, drawnStreetPieces, lampsBesideLowWalls, lampsInLowWalls, lampsOnMonuments, mapWalls } from "./lamp-walls";
import { lampBaseFaults } from "./lamp-piers";
import { propModel } from "../../../packages/engine/src/renderer/mapcity/prop-models";
import { shapeOf } from "../../../packages/engine/src/renderer/mapcity/prop-shapes";
import { propsSunk } from "./prop-sunk";
import { bikeWheelsFloating } from "./bike-wheels";
import { treesThroughDeck } from "./tree-deck-crown";
import { deckRings, treesByDeck, treesInStructure } from "./tree-structures";
import { cityMeasuredPieces, cityMeasuredTrees, treesBelowMeasured, treesRoofCaptured, treesUnmeasured } from "./tree-heights";
import { cityNamedTrees, treesOfOtherSpecies } from "./tree-species";
import { mixedLampWays, plainLampsByStyled, plainLampsIn } from "./lamp-styles";
import { type PlanGroup, lampsOffBand, pavedAt } from "./lamp-band";
import { type TentMarket, marketsWithoutTents, stallsOffTents, tentsOnBuildings } from "./market-tents";
import { lampsBesideDeck } from "./lamp-deck";
import { litStreetDark } from "./lit-dark";
import { lampsFreestandingInCourtyard, squareStyleLeak } from "./lamp-squares";
import { lampWideStreetOneSide } from "./lamp-sides";
import { SidewalkIndex, kerbsOf } from "../../osm-import/src/props-lit-sides.ts";
import { WallIndex, isCourtyard, isPedestrianSquare } from "../../osm-import/src/courtyards.ts";
import { isLitWay, lampLineOf, litWayGroups } from "../../osm-import/src/props-lit.ts";
import { litWaysOf, loadLitWays, loadKerbRule, loadPropsPlan } from "../../osm-import/src/props-osm.ts";
import { Site } from "../../osm-import/src/props-site.ts";
import { bollardBlocksMouth, kerbBollardDoubleRow, kerbBollardGap } from "./kerb-bollards";
import { inRowArea } from "../../osm-import/src/props-kerb-lines.ts";
import { CHURCH_SURFACE, churchesOverSurface, landmarksAtDefaultHeight, towersAtDefaultHeight, towersSkipped } from "./landmark-heights";
import { BUILDING_SURFACE, buildingsOverSurface } from "./surface-heights";
import { heightUnderNmpt, siteUnderNmpt } from "./height-nmpt";
import { chmAt, dtmAt, loadChms, loadDistrictDtm } from "../../gugik/src/nmpt.ts";
import { heightsOffLod1, landmarksOffLod1, levelsTagLost, lod1Under } from "./height-lod1";
import { flatOverLod2Roof, lod2RidgeAcross, lod2SliverEaves, lod2Under } from "./roof-lod2";
import { bandAcross, lampsOnSteps, stepsNarrowerThanWalls } from "./steps-walls";
import { drawnFlight, stepsAcross, stepsHidden, stepsRunsBare } from "./steps-runs";
import { stepsInclineAgainst } from "./steps-incline";
import { roadDipsOverTunnels } from "./road-tunnel";
import { flightUnderpass, riserOf, stepFaces } from "./steps-faces";
import { flightOffNorm } from "./steps-norm";
import { type GroundedBand, drawnGround, stepsStripLedge, stepsUnderGround } from "./steps-ground";
import { osmStepCount, stepRunOf } from "../../../packages/engine/src/renderer/mapcity/steps-osm";
import { type DrawnBand, stepsCountOsm, stepsLandingOsm, stepsOverGround, stepsTreadSunk } from "./steps-osm";
import { deckSlots } from "./deck-slot";
import { bridgeEndsInSlope } from "./bridge-end-slope";
import { deckSteps } from "./deck-step";
import { groundOverDeck } from "./ground-over-deck";
import { seamGaps } from "./seam-gap";
import { citySeamWorld } from "./seam-world";
import { abutmentSteps } from "./deck-abutment";
import { kerbSteps } from "./deck-kerb";
import { madeFindings, startMade } from "./scan-cache";
import { MAP_TILES_ENV, SCAN_TILES_ENV, idList, scanScope } from "../src/scan-tiles.ts";
import { startKeeping } from "../src/tile-memory.ts";
import { readIndex } from "../../osm-import/src/tile-files.ts";
import { CONTENT_REACH } from "../../../packages/sim/src/content/lublin/content-reach.generated";
import { type MadeKind, cityPatrolLanes, cityWalkBlocked, readSourceOsm } from "./scan-makers";
import { cityChurches, cityFakeTowers, cityTowers, doubleTowers, dwellingTowers, ownTags, towersOffBuilding } from "./landmark-towers";
import { cityCrownsOffSurface } from "./landmark-crowns";
import { churchFakeTowers, dataTops, towersOffNmpt } from "./church-towers";
import { cityOutlinesOffSurface } from "./landmark-outlines";
import { cityColoured, colourFaults, unreadableTags } from "./osm-colour-drawn";
import { EMPTY_STRIPS_KNOWN, bayCarsMisturned, bayCarsOutOfPark, bayStripsEmptyKnown, bayStripsSparse, crowdLanesOnParking, kerbParksOf, kerbStripsOffCarStreets } from "./kerb-bays";
import { SMALL_ALONE_AREA, smallAlone } from "../../osm-import/src/building-alone.ts";
import { belowGround, parseLength } from "../../osm-import/src/building-tags.ts";
import { isTowerTags } from "../../osm-import/src/building-towers.ts";
import { ADDED_AREAS, TAG_CORRECTIONS, correctedLine } from "../../osm-import/src/corrections.ts";
import { withoutReplaced } from "../../osm-import/src/corrections-alchemia.ts";
import { CAR_FREE_WAYS } from "../../osm-import/src/corrections-car-free.ts";
import { deptakCarLanes, deptakStallClear, deptaksOf, roadRetagRows } from "./deptak-checks";
import { orthoSides } from "../../osm-import/src/corrections-kerb.ts";
import { LANDMARK_BUILDINGS } from "../../osm-import/src/landmark-ids.ts";
import { type Line, extractFeatures } from "../../osm-import/src/features.ts";
import { bdotWays } from "../../osm-import/src/streets/bdot-ways.ts";
import { graphDistricts } from "../../osm-import/src/streets/graph-bands.ts";
import { cornerZones } from "./corner-zones";
import { areaSurface, pathWidth, roadWidth } from "../../osm-import/src/ground.ts";
import { oneway } from "../../osm-import/src/markings.ts";
import { OLD_TOWN_RING } from "../../osm-import/src/old-town.ts";
import { lublinDoorWalls } from "../../osm-import/src/door-walls.ts";
import { ENTRANCE_REACH, loadEntrances } from "../../osm-import/src/props-doors.ts";
import { ENTRANCE_ROOM, KEEPS_OFF_ENTRANCES } from "../../osm-import/src/props-entrances.ts";
import { PROP_ZONE, inZone, pavementAt, zoneOf } from "../../osm-import/src/props-zones.ts";
import { SHAPES } from "../../osm-import/src/props-kinds.ts";
import { addressOf } from "../../osm-import/src/labels.ts";
import { geoToWorld, worldToPuwg } from "../../osm-import/src/project.ts";
import { LUBLIN_ANCHOR } from "../../../packages/core/src/world/city-geo.ts";
import { cityVenueBoards } from "../../osm-import/src/venue-boards.ts";
import { CROWD_LANES, CROWD_SPOTS } from "../../../packages/sim/src/content/crowd";
import { ACTIVITY_SPOTS } from "../../../packages/sim/src/content/activity-spots";
import { FARA_RUIN_AREA, FARA_RUIN_IDS } from "../../../packages/sim/src/content/lublin/fara-pad";
import { INTERIORS, interiorAt } from "../../../packages/sim/src/content/interior-areas";
import { CLINIC_DOOR, KOI_DOOR } from "../../../packages/sim/src/content/interiors";
import { CAPSULE_DOOR, CAPSULE_SITE } from "../../../packages/sim/src/content/capsule-room";
import { furnitureNear } from "../../../packages/sim/src/content/furniture-index";
import { BOLLARD, alongSegment, anchors, chainSegments, chainThrough, distanceToPiece, furniturePrisms, furnitureRadius, solidRadius, turnLocal } from "../../../packages/sim/src/content/lublin/furniture";
import { CANOPY_POST, LUBLIN_CHUNKS, LUBLIN_STREET_PROPS, buildingView, canopyPosts, isLandmark } from "../../../packages/sim/src/content/lublin";
import { LUBLIN_CONSTRUCTION_SITES } from "../../../packages/sim/src/content/lublin/construction";
import { crossesWalk, walkBox } from "../../osm-import/src/props-rows.ts";
import { SpatialHash } from "../../../packages/core/src/math/spatial-hash.ts";
import { ROAD_CHAINS, type RoadChain, chainsOf, polylineLength, surfaceLiftAt, surfacesAt, trafficPiecesOf } from "../../../packages/sim/src/content/lublin/roads";
import { clearedBuilding } from "../../../packages/sim/src/content/cleared-buildings";
import { CLEARED, CLEARED_BUILDINGS, FLIGHT_RAMPS, GATE_PASSAGES, MAP_CHUNKS, PADS, PASSAGES, ROOM_SITES, rawHeight } from "../../../packages/sim/src/content/lublin/sites";
import { W3_BARRIERS, W3_UNSEEN_WALLS } from "../../../packages/sim/src/content/tessen-w3";
import { W3_BASIN, W3_BASIN_MOUTH } from "../../../packages/sim/src/content/tessen-w3/site";
import { type SolidBox, isWater, padsInWater, padsNotLevel, pathsCutByCleared, propsInWater, unseenWallsOnDeck } from "./w3-checks";
import { ALCHEMIA_RAMPS } from "../../../packages/sim/src/content/alchemia/terraces";
import { mapHeight } from "../../../packages/sim/src/content/lublin/shape";
import { groundY, surfaceY, w3Grid } from "../../../packages/sim/src/content/lublin/terrain";
import { BRIDGE_DECKS, bridgeDeckAt } from "../../../packages/sim/src/content/lublin/decks";
import { STREET_PROPS_ON_WALLS, WORLD_CHUNKS, WORLD_SCENERY } from "../../../packages/sim/src/content/world-map";
import { worldSceneryId } from "../../../packages/sim/src/presentation/world-scenery";
import { DECK_DEPTH, DECK_HEADROOM, type GroundDeck, deckAt, deckHeight, makeDeck } from "../../../packages/sim/src/world/deck";
import { GroundField } from "../../../packages/sim/src/world/ground";
import { type Prism, circleTouchesPrism, makePrism, prismsAt } from "../../../packages/sim/src/world/prism";
import { STEP_HEIGHT, groundAt } from "../../../packages/sim/src/systems/movement-system";
import { PARKED_CARS, SURFACE_PARKS } from "../../../packages/sim/src/content/parked-cars";
import { overlappingPairs } from "../../../packages/sim/src/content/parked-clash";
import { BREAKLINES, breaklineDistance } from "../../../packages/sim/src/content/lublin/breaklines";
import { GAME_PROPS, WORLD_STREET_PROPS, clearOfGame } from "../../../packages/sim/src/content/street-props";
import { WORLD_BARRIERS } from "../../../packages/sim/src/content/world-barriers";
import { crossingBands, inCrossingBand } from "../../../packages/sim/src/content/lublin/crossing-bands";
import { alchemiaRampLanes, streetSegments } from "../../../packages/sim/src/content/traffic-ramp";
import { rampCarsOffLane } from "./ramp-cars";
import { CAR_MODELS, MIN_ROUTE, TRAFFIC_ROUTES, type TrafficRoute, chainIdsOf, cityRoutes, pointAt, projectOn, roadHalfWidth, trafficLanes } from "../../../packages/sim/src/content/traffic";
// The net made from the whole city here (ADR-0115 B3c5c2): the game reads `TRAFFIC_ROUTES` from the map tiles.
const CITY_ROUTES = cityRoutes();
const TRAFFIC_LANES = trafficLanes();

/**
 * The glitch scan (ADR-0054): the map's known kinds of glitch found over the whole city, each
 * finding keyed by its place (`src/scan-keys.ts`: the chunk and the place on the kind's grid) and
 * checked against the kind's known keys in `baseline/<kind>.txt`. A new key fails, even when the
 * kind's sum comes down; a key gone is a fix, and `GLITCH_BASELINE=update` removes it from the
 * base (it never adds one); `GLITCH_BASELINE=accept` takes the new keys in and prints them, for a
 * raise made on purpose (README.md).
 * Each finding's place goes to `reports/glitch-scan.json` for the hunters (ADR-0054).
 */

type Finding = { readonly at: string; readonly what: string };

/** The scan's base, a file of known keys a kind (`src/scan-base.ts`). */
const BASE = join(__dirname, "baseline");
/** The map data the city is generated from (ADR-0042), for what the import may lose. */
const SOURCE_OSM = readSourceOsm();
/** The map's foot paths, not the sidewalks mapped along the streets (`crossing-off-path`). */
const FOOT_PATHS = () =>
  [...SOURCE_OSM.ways.values()]
    .filter((w) => ["footway", "path", "cycleway"].includes(w.tags?.highway ?? "") && w.tags?.footway !== "sidewalk" && w.tags?.area !== "yes")
    .map((w) => w.nodes.flatMap((id) => (SOURCE_OSM.nodes.has(id) ? [geoToWorld(SOURCE_OSM.nodes.get(id)!.lat, SOURCE_OSM.nodes.get(id)!.lon)] : [])).map((p) => [p.x, p.z] as const));
/** The map's crossing ways (`footway=crossing`): a zebra on one is square to its street at a junction too (`crossing-shape-skew`). */
const CROSSING_WAYS = () =>
  [...SOURCE_OSM.ways.values()]
    .filter((w) => w.tags?.footway === "crossing")
    .map((w) => w.nodes.flatMap((id) => (SOURCE_OSM.nodes.has(id) ? [geoToWorld(SOURCE_OSM.nodes.get(id)!.lat, SOURCE_OSM.nodes.get(id)!.lon)] : [])).map((p) => [p.x, p.z] as const));
/** The structures the import keeps trees out of (`loadStructures`: the map caught up with its finished sites, G-872), read once. */
let importStructures: ReturnType<typeof loadStructures> | undefined;
const IMPORT_STRUCTURES = () => (importStructures ??= loadStructures());
/** The kerb fills' world (`kerb-fill.ts`), built once for both of its checks. */
let fillWorld: ReturnType<typeof cityFillWorld> | undefined;
const FILL_WORLD = () => (fillWorld ??= cityFillWorld(SOURCE_OSM));
/** The chunks' ground on the 0.25 m raster of ADR-0078 (`ground-strips.ts`), laid once for both of its checks. */
let stripRasters: ReturnType<typeof stripRaster>[] | undefined;
const STRIP_RASTERS = () => (stripRasters ??= MAP_CHUNKS.map(stripRaster));
/** A check's findings computed once: `frontage-bare` leaves the squares of the other kinds of bare ground to them. */
const once = <T>(f: () => T): (() => T) => {
  let v: { readonly value: T } | undefined;
  return () => (v ??= { value: f() }).value;
};
/** `landuse-bare`'s world, its raster laid once for the checks that leave its cells to it (G-1689). */
const LANDUSE_WORLD = once(() => cityLanduseWorld(SOURCE_OSM));
const LANDUSE_BARE = once(() => landuseBare(LANDUSE_WORLD()));
const KERB_GAP_BARE = once(() => kerbGapBare(cityKerbWorld(SOURCE_OSM, LANDUSE_WORLD())));
/** The city's paving as drawn, and its overlapping pairs laid where they meet (`paving-overlap-step`). */
const PAVING_LAID = once(() => {
  const drawn = drawnPieces(WORLD_SCENERY, groundY);
  return { drawn, laid: laidPairs(drawn) };
});
const GROUND_STRIP_GAP = once(() => groundStripGap(STRIP_RASTERS(), inBuilding));
/** The deptaki the game made of car streets (`CAR_FREE_WAYS`), as the map draws them, with their carriageway's width. */
const DEPTAKS = once(() => deptaksOf(CAR_FREE_WAYS, extractFeatures(SOURCE_OSM).lines, (l) => roadWidth(correctedLine(l).tags)));
const KERB_STRIP_BARE = once(() =>
  kerbStripBare({
    lines: withoutReplaced(extractFeatures(SOURCE_OSM)).lines.map((l) => correctedLine(l)),
    carriageways: CARRIAGEWAYS,
    roadWidth,
    surfacesAt,
    inBuilding,
    deep: (x, z) => MAP_CHUNKS.some(({ bounds: b }) => x > b.minX + 3 && x < b.maxX - 3 && z > b.minZ + 3 && z < b.maxZ - 3),
  }),
);
const cars = TRAFFIC_ROUTES.filter((r) => r.use !== "deliveries");
/** The car lanes one by one, before the junctions join them into routes (ADR-0055): sampled from each lane's own start. */
const carLanes = TRAFFIC_LANES.filter((r) => r.use !== "deliveries");
const carStreets = ROAD_CHAINS.filter((c) => c.use === "cars");
/** The side streets cars park along (ADR-0050). */
const kerbStreets = carStreets.filter((c) => c.kind === "residential" || c.kind === "tertiary" || c.kind === "unclassified");

/** Samples along a lane every `step` metres. */
const along = (r: TrafficRoute, step: number) => {
  const out: { x: number; z: number; s: number }[] = [];
  for (let s = 0; s < r.length; s += step) {
    const p = pointAt(r.points, s);
    out.push({ x: p.x, z: p.z, s });
  }
  return out;
};

/** Is (x, z) in a passage cut through a building (ADR-0048)? */
const inPassage = (x: number, z: number) =>
  PASSAGES.some((p) => {
    return segmentDistance(x, z, p.from.x, p.from.z, p.to.x, p.to.z) < p.width / 2;
  });

/** The outlines of a passage's building (worked out on first use: `worldOutline` comes later in the file). */
const passageRings = (() => {
  const memo = new Map<string, Pt[][]>();
  return (id: string) => memo.get(id) ?? memo.set(id, MAP_CHUNKS.flatMap((c) => c.buildings).filter((b) => b.id === id).map((b) => worldOutline(b))).get(id)!;
})();

/** Where (x, z) is along a passage and how far off its axis, when the axis there runs under the passage's building; else null. */
const underVault = (p: (typeof PASSAGES)[number], x: number, z: number): { s: number; off: number } | null => {
  const len = Math.hypot(p.to.x - p.from.x, p.to.z - p.from.z);
  const [ux, uz] = [(p.to.x - p.from.x) / len, (p.to.z - p.from.z) / len];
  const s = (x - p.from.x) * ux + (z - p.from.z) * uz;
  const off = (x - p.from.x) * uz - (z - p.from.z) * ux;
  if (s < 0 || s > len || Math.abs(off) > p.width / 2 + 3) return null;
  const axis = { x: p.from.x + ux * s, z: p.from.z + uz * s };
  return passageRings(p.building).some((r) => pointInRing(axis, r)) ? { s, off } : null;
};

/** The statues of Plac Litewski among the landmarks of the curator's audits; the buildings are `LANDMARK_BUILDINGS` of the import. */
const LANDMARK_MONUMENTS = ["n481952877", "n481952879", "n481952880"];

/** The groups whose lines the lamps stand along: the plan with the `lit` rule's, and every lit way the rule may lamp (`lamp-off-band`, `lamp-beside-deck`). */
let lampPlan: PlanGroup[] | undefined;
const LAMP_PLAN = (): PlanGroup[] => {
  if (lampPlan) return lampPlan;
  const plan = loadPropsPlan();
  return (lampPlan = [...plan.items, ...litWayGroups(plan, loadLitWays())]);
};
/** The surfaces a lamp of the plan stands on or beside (`lamp-off-band`). */
const PAVED: ReadonlySet<string> = new Set(["road", "crossing", "sidewalk", "square", "cobble", "footway", "steps"]);
const near = (x: number, z: number) => `${x.toFixed(0)},${z.toFixed(0)}`;

/** The ground dug out of the chunks (`GroundCut`) and their rooms in the ground (`GroundVault`, with their walls): W-3's basement and culvert (ADR-0082 stage 2). */
const CHUNK_CUTS = WORLD_CHUNKS.flatMap((c) => c.cuts ?? []);
const CHUNK_VAULTS = WORLD_CHUNKS.flatMap((c) => c.vaults ?? []);
const inBounds = (b: { minX: number; maxX: number; minZ: number; maxZ: number }, x: number, z: number) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ;
/** The ground a block whose bottom is at `bottom` stands on: a cut's floor, a room's in the ground deep under the terrain, or the terrain. */
const standingGround = (x: number, z: number, bottom: number): number => {
  const cut = CHUNK_CUTS.find((c) => inBounds(c.bounds, x, z));
  if (cut) return cut.floor;
  const terrain = groundY(x, z);
  const vault = bottom < terrain - 1 ? CHUNK_VAULTS.find((v) => inBounds(v.bounds, x, z)) : undefined;
  return vault ? vault.floor : terrain;
};
/** The street furniture with a height of its own, not the ground's (`street-prop-off-ground`). */
const OWN_HEIGHT: ReadonlySet<string> = new Set(["door", "figure", "sticker", "graffiti", "house-plate", "drain-grate"]);

/** The game's ground, NaN off the map's chunks (where `groundY` is 0, no ground of the map). */
const onMapGround = (x: number, z: number): number =>
  MAP_CHUNKS.some(({ bounds: b }) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) ? groundY(x, z) : Number.NaN;

/** The wall lantern's model, plate and arm and lantern, in the piece's frame. */
const LANTERN_MODEL = (() => {
  const p = lampWallLantern(0).sink.positions;
  const out: { x: number; y: number; z: number }[] = [];
  for (let k = 0; k < p.length; k += 3) out.push({ x: p[k]!, y: p[k + 1]!, z: p[k + 2]! });
  return out;
})();
/** The lantern of the wall lantern's model (its points over 0.5 m out from the wall plate). */
const LANTERN_HEAD = LANTERN_MODEL.filter((v) => v.z > 0.5);
const inMap = (x: number, z: number) => MAP_CHUNKS.some((c) => x > c.bounds.minX + 1 && x < c.bounds.maxX - 1 && z > c.bounds.minZ + 1 && z < c.bounds.maxZ - 1);
const onChunk = (x: number, z: number) => MAP_CHUNKS.some(({ bounds: b }) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ);
/** How far the import's simplified axis of a footway (`simplifyLine`, 0.5 m) lies off the mapped one in the city (m): 0.09 m at most by the parked cars. */
const AXIS_SLACK = 0.1;
/** Distance from (x, z) to the segment a-b. */
const segmentGap = (x: number, z: number, a: { x: number; z: number }, b: { x: number; z: number }) => segmentDistance(x, z, a.x, a.z, b.x, b.z);
/** Is (x, z) more than `m` from the map's edge (the chunks' seams inside it aside)? */
const deepInMap = (x: number, z: number, m: number) => [-m, 0, m].every((a) => [-m, 0, m].every((b) => onChunk(x + a, z + b)));

/** Is (x, z) inside a flat outline `[x0, z0, …]` placed at (ox, oz)? */
// Not `pointInRingEvenOdd` of core: the same rule, but on a flat outline moved by (ox, oz) as it goes, without a ring of points made for it.
const inOutline = (x: number, z: number, flat: readonly number[], ox: number, oz: number) => {
  let inside = false;
  for (let i = 0, j = flat.length - 2; i < flat.length; j = i, i += 2) {
    const xi = flat[i]! + ox;
    const zi = flat[i + 1]! + oz;
    const xj = flat[j]! + ox;
    const zj = flat[j + 1]! + oz;
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
};

type Rect = (typeof CLEARED_BUILDINGS)[number];

/** Square metres of a rectangle covered by a building's outline, sampled every 0.5 m. */
const coveredArea = (r: Rect, flat: readonly number[], ox: number, oz: number) => {
  // A point off the outline's bounds is outside it (G-409): only those within them are tested,
  // and a rectangle clear of them covers nothing. A hair over, past any rounding of the test.
  const b = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  for (let i = 0; i + 1 < flat.length; i += 2) {
    b.minX = Math.min(b.minX, flat[i]! + ox - 1e-6);
    b.maxX = Math.max(b.maxX, flat[i]! + ox + 1e-6);
    b.minZ = Math.min(b.minZ, flat[i + 1]! + oz - 1e-6);
    b.maxZ = Math.max(b.maxZ, flat[i + 1]! + oz + 1e-6);
  }
  if (r.maxX < b.minX || r.minX > b.maxX || r.maxZ < b.minZ || r.minZ > b.maxZ) return 0;
  let n = 0;
  for (let x = r.minX + 0.25; x < r.maxX; x += 0.5) {
    if (x < b.minX || x > b.maxX) continue;
    for (let z = r.minZ + 0.25; z < r.maxZ; z += 0.5) if (z >= b.minZ && z <= b.maxZ && inOutline(x, z, flat, ox, oz)) n++;
  }
  return n * 0.25;
};

/** The square metres of a building's outline, sampled over its bounds. */
const outlineArea = (flat: readonly number[], ox: number, oz: number) => {
  const xs = flat.filter((_, i) => i % 2 === 0).map((x) => x + ox);
  const zs = flat.filter((_, i) => i % 2 === 1).map((z) => z + oz);
  return coveredArea({ minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) }, flat, ox, oz);
};

type Pt = { readonly x: number; readonly z: number };
type Poly = readonly Pt[];

/** The convex hull of points (monotone chain). */
const hull = (pts: Poly): Pt[] => {
  const s = [...pts].sort((a, b) => a.x - b.x || a.z - b.z);
  const cross = (o: Pt, a: Pt, b: Pt) => (a.x - o.x) * (b.z - o.z) - (a.z - o.z) * (b.x - o.x);
  const half = (list: Poly) => {
    const out: Pt[] = [];
    for (const p of list) {
      while (out.length >= 2 && cross(out[out.length - 2]!, out[out.length - 1]!, p) <= 0) out.pop();
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(s), ...half([...s].reverse())];
};

/** The ground a piece takes in world metres: the hull of its solid's parts (a stall's posts with the space under its canvas). */
const footprint = (i: StreetPropItem) => hull(furniturePrisms(i).flatMap((p) => p.points.map((q) => ({ x: i.x + q.x, z: i.z + q.z }))));

/** How deep two convex polygons run into each other (m), by separating axes; 0 when apart. */
const depth = (a: Poly, b: Poly) => {
  let least = Infinity;
  for (const poly of [a, b])
    for (let k = 0; k < poly.length; k++) {
      const p = poly[k]!;
      const q = poly[(k + 1) % poly.length]!;
      const len = Math.hypot(q.x - p.x, q.z - p.z) || 1;
      const nx = -(q.z - p.z) / len;
      const nz = (q.x - p.x) / len;
      const sa = a.map((v) => v.x * nx + v.z * nz);
      const sb = b.map((v) => v.x * nx + v.z * nz);
      least = Math.min(least, Math.min(Math.max(...sa), Math.max(...sb)) - Math.max(Math.min(...sa), Math.min(...sb)));
      if (least <= 0) return 0;
    }
  return least;
};

/** A building's outline in world points. */
const worldOutline = (b: { readonly x: number; readonly z: number; readonly outline: readonly number[] }): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i + 1 < b.outline.length; i += 2) out.push({ x: b.outline[i]! + b.x, z: b.outline[i + 1]! + b.z });
  return out;
};

/** The gap between two outlines (m): the shortest from a corner of one to an edge of the other. */
const outlineGap = (a: Poly, b: Poly) => {
  let d = Infinity;
  for (const [from, to] of [[a, b], [b, a]] as const)
    for (const p of from)
      for (let k = 0; k < to.length; k++) {
        const q = to[k]!;
        const r = to[(k + 1) % to.length]!;
        d = Math.min(d, segmentDistance(p.x, p.z, q.x, q.z, r.x, r.z));
      }
  return d;
};

/** The gap between two outlines (m), 0 where one reaches into the other. */
const ringGap = (a: Poly, b: Poly) => (a.some((p) => pointInRing(p, b)) || b.some((p) => pointInRing(p, a)) ? 0 : outlineGap(a, b));

/** The tiers of a building's superstructure as the renderer stacks them (ADR-0051). */
const tiersOf = (view: Extract<ReturnType<typeof buildingView>, { kind: "building" }>, b: { readonly x: number; readonly y: number; readonly z: number }, outline: Poly, id: number) =>
  stackTiers(facadeFrame(mapBuilding(id, { ring: cleanRing(outline), view, at: { x: b.x, y: b.y, z: b.z } }, () => null), () => null));

const overlaps = (a: Rect, b: Rect) => a.minX < b.maxX && b.minX < a.maxX && a.minZ < b.maxZ && b.minZ < a.maxZ;

/** The game's solid blocks standing on the ground (not interiors, awnings or decks) in the rectangles that clear the map's buildings. */
const setPieceBlocks: readonly Rect[] = GAME_PROPS.flatMap((p) => {
  if (p.view.kind !== "block" || !p.solid || p.interior || p.center.y - p.view.size.y / 2 - groundY(p.center.x, p.center.z) > 0.5) return [];
  const r = { minX: p.center.x - p.view.size.x / 2, maxX: p.center.x + p.view.size.x / 2, minZ: p.center.z - p.view.size.z / 2, maxZ: p.center.z + p.view.size.z / 2 };
  return CLEARED_BUILDINGS.some((c) => overlaps(c, r)) ? [r] : [];
});

/** The road chains (by index) with a car lane: a lane's id names its chain, two when it turns round onto another. */
/** The mouths of the zebra crossings (G-032). */
const BANDS = crossingBands(MAP_CHUNKS);

/** The risers of a map steps surface as the renderer draws it on the game's ground (`groundY`): each one's height, metres, and its middle. */
const risersOf = (outline: readonly number[]) => {
  const ring: Pt[] = [];
  for (let i = 0; i + 1 < outline.length; i += 2) ring.push({ x: outline[i]!, z: outline[i + 1]! });
  return stepFaces(ring, groundY).flatMap((f) => (f.up ? [] : [riserOf(f)]));
};
let drawnFlights: { id: string; band: DrawnBand }[] | null = null;
/** Every band of map steps as the renderer draws it on the game's ground (`groundY`), its chunk's id with it. */
const DRAWN_FLIGHTS = () =>
  (drawnFlights ??= MAP_CHUNKS.flatMap((c) =>
    c.ground
      .filter((g) => g.surface === "steps")
      .map((g) => {
        const ring = worldOutline({ x: 0, z: 0, outline: g.outline });
        return { id: c.id, band: { ring, faces: stepFaces(ring, groundY) } };
      }),
  ));
let groundedFlights: GroundedBand[] | null = null;
/** Every band of map steps as the renderer draws it on the ground it draws it on, breaklines and finer cells with it (`drawnGround`). */
const GROUNDED_FLIGHTS = () => (groundedFlights ??= ((h) => DRAWN_FLIGHTS().map(({ band: { ring } }) => ({ ring, faces: stepFaces(ring, h) })))(drawnGround()));
const groundOfPt = (p: Pt) => groundY(p.x, p.z);
const onChunkPt = (p: Pt) => MAP_CHUNKS.some(({ bounds: b }) => p.x >= b.minX && p.x <= b.maxX && p.z >= b.minZ && p.z <= b.maxZ);
/** The heights of the risers of a map steps surface, metres (`risersOf`). */
const riserHeights = (outline: readonly number[]) => risersOf(outline).map((r) => r.h);
/** A riser of a flight of steps taller than this is a wall in the flight, not a step (m): outdoor steps rise 0.15–0.18 m. */
const TALL_RISER = 0.5;

/** The ground the simulation walks (ADR-0043, ADR-0053), terrain and decks of every chunk. */
const FIELD = new GroundField(WORLD_CHUNKS);
/** The bridges: decks whose bounds touch are pieces of one bridge (its carriageways, its sidewalks, its chunks). */
const BRIDGES = (() => {
  const decks = [...BRIDGE_DECKS.values()].flat();
  const near = (a: GroundDeck, b: GroundDeck) => a.box.minX <= b.box.maxX + 1 && b.box.minX <= a.box.maxX + 1 && a.box.minZ <= b.box.maxZ + 1 && b.box.minZ <= a.box.maxZ + 1;
  const groups: GroundDeck[][] = [];
  for (const d of decks) {
    const joined = groups.filter((g) => g.some((e) => near(e, d)));
    groups.splice(0, groups.length, ...groups.filter((g) => !joined.includes(g)), [...joined.flat(), d]);
  }
  return groups;
})();
/** The nodes of the map's bridges' ways: a way sharing one is joined to the bridge there. */
const BRIDGE_NODES: ReadonlySet<number> = new Set([...SOURCE_OSM.ways.values()].flatMap((w) => (w.tags?.bridge && w.tags.bridge !== "no" ? w.nodes : [])));
/** A map way's points every half metre, world x and z. */
const wayPoints = (nodes: readonly number[]) => {
  const pts = nodes.flatMap((id) => {
    const n = SOURCE_OSM.nodes.get(id);
    return n ? [geoToWorld(n.lat, n.lon)] : [];
  });
  return pts.slice(1).flatMap((b, i) => {
    const a = pts[i]!;
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.5));
    return Array.from({ length: n }, (_, k) => ({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n }));
  });
};

/** The game's solids standing in the city (its buildings, walls and street furniture), as prisms. */
const SOLIDS: readonly Prism[] = WORLD_CHUNKS.flatMap((c) =>
  [...c.props, ...(c.street ?? [])].flatMap((p) => {
    if (!p.solid) return [];
    if (p.prisms) return prismsAt(p.prisms, p.center);
    if (p.view.kind !== "block") return [];
    const { x, y, z } = p.view.size;
    const o = p.center;
    return [makePrism([{ x: o.x - x / 2, z: o.z - z / 2 }, { x: o.x + x / 2, z: o.z - z / 2 }, { x: o.x + x / 2, z: o.z + z / 2 }, { x: o.x - x / 2, z: o.z + z / 2 }], o.y - y / 2, o.y + y / 2)];
  }),
);
/** A walker's body: radius, the step it climbs and its height (m). */
const BODY = { r: 0.38, step: 0.45, height: 1.8 };

/**
 * Can a walker get on the game's ground from a to b, keeping within `grow` metres of the box of
 * the two? A flood fill on a 0.25 m grid of the places its body fits; "closed" when a or b has
 * no such place within 2 m (they stand in a solid), else whether b is reached.
 */
const walkable = (a: Pt, b: Pt, grow: number): "ok" | "cut" | "closed" => {
  const cell = 0.25;
  const minX = Math.min(a.x, b.x) - grow;
  const minZ = Math.min(a.z, b.z) - grow;
  const nx = Math.ceil((Math.abs(a.x - b.x) + 2 * grow) / cell);
  const nz = Math.ceil((Math.abs(a.z - b.z) + 2 * grow) / cell);
  const near = SOLIDS.filter((p) => p.box.max.x > minX - 1 && p.box.min.x < minX + nx * cell + 1 && p.box.max.z > minZ - 1 && p.box.min.z < minZ + nz * cell + 1);
  const free = new Uint8Array(nx * nz);
  for (let i = 0; i < nx; i++)
    for (let k = 0; k < nz; k++) {
      const x = minX + i * cell;
      const z = minZ + k * cell;
      const y = FIELD.heightAt(x, z);
      free[k * nx + i] = near.some((p) => p.top > y + BODY.step && p.bottom < y + BODY.height && circleTouchesPrism(p, x, z, BODY.r)) ? 0 : 1;
    }
  const start = (p: Pt) => {
    let best = -1;
    let d = 2;
    for (let v = 0; v < free.length; v++) {
      const e = Math.hypot(minX + (v % nx) * cell - p.x, minZ + Math.floor(v / nx) * cell - p.z);
      if (free[v] && e <= d) [best, d] = [v, e];
    }
    return best;
  };
  const s = start(a);
  const t = start(b);
  if (s < 0 || t < 0) return "closed";
  const seen = new Uint8Array(nx * nz);
  const queue = [s];
  seen[s] = 1;
  while (queue.length > 0) {
    const v = queue.pop()!;
    if (v === t) return "ok";
    const i = v % nx;
    const k = Math.floor(v / nx);
    for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const u = (k + dk) * nx + i + di;
      if (i + di < 0 || i + di >= nx || k + dk < 0 || k + dk >= nz || !free[u] || seen[u]) continue;
      seen[u] = 1;
      queue.push(u);
    }
  }
  return "cut";
};

/** A way of the map under ground or under a roof: a tunnel, a cellar's corridor, a covered lane. */
const tunnelled = (t: Readonly<Record<string, string>>) => t.tunnel === "yes" || t.covered === "yes" || Number(t.layer ?? 0) < 0;

const laneChains = new Set(TRAFFIC_ROUTES.filter((r) => r.use === "cars").flatMap((r) => chainIdsOf(r.id)));

/** Top of what the renderer draws at (x, z): the ground and the highest paving of its level there (a bridge's deck or the terrain). */
const drawnAt = (x: number, z: number) => {
  const y = groundY(x, z);
  return y + surfaceLiftAt(x, z, bridgeDeckAt(x, z) === y);
};

/** Every vehicle standing still: parked cars and set pieces' car, van and wreck blocks, with the drawn surface under a 3 x 3 grid of the footprint. */
const standingVehicles = (() => {
  let memo: { at: string; what: string; bottom: number; under: number[] }[] | null = null;
  const grid = (x: number, z: number, ax: number, az: number, bx: number, bz: number) =>
    [-0.5, 0, 0.5].flatMap((a) => [-0.5, 0, 0.5].map((b) => drawnAt(x + ax * a + bx * b, z + az * a + bz * b)));
  return () => {
    memo ??= [
      ...PARKED_CARS.map((c) => {
        const { width, length } = VEHICLE_SIZE[c.model];
        const fx = Math.sin(c.yaw);
        const fz = Math.cos(c.yaw);
        return { at: near(c.x, c.z), what: c.model, bottom: c.y, under: grid(c.x, c.z, fz * width, -fx * width, fx * length, fz * length) };
      }),
      ...GAME_PROPS.flatMap((p) => {
        const style = p.view.kind === "block" ? p.view.skin?.style : undefined;
        if (p.view.kind !== "block" || (style !== "car" && style !== "van" && style !== "wreck")) return [];
        const { x, y, z } = p.view.size;
        return [{ at: near(p.center.x, p.center.z), what: style, bottom: p.center.y - y / 2, under: grid(p.center.x, p.center.z, x, 0, 0, z) }];
      }),
    ];
    return memo;
  };
})();

/** The map buildings' signs of these kinds in another building (G-157, G-159). */
const signsIn = (kinds: readonly number[]): Finding[] =>
  signsInNeighbours()
    .filter((s) => kinds.includes(s.kind))
    .map((s) => ({ at: near(s.x, s.z), what: `${s.building} kind ${s.kind} at y ${s.y.toFixed(1)} in ${s.neighbour} (${s.points} points)` }));

/** Tag values of things on a facade or in the paving, not free-standing (G-149). */
const FLAT_ART = new Set(["plaque", "stolperstein", "mural", "mosaic", "graffiti", "relief"]);

/** Do a monument's tags bear out its shape (`monument-shape-off-tags`)? */
const tagsBearOut = (shape: string, t: Readonly<Record<string, string>>): boolean => {
  if (FLAT_ART.has(t.memorial ?? "") || FLAT_ART.has(t.artwork_type ?? "")) return false;
  const kozio = /kozio/i.test(t.name ?? "");
  if (shape === "obelisk") return t.memorial === "obelisk" || /obelisk|unii/i.test(t.name ?? "");
  if (shape === "figure") return !kozio && (["statue", "bust"].includes(t.memorial ?? "") || ["statue", "bust", "sculpture"].includes(t.artwork_type ?? ""));
  if (shape === "koziolek") return kozio;
  if (shape === "abstract") return !kozio && t.artwork_type === "sculpture";
  return true;
};

/**
 * The sidewalks of every street with a carriageway (cars and the morning's deliveries), profiled
 * station by station and cut at junctions and the map's edge (`sidewalk-kinds.ts`), once for the
 * four kinds of their uniformity (the user's decision of 26.11).
 */
const SIDEWALKS = (() => {
  let memo: ReturnType<typeof sidewalkStretches> | null = null;
  return () => {
    if (memo) return memo;
    const streets = ROAD_CHAINS.map((c, i) => ({ id: `${c.name || c.kind}#${i}`, kind: c.kind, points: c.points.map(([x, z]) => ({ x, z })), reach: Math.max(...c.half.map((h) => Math.max(h[0], h[1]))) }));
    const district = (x: number, z: number) => MAP_CHUNKS.find((c) => x > c.bounds.minX + 1 && x < c.bounds.maxX - 1 && z > c.bounds.minZ + 1 && z < c.bounds.maxZ - 1)?.id.replace(/-\d+-\d+$/, "");
    // In the districts on the street graph a junction's corner reaches as the graph rounds it (ADR-0104, the user's decision of 26.11).
    const graph = graphDistricts();
    const corners = graph.size === 0 ? [] : cornerZones(streets).filter((c) => graph.has(district(c.x, c.z) ?? ""));
    const ground = { surfaces: surfacesAt, lift: (x: number, z: number) => surfaceLiftAt(x, z, false), building: inBuilding };
    // The squares and pedestrian areas of the map (`areaSurface`: square, cobble): their paving meets the kerb as mapped.
    const places = extractFeatures(SOURCE_OSM)
      .areas.flatMap((a) => {
        const surface = areaSurface(a.tags);
        return surface === "square" || surface === "cobble" ? [{ surface, ring: a.ring, box: { minX: Math.min(...a.ring.map((q) => q.x)), maxX: Math.max(...a.ring.map((q) => q.x)), minZ: Math.min(...a.ring.map((q) => q.z)), maxZ: Math.max(...a.ring.map((q) => q.z)) } }] : [];
      });
    const mapped = (x: number, z: number, surface: GroundSurface) =>
      places.some((p) => p.surface === surface && x >= p.box.minX && x <= p.box.maxX && z >= p.box.minZ && z <= p.box.maxZ && pointInRing({ x, z }, p.ring));
    return (memo = sidewalkStretches(ground, { district, junction: junctionTest(streets, corners), mapped }, streets));
  };
})();

/** The low patrols' lanes (ADR-0058 stage 7b) as the renderer plans them from the whole scenery, once. */
const PATROL_LANES = (() => {
  let memo: readonly PatrolLane[] | null = null;
  return () => (memo ??= cityPatrolLanes());
})();

/** The map's solid furniture as drawn (a lamp on a low wall's crown where it stands, G-1122), by 16 m cell, once. */
const drawnFurniture = (() => {
  let memo: SpatialHash<StreetPropItem> | null = null;
  return () => {
    if (memo) return memo;
    memo = new SpatialHash<StreetPropItem>(16);
    for (const i of Object.values(STREET_PROPS_ON_WALLS).flat()) {
      const r = furnitureRadius(i);
      if (r > 0) memo.insert(i, i.x - r, i.z - r, i.x + r, i.z + r);
    }
    return memo;
  };
})();

/** Does a piece of furniture stand on a barrier's crown drawn at its foot, within 2 cm (a lamp on a low wall, G-1122)? Once a piece. */
const onCrown = (() => {
  const memo = new WeakMap<StreetPropItem, boolean>();
  let pieces: readonly StreetPropItem[] | null = null;
  return (f: StreetPropItem): boolean => {
    let on = memo.get(f);
    if (on === undefined) {
      pieces ??= Object.values(WORLD_BARRIERS).flat().filter((p) => p.prop === "barrier");
      const crown = drawnCrown(pieces.filter((p) => Math.abs(p.x - f.x) < 8 && Math.abs(p.z - f.z) < 8), f);
      on = crown !== null && Math.abs(crown - f.y) <= 0.02;
      memo.set(f, on);
    }
    return on;
  };
})();

/** The paving as the renderer drapes it over the terrain (`pool-paving.ts`), once. */
const DRAWN_PAVING = (() => {
  let memo: ((x: number, z: number) => number | null) | null = null;
  return () => (memo ??= drawnPaving(WORLD_SCENERY, groundY));
})();

/** The paint on and by the decks as the cell builder lays it (`deck-paint.ts`), once. */
const DECK_PAINT = (() => {
  let memo: ReturnType<typeof deckPaint> | null = null;
  return () => (memo ??= deckPaint(mapGround(WORLD_SCENERY)));
})();

/** Is (x, z) in a surface car park with aisles (`carParks`, T-352)? Its cars stand in bays off the streets. */
// The surface car parks with their aisles, the map's or laid from the outline (`moduleAisles`), as the parked cars line them.
const inSurfacePark = (x: number, z: number): boolean => SURFACE_PARKS.some((p) => pointInPairRingEvenOdd(x, z, Array.from({ length: p.outline.length / 2 }, (_, i): [number, number] => [p.outline[2 * i]!, p.outline[2 * i + 1]!])));

const CHECKS: Readonly<Record<string, () => Finding[] | Promise<Finding[]>>> = {
  /**
   * A car lane off every road surface (on grass, a square, a pavement), away from the map's edges.
   * Lane by lane, so a junction's join does not move the samples; the joins' arcs, straight on too,
   * have `turn-off-road`. Sampled on the world's 3 m grid (`world-samples.ts`, G-756).
   */
  "car-lane-off-road": () =>
    carLanes.flatMap((r) => lanePieces(r.points, 3).filter((p) => inMap(p.x, p.z) && !surfacesAt(p.x, p.z).some((s) => s === "road" || s === "crossing" || s === "cobble")).map((p) => ({ at: near(p.x, p.z), what: r.id }))),
  /**
   * A point of a lane (every use, on the world's 1 m grid, `world-samples.ts`) with no paving
   * under it at all, or where the ground the simulation walks (`GroundField`) and the map's
   * `groundY` part by over 0.2 m: off the map, where the one takes the nearest chunk and the other
   * 0 (G-138). The edges too, unlike `car-lane-off-road`.
   */
  "lane-off-ground": () =>
    TRAFFIC_LANES.flatMap((r) =>
      lanePieces(r.points, 1)
        .filter((p) => surfacesAt(p.x, p.z).length === 0 || Math.abs(FIELD.heightAt(p.x, p.z) - groundY(p.x, p.z)) > 0.2)
        .map((p) => ({ at: near(p.x, p.z), what: `${r.id} at ${p.s.toFixed(0)}` })),
    ),
  /**
   * A car lane (trolleybuses too) that ends inside the map, more than 6 m from its edge, with no
   * lane starting within 3 m of its end the same way and none it runs on into right there
   * (`lane-dead-end.ts`): its vehicles stop there and wait while the player watches. What is
   * left: the junctions where no other street's lane starts by the end (it runs on through the
   * junction: a turn off the middle of a lane, after ADR-0055), the short
   * laneless chains (G-022) and the one-way streets running into a pedestrian one (G-024, no car
   * street within a junction's reach).
   */
  "lane-dead-end": () => laneDeadEnds(cars, TRAFFIC_ROUTES, (x, z) => deepInMap(x, z, 6)).map((f) => ({ at: near(f.x, f.z), what: f.route.id })),
  /**
   * A car road too short for a lane between two roads of the same kind and way that have one: a
   * hole in the street where its cars stop at a dead end (a street split by a stray name in OSM).
   */
  "car-road-hole": () =>
    carStreets.flatMap((c) => {
      if (polylineLength(c.points) >= MIN_ROUTE) return [];
      const ends = [c.points[0]!, c.points[c.points.length - 1]!];
      const joins = (p: (typeof ends)[number]) =>
        ROAD_CHAINS.some((o) => o !== c && laneChains.has(o.id) && o.kind === c.kind && o.oneway === c.oneway && [o.points[0]!, o.points[o.points.length - 1]!].some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1));
      return ends.every(joins) ? [{ at: near(ends[0]![0], ends[0]![1]), what: `${c.name} ${polylineLength(c.points).toFixed(1)} m` }] : [];
    }),
  /**
   * Two car roads of one name whose ends lie 0.6–8 m apart inside the map, more than 6 m from its
   * edge: a street broken where a chunk seam cut a short piece of it off (G-021).
   */
  "street-seam-gap": () =>
    carStreets.flatMap((c, i) => {
      const ends = (r: RoadChain) => [r.points[0]!, r.points[r.points.length - 1]!];
      return carStreets.slice(i + 1).flatMap((o) => {
        if (o.name !== c.name) return [];
        return ends(c).flatMap((p) =>
          ends(o).flatMap((q) => {
            const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
            return d >= 0.6 && d <= 8 && deepInMap(p[0], p[1], 6) ? [{ at: near(p[0], p[1]), what: `${c.name} ${d.toFixed(1)} m` }] : [];
          }),
        );
      });
    }),
  /**
   * A car street ending within 1 m of a tile's inner seam while a chain of its name goes on across it
   * (`chain-seam-end.ts`, ADR-0115 B3b2): a street cut where the map's tiles meet, its traffic turning round there.
   */
  "chain-seam-end": () => chainSeamEnds(ROAD_CHAINS, MAP_CHUNKS, (c) => tileOfChunk(c.bounds)),
  /**
   * A piece of a street with traffic no chain of its name and use runs along (`chain-piece-uncovered.ts`, ADR-0115 B3b2b):
   * a chunk the tiles' `map` layer leaves out of its street's reach, the street cut short and its traffic never there.
   */
  "chain-piece-uncovered": () => uncoveredPieces(ROAD_CHAINS, MAP_CHUNKS.map((c) => ({ id: c.id, pieces: trafficPiecesOf(c) }))),
  /**
   * The same per chunk (ADR-0115 B3b3, K2b of the curator's review of #1409): a chunk's pieces against the chains the
   * chunk asks for (`chainsOf`), the path a part of the city takes, which the whole map's chains do not check.
   */
  "chain-piece-uncovered-chunk": () => MAP_CHUNKS.flatMap((c) => uncoveredPieces(chainsOf(c), [{ id: c.id, pieces: trafficPiecesOf(c) }])),
  /**
   * A car street ending within 1 m of a chunk's seam while a chain of its name goes on across it (`chain-seam-end.ts`,
   * ADR-0115 B3b3, K1 of the curator's review of #1406): a street cut where two chunks meet, inside a tile too.
   */
  "chain-seam-end-chunk": () => chainSeamEnds(ROAD_CHAINS, MAP_CHUNKS, (c) => c.id),
  /** A lane through a building's solid (a delivery van too), its passages aside, on the world's 1 m grid (`world-samples.ts`). */
  "lane-in-building": () => TRAFFIC_ROUTES.flatMap((r) => lanePieces(r.points, 1).filter((p) => inBuilding(p.x, p.z) && !inPassage(p.x, p.z)).map((p) => ({ at: near(p.x, p.z), what: r.id }))),
  /**
   * A turn of a route (round before a block or at a dead end) or an arc from lane to lane at a
   * junction (ADR-0055, straight on too) with a point off every road surface or in a building,
   * every quarter metre. Alchemia's driveway, ramp and P-1 (a route's `ownWay`) are the set
   * piece's own, off the map's paving (`ramp-car-off-lane` and `traffic-ramp.test.ts` keep them).
   */
  "turn-off-road": () =>
    cars.flatMap((r) =>
      [...(r.turns ?? []), ...(r.arcs ?? []).filter(([a]) => !r.turns?.some(([x]) => x === a))].flatMap(([a, b]) => {
        for (let s = a; s <= b; s += 0.25) {
          if (r.ownWay?.some(([x, y]) => s >= x && s <= y)) continue;
          const p = pointAt(r.points, s);
          const road = surfacesAt(p.x, p.z).some((k) => k === "road" || k === "crossing" || k === "cobble");
          if (inMap(p.x, p.z) && (!road || (inBuilding(p.x, p.z) && !inPassage(p.x, p.z)))) return [{ at: near(p.x, p.z), what: `${r.id} at ${s.toFixed(1)}` }];
        }
        return [];
      }),
    ),
  /** A crowd lane's walker on a car lane (the set pieces' own lanes aside). */
  "walker-on-car-lane": () => {
    const onCarLane = withinReach(cars.map((r) => r.points), 2.5);
    return CROWD_LANES.filter((l) => !l.id.startsWith("targ-") && !l.id.startsWith("doki-")).flatMap((l) => l.points.flatMap(([x, z]) => (onCarLane(x, z) ? [{ at: near(x, z), what: l.id }] : [])));
  },
  /** A solid piece of furniture (covers and bollards aside) a car would drive into, its body-only solids too (G-1043). */
  "furniture-in-car-lane": () => {
    const solid = Object.values(WORLD_STREET_PROPS)
      .flat()
      .filter((i) => i.prop !== "manhole" && i.prop !== "bollard" && solidRadius(i) > 0);
    // At the street's level: Alchemia's ramp routes go under T0's square down to P-1 (`streetSegments`).
    const lanes = withinReach(cars.flatMap((r) => (r.ownWay ? streetSegments(r) : [r.points])), solid.reduce((m, i) => Math.max(m, solidRadius(i) + 0.9), 0));
    return solid.flatMap((i) => (lanes(i.x, i.z, solidRadius(i) + 0.9) ? [{ at: near(i.x, i.z), what: i.prop }] : []));
  },
  /**
   * A piece people walk round (a café's garden, a board, a bench, a bin, a stall…) in the clear zone
   * before a door (ADR-0094 stage 1): an entrance of the map, a passage's mouth (the gates, Trasa
   * Podziemna's door in the Trybunał, the gateways) or a door of the game's interiors. The zone is
   * `ENTRANCE_ROOM` round the door and the piece's own reach (`KEEPS_OFF_ENTRANCES`).
   */
  "prop-blocks-entrance": () => {
    const doors = [
      ...loadEntrances().map((e) => e.p),
      ...PASSAGES.flatMap((p) => [p.from, p.to]),
      ...[CLINIC_DOOR, KOI_DOOR].map((d) => ({ x: d.at.x, z: d.at.z })),
    ];
    return Object.values(WORLD_STREET_PROPS)
      .flat()
      .flatMap((i) => {
        const reach = KEEPS_OFF_ENTRANCES[i.prop];
        if (reach === undefined) return [];
        const d = doors.find((q) => Math.hypot(q.x - i.x, q.z - i.z) < ENTRANCE_ROOM + reach);
        return d ? [{ at: near(i.x, i.z), what: `${i.prop} ${Math.hypot(d.x - i.x, d.z - i.z).toFixed(1)} m from a door at ${near(d.x, d.z)}` }] : [];
      });
  },
  /**
   * A Koziołek, a monument or an artwork facing a wall (ADR-0094 stage 4): a building within 5 m in
   * front of it, along its front. The Koziołki stand with their backs to the tenements, the monuments
   * face the open space.
   */
  "statue-faces-wall": () =>
    Object.values(WORLD_STREET_PROPS)
      .flat()
      .filter((i) => i.prop === "monument" || i.prop === "artwork")
      .flatMap((i) => {
        const hit = [1, 2, 3, 4, 5].find((t) => inBuilding(i.x + Math.sin(i.yaw) * t, i.z + Math.cos(i.yaw) * t));
        return hit === undefined ? [] : [{ at: near(i.x, i.z), what: `${i.prop} facing a wall ${hit} m ahead` }];
      }),
  /**
   * A piece of the furniture out of its zone of the pavement (ADR-0094 stage 5, `PROP_ZONE` in `props-zones.ts`): one
   * of the kerb's band in the walking way, or in a street's facade's band; one of the facade's band off it. The
   * generator moves its rules' pieces into their zones; the map's own points (OSM's nodes, the crowns' trees) stay
   * where the map has them, and the base holds those of the day the rule came in.
   */
  "prop-outside-zone": () => {
    const site = new Site(MAP_CHUNKS);
    return Object.values(WORLD_STREET_PROPS)
      .flat()
      .flatMap((i) => {
        if (PROP_ZONE[i.prop] === undefined) return [];
        const w = pavementAt(site, i);
        return inZone(w, i.prop) ? [] : [{ at: near(i.x, i.z), what: `${i.prop} in the ${zoneOf(w, i.prop)} zone, ${w.facade.toFixed(1)} m from a facade, ${w.kerb.toFixed(1)} m from the kerb` }];
      });
  },
  /**
   * A piece of the street furniture hanging over or sunk into the game's ground by 0.15-1.5 m (G-967): the generator
   * stood it on the chunks' NMT, where the pads and ramps shape the ground the game walks on. Not the pieces with a
   * height of their own (the doors on their thresholds, the figures, the decals on walls, the building sites' pieces);
   * a piece more than 1.5 m off stands on a deck or a roof on purpose.
   */
  "street-prop-off-ground": () =>
    Object.values(LUBLIN_STREET_PROPS)
      .flat()
      .filter((i) => !OWN_HEIGHT.has(i.prop) && !i.prop.startsWith("site-"))
      .flatMap((i) => {
        const d = i.y - groundY(i.x, i.z);
        return Math.abs(d) >= 0.15 && Math.abs(d) <= 1.5 ? [{ at: near(i.x, i.z), what: `${i.prop} ${d > 0 ? "over" : "under"} the ground by ${Math.abs(d).toFixed(2)} m` }] : [];
      }),
  /** A bulky free-standing piece reaching into a wall. */
  "furniture-in-wall": () =>
    Object.values(WORLD_STREET_PROPS)
      .flat()
      .filter((i) => ["artwork", "monument", "kiosk", "bus-shelter", "bench", "vending-machine", "advertising-column", "atm", "bike-rack", "food-cart", "container"].includes(i.prop))
      .flatMap((i) => (nearestWall(i.x, i.z).d < furnitureRadius(i) - 0.3 ? [{ at: near(i.x, i.z), what: i.prop }] : [])),
  /** A market stall's canvas within 0.125 m of a canopy's post (G-966, T-346, `canopy-posts.ts`). */
  "prop-on-canopy-post": () =>
    stallsOnPosts(
      LUBLIN_CHUNKS.flatMap((c) => (c.canopies ?? []).flatMap((k) => canopyPosts(k).map((p) => ({ id: k.id, x: p.x + k.x, z: p.z + k.z })))),
      Object.values(WORLD_STREET_PROPS)
        .flat()
        .filter((i) => i.prop === "market-stall"),
      CANOPY_POST,
    ),
  /**
   * A market stall whose canvas (2.4 x 1.8 m at 2.35 m) reaches over a container or a food cart
   * (ADR-0058 stage 2): the cart's roof and the container's wall stand higher than the canvas.
   */
  "stall-canvas-over-piece": () => {
    const all = Object.values(WORLD_STREET_PROPS).flat();
    const pieces = all.filter((i) => i.prop === "container" || i.prop === "food-cart");
    return all
      .filter((s) => s.prop === "market-stall")
      .flatMap((s) => {
        const close = pieces.filter((o) => Math.hypot(o.x - s.x, o.z - s.z) < 8);
        for (let a = -1.2; a <= 1.2 + 1e-9; a += 0.1)
          for (let b = -0.9; b <= 0.9 + 1e-9; b += 0.1) {
            const q = turnLocal(s.yaw, a, b);
            const hit = close.find((o) => distanceToPiece(o, s.x + q.x, s.z + q.z) === 0);
            if (hit) return [{ at: near(s.x, s.z), what: hit.prop }];
          }
        return [];
      });
  },
  /**
   * Two solid pieces (bollards aside, they stand in rows) whose footprints run more than 5 cm into
   * each other. Judged on the real prisms, not their radii, which reach far past a long bench's
   * sides; a stall or a shelter takes the ground between its posts and walls too.
   */
  "furniture-overlap": () => {
    const solid = Object.values(WORLD_STREET_PROPS)
      .flat()
      // A building site's stacked container (ADR-0087) stands on the one under it, not beside it.
      .filter((i) => i.prop !== "bollard" && i.prop !== "manhole" && furnitureRadius(i) > 0 && !(i.prop === "site-cabin" && siteCabinStacked(i.variant)))
      .map((i) => ({ i, r: furnitureRadius(i), f: footprint(i) }));
    return solid.flatMap((a, k) =>
      solid.slice(k + 1).flatMap((b) => {
        if (Math.hypot(a.i.x - b.i.x, a.i.z - b.i.z) >= a.r + b.r) return [];
        const d = depth(a.f, b.f);
        return d > 0.05 ? [{ at: near(a.i.x, a.i.z), what: `${a.i.prop} and ${b.i.prop} ${d.toFixed(2)} m` }] : [];
      }),
    );
  },
  /** A flower basket hanging in the air: no pastoral lamp or candelabrum within 0.3 m to hang on (G-004). */
  "hanging-basket-orphan": () => {
    const pieces = Object.values(WORLD_STREET_PROPS).flat();
    const lamps = pieces.filter((i) => i.prop === "lamp-pastoral" || i.prop === "lamp-candelabra");
    return pieces
      .filter((i) => i.prop === "hanging-basket")
      .flatMap((i) => (lamps.some((l) => Math.hypot(l.x - i.x, l.z - i.z) <= 0.3) ? [] : [{ at: near(i.x, i.z), what: i.prop }]));
  },
  /** A bollard's chain whose end hangs in the air: more than 0.2 m from every other bollard and off the shaft of a pole (G-032). */
  "bollard-chain-loose": () => {
    const pieces = Object.values(WORLD_STREET_PROPS).flat();
    const posts = pieces.filter((i) => i.prop === "bollard");
    return posts.flatMap((i) =>
      chainSegments(i).flatMap(({ to }) => {
        const close = (o: StreetPropItem) => o !== i && Math.abs(o.x - to.x) < 1 && Math.abs(o.z - to.z) < 1;
        const held = pieces.some((o) => close(o) && (o.prop === "bollard" ? distanceToPiece(o, to.x, to.z) <= 0.2 : anchors(o, to)));
        return held ? [] : [{ at: near(to.x, to.z), what: `chain of the bollard at ${near(i.x, i.z)}` }];
      }),
    );
  },
  /** A bollard's chain through a building, a third post or the solid of another piece of furniture (G-032). */
  "bollard-chain-through-furniture": () => {
    const pieces = Object.values(WORLD_STREET_PROPS).flat();
    // Other furniture and other posts than the one holding the chain and the one it ends at.
    const solids = pieces.filter((i) => furnitureRadius(i) > 0);
    // A grid of the solids (5 m cells): a chain asks only the cells within its reach, not all of
    // the city's furniture (with the kerb rows of G-820 the whole list ran past the test's limit).
    const CELL = 5;
    const reach = 4 + Math.max(0, ...solids.map(furnitureRadius));
    const grid = new Map<string, typeof solids>();
    for (const o of solids) {
      const k = `${Math.floor(o.x / CELL)},${Math.floor(o.z / CELL)}`;
      const cell = grid.get(k);
      if (cell) cell.push(o);
      else grid.set(k, [o]);
    }
    const nearSolids = (x: number, z: number): typeof solids => {
      const out: typeof solids = [];
      for (let cx = Math.floor((x - reach) / CELL); cx <= Math.floor((x + reach) / CELL); cx++)
        for (let cz = Math.floor((z - reach) / CELL); cz <= Math.floor((z + reach) / CELL); cz++) out.push(...(grid.get(`${cx},${cz}`) ?? []));
      return out;
    };
    return pieces.flatMap((i) =>
      chainSegments(i).flatMap(({ from, to }) => {
        const wall = alongSegment(from, to, 0.1).find((p) => inBuilding(p.x, p.z));
        const hit = nearSolids(i.x, i.z)
          // The post or the lamp a chain hangs on is its end, not in its way.
          .filter((o) => o !== i && !(o.prop === "bollard" ? distanceToPiece(o, to.x, to.z) <= 0.2 : anchors(o, to)))
          .filter((o) => Math.hypot(o.x - i.x, o.z - i.z) < 4 + furnitureRadius(o) && chainThrough(from, to, o))
          .map((o) => ({ at: near(i.x, i.z), what: `chain through ${o.prop} at ${near(o.x, o.z)}` }));
        return wall ? [...hit, { at: near(i.x, i.z), what: `chain through a building at ${near(wall.x, wall.z)}` }] : hit;
      }),
    );
  },
  /**
   * A chain of the generator's table across a walking way of the map at 30° or more (G-1034, G-1056):
   * a footway, a sidewalk or a crossing mapped as a way, a path on a bridge; for a way of mapped
   * `width`, a chain within its half-width of the axis too (the Lutosławski bridge's path end).
   */
  "chain-across-way": () => {
    const legs = [...SOURCE_OSM.ways.values()]
      .filter((w) => (w.tags?.highway === "footway" || w.tags?.highway === "path") && w.tags?.area !== "yes")
      .flatMap((w) => {
        const pts = wayPoints(w.nodes);
        const half = (parseLength(w.tags?.width) ?? 0) / 2;
        return pts.slice(1).map((b, k) => ({ a: pts[k]!, b, half }));
      });
    const grid = new SpatialHash<(typeof legs)[number]>(8);
    for (const l of legs) grid.insert(l, ...walkBox(l));
    return Object.values(LUBLIN_STREET_PROPS)
      .flat()
      .filter((i) => i.prop === "bollard")
      .flatMap((i) =>
        chainSegments(i).flatMap(({ from, to }) =>
          grid.query(Math.min(from.x, to.x), Math.min(from.z, to.z), Math.max(from.x, to.x), Math.max(from.z, to.z)).some((l) => crossesWalk(from, to, l)) ? [{ at: near(i.x, i.z), what: "chain across a walking way" }] : [],
        ),
      );
  },
  /** A bollard or its chain in the mouth of a zebra crossing, where the walkers step off it (G-032). */
  "bollard-blocks-crossing": () =>
    Object.values(WORLD_STREET_PROPS)
      .flat()
      .filter((i) => i.prop === "bollard")
      .flatMap((i) => {
        const close = BANDS.filter((b) => Math.hypot(b.c.x - i.x, b.c.z - i.z) < b.along + b.across + 4);
        const post = close.some((b) => inCrossingBand(b, i, BOLLARD.radius));
        const chain = chainSegments(i).some((s) => close.some((b) => alongSegment(s.from, s.to, 0.1).some((p) => inCrossingBand(b, p))));
        return post || chain ? [{ at: near(i.x, i.z), what: post ? "bollard" : "chain" }] : [];
      }),
  /** A bollard or its chain in the mouth of a drive, a passage, a gate, a door or a bus stop's vehicles (G-820, `kerb-bollards.ts`). */
  "bollard-blocks-mouth": () => bollardBlocksMouth(new Site(MAP_CHUNKS), MAP_CHUNKS, Object.values(WORLD_STREET_PROPS).flat()),
  /** A stretch of a car street's kerb in the centre over 6 m with no bollard and no reason of the rule to break its row (G-820, `kerb-bollards.ts`). */
  "kerb-bollard-gap": () => kerbBollardGap(new Site(MAP_CHUNKS), MAP_CHUNKS, Object.values(WORLD_STREET_PROPS).flat(), BANDS, loadKerbRule(), (p) => !clearOfGame(p.x, p.z, BOLLARD.radius)),
  /** A post of the kerb rule 1–2.5 m beside a row of OSM's posts: two rows where OSM maps one (G-820 P1, `kerb-bollards.ts`). */
  "kerb-bollard-double-row": () =>
    kerbBollardDoubleRow(
      Object.values(WORLD_STREET_PROPS).flat(),
      loadFurniture()
        .filter((f) => f.tag === "barrier=bollard")
        .map((f) => f.p),
      loadBollardLines().map((l) => l.pts),
      inRowArea,
    ),
  /** A piece of furniture (wall lanterns aside, they hang on a facade) standing more than 0.5 m inside a building. */
  "furniture-in-building": () =>
    Object.values(WORLD_STREET_PROPS)
      .flat()
      .filter((i) => i.prop !== "lamp-wall-lantern" && inBuilding(i.x, i.z) && nearestWall(i.x, i.z).d > 0.5)
      .map((i) => ({ at: near(i.x, i.z), what: `${i.prop} ${nearestWall(i.x, i.z).d.toFixed(1)} m` })),
  /**
   * A parked car with a piece of furniture inside its body: a point of its footprint (sampled 9
   * by 9) in the piece's solid, or a corner of the solid in the footprint. The body is its
   * rectangle, not its axis grown by half its width: that would reach half a car's width past its
   * nose, over the kerb onto a meter on the pavement (G-189).
   */
  "parked-car-in-furniture": () =>
    PARKED_CARS.flatMap((c) => {
      const { width, length } = VEHICLE_SIZE[c.model];
      const [fx, fz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
      const k = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => i / 8 - 0.5);
      const body = k.flatMap((a) => k.map((b) => ({ x: c.x + fz * width * a + fx * length * b, z: c.z - fx * width * a + fz * length * b })));
      const inBody = (x: number, z: number) => Math.abs((x - c.x) * fz - (z - c.z) * fx) <= width / 2 && Math.abs((x - c.x) * fx + (z - c.z) * fz) <= length / 2;
      const hit = furnitureNear(c.x, c.z).find(
        (f) => body.some((p) => distanceToPiece(f.item, p.x, p.z) === 0) || furniturePrisms(f.item).some((pr) => pr.points.some((q) => inBody(f.item.x + q.x, f.item.z + q.z))),
      );
      return hit ? [{ at: near(c.x, c.z), what: `${c.model} on ${hit.item.prop}` }] : [];
    }),
  /** A parked car with a corner or its middle off the carriageway and the squares (on grass, a pavement). */
  "parked-car-off-road": () =>
    PARKED_CARS.flatMap((c) => {
      const { width, length } = VEHICLE_SIZE[c.model];
      const fx = Math.sin(c.yaw);
      const fz = Math.cos(c.yaw);
      const at = (a: number, b: number) => surfacesAt(c.x + fx * length * b + fz * width * a, c.z + fz * length * b - fx * width * a);
      const spots = [at(0, 0), at(-0.5, -0.5), at(0.5, -0.5), at(0.5, 0.5), at(-0.5, 0.5)];
      const off = spots.filter((s) => !s.some((k) => k === "road" || k === "crossing" || k === "cobble" || k === "square")).length;
      return off > 0 ? [{ at: near(c.x, c.z), what: `${c.model} ${off}/5 off` }] : [];
    }),
  /** A parked car with any of its footprint (sampled every half metre) on a zebra crossing. */
  "parked-car-on-crossing": () =>
    PARKED_CARS.flatMap((c) => {
      const { width, length } = VEHICLE_SIZE[c.model];
      const fx = Math.sin(c.yaw);
      const fz = Math.cos(c.yaw);
      let on = 0;
      for (let a = -width / 2; a <= width / 2 + 1e-6; a += width / Math.ceil(width / 0.5))
        for (let b = -length / 2; b <= length / 2 + 1e-6; b += length / Math.ceil(length / 0.5))
          if (surfacesAt(c.x + fx * b + fz * a, c.z + fz * b - fx * a).includes("crossing")) on++;
      return on > 0 ? [{ at: near(c.x, c.z), what: `${c.model} ${on} points on a zebra` }] : [];
    }),
  /**
   * A parked car on a one-way street (or a roundabout) facing against its traffic: its street is
   * the car road whose axis runs nearest alongside it. Plac Zamkowy's car park aside, and a car
   * standing across the kerb of the car road nearest it (within 12 m, within 20° of square to it,
   * a bay across the kerb, G-177): it faces no traffic's way. Nor a car in a surface car park's
   * bays along its aisles (T-352, `aisle-bays.ts`): it parks off the streets.
   */
  /** A parked car whose body stands within 1.5 m of a car park's aisle (T-352, the curator's review of #1037): in the way it drives in by. */
  "parked-car-in-aisle": () => {
    const aisles = SURFACE_PARKS.flatMap((p) => (p.aisles ?? []).map((a) => Array.from({ length: a.length / 2 }, (_, i): [number, number] => [a[2 * i]!, a[2 * i + 1]!])));
    return PARKED_CARS.flatMap((c) => {
      const { width, length } = VEHICLE_SIZE[c.model];
      const [fx, fz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
      const corners = [-0.5, 0.5].flatMap((a) => [-0.5, 0.5].map((b): [number, number] => [c.x + fx * length * b + fz * width * a, c.z + fz * length * b - fx * width * a]));
      const inAisle = aisles.some((l) => l.some((_, i) => i > 0 && corners.some(([x, z]) => segmentDistance(x, z, l[i - 1]![0], l[i - 1]![1], l[i]![0], l[i]![1]) < 1.5)));
      return inAisle ? [{ at: near(c.x, c.z), what: `${c.model} in a car park's aisle` }] : [];
    });
  },
  /** A parked car standing on another (the verifier's review of #1339): their bodies, 0.15 m round each, overlap (`overlap`). */
  "parked-car-on-car": () =>
    overlappingPairs(PARKED_CARS).map(([i, j]) => {
      const [a, b] = [PARKED_CARS[i]!, PARKED_CARS[j]!];
      return { at: near(a.x, a.z), what: `${a.model} on ${b.model} at ${near(b.x, b.z)}` };
    }),
  "parked-car-against-traffic": () =>
    PARKED_CARS.filter((c) => !(c.x > 712 && c.x < 762 && c.z > 188 && c.z < 300) && !inSurfacePark(c.x, c.z)).flatMap((c) => {
      const fx = Math.sin(c.yaw);
      const fz = Math.cos(c.yaw);
      let street: { name: string; d: number; dot: number; directed: boolean } | undefined;
      let nearest: { d: number; dot: number } | undefined;
      for (const r of carStreets) {
        const q = projectOn(r.points, c.x, c.z);
        const t = pointAt(r.points, q.s);
        const dot = t.tx * fx + t.tz * fz;
        if (!nearest || q.d < nearest.d) nearest = { d: q.d, dot };
        if (Math.abs(dot) >= 0.7 && (!street || q.d < street.d)) street = { name: r.name, d: q.d, dot, directed: r.oneway || r.name.startsWith("Rondo") };
      }
      if (nearest && nearest.d < 12 && Math.abs(nearest.dot) < Math.sin((20 * Math.PI) / 180)) return [];
      return street?.directed && street.dot < 0 ? [{ at: near(c.x, c.z), what: `${c.model} against ${street.name}` }] : [];
    }),
  /**
   * A kerb car on the carriageway of another car road than the one it parks by: nearer that
   * road's axis than the paving reaches on the car's side of it and half a metre. Its own street
   * is the nearest side street within 12 m whose axis runs within 20° of the car; cars with none
   * (the square's bays) are no kerb cars.
   */
  "parked-car-on-other-road": () =>
    PARKED_CARS.flatMap((c) => {
      const fx = Math.sin(c.yaw);
      const fz = Math.cos(c.yaw);
      let own: { street: RoadChain; d: number } | undefined;
      for (const r of kerbStreets) {
        const q = projectOn(r.points, c.x, c.z);
        const t = pointAt(r.points, q.s);
        if (q.d <= 12 && Math.abs(t.tx * fx + t.tz * fz) >= Math.cos((20 * Math.PI) / 180) && (!own || q.d < own.d)) own = { street: r, d: q.d };
      }
      if (!own) return [];
      const by = own.street;
      return carStreets.flatMap((r) => {
        if (r === by) return [];
        const q = projectOn(r.points, c.x, c.z);
        return q.d < roadHalfWidth(r, q.side >= 0 ? 1 : -1) + 0.5 ? [{ at: near(c.x, c.z), what: `${c.model} by ${by.name} ${q.d.toFixed(1)} m from ${r.name}` }] : [];
      });
    }),
  /**
   * A parked car whose body (sampled every eighth of its length and width) comes nearer than
   * 1.5 m to the axis of a service road of the map data (a driveway, a yard's lane; not a car
   * park's aisle): it stands across the road's mouth (G-140).
   */
  "parked-car-on-service-road": () => {
    const ways = extractFeatures(SOURCE_OSM).lines.filter((l) => l.tags.highway === "service" && l.tags.service !== "parking_aisle" && l.tags.area !== "yes" && Number(l.tags.layer ?? 0) >= 0);
    const segs = ways.flatMap((l) => l.line.slice(1).map((b, i) => ({ id: l.id, a: l.line[i]!, b })));
    return PARKED_CARS.flatMap((c) => {
      const { width, length } = VEHICLE_SIZE[c.model];
      const fx = Math.sin(c.yaw);
      const fz = Math.cos(c.yaw);
      const body = [0, 1, 2, 3, 4, 5, 6, 7, 8].flatMap((i) => [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => ({ x: c.x + fz * width * (i / 8 - 0.5) + fx * length * (k / 8 - 0.5), z: c.z - fx * width * (i / 8 - 0.5) + fz * length * (k / 8 - 0.5) })));
      const hit = segs.find(({ a, b }) => Math.max(a.x, b.x) > c.x - 8 && Math.min(a.x, b.x) < c.x + 8 && Math.max(a.z, b.z) > c.z - 8 && Math.min(a.z, b.z) < c.z + 8 && body.some((p) => segmentGap(p.x, p.z, a, b) < 1.5));
      return hit ? [{ at: near(c.x, c.z), what: `${c.model} on ${hit.id}` }] : [];
    });
  },
  /**
   * A parked car whose body (sampled every eighth of its length and width) comes nearer than half
   * the mapped width (`width`, else 2.5 m for a footway, 2 m for a path) or 1 m to the axis of a
   * footway, path, pedestrian street or cycleway of the map data mapped on its own (not a sidewalk
   * along a kerb, not a crossing; on the ground, off bridges and tunnels): it stands on the
   * walkers' or the riders' way (G-143, G-156, G-189). The game keeps cars that far off the axis
   * as the import simplifies it, which may lie `AXIS_SLACK` off the mapped one.
   */
  "parked-car-on-footway": () => {
    const ways = extractFeatures(SOURCE_OSM).lines.filter(
      ({ tags: t }) =>
        (t.highway === "footway" || t.highway === "path" || t.highway === "pedestrian" || t.highway === "cycleway") &&
        t.footway !== "sidewalk" &&
        t.path !== "sidewalk" &&
        t.footway !== "crossing" &&
        t.path !== "crossing" &&
        t.cycleway !== "crossing" &&
        t.area !== "yes" &&
        t.tunnel === undefined &&
        t.covered === undefined &&
        (t.bridge === undefined || t.bridge === "no") &&
        Number(t.layer ?? 0) === 0,
    );
    const segs = ways.flatMap((l) => l.line.slice(1).map((b, i) => ({ id: l.id, a: l.line[i]!, b, reach: Math.max(1, pathWidth(l.tags) / 2 - AXIS_SLACK) })));
    return PARKED_CARS.flatMap((c) => {
      const { width, length } = VEHICLE_SIZE[c.model];
      const fx = Math.sin(c.yaw);
      const fz = Math.cos(c.yaw);
      const body = [0, 1, 2, 3, 4, 5, 6, 7, 8].flatMap((i) => [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => ({ x: c.x + fz * width * (i / 8 - 0.5) + fx * length * (k / 8 - 0.5), z: c.z - fx * width * (i / 8 - 0.5) + fz * length * (k / 8 - 0.5) })));
      const hit = segs.find(({ a, b, reach }) => Math.max(a.x, b.x) > c.x - 8 && Math.min(a.x, b.x) < c.x + 8 && Math.max(a.z, b.z) > c.z - 8 && Math.min(a.z, b.z) < c.z + 8 && body.some((p) => segmentGap(p.x, p.z, a, b) < reach));
      return hit ? [{ at: near(c.x, c.z), what: `${c.model} on ${hit.id}` }] : [];
    });
  },
  /**
   * A parked car at a bus stop of the map data (a `highway=bus_stop` or `public_transport=platform`
   * node, or a platform way's vertex): its middle nearer the stop's post than 15 m and half its
   * length along the street the post stands by (its nearest car road, within 20 m), less than 7 m
   * across, on the post's side of that street. The Polish code (art. 49 ust. 1 pkt 9 PoRD) bans
   * stopping there (G-156).
   */
  "parked-car-at-bus-stop": () => {
    const { lines, areas } = extractFeatures(SOURCE_OSM);
    const platform = (t: Readonly<Record<string, string>>) => t.highway === "bus_stop" || t.public_transport === "platform" || t.highway === "platform";
    const posts = [
      ...[...SOURCE_OSM.nodes.values()].filter((n) => n.tags && platform(n.tags)).map((n) => ({ id: `n${n.id}`, ...geoToWorld(n.lat, n.lon) })),
      ...[...lines.map((l) => ({ id: l.id, tags: l.tags, pts: l.line })), ...areas.map((a) => ({ id: a.id, tags: a.tags, pts: a.ring }))].filter((w) => platform(w.tags)).flatMap((w) => w.pts.map((p) => ({ id: w.id, ...p }))),
    ];
    const roadKinds = new Set(["primary", "primary_link", "secondary", "secondary_link", "tertiary", "tertiary_link", "residential", "unclassified", "living_street"]);
    const segs = lines.filter((l) => roadKinds.has(l.tags.highway ?? "")).flatMap((l) => l.line.slice(1).map((b, i) => ({ a: l.line[i]!, b })));
    return PARKED_CARS.flatMap((c) => {
      const hit = posts.find((p) => {
        if (Math.hypot(p.x - c.x, p.z - c.z) > 30) return false;
        const by = segs.map((s) => ({ s, d: segmentGap(p.x, p.z, s.a, s.b) })).filter((q) => q.d < 20).sort((x, y) => x.d - y.d)[0]?.s;
        if (!by) return false;
        const len = Math.hypot(by.b.x - by.a.x, by.b.z - by.a.z);
        const [tx, tz] = [(by.b.x - by.a.x) / len, (by.b.z - by.a.z) / len];
        const sideOf = (x: number, z: number) => Math.sign((x - by.a.x) * tz - (z - by.a.z) * tx);
        const along = Math.abs((c.x - p.x) * tx + (c.z - p.z) * tz);
        const across = Math.abs((c.x - p.x) * tz - (c.z - p.z) * tx);
        return sideOf(c.x, c.z) === sideOf(p.x, p.z) && along < 15 + VEHICLE_SIZE[c.model].length / 2 && across < 7;
      });
      return hit ? [{ at: near(c.x, c.z), what: `${c.model} ${Math.hypot(hit.x - c.x, hit.z - c.z).toFixed(1)} m from ${hit.id}` }] : [];
    });
  },
  /**
   * A parked car by the kerb of a street with two lanes or more a way (`lanes` 4 or more, or
   * `lanes:forward` or `lanes:backward` 2 or more) and outside every car park (`amenity=parking`)
   * of the map data: it stands on the outer lane (G-155). Its street is the car road of the map
   * data whose axis runs nearest within 12 m and within 20° of the car.
   */
  "parked-car-multilane-kerb": () => {
    const { lines, areas } = extractFeatures(SOURCE_OSM);
    const roadKinds = new Set(["primary", "primary_link", "secondary", "secondary_link", "tertiary", "tertiary_link", "residential", "unclassified", "living_street"]);
    const segs = lines.filter((l) => roadKinds.has(l.tags.highway ?? "")).flatMap((l) => l.line.slice(1).map((b, i) => ({ way: l, a: l.line[i]!, b })));
    const parks = areas.filter((a) => a.tags.amenity === "parking");
    const multiLane = (t: Readonly<Record<string, string>>) => Number(t.lanes ?? 0) >= 4 || Number(t["lanes:forward"] ?? 0) >= 2 || Number(t["lanes:backward"] ?? 0) >= 2;
    return PARKED_CARS.flatMap((c) => {
      const fx = Math.sin(c.yaw);
      const fz = Math.cos(c.yaw);
      const by = segs
        .map((s) => ({ s, d: segmentGap(c.x, c.z, s.a, s.b), len: Math.hypot(s.b.x - s.a.x, s.b.z - s.a.z) }))
        .filter((q) => q.d < 12 && q.len > 0 && Math.abs(((q.s.b.x - q.s.a.x) * fx + (q.s.b.z - q.s.a.z) * fz) / q.len) >= Math.cos((20 * Math.PI) / 180))
        .sort((x, y) => x.d - y.d)[0];
      if (!by || !multiLane(by.s.way.tags) || parks.some((p) => pointInRing({ x: c.x, z: c.z }, p.ring))) return [];
      return [{ at: near(c.x, c.z), what: `${c.model} ${by.d.toFixed(1)} m from ${by.s.way.id} (lanes ${by.s.way.tags.lanes ?? "?"})` }];
    });
  },
  /** A car in a kerb car park of the map data (`parking=lane|street_side`) with a corner over 0.3 m out of its outline (G-177). */
  "bay-car-out-of-park": () => bayCarsOutOfPark(kerbParksOf(SOURCE_OSM), PARKED_CARS),
  /** A car in a kerb car park turned against its bays: along one mapped `perpendicular|diagonal` (G-177), off 60° in a `diagonal` one, across an untagged deep one (G-187) or along it beside a car aslant (G-189). */
  "bay-car-orientation": () => bayCarsMisturned(kerbParksOf(SOURCE_OSM), PARKED_CARS),
  /** A kerb car park 15 m long or more, a meter or a footway just past its kerb, with under half the cars of its bays (G-189), an empty one too unless known (G-190). */
  "bay-strip-sparse": () =>
    bayStripsSparse(
      kerbParksOf(SOURCE_OSM),
      PARKED_CARS,
      carStreets.map((c) => c.points),
      {
        furniture: Object.values(WORLD_STREET_PROPS)
          .flat()
          .map((i) => ({ x: i.x, z: i.z, r: furnitureRadius(i) }))
          .filter((f) => f.r > 0),
        footways: extractFeatures(SOURCE_OSM)
          .lines.filter(({ tags: t }) => (t.highway === "footway" || t.highway === "path" || t.highway === "pedestrian") && t.area !== "yes" && t.tunnel === undefined && t.covered === undefined && (t.bridge === undefined || t.bridge === "no"))
          .map((l) => l.line),
      },
      EMPTY_STRIPS_KNOWN,
    ),
  /** A kerb car park the game leaves empty for a known reason: too shallow for its tag's layout, its bays on a slope (G-190, G-133). */
  "bay-strip-empty-known": () => bayStripsEmptyKnown(kerbParksOf(SOURCE_OSM), PARKED_CARS, EMPTY_STRIPS_KNOWN),
  /** A kerb car park with over 10 m by a street for deliveries (no car traffic in the game) and no parked car there (G-190). */
  "kerb-strip-no-car-street": () =>
    kerbStripsOffCarStreets(
      kerbParksOf(SOURCE_OSM),
      ROAD_CHAINS.map((c) => ({ points: c.points, cars: c.use === "cars" })),
      PARKED_CARS,
    ),
  /** A crowd lane walked a metre or more inside a kerb car park, on its cars' strip (G-177). */
  "crowd-lane-on-parking": () => crowdLanesOnParking(kerbParksOf(SOURCE_OSM), CROWD_LANES),
  /** A surface car park (`parking=surface` or none) whose outline runs a quarter of its length or more within 1.5 m of the map's carriageway: a kerb bay drawn as a lot (curator's review of G-1667, `lot-hugs-carriageway.ts`). */
  "lot-hugs-carriageway": () => lotsHuggingCarriageway(MAP_CHUNKS.flatMap((c) => c.carParks ?? []), MAP_CHUNKS.flatMap((c) => c.streets)),
  /** A game block standing on the ground (not an awning or a deck) that floats or sinks; in a dug shaft or a room in the ground, on its floor. */
  "prop-off-ground": () =>
    GAME_PROPS.flatMap((p) => {
      if (p.view.kind !== "block" || !p.solid || p.view.size.y < 0.8) return [];
      const bottom = p.center.y - p.view.size.y / 2;
      const gap = bottom - standingGround(p.center.x, p.center.z, bottom);
      return (gap > 0.15 && gap < 1) || gap < -0.3 ? [{ at: near(p.center.x, p.center.z), what: `${p.view.skin?.style ?? p.view.material} ${gap.toFixed(2)} m` }] : [];
    }),
  /** A game neon against a wall whose plate leaves the slanting wall (G-160), by the walls as drawn (`neon-off-wall.ts`, G-191). */
  "neon-off-wall": () => neonsOffWall(GAME_PROPS, DRAWN_WALLS),
  /**
   * A vehicle (a parked car, a set piece's car, van or wreck) whose bottom lies more than 0.1 m
   * under the surface drawn beneath it (G-130): the renderer drapes each surface its own lift over
   * the terrain (`SURFACE_LIFT`), so wheels set on the bare terrain sink into the paving.
   */
  "vehicle-below-surface": () =>
    standingVehicles().flatMap((v) => {
      const worst = Math.max(...v.under) - v.bottom;
      return worst > 0.1 ? [{ at: v.at, what: `${v.what} ${worst.toFixed(2)} m` }] : [];
    }),
  /**
   * A vehicle whose bottom lies more than 0.15 m over the surface drawn under its lower side
   * (G-130): a level body on a slope lifts off the paving downhill. Set pieces' vehicles standing
   * on something else than the map's paving (the market's overpass) aside.
   */
  "vehicle-off-surface": () =>
    standingVehicles().flatMap((v) => {
      const gap = v.bottom - Math.min(...v.under);
      return gap > 0.15 && v.bottom - Math.max(...v.under) < 1 ? [{ at: v.at, what: `${v.what} ${gap.toFixed(2)} m` }] : [];
    }),
  /** A map building that stays in the game through a set piece's block, or over a quarter of it on a set piece. */
  "building-in-set-piece": () =>
    MAP_CHUNKS.flatMap((c) =>
      c.buildings
        .filter((b) => !clearedBuilding(b))
        .flatMap((b) => {
          const wall = setPieceBlocks.find((r) => coveredArea(r, b.outline, b.x, b.z) > 0);
          const share = CLEARED_BUILDINGS.reduce((s, r) => s + coveredArea(r, b.outline, b.x, b.z), 0) / outlineArea(b.outline, b.x, b.z);
          if (!wall && share <= 0.25) return [];
          return [{ at: near(b.x, b.z), what: wall ? `${b.id} through a block at ${near((wall.minX + wall.maxX) / 2, (wall.minZ + wall.maxZ) / 2)}` : `${b.id} ${(share * 100).toFixed(0)}% over a set piece` }];
        }),
    ),
  /**
   * A flight of map steps drawn with most of its risers under 4.5 cm (G-018): too low to read as
   * steps, each is only a dark line on the paving, and a gentle slope gets a row of them. A real
   * flight on uneven ground may have a few.
   */
  "steps-micro-riser": () =>
    MAP_CHUNKS.flatMap((c) =>
      c.ground
        .filter((g) => g.surface === "steps")
        .flatMap((g) => {
          const risers = riserHeights(g.outline);
          const low = risers.filter((h) => h < 0.045).length;
          return low * 2 > risers.length ? [{ at: near(g.outline[0]!, g.outline[1]!), what: `${c.id} ${low} of ${risers.length} risers under 4.5 cm` }] : [];
        }),
    ),
  /**
   * A flight of map steps off the one norm of a step as the renderer draws it on the game's ground
   * (G-840, `STEP_NORM`): a riser out of 0.12-0.17 m, a tread out of the stride and too short for a
   * landing, unequal risers in one flight, or more than 12 risers with no landing. One per band.
   */
  "steps-riser-norm": () =>
    MAP_CHUNKS.flatMap((c) =>
      c.ground
        .filter((g) => g.surface === "steps")
        .flatMap((g) => {
          const ring: Pt[] = [];
          for (let i = 0; i + 1 < g.outline.length; i += 2) ring.push({ x: g.outline[i]!, z: g.outline[i + 1]! });
          const off = flightOffNorm(stepFaces(ring, groundY), ring, osmStepCount(ring) !== undefined);
          return off ? [{ at: near(g.outline[0]!, g.outline[1]!), what: `${c.id} ${off}` }] : [];
        }),
    ),
  /** A way of map steps with a `step_count` drawn with more or fewer risers than max(1, 10%) off it (G-840). */
  "steps-count-osm": () => stepsCountOsm(extractFeatures(SOURCE_OSM).lines.map((l) => correctedLine(l)), DRAWN_FLIGHTS().map((f) => f.band), groundOfPt, onChunkPt),
  /** A landing inside a run of a way with a `step_count` that fits one flight of the norm's stride (G-840). */
  "steps-landing-osm": () => stepsLandingOsm(extractFeatures(SOURCE_OSM).lines.map((l) => correctedLine(l)), DRAWN_FLIGHTS().map((f) => f.band), groundOfPt, onChunkPt),
  /** A tread of map steps more than 0.02 m (less its lift) under the game's ground on the band's axis (G-840). */
  "steps-tread-sunk": () => stepsTreadSunk(DRAWN_FLIGHTS(), groundOfPt, onChunkPt),
  /**
   * A tread of map steps more than 0.45 m over the ground walked, on the band's axis: a walker goes
   * up inside the flight (G-2276). In the base, two flights the map counts no steps of: niecala-0-2's
   * ground climbs its first 2 m as steeply as the norm's steps and hardly any after them, and
   * stare-miasto-1-1's 44 m bend halfway. The norm's runs of one size, a landing between, follow neither closer (0.59 and 0.48 m).
   */
  "steps-over-ground": () => stepsOverGround(DRAWN_FLIGHTS(), groundOfPt, onChunkPt),
  /**
   * A band of map steps with a riser over `TALL_RISER` as the renderer draws it on the game's
   * ground (G-255): the treads drop off a bridge's deck onto the terrain under it, or climb a
   * kerb of the terrain, a wall in the flight. One per band, its tallest riser.
   */
  "steps-riser-tall": () =>
    MAP_CHUNKS.flatMap((c) =>
      c.ground
        .filter((g) => g.surface === "steps")
        .flatMap((g) => {
          const tall = risersOf(g.outline).reduce<{ h: number; x: number; z: number } | null>((m, r) => (r.h > TALL_RISER && (!m || r.h > m.h) ? r : m), null);
          return tall ? [{ at: near(tall.x, tall.z), what: `${c.id} riser ${tall.h.toFixed(2)} m` }] : [];
        }),
    ),
  /**
   * A band of map steps a walker coming along the terrain gets under, its body through the drawn
   * treads (G-255): the ground there for feet on the terrain lies more than a step and less than a
   * body and a deck's slab under them. Not the treads on a bridge's own deck (G-062's headroom).
   */
  "flight-underpass": () =>
    flightUnderpass(
      MAP_CHUNKS.flatMap((c) => c.ground.filter((g) => g.surface === "steps").map((g) => ({ id: c.id, ring: worldOutline({ x: 0, z: 0, outline: g.outline }) }))),
      groundY,
      (x, z) => {
        const g = FIELD.gridAt(x, z);
        const t = g ? terrainHeightAt(g, x, z) : 0;
        return FIELD.heightAt(x, z, t + STEP_HEIGHT);
      },
      (x, z, y) => Math.abs((bridgeDeckAt(x, z) ?? -Infinity) - y) < 0.01,
      STEP_HEIGHT,
      DECK_DEPTH,
    ),
  /**
   * A point of a bridge's deck as the renderer draws it (its piece's outline, every 0.5 m) where
   * the ground the game walks (`groundY`) lies more than a step under the deck (G-274): the
   * walker falls through the paving drawn there, or stands with its head in the slab. `groundY`
   * takes a deck high over a way under it as the ground too, so the ways under bridges (G-062)
   * are not counted.
   */
  "deck-drawn-over-flight": () =>
    [...BRIDGE_DECKS.values()].flat().flatMap((d) => {
      const out: Finding[] = [];
      for (let x = Math.ceil(d.box.minX * 2) / 2; x <= d.box.maxX; x += 0.5) {
        for (let z = Math.ceil(d.box.minZ * 2) / 2; z <= d.box.maxZ; z += 0.5) {
          if (!pointInRing({ x, z }, d.ring)) continue;
          const y = deckHeight(d, x, z);
          const g = groundY(x, z);
          if (y - g > STEP_HEIGHT) out.push({ at: near(x, z), what: `ground ${g.toFixed(2)} under the deck drawn at ${y.toFixed(2)}` });
        }
      }
      return out;
    }),
  /**
   * A point (grid 0.25 m) off the bridges' decks with a deck on both sides within 2 m along x or
   * z and the ground at least 0.5 m under the lower one (G-340): a slot between the carriageway
   * and the sidewalk of one bridge, the walker falling through to the valley. Not the niche of
   * the steps by the viaduct of Zamkowa, cut on purpose (T-147).
   */
  "deck-slot": () =>
    deckSlots(
      BRIDGES.map((g) => ({ minX: Math.min(...g.map((d) => d.box.minX)), maxX: Math.max(...g.map((d) => d.box.maxX)), minZ: Math.min(...g.map((d) => d.box.minZ)), maxZ: Math.max(...g.map((d) => d.box.maxZ)) })),
      bridgeDeckAt,
      groundY,
      (p) => p.x >= 728.5 && p.x <= 735.1 && p.z >= 157.5 && p.z <= 163.8,
    ),
  /**
   * A point (every 0.5 m) on the edge of a bridge's piece with another piece 0.3 m beyond it more
   * than 0.3 m lower (G-340, G-344): a face the renderer draws and nothing collides with, the
   * walker from the lower piece going on under the higher one onto the terrain. Not the niche of
   * the steps by the viaduct of Zamkowa (T-147).
   */
  "deck-step-face": () =>
    deckSteps(
      [...BRIDGE_DECKS.values()].flat(),
      deckHeight,
      bridgeDeckAt,
      (p) => p.x >= 728.5 && p.x <= 735.1 && p.z >= 157.5 && p.z <= 163.8,
    ),
  /**
   * A point (every 0.5 m) on the edge of a bridge's piece past which a street or a path runs on
   * the terrain more than 0.25 m above or below the deck (G-349): the walker coming off the
   * street stops at the abutment, a car jumps onto the deck. Not a way under the bridge (G-062),
   * nor the niche of the steps by the viaduct of Zamkowa, which go down from its edge (T-147).
   */
  "deck-abutment-step": () =>
    abutmentSteps([...BRIDGE_DECKS.values()].flat(), {
      height: deckHeight,
      deck: bridgeDeckAt,
      ground: groundY,
      paved: (x, z) => surfacesAt(x, z).some((s) => s === "road" || s === "crossing" || s === "cobble" || s === "sidewalk" || s === "footway" || s === "square"),
      headroom: DECK_HEADROOM,
      skip: (p) => p.x >= 728.5 && p.x <= 735.1 && p.z >= 157.5 && p.z <= 163.8,
    }),
  /**
   * A pair of neighbouring cells (raster 0.25 m) of the walked surfaces between which a walker
   * does not get either way (`walkStep`, ADR-0080): a ledge over 0.45 m up or 0.35 m down, a bank
   * steeper than tg 35° off steps, along a way of the map whose axis is blocked there itself
   * (`walk-axes.ts`). Not the edges the model means: walls, barriers, a deck's sides over lower
   * ground, a way under a deck, T-147, Alchemia's terraces (`walk-blocked.ts`, `walk-world.ts`).
   * Computed in a process of its own, out of the coverage's reach (`scan-cache.ts`).
   */
  "walk-blocked": () => madeFindings("walk-blocked"),
  /**
   * A point (every 0.25 m) under a bridge's piece where the ground the game walks is more than
   * 0.01 m over the deck (G-686): the terrain shows through the deck's paving as a grey patch.
   */
  "ground-over-deck": () => groundOverDeck([...BRIDGE_DECKS.values()].flat(), bridgeDeckAt, groundY),
  /**
   * A point (every 0.25 m on the world's grid) of a seam of two chunks where their terrain parts by
   * more than 0.05 m (G-748, the curator's review of PR #502, G-758): a ledge or a slot in the ground. Not
   * under a slab, a deck or a solid of a scene level with the higher side (the Arkady's pavement).
   */
  "seam-gap": () => seamGaps(MAP_CHUNKS, citySeamWorld()),
  /**
   * An end of a bridge's deck axis more than 0.5 m under the terrain within 2.5 m on past it along
   * the axis (G-739): the end lies down the bank of the valley, and the deck, level at its ends'
   * terrain, tilts down to it off the street's level. Not a node another deck goes on from.
   */
  "bridge-end-in-slope": () => bridgeEndsInSlope([...BRIDGE_DECKS.values()].flat(), rawHeight),
  /**
   * A point (every 0.5 m) of a bridge's sidewalk more than 0.05 m off the carriageway beside it in
   * the same cross section (G-737): in Lublin the sidewalk behind the kerb is level with it.
   */
  "deck-kerb-step": () => {
    const seen = new Set<string>();
    const pieces = MAP_CHUNKS.flatMap((c) =>
      c.ground.flatMap((g) => {
        if (!g.deck || seen.has(g.outline.join(","))) return [];
        seen.add(g.outline.join(","));
        return [{ ...makeDeck(g.outline, g.deck, rawHeight), surface: g.surface }];
      }),
    );
    return kerbSteps(pieces, deckHeight);
  },
  /** A run of map steps between two parallel walls further apart than the steps the game lays plus 1 m (G-203). */
  "steps-narrower-than-walls": () => {
    const flights = MAP_CHUNKS.flatMap((c) => c.ground.filter((g) => g.surface === "steps").map((g) => worldOutline({ x: 0, z: 0, outline: g.outline })));
    const onSteps = (p: Pt) => flights.some((r) => pointInRing(p, r));
    return stepsNarrowerThanWalls(extractFeatures(SOURCE_OSM).lines, (m, n) => bandAcross(onSteps, m, n));
  },
  /** A band of map steps whose long side, the run the renderer draws, lies across the map's run (G-213). */
  "steps-across-run": () =>
    stepsAcross(
      extractFeatures(SOURCE_OSM).lines.map((l) => correctedLine(l)),
      (w) => pathWidth(w.tags),
      MAP_CHUNKS.flatMap((c) => c.ground.filter((g) => g.surface === "steps").map((g) => worldOutline({ x: 0, z: 0, outline: g.outline }))),
    ),
  /** A run of map steps on the map's chunks with no steps band across its middle (G-213: a strip dropped as a sliver). */
  "steps-run-bare": () => {
    const flights = MAP_CHUNKS.flatMap((c) => c.ground.filter((g) => g.surface === "steps").map((g) => worldOutline({ x: 0, z: 0, outline: g.outline }))).filter(drawnFlight);
    const onMap = (p: Pt) => MAP_CHUNKS.some((c) => p.x >= c.bounds.minX && p.x <= c.bounds.maxX && p.z >= c.bounds.minZ && p.z <= c.bounds.maxZ);
    return stepsRunsBare(extractFeatures(SOURCE_OSM).lines.map((l) => correctedLine(l)), (w) => pathWidth(w.tags), (p) => flights.some((r) => pointInRing(p, r)), onMap);
  },
  /** A band of map steps the renderer draws nothing on, too short or too narrow for a flight: a hole in the steps (G-213). */
  "steps-band-hidden": () => stepsHidden(MAP_CHUNKS.flatMap((c) => c.ground.filter((g) => g.surface === "steps").map((g) => worldOutline({ x: 0, z: 0, outline: g.outline })))),
  /**
   * A band of map steps the ground lies over on more than 2% of its treads (G-2278). In the base, bends where two flights'
   * 3 m widths overlap: the ground there is the lower one's, and the cells between the two reach a hand into the higher.
   */
  "steps-under-ground": () => stepsUnderGround(GROUNDED_FLIGHTS(), groundY),
  /** A wide flight whose strips stand over 1 cm apart along a joint of theirs (G-2277). In the base, the two short flights of w888479969 at its bends, crossed by the next one's ground. */
  "steps-strip-ledge": () => {
    const runs = new Map<string, { id: string; a: Pt; b: Pt; bands: GroundedBand[] }>();
    for (const band of GROUNDED_FLIGHTS()) {
      const run = stepRunOf(band.ring);
      if (!run) continue;
      if (!runs.has(run.id)) runs.set(run.id, { id: run.id, a: run.a, b: run.b, bands: [] });
      runs.get(run.id)!.bands.push(band);
    }
    return stepsStripLedge([...runs.values()]);
  },
  /** A flight of map steps whose game terrain falls against its `incline` by 0.3 m or more, end to end (G-236). */
  "steps-incline-against": () => {
    const terrain = (p: Pt) => {
      const g = FIELD.gridAt(p.x, p.z);
      return g ? terrainHeightAt(g, p.x, p.z) : 0;
    };
    const onMap = (p: Pt) => MAP_CHUNKS.some((c) => p.x >= c.bounds.minX && p.x <= c.bounds.maxX && p.z >= c.bounds.minZ && p.z <= c.bounds.maxZ);
    return stepsInclineAgainst(extractFeatures(SOURCE_OSM).lines.map((l) => correctedLine(l)), terrain, onMap);
  },
  /** A street sinking more than 1 m over a tunnel it does not join, on the game's ground (`road-tunnel.ts`, G-088). */
  "road-dip-over-tunnel": () =>
    roadDipsOverTunnels(
      extractFeatures(SOURCE_OSM).lines.map((l) => ({ ...correctedLine(l), nodes: SOURCE_OSM.ways.get(l.osmId)?.nodes ?? [] })),
      (p) => groundY(p.x, p.z),
      (p) => onChunk(p.x, p.z),
    ),
  /**
   * A point of a building's outline where the game's ground lies over 0.05 m under its foot (the
   * lowest NMT point under it): a terrain cut beside a building leaves it floating (G-755 review).
   */
  "ground-under-plinth": () => groundUnderPlinth([...new Map(MAP_CHUNKS.flatMap((c) => c.buildings).map((b) => [b.id, b])).values()], onMapGround),
  /** A stretch of a way laid at an even grade (G-755) cut over 2 m under the NMT, on its axis or its band 5 m wide (`terrain-cuts.ts`). */
  "steep-way-cut": () => steepWayCut([...new Map(MAP_CHUNKS.flatMap((c) => c.steepWays ?? []).map((w) => [w.id, w])).values()], onMapGround, rawHeight, [-2.5, -1.25, 0, 1.25, 2.5]),
  /**
   * A flight's ramp (G-236) lifting the terrain over 2 m above the map's at an end: a wrong
   * `incline` in a new extract (`osm:fetch`) would raise a mound up the flight unnoticed.
   */
  "flight-ramp-lift": () =>
    FLIGHT_RAMPS.flatMap((r) => {
      const lift = Math.max(r.ya - mapHeight(MAP_CHUNKS, r.a.x, r.a.z), r.yb - mapHeight(MAP_CHUNKS, r.b.x, r.b.z));
      return lift > 2 ? [{ at: near(r.a.x, r.a.z), what: `flight ramp lifts the terrain ${lift.toFixed(2)} m` }] : [];
    }),
  /** A lamp or a candelabrum of the generator's table standing inside a band of steps (G-203). */
  "lamp-on-steps": () => {
    const flights = MAP_CHUNKS.flatMap((c) => c.ground.filter((g) => g.surface === "steps").map((g) => worldOutline({ x: 0, z: 0, outline: g.outline })));
    return lampsOnSteps(Object.values(LUBLIN_STREET_PROPS).flat(), (p) => flights.some((r) => pointInRing(p, r)));
  },
  /**
   * A shrub of the generator's table whose body (#1227, `solidRadius`) reaches onto a band of steps
   * (G-1055): in Stare Miasto ten narrowed a flight to about 2 m. Its point and eight round its body's edge.
   */
  "shrub-on-steps": () => {
    const flights = MAP_CHUNKS.flatMap((c) => c.ground.filter((g) => g.surface === "steps").map((g) => worldOutline({ x: 0, z: 0, outline: g.outline })));
    const onSteps = (p: Pt) => flights.some((r) => pointInRing(p, r));
    return Object.values(LUBLIN_STREET_PROPS)
      .flat()
      .filter((i) => i.prop === "shrubs")
      .flatMap((i) => {
        const r = solidRadius(i);
        const round = Array.from({ length: 8 }, (_, k) => ({ x: i.x + r * Math.cos((k * Math.PI) / 4), z: i.z + r * Math.sin((k * Math.PI) / 4) }));
        return [{ x: i.x, z: i.z }, ...round].some(onSteps) ? [{ at: near(i.x, i.z), what: `shrub's body on steps` }] : [];
      });
  },
  /**
   * A shrub of the generator's table whose body (`solidRadius`) reaches 0.3 m or more into a building
   * (G-1064): its point or eight round it, its body's radius less 0.3 m out, inside an outline.
   */
  "shrub-in-wall": () =>
    Object.values(LUBLIN_STREET_PROPS)
      .flat()
      .filter((i) => i.prop === "shrubs")
      .flatMap((i) => {
        const r = solidRadius(i) - 0.3;
        const round = Array.from({ length: 8 }, (_, k) => ({ x: i.x + r * Math.cos((k * Math.PI) / 4), z: i.z + r * Math.sin((k * Math.PI) / 4) }));
        return [{ x: i.x, z: i.z }, ...round].some((p) => inBuilding(p.x, p.z)) ? [{ at: near(i.x, i.z), what: `shrub's body 0.3 m in a wall` }] : [];
      }),
  /**
   * A plain town lamp of the generator's table within 8 m of a styled one (G-259): two lamps of
   * one street nearer than the 7 m that merges two of a kind read as one light point doubled.
   */
  "lamp-plain-by-styled": () => plainLampsByStyled(Object.values(LUBLIN_STREET_PROPS).flat(), 8),
  /**
   * A street of the map (one OSM way, so one kind and one set of tags) whose lamps change look
   * along it (G-266): a plain lamp and a styled one both within 8 m of its axis, 15 m off its ends.
   */
  "lamp-style-change-on-way": () =>
    mixedLampWays(
      [...SOURCE_OSM.ways.values()].filter((w) => w.tags?.highway).map((w) => ({ id: w.id, pts: wayPoints(w.nodes) })),
      Object.values(LUBLIN_STREET_PROPS).flat(),
      8,
      15,
    ),
  /** A road lamp or a modern pole of the generator's table inside the walled Old Town, where Lublin's lamps are styled (G-264). */
  "lamp-road-in-old-town": () => plainLampsIn(Object.values(LUBLIN_STREET_PROPS).flat(), (p) => pointInRing(p, OLD_TOWN_RING)),
  /** A lamp of the plan's lines more than 0.5 m off the paving (G-477): on the lawn by Zamkowa's causeway, in the Carmelites' garden. */
  "lamp-off-band": () => {
    const paving = MAP_CHUNKS.flatMap((c) => c.ground.filter((g) => PAVED.has(g.surface)).map((g) => worldOutline({ x: 0, z: 0, outline: g.outline })));
    return lampsOffBand(Object.values(LUBLIN_STREET_PROPS).flat(), LAMP_PLAN(), pavedAt(paving));
  },
  /** A lamp of the plan's line over a bridge 1.5 m or more under the deck beside it or over it (G-503, G-507): on the valley's ground by Zamkowa's viaduct, on its abutment's bank. */
  "lamp-beside-deck": () => lampsBesideDeck(Object.values(LUBLIN_STREET_PROPS).flat(), LAMP_PLAN(), bridgeDeckAt),
  /**
   * A way OSM tags `lit=yes` more than 30 m from every lamp of the game, sampled every 5 m (G-798):
   * the `lit` rule (ADR-0064 stage 3, `props-lit.ts`) lamps the lit ways the plan's lines left dark.
   */
  "lit-street-dark": () => litStreetDark(loadLitWays(), Object.values(LUBLIN_STREET_PROPS).flat(), onChunk),
  /** A scene's lamp inside a building's outline or under the ground (`scene-lamps.ts`, the review of PR #1032). */
  "scene-lamp-in-solid": () =>
    sceneLampInSolid(
      SCENE_LAMP_GROUPS.flatMap((g) => g.lamps.map((l) => ({ group: g.id, key: l.key, at: l.at }))),
      inBuilding,
      groundY,
    ),
  /** An obstruction light off its building's middle or out of the band over its tip (`scene-lamps.ts`, T-353). */
  "beacon-off-tip": () => {
    const tower = MAP_CHUNKS.flatMap((c) => c.buildings).find((b) => b.id === "w66286371");
    return tower ? beaconOffTip([{ id: "kat-beacon", at: KATEDRALNY_BEACON, top: { x: tower.x, z: tower.z, y: tower.y + tower.height + (tower.roof ?? 0) } }]) : [];
  },
  /**
   * A bank before a terrace wall's face or a ditch behind its parapet (G-971, T-351): every 0.5 m
   * beside a breakline, off its fading ends and its flight's box, the ground at either face (0.25 m
   * from the axis) more than 0.5 m off its side's ground 1.5 m out.
   */
  "wall-face-bank": () =>
    BREAKLINES.flatMap((l) =>
      l.line.slice(1).flatMap((b, i) => {
        const a = l.line[i]!;
        const len = Math.hypot(b.x - a.x, b.z - a.z);
        const [nx, nz] = [-(b.z - a.z) / len, (b.x - a.x) / len];
        const ends = [l.line[0]!, l.line[l.line.length - 1]!];
        return Array.from({ length: Math.floor(len / 0.5) }, (_, k) => ({ x: a.x + ((b.x - a.x) * (k + 0.5) * 0.5) / len, z: a.z + ((b.z - a.z) * (k + 0.5) * 0.5) / len }))
          .filter((p) => ends.every((e) => Math.hypot(p.x - e.x, p.z - e.z) > 4) && !(l.skip ?? []).some((q) => p.x >= q.minX - 1 && p.x <= q.maxX + 1 && p.z >= q.minZ - 1 && p.z <= q.maxZ + 1))
          .flatMap((p) =>
            [1, -1].flatMap((side) => {
              const off = Math.abs(groundY(p.x + nx * side * 0.25, p.z + nz * side * 0.25) - groundY(p.x + nx * side * 1.5, p.z + nz * side * 1.5));
              return off > 0.5 ? [{ at: near(p.x, p.z), what: `${off.toFixed(2)} m ${side > 0 ? "ditch behind" : "bank before"} ${l.id}` }] : [];
            }),
          );
      }),
    ),
  /**
   * A surface car park of the map with no parked car in it, 300 m² or more, its middle in the map's chunks (the curator's
   * proposal of #1037, T-357): a gap of the cars' layout (no aisle laid, too narrow for a module, every bay rejected).
   */
  "surface-park-empty": () => {
    const parks = [...new Map(MAP_CHUNKS.flatMap((c) => c.carParks ?? []).filter((p) => p.kind === "surface").map((p) => [p.id, p])).values()];
    return parks.flatMap((p) => {
      const ring = Array.from({ length: p.outline.length / 2 }, (_, i): [number, number] => [p.outline[2 * i]!, p.outline[2 * i + 1]!]);
      const area = Math.abs(ring.reduce((a, [x, z], i) => { const [x2, z2] = ring[(i + 1) % ring.length]!; return a + x * z2 - x2 * z; }, 0)) / 2;
      const [cx, cz] = [ring.reduce((a, q) => a + q[0], 0) / ring.length, ring.reduce((a, q) => a + q[1], 0) / ring.length];
      if (area < 300 || !MAP_CHUNKS.some(({ bounds: b }) => cx >= b.minX && cx <= b.maxX && cz >= b.minZ && cz <= b.maxZ)) return [];
      return PARKED_CARS.some((c) => pointInPairRingEvenOdd(c.x, c.z, ring)) ? [] : [{ at: near(cx, cz), what: `${p.id}: ${area.toFixed(0)} m² with no parked car` }];
    });
  },
  /** A parked car's body within 0.6 m of a terrace's wall (G-976): the wall gives way to it and the terrace's edge stands open. */
  "parked-car-on-breakline": () =>
    PARKED_CARS.flatMap((c) => {
      const { width, length } = VEHICLE_SIZE[c.model];
      const [fx, fz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
      const body = [-0.5, 0, 0.5].flatMap((a) => [-0.5, 0, 0.5].map((b) => ({ x: c.x + fz * width * a + fx * length * b, z: c.z - fx * width * a + fz * length * b })));
      const d = Math.min(...body.map((p) => breaklineDistance(p.x, p.z)));
      return d <= 0.6 ? [{ at: near(c.x, c.z), what: `${c.model} ${d.toFixed(2)} m from a terrace's wall` }] : [];
    }),
  /** A lamp on the orthophoto's asphalt further than 0.5 m from its edge: in a carriageway the import draws narrower than it is (G-821, `lamp-on-orto-carriageway.ts`). */
  "lamp-on-orto-carriageway": () => lampOnOrtoCarriageway(Object.values(LUBLIN_STREET_PROPS).flat(), MAP_REGIONS.map((r) => readCover(r.slug)).filter((c) => c !== undefined)),
  /** A lamp on a post inside a courtyard, a pedestrian square whose outline runs along the game's buildings for 70% (`lamp-squares.ts`, Dziedziniec Zamkowy). */
  "lamp-freestanding-in-courtyard": () => {
    const walls = new WallIndex(MAP_CHUNKS.flatMap((c) => c.buildings).map((b) => worldOutline(b)));
    const courts = [...SOURCE_OSM.ways.values()]
      .filter((w) => isPedestrianSquare(w.tags) && w.nodes.length >= 4 && w.nodes[0] === w.nodes[w.nodes.length - 1])
      .map((w) => ({ id: `w${w.id}`, ring: wayPoints(w.nodes) }))
      .filter((c) => isCourtyard(c.ring, walls));
    return lampsFreestandingInCourtyard(Object.values(LUBLIN_STREET_PROPS).flat(), courts);
  },
  /** A candelabrum more than 12 m from the plan's candelabra lines: Plac Zamkowy's look carried onto the streets beside it (`lamp-squares.ts`, Podwale). */
  "lamp-square-style-leak": () => {
    const plan = JSON.parse(readFileSync(join(__dirname, "../../../docs/world/lublin-props.todo.json"), "utf8")) as { items: PlanGroup[] };
    const lines = plan.items.filter((g) => g.kind === "lamp-candelabra").flatMap((g) => [...(g.line ? [g.line] : []), ...(g.lines ?? [])]).map((f) => Array.from({ length: Math.floor(f.length / 2) }, (_, i) => ({ x: f[2 * i]!, z: f[2 * i + 1]! })));
    return squareStyleLeak(Object.values(LUBLIN_STREET_PROPS).flat(), lines);
  },
  /** A lit side street with sidewalks on both sides 14 m or more apart whose lamps stand on one side (`lamp-sides.ts`, G-804: Narutowicza). */
  "lamp-wide-street-one-side": () => {
    const walk = (t: Record<string, string> | undefined) => ["footway", "path", "cycleway"].includes(t?.highway ?? "") && t?.footway !== "crossing" && t?.cycleway !== "crossing" && t?.area !== "yes";
    const sidewalks = new SidewalkIndex(litWaysOf(SOURCE_OSM, walk).map((w) => w.pts));
    const side = litWaysOf(SOURCE_OSM, isLitWay).filter((w) => lampLineOf(w.tags)?.kind === "lamp-road" && lampLineOf(w.tags)?.sides === 1 && w.pts.every((p) => onChunk(p.x, p.z)));
    return lampWideStreetOneSide(side.map((w) => ({ ...w, kerbs: kerbsOf(w.pts, sidewalks) })), Object.values(LUBLIN_STREET_PROPS).flat());
  },
  /** A piece of road or path on a bridge laid on the valley instead of a deck. */
  "bridge-without-deck": () => MAP_CHUNKS.flatMap((c) => c.ground.filter((g) => g.bridge && !g.deck).map((g) => ({ at: near(g.outline[0]!, g.outline[1]!), what: g.surface }))),
  /**
   * A way of the map off the bridge (a street, a path, steps) under a bridge's deck more than 2 m
   * over the terrain, which a walker cannot follow under it (G-062): walked on the simulation's
   * ground from 5 m before the deck to 5 m past it, the feet jump by more than 0.5 m in a step.
   * A way joined to a bridge's way at an end (steps down from a viaduct, G-255) is walked from
   * that end, its feet starting on the deck there, not on the terrain under it.
   */
  "under-deck-blocked": () =>
    [...SOURCE_OSM.ways.values()].flatMap((w) => {
      const t = w.tags ?? {};
      if (!t.highway || (t.bridge && t.bridge !== "no")) return [];
      const first = BRIDGE_NODES.has(w.nodes[0]!);
      const joined = first || BRIDGE_NODES.has(w.nodes[w.nodes.length - 1]!);
      const pts = wayPoints(joined && !first ? [...w.nodes].reverse() : w.nodes);
      return BRIDGES.flatMap((bridge) => {
        const terrain = (p: { x: number; z: number }) => {
          const g = FIELD.gridAt(p.x, p.z);
          return g ? terrainHeightAt(g, p.x, p.z) : 0;
        };
        const under = pts.flatMap((p, i) => ((deckAt(bridge, p.x, p.z) ?? -Infinity) - terrain(p) > 2 ? [i] : []));
        if (under.length === 0) return [];
        const walk = pts.slice(Math.max(0, under[0]! - 10), under[under.length - 1]! + 11);
        let feet = (joined && under[0]! < 10 ? deckAt(bridge, walk[0]!.x, walk[0]!.z) : null) ?? terrain(walk[0]!);
        let jump = 0;
        for (const p of walk) {
          const y = groundAt([], FIELD, p.x, p.z, feet);
          jump = Math.max(jump, Math.abs(y - feet));
          feet = y;
        }
        const at = pts[under[0]!]!;
        return jump > 0.5 ? [{ at: near(at.x, at.z), what: `w${w.id} ${t.name ?? t.highway} under a deck, a step of ${jump.toFixed(1)} m` }] : [];
      });
    }),
  /**
   * A tier of a superstructure (ADR-0051) rising over the top of a landmark less than 5 m from
   * its outline: the house towering over the gate it adjoins (G-050). The tiers as the renderer
   * stacks them, the landmarks from the map.
   */
  "landmark-overbuilt": () => {
    const buildings = MAP_CHUNKS.flatMap((c) => c.buildings.map((b) => ({ b, district: c.district, outline: worldOutline(b) })));
    const landmarks = buildings.filter(({ b }) => isLandmark(b)).map((l) => ({ ...l, top: l.b.y + l.b.height + (l.b.roof ?? 0) }));
    return buildings.flatMap(({ b, district, outline }, i) => {
      const view = buildingView(b, district);
      if (view.kind !== "building" || !view.vertical?.rise) return [];
      const near5 = landmarks.filter((l) => Math.hypot(l.b.x - b.x, l.b.z - b.z) < 200 && ringGap(outline, l.outline) < 5);
      if (near5.length === 0) return [];
      return tiersOf(view, b, outline, i).flatMap((t, k) => {
        const over = near5.find((l) => t.y1 > l.top + 0.01 && ringGap(t.ring, l.outline) < 5);
        return over ? [{ at: near(b.x, b.z), what: `${b.id} tier ${k} up to ${t.y1.toFixed(1)}, ${ringGap(t.ring, over.outline).toFixed(1)} m off ${over.b.name ?? over.b.id} (top ${over.top.toFixed(1)})` }] : [];
      });
    });
  },
  /** A pad of the terrain without its row in the topography register (ADR-0074, review of #327). */
  "pad-unregistered": () => padsUnregistered(),
  /**
   * A set piece's pad, or one of Alchemia's ramps, moving the terrain by over 0.3 m on an OSM street's
   * or footway's axis (T-209, `pad-on-road.ts`). The ramps along the steps and the bridges' abutments
   * follow the streets by design and are left out.
   */
  "pad-on-road": () =>
    padOnRoadFindings(
      [...PADS.map((p, i) => ({ name: `pad ${p.row ?? i}`, pads: [p], ramps: [] })), ...ALCHEMIA_RAMPS.map((r, i) => ({ name: `Alchemia's ramp ${i}`, pads: [], ramps: [r] }))],
      // The grids the game shapes: refined under W-3 first (ADR-0082, `terrain.ts`).
      MAP_CHUNKS.map((c) => ({ bounds: c.bounds, terrain: w3Grid(c.terrain) })),
      extractFeatures(SOURCE_OSM).lines.filter((l) => isStreet(l.tags)),
    ),
  /**
   * A pad written down in `docs/topografia.md` (its `row`) moving an OSM street's or footway's axis by
   * 0.2..0.3 m, or a flight of steps' by over 0.2 m (the curator's review of #1015, T-347: the ring of
   * Fara's pad held back so the walk and the steps round it stay within 0.2 m of the NMT). Over 0.3 m
   * on a street is `pad-on-road`'s.
   */
  "way-axis-shift-by-pad": () => {
    const pieces = PADS.filter((p) => p.row).map((p) => ({ name: `pad ${p.row}`, pads: [p], ramps: [] }));
    const chunks = MAP_CHUNKS.map((c) => ({ bounds: c.bounds, terrain: w3Grid(c.terrain) }));
    const lines = extractFeatures(SOURCE_OSM).lines;
    return [
      ...padOnRoadFindings(pieces, chunks, lines.filter((l) => isStreet(l.tags)), MOST_REGISTERED, MOST),
      ...padOnRoadFindings(pieces, chunks, lines.filter((l) => isGroundSteps(l.tags)), MOST_REGISTERED),
    ];
  },
  /** A pad, with its blend, over the map's water off W-3's basin mouth (ADR-0082, audit before stage 1). */
  "pad-in-water": () =>
    padsInWater(
      PADS,
      extractFeatures(SOURCE_OSM).areas.filter((a) => isWater(a.tags)),
      [W3_BASIN_MOUTH],
    ),
  /** Street furniture standing in the map's water on the terrain, off the bridges (ADR-0082 audit; G-835). */
  "prop-in-water": () =>
    propsInWater(
      Object.values(WORLD_STREET_PROPS).flat(),
      extractFeatures(SOURCE_OSM).areas.filter((a) => isWater(a.tags)),
      groundY,
      (x, z) => bridgeDeckAt(x, z) !== null,
    ),
  /** A pad's ground off its level beside a floor-level solid of the game: a groove by a quay's wall (ADR-0082 review round 2). */
  "pad-not-level": () =>
    padsNotLevel(
      PADS,
      groundY,
      // Not the solids of the rooms in the ground under the pads (W-3's culvert's ceiling under the west yard).
      GAME_PROPS.flatMap((p): SolidBox[] =>
        p.solid && p.view.kind === "block" && !CHUNK_VAULTS.some((v) => inBounds(v.bounds, p.center.x, p.center.z))
          ? [{ minX: p.center.x - p.view.size.x / 2, maxX: p.center.x + p.view.size.x / 2, minZ: p.center.z - p.view.size.z / 2, maxZ: p.center.z + p.view.size.z / 2, top: p.center.y + p.view.size.y / 2 }]
          : [],
      ),
    ),
  /** An unseen wall of the game over a bridge's deck (ADR-0082 review round 2). */
  "unseen-wall-on-deck": () => unseenWallsOnDeck(W3_UNSEEN_WALLS, bridgeDeckAt),
  /** A street or footway of the map running into a set piece's cleared ground or its basin, or across W-3's fence off its gates (ADR-0082 audit). */
  "path-cut-by-cleared": () => pathsCutByCleared(extractFeatures(SOURCE_OSM).lines.filter((l) => isStreet(l.tags)), [...CLEARED, W3_BASIN], W3_BARRIERS),
  /** Alchemia's solids hiding a landmark's top from more than a quarter of the streets round it (ADR-0074, review of #312). */
  "game-solid-landmark-occlusion": () => alchemiaHidesLandmarks(),
  /** A building the investor's plan keeps (the Arkady, the shed by them) without a solid on its OSM outline (ADR-0074 §11). */
  "osm-building-kept": () => osmBuildingsKept(keptInGame()),
  /** The Arkady's arcade piers off the orthophoto's (ADR-0074 stage 2, G-461): 13 piers, 14 spans, ±0.3 m. */
  "arcade-rhythm": () => arcadeRhythm(gamePiers()),
  /** Ground left over 0.3 m under the map's by T2's pads on grid points, off the Arkady, their pavement and landing (G-460). */
  "pad-dip-uncovered": () => padDipUncovered(dipInGame()),
  /** The pavilion on Alchemia's corner on a sidewalk's paving, a crossing or a carriageway, or its ladder's foot on a sidewalk (ADR-0074 stage 3). */
  "pavilion-on-paving": () => pavilionOnPaving(pavingInGame()),
  /** A piece of Alchemia's gallery (ADR-0093: its body, cores, lifts, escalators, shops) off its plot, x 399.7..436.3, z 32..58.3 (review of O1). */
  "alchemia-mall-footprint": () => mallFootprint(),
  /** A piece of the gallery over y 13.5, past its roof's stair houses (review of O1). */
  "alchemia-mall-height": () => mallHeight(),
  /** A piece of the front's rooms (ADR-0093 O5: its units, arcades, café, bar, steps in) out of its storeys' outlines and heights. */
  "alchemia-front-footprint": () => frontFootprint(),
  /**
   * A piece of Alchemia outside (drawn, a solid not drawn as it is, a model it places) whose foot hangs
   * over 5 cm over what it stands on (the drawn ground, the map's paving, a piece under it), or whose
   * top lies over 5 cm under the ground at part of its outline while the rest stands out: a cut (the
   * user's 20.11, `alchemia-ground.ts`).
   */
  "alchemia-off-ground": () => alchemiaOffGroundInGame(),
  /**
   * A glowing sign (the map's signs, venues' boards, holograms and adverts; the game's neons, the
   * deptak's, the front's and the gallery's) nearer than 20 m across the plan to the memorial of
   * Plac Ofiar Getta or a stumbling stone of the map (ADR-0074 §6, the curator's reviews of Alchemia).
   */
  "memorial-neon-clear": () => {
    const places = remembrances(SOURCE_OSM.nodes.values());
    return memorialNeonClear(places, glowsInGame(places));
  },
  /** A model of the game's on the gallery's green roof (a tree, a park lamp) whose drawn top stands over y 18.5 (review of ADR-0093 O4). */
  "alchemia-roof-model-height": () => roofModelHeight(),
  /**
   * The strip a metre deep before the lowest step of a flight of the game's (the scenes' sloped
   * flights, the metro's, Alchemia's steps) with a quarter of a square metre or more of bare ground
   * or lawn: no pavement, square or floor where the stairs end (the curator's review of C5, `stair-foot.ts`).
   */
  "stair-foot-unpaved": () => stairFootUnpaved(cityStairWorld()),
  /**
   * A point of the furniture plan laid by hand (`inOsm: false`) whose piece the map places and the
   * game always drops, a set piece, block, character or way of its own on its spot: a dead point of
   * the plan (the curator's review of C5, `plan-prop-under-game.ts`).
   */
  "plan-prop-under-game": () => planPropsInGame(),
  /** An interior of the game's own under the ground with fewer than two ways out in the level graph (ADR-0074 stage 4: P-1). */
  "underground-level-exit": () => undergroundLevelExits(levelExitsInGame()),
  /**
   * A point of the way a car of Alchemia's P-1 ramp drives (its route's), on a carriageway and off
   * its turns, farther than 0.5 m from every car lane and the ramp's (G-510): it drives the
   * street's axis, not a lane.
   */
  "ramp-car-off-lane": () =>
    rampCarsOffLane(
      TRAFFIC_ROUTES.filter((r) => r.ownWay).map((r) => ({ id: r.id, points: r.points, arcs: r.arcs ?? [] })),
      [...carLanes.map((r) => r.points), ...alchemiaRampLanes(CITY_ROUTES)],
      (x, z) => surfacesAt(x, z).some((s) => s === "road" || s === "crossing" || s === "cobble"),
    ),
  /**
   * Ground the game digs out of a chunk, or a solid of its own over the ground, on an OSM street's or
   * footway's axis the import does not drop in its favour with a row in the register (G-500, `cut-on-road.ts`).
   */
  "cut-on-road": () => cutOnRoadInGame(extractFeatures(SOURCE_OSM).lines.filter((l) => isStreet(l.tags))),
  /** A car route on the old carriageway of a deptak the game made of a car street (T-324, `deptak-checks.ts`). */
  "deptak-car-lane": () => deptakCarLanes(DEPTAKS(), TRAFFIC_ROUTES),
  /** A way the import closes to cars (`CAR_FREE_WAYS`) without its row in docs/topografia.md naming it. */
  "road-retag-row": () => roadRetagRows(CAR_FREE_WAYS, extractFeatures(SOURCE_OSM).lines, readFileSync(join(__dirname, "../../../docs/topografia.md"), "utf8")),
  /** A kiosk, a stall or a game block on a deptak by the trolleybus's line or in metro B's way onto it (T-324, T-157). */
  "deptak-stall-clear": () =>
    deptakStallClear(DEPTAKS(), [
      ...Object.values(WORLD_STREET_PROPS)
        .flat()
        .filter((i) => i.prop !== "bollard" && furnitureRadius(i) > 0)
        .map((i) => ({ x: i.x, z: i.z, r: furnitureRadius(i), what: i.prop })),
      ...GAME_PROPS.flatMap((p) => (p.solid && p.view.kind === "block" ? [{ x: p.center.x, z: p.center.z, r: Math.hypot(p.view.size.x, p.view.size.z) / 2, what: "game block" }] : [])),
    ]),
  /**
   * A landmark from the curator's list (docs/topografia.md) with no building in the game: off
   * every chunk of the map (G-052) or cleared by a set piece.
   */
  "landmark-missing": () => {
    const kept = new Set(MAP_CHUNKS.flatMap((c) => c.buildings.filter((b) => !clearedBuilding(b)).map((b) => b.id)));
    const buildings = LANDMARK_BUILDINGS.filter((id) => !kept.has(id)).map((id) => {
      const w = id.startsWith("w") ? SOURCE_OSM.ways.get(Number(id.slice(1))) : undefined;
      const n = w && SOURCE_OSM.nodes.get(w.nodes[0]!);
      const at = n ? geoToWorld(n.lat, n.lon) : { x: 0, z: 0 };
      return { at: near(at.x, at.z), what: `${id} ${w?.tags?.name ?? ""}`.trim() };
    });
    const monuments = Object.values(WORLD_STREET_PROPS)
      .flat()
      .filter((i) => i.prop === "monument");
    const statues = LANDMARK_MONUMENTS.flatMap((id) => {
      const n = SOURCE_OSM.nodes.get(Number(id.slice(1)));
      const at = n ? geoToWorld(n.lat, n.lon) : null;
      if (at && monuments.some((m) => Math.hypot(m.x - at.x, m.z - at.z) <= 1)) return [];
      return [{ at: at ? near(at.x, at.z) : "?", what: `${id} ${n?.tags?.name ?? ""}`.trim() }];
    });
    return [...buildings, ...statues];
  },
  /** A landmark from the curator's list at the district's default height, not a mapped or measured one (G-204). */
  "landmark-default-height": () => landmarksAtDefaultHeight(LANDMARK_BUILDINGS, MAP_CHUNKS.flatMap((c) => c.buildings.filter((b) => !clearedBuilding(b)))),
  /**
   * A tower of the map with no height in its tags at the district's default height (G-224). The
   * baseline's one is St Nicholas's belfry w680377807: it waits for a source of its height, as the
   * surface model over it is tree crowns.
   */
  "osm-tower-default-height": () => towersAtDefaultHeight(MAP_CHUNKS.flatMap((c) => c.buildings.filter((b) => !clearedBuilding(b))), osmTags),
  /** A tower of the map drawn round an outline of its own with no building of the game for it (G-098). */
  "tower-area-missing": () => {
    const built = new Set(MAP_CHUNKS.flatMap((c) => c.buildings.map((b) => b.id.split("/")[0]!)));
    const towers = [...SOURCE_OSM.ways.values()].flatMap((w) => {
      if (w.tags?.["man_made"] !== "tower" || w.nodes.length < 4 || w.nodes[0] !== w.nodes[w.nodes.length - 1]) return [];
      const pts = w.nodes.slice(1).flatMap((id) => {
        const n = SOURCE_OSM.nodes.get(id);
        return n ? [geoToWorld(n.lat, n.lon)] : [];
      });
      if (pts.length === 0) return [];
      const c = { x: pts.reduce((s, p) => s + p.x, 0) / pts.length, z: pts.reduce((s, p) => s + p.z, 0) / pts.length };
      return inMap(c.x, c.z) ? [{ id: `w${w.id}`, ...c, tags: w.tags }] : [];
    });
    return towersSkipped(towers, built);
  },
  /** A church at the default height with no measured roof, or standing clearly over the surface model's roof (G-216). */
  "church-over-nmpt": () => churchesOverSurface(CHURCH_SURFACE, MAP_CHUNKS.flatMap((c) => c.buildings.filter((b) => !clearedBuilding(b)))),
  /** A measured building whose middle of the roof stands over 4 m above the surface model's median in its outline (G-708, T-269). */
  "height-vs-nmpt": () => buildingsOverSurface(BUILDING_SURFACE, MAP_CHUNKS.flatMap((c) => c.buildings.filter((b) => !clearedBuilding(b)))),
  /** A building from 200 m² whose surface model's p90 (NMPT less NMT, `data/gugik/nmpt`) stands over 6 m above its top (G-1548, `height-nmpt.ts`). */
  "height-under-nmpt": () => {
    const chms = loadChms();
    return heightUnderNmpt(MAP_CHUNKS.flatMap((c) => c.buildings.filter((b) => !clearedBuilding(b))), worldToPuwg, (e, n) => chmAt(chms, e, n));
  },
  /** A building site of the map at its LoD1 height whose surface model's median stands over 6 m above its top: LoD1 caught it being built (G-1587, `height-nmpt.ts`). */
  "site-under-nmpt": () => {
    const chms = loadChms();
    const grounds = DISTRICTS.flatMap((d) => loadDistrictDtm(d.slug) ?? []).map(dtmAt);
    const groundAt = (e: number, n: number) => grounds.map((g) => g(e, n)).find((h) => !Number.isNaN(h)) ?? Number.NaN;
    const buildings = MAP_CHUNKS.flatMap((c) => c.buildings.filter((b) => !clearedBuilding(b)));
    return siteUnderNmpt(buildings, (id) => osmTags(id).building === "construction", worldToPuwg, (e, n) => chmAt(chms, e, n) + groundAt(e, n) - LUBLIN_ANCHOR.altitude);
  },
  /**
   * A building off its GUGiK LoD1 2024 height by more than 3 m (ADR-0077 step 3, `height-lod1.ts`):
   * matched at IoU 0.7 and more, not among the import's exceptions (churches, towers, the listed
   * landmarks, parts, hand corrections), historic buildings included (G-632). What stays: mapped
   * heights LoD1 disagrees with and changes from building:levels cut at 10 m.
   */
  "height-vs-lod1": () => {
    const buildings = MAP_CHUNKS.flatMap((c) => c.buildings.filter((b) => !clearedBuilding(b)));
    return heightsOffLod1(buildings, lod1Under(buildings), (id) => osmTags(id)["building:part"] !== undefined && osmTags(id)["building"] === undefined, osmTags);
  },
  /**
   * A building drawn flat at the height of its ridge (G-639, ADR-0077 step 4, `roof-lod2.ts`): LoD2's
   * main roof rises over 4 m and the game's top stands over 3 m above its eaves. What stays:
   * mapped heights and roof tags LoD2 disagrees with, and buildings changed since 2017.
   */
  "flat-over-lod2-roof": () => {
    const buildings = MAP_CHUNKS.flatMap((c) => c.buildings.filter((b) => !clearedBuilding(b)));
    return flatOverLod2Roof(buildings, lod2Under(buildings), (id) => osmTags(id)["building:part"] !== undefined && osmTags(id)["building"] === undefined);
  },
  /** A LoD2 roof with a ridge drawn over 45° off LoD2's main ridge (G-639, `roof-lod2.ts`). */
  "lod2-ridge-across": () => {
    const buildings = MAP_CHUNKS.flatMap((c) => c.buildings.filter((b) => !clearedBuilding(b)));
    return lod2RidgeAcross(buildings, lod2Under(buildings));
  },
  /** A building the LoD2 roof rule takes standing off its main eaves where a sliver of the roof lies lower (G-639, `roof-lod2.ts`). */
  "lod2-sliver-eaves": () => {
    const buildings = MAP_CHUNKS.flatMap((c) => c.buildings.filter((b) => !clearedBuilding(b)));
    const part = (id: string) => osmTags(id)["building:part"] !== undefined && osmTags(id)["building"] === undefined;
    return lod2SliverEaves(buildings, lod2Under(buildings), part, (id) => Object.keys(osmTags(id)).some((k) => k.startsWith("roof:")));
  },
  /** A landmark of the list off its LoD1 height by more than 3 m (G-631): its height reviewed against the wrong source, or not at all. */
  "landmark-vs-lod1": () => {
    const buildings = MAP_CHUNKS.flatMap((c) => c.buildings.filter((b) => !clearedBuilding(b)));
    return landmarksOffLod1(buildings, lod1Under(buildings));
  },
  /** A building drawn with fewer storeys than its `building:levels`, corrections included (G-629): the Kowalska houses on the scarp. */
  "levels-tag-lost": () => {
    const corrections = new Map(TAG_CORRECTIONS.map((c) => [c.id, c.tags]));
    const tagsOf = (id: string) => ({ ...osmTags(id), ...corrections.get(id.split("/")[0]!) });
    return levelsTagLost(MAP_CHUNKS.flatMap((c) => c.buildings.filter((b) => !clearedBuilding(b))), tagsOf);
  },
  /** A landmark of the list the map shows whole and without a tower, crowned by the renderer's bell towers (G-210). */
  "landmark-fake-tower": () => cityFakeTowers(LANDMARK_BUILDINGS, SOURCE_OSM),
  /** A church with a tower of the map in its outline or by its walls, crowned by the renderer's bell towers besides (G-212). */
  "landmark-double-tower": () => doubleTowers(cityChurches(SOURCE_OSM)),
  /** A bell tower of the renderer's standing with its middle outside the church's outline, on the grass or the square (G-212). */
  "church-tower-off-building": () => towersOffBuilding(cityChurches(SOURCE_OSM)),
  /** A church without a tower in Lublin (NMPT, OSM) crowned by the renderer's bell towers (G-215, T-121): the Capuchins, St Peter's. */
  "church-fake-tower": () => churchFakeTowers(cityChurches(SOURCE_OSM)),
  /** A church's tower of the renderer's off its real one in NMPT, in plan or height, or a real tower with nothing drawn there (G-215, T-121). */
  "church-tower-off-nmpt": () => towersOffNmpt(cityChurches(SOURCE_OSM), dataTops(MAP_CHUNKS.flatMap((c) => c.buildings.filter((b) => !clearedBuilding(b))))),
  /** A landmark's outer walls crowned by its recipe over 0.8 m off NMPT's crown along them (G-841): Zamek's low north wing and east wall. */
  "landmark-crown-nmpt": () => cityCrownsOffSurface(SOURCE_OSM),
  /** A landmark's outer wall standing over 2 m out of NMPT's roof edge along 10 m or more (G-874): Zamek's north wing on the road behind it. */
  "landmark-outline-nmpt": () => cityOutlinesOffSurface(),
  /** A tower of the map (`man_made=tower`, `tower:type`, `building=tower`) drawn as a tenement: flats' windows or shop fronts (G-232). */
  "tower-dwelling-windows": () => dwellingTowers(cityTowers(SOURCE_OSM)),
  /**
   * A building or a lifted part whose walls or roof the renderer draws off its OSM colour (CIEDE2000
   * over 25) or its material's family (G-1675), brick or green copper in a plaster among them
   * (G-244 `brick-plastered`, G-272 `green-wall-plastered`, the cases in `wall-materials.test.ts`).
   */
  "osm-colour-drawn": () => colourFaults(cityColoured(SOURCE_OSM), (id) => ownTags(SOURCE_OSM, id)),
  /** A building or a lifted part with a colour or material tag in OSM the scan cannot read (`roof:colour=ciemny`, G-1675). */
  "osm-colour-unreadable": () => unreadableTags(cityColoured(SOURCE_OSM), (id) => ownTags(SOURCE_OSM, id)),
  /**
   * A monument or an artwork whose shape its OSM tags do not bear out (G-149), judged by the
   * tagged node nearest within 3 m: anything standing for a plaque, a stumbling stone, a mural or
   * a mosaic; an obelisk not named one (or the Union); a figure not tagged statue, bust or
   * sculpture, or a Koziołek as a figure; a Koziołek not named one; an abstract sculpture not
   * tagged `artwork_type=sculpture` (with no node near either). Other shapes are neutral.
   */
  "monument-shape-off-tags": () => {
    const nodes = [...SOURCE_OSM.nodes.values()].flatMap((n) => {
      const t = n.tags ?? {};
      return t.tourism === "artwork" || t.historic === "memorial" || t.historic === "monument" || t.historic === "wayside_shrine" || t.historic === "wayside_cross" ? [{ t, ...geoToWorld(n.lat, n.lon) }] : [];
    });
    return Object.values(WORLD_STREET_PROPS)
      .flat()
      .filter((i) => i.prop === "monument" || i.prop === "artwork")
      .flatMap((i) => {
        const shape = ["obelisk", "figure", "koziolek", "abstract"][i.variant % (SHAPES[i.prop] ?? 1)] ?? "neutral";
        const by = nodes.map((n) => ({ n, d: Math.hypot(n.x - i.x, n.z - i.z) })).filter((q) => q.d < 3).sort((a, b) => a.d - b.d)[0]?.n;
        const ok = by ? tagsBearOut(shape, by.t) : shape !== "abstract";
        const t = by?.t ?? {};
        return ok ? [] : [{ at: near(i.x, i.z), what: `${i.prop} ${shape}: ${t.name ?? "no tagged node"} ${t.memorial ?? t.artwork_type ?? ""}`.trim() }];
      });
  },
  /**
   * A way of the map through a gateway, a tunnel or a covered lane under a building
   * (`tunnel=building_passage`, `tunnel=yes`, `covered=yes`, G-076) a walker cannot get through:
   * from 1.5 m before its first point to 1.5 m past its last, within 4 m of them (`walkable`).
   * Not one joined to another tunnel (the Underground Route lies under the streets, with no ground
   * to walk), nor one with an end in a solid (a filled courtyard is a glitch of its own, G-079).
   */
  "passage-blocked": () => {
    const ways = [...SOURCE_OSM.ways.values()];
    const under = new Map<number, number[]>();
    for (const w of ways) if (w.tags?.highway && tunnelled(w.tags)) for (const n of w.nodes) under.set(n, [...(under.get(n) ?? []), w.id]);
    return ways.flatMap((w) => {
      const t = w.tags ?? {};
      if (!t.highway || !(t.tunnel === "building_passage" || t.tunnel === "yes" || t.covered === "yes")) return [];
      if (w.nodes.some((n) => (under.get(n) ?? []).some((id) => id !== w.id))) return [];
      const pts = w.nodes.flatMap((id) => {
        const n = SOURCE_OSM.nodes.get(id);
        return n ? [geoToWorld(n.lat, n.lon)] : [];
      });
      if (pts.length < 2 || !pts.every((p) => onChunk(p.x, p.z))) return [];
      const past = (p: Pt, q: Pt) => {
        const d = Math.hypot(p.x - q.x, p.z - q.z) || 1;
        return { x: p.x + ((p.x - q.x) / d) * 1.5, z: p.z + ((p.z - q.z) / d) * 1.5 };
      };
      const a = past(pts[0]!, pts[1]!);
      return walkable(a, past(pts[pts.length - 1]!, pts[pts.length - 2]!), 4) === "cut" ? [{ at: near(a.x, a.z), what: `w${w.id} ${t.name ?? t.highway} tunnel=${t.tunnel ?? "-"}` }] : [];
    });
  },
  /**
   * A small building standing on its own (under `SMALL_ALONE_AREA`, no other outline within 1 m:
   * a pavilion, a kiosk, a shed) raised to the district's default houses when the map gives it no
   * height (G-127: Bar Centralny by Pedet, 4 storeys for a round one-storey pavilion). A building
   * the map's edge cuts (G-556) is as small as the whole of it in OSM, not as its piece on the map.
   */
  "small-freestanding-tall": () => {
    const all = MAP_CHUNKS.flatMap((c) => c.buildings.filter((b) => !clearedBuilding(b)));
    const areas = all.map((b) => ({ id: b.id, tags: {}, ring: worldOutline(b), holes: 0 }) as unknown as Parameters<typeof smallAlone>[0][number]);
    const alone = smallAlone(areas);
    const whole = offMapAreas(osmBuildings(SOURCE_OSM), MAP_CHUNKS.map((c) => c.bounds));
    return all.filter((b) => alone.has(b.id) && (whole.get(b.id) ?? 0) < SMALL_ALONE_AREA && b.source === "default" && b.levels > 1).map((b) => ({ at: near(b.x, b.z), what: `${b.id} ${b.levels} storeys on ${SMALL_ALONE_AREA} m² or less` }));
  },
  /**
   * A building the map puts under ground (`location=underground`: a cellar, a shelter, G-077; every
   * floor of its `level` below 0: VIVO's garage, G-600) standing as a solid on the street over it.
   */
  "building-underground-solid": () => {
    const under = new Set([
      ...[...SOURCE_OSM.ways.values()].filter((w) => w.tags?.building !== undefined && belowGround(w.tags)).map((w) => `w${w.id}`),
      ...[...SOURCE_OSM.relations.values()].filter((r) => r.tags?.building !== undefined && belowGround(r.tags)).map((r) => `r${r.id}`),
    ]);
    return MAP_CHUNKS.flatMap((c) => c.buildings.filter((b) => !clearedBuilding(b) && under.has(b.id.split("/")[0]!))).map((b) => ({ at: near(b.x, b.z), what: `${b.id} under ground, ${b.height} m over the street` }));
  },
  /**
   * Two buildings' solids in much the same outline (G-600, `building-duplicate.ts`). A part and a
   * tower the map draws in a church's or a gate's outline are their own solids on purpose (G-210).
   */
  "building-duplicate": () => {
    const own = (id: string) => {
      const t = osmTags(id);
      return t["building:part"] === undefined && !isTowerTags(t);
    };
    return duplicateSolids(MAP_CHUNKS.flatMap((c) => c.buildings.filter((b) => !clearedBuilding(b) && own(b.id)).map((b) => ({ id: b.id, ring: worldOutline(b) }))));
  },
  /** A building drawn with over 20 m² less of its OSM outline than lies in the districts (T-395, `building-cut-loss.ts`). */
  "building-cut-loss": () => {
    const drawn = drawnAreas(MAP_CHUNKS.flatMap((c) => c.buildings.map((b) => ({ id: b.id, ring: worldOutline(b) }))));
    const osm = withoutReplaced(extractFeatures(SOURCE_OSM)).areas.filter((a) => a.tags.building !== undefined && a.tags["building:part"] === undefined);
    return buildingCutLoss(osm, drawn, DISTRICTS.map((d) => d.rect));
  },
  /**
   * A passage whose way the map signs with a clearance (`maxheight`, in metres or `below_default`,
   * under 4 m) lower than the game's vault over it (G-089): the passage's middle within 1.5 m of the way.
   */
  "passage-maxheight": () =>
    [...SOURCE_OSM.ways.values()].flatMap((w) => {
      const t = w.tags ?? {};
      const max = t.maxheight === "below_default" ? 4 : Number(/^\s*(\d+(?:[.,]\d+)?)\s*m?\s*$/.exec(t.maxheight ?? "")?.[1]?.replace(",", ".") ?? NaN);
      if (!t.highway || !(max <= 4)) return [];
      const pts = w.nodes.flatMap((id) => {
        const n = SOURCE_OSM.nodes.get(id);
        return n ? [geoToWorld(n.lat, n.lon)] : [];
      });
      const off = (p: Pt) =>
        Math.min(
          ...pts.slice(1).map((b, i) => {
            const a = pts[i]!;
            return segmentDistance(p.x, p.z, a.x, a.z, b.x, b.z);
          }),
        );
      const tooHigh = (h: number) => (t.maxheight === "below_default" ? h >= max : h > max + 0.01);
      return PASSAGES.filter((p) => off({ x: (p.from.x + p.to.x) / 2, z: (p.from.z + p.to.z) / 2 }) < 1.5 && tooHigh(p.height)).map((p) => ({ at: near(p.from.x, p.from.z), what: `w${w.id} maxheight=${t.maxheight}, vault ${p.height} m in ${p.building}` }));
    }),
  /**
   * A city gate's passage (`historic=city_gate`, G-136) with a mouth more than 0.5 m off the middle
   * of the front's clean part: the wall it opens in, less the stretches a neighbouring building
   * stands in front of (within 0.35 m), sampled every centimetre.
   */
  "gate-mouth-off-axis": () => {
    const kept = MAP_CHUNKS.flatMap((c) => c.buildings.filter((b) => !clearedBuilding(b)));
    return PASSAGES.flatMap((p) => {
      const b = kept.find((q) => q.id === p.building);
      if (!b || osmTags(b.id).historic !== "city_gate") return [];
      const ring = cleanRing(worldOutline(b));
      const others = kept.filter((q) => q !== b && Math.hypot(q.x - b.x, q.z - b.z) < 60).map(worldOutline);
      const [dx, dz] = [p.to.x - p.from.x, p.to.z - p.from.z];
      return ring.flatMap((a, i) => {
        const c = ring[(i + 1) % ring.length]!;
        const [ex, ez] = [c.x - a.x, c.z - a.z];
        const len = Math.hypot(ex, ez);
        const den = dx * ez - dz * ex;
        const t = ((a.x - p.from.x) * ez - (a.z - p.from.z) * ex) / den;
        const s = ((a.x - p.from.x) * dz - (a.z - p.from.z) * dx) / den;
        if (Math.abs(den) < 1e-9 || t < 0 || t > 1 || s < 0 || s > 1) return [];
        const out = pointInRing({ x: a.x + ex / 2 + (ez / len) * 0.1, z: a.z + ez / 2 - (ex / len) * 0.1 }, ring) ? -1 : 1;
        const at = (u: number, o: number) => ({ x: a.x + (ex / len) * u + (ez / len) * o * out, z: a.z + (ez / len) * u - (ex / len) * o * out });
        const clean = (k: number) => ![0.05, 0.15, 0.25, 0.35].some((o) => others.some((r) => pointInRing(at(k / 100, o), r)));
        const mouth = Math.round(s * len * 100);
        let [k0, k1] = [mouth, mouth];
        while (k0 > 0 && clean(k0 - 1)) k0--;
        while (k1 < Math.floor(len * 100) && clean(k1 + 1)) k1++;
        const off = s * len - (k0 + k1) / 200;
        const m = at(s * len, 0);
        return Math.abs(off) > 0.5 ? [{ at: near(m.x, m.z), what: `${b.id} ${b.name ?? ""}: mouth ${off.toFixed(2)} m off the middle of ${((k1 - k0) / 100).toFixed(2)} m of clean front` }] : [];
      });
    });
  },
  /**
   * A route's vehicle reaching out of a passage under a building (G-136): a point of the route
   * every quarter metre under the building (the passage's axis there inside the outline) where
   * half the widest vehicle of the route's kind, from its line, is past half the passage's width.
   */
  "vehicle-outside-passage": () => {
    const widest = (r: TrafficRoute) => (r.use === "trolley" ? VEHICLE_SIZE.trolleybus.width : r.use === "deliveries" ? Math.max(VEHICLE_SIZE.van.width, VEHICLE_SIZE.delivery.width) : Math.max(...CAR_MODELS.map(([m]) => VEHICLE_SIZE[m].width)));
    return TRAFFIC_ROUTES.flatMap((r) => {
      // The route sampled once, not once a passage (some 9 s of the 9.5 s of the kind on CI), and
      // only the passages within `underVault`'s reach (the axis, half the width and 3 m) of the
      // samples' box: it finds nothing elsewhere. Loop-invariant hoisting with a bounding-box broad
      // phase; the same findings in the same order (every sample under a vault, 28.11).
      const pts = along(r, 0.25);
      const box = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
      for (const q of pts) [box.minX, box.maxX, box.minZ, box.maxZ] = [Math.min(box.minX, q.x), Math.max(box.maxX, q.x), Math.min(box.minZ, q.z), Math.max(box.maxZ, q.z)];
      return PASSAGES.flatMap((p) => {
        const reach = p.width / 2 + 3;
        if (Math.min(p.from.x, p.to.x) - reach > box.maxX || Math.max(p.from.x, p.to.x) + reach < box.minX || Math.min(p.from.z, p.to.z) - reach > box.maxZ || Math.max(p.from.z, p.to.z) + reach < box.minZ) return [];
        const out = pts.flatMap((q) => {
          const v = underVault(p, q.x, q.z);
          return v && Math.abs(v.off) + widest(r) / 2 > p.width / 2 ? [Math.abs(v.off)] : [];
        });
        return out.length > 0 ? [{ at: near(p.from.x, p.from.z), what: `${r.id} through ${p.building}: ${Math.max(...out).toFixed(2)} m off the axis` }] : [];
      });
    });
  },
  /** A wall lantern under a passage's vault (G-136; `furniture-in-building` passes wall lanterns over): within half the passage's width and 0.5 m of its axis, under the building. */
  "wall-lantern-in-passage": () =>
    Object.values(WORLD_STREET_PROPS)
      .flat()
      .filter((i) => i.prop === "lamp-wall-lantern")
      .flatMap((i) => PASSAGES.filter((p) => Math.abs(underVault(p, i.x, i.z)?.off ?? Infinity) < p.width / 2 + 0.5).map((p) => ({ at: near(i.x, i.z), what: `lamp-wall-lantern in ${p.building}` }))),
  /**
   * A wall lantern of the map's furniture (the generator's table, which the preview draws whole;
   * the game hides some by its own rules) with its drawn model (`prop-lamps.ts`, turned by the
   * piece's yaw) in a building's outline, or hung within 2 m of the axis of a way the map has
   * under a building (`tunnel=building_passage`): in a gate's vault or a gap between houses (G-173).
   */
  "wall-lantern-in-building": () => {
    const rings = MAP_CHUNKS.flatMap((c) => c.buildings).map((b) => {
      const r = worldOutline(b);
      return { r, x0: Math.min(...r.map((p) => p.x)), x1: Math.max(...r.map((p) => p.x)), z0: Math.min(...r.map((p) => p.z)), z1: Math.max(...r.map((p) => p.z)) };
    });
    const vaults = [...SOURCE_OSM.ways.values()].flatMap((w) => {
      if (w.tags?.tunnel !== "building_passage") return [];
      const pts = w.nodes.flatMap((id) => {
        const n = SOURCE_OSM.nodes.get(id);
        return n ? [geoToWorld(n.lat, n.lon)] : [];
      });
      return pts.slice(1).map((b, k) => ({ a: pts[k]!, b, id: w.id }));
    });
    return Object.values(LUBLIN_STREET_PROPS)
      .flat()
      .filter((i) => i.prop === "lamp-wall-lantern")
      .flatMap((i) => {
        const model = LANTERN_MODEL.map((v) => ({ x: i.x + v.x * Math.cos(i.yaw) + v.z * Math.sin(i.yaw), z: i.z - v.x * Math.sin(i.yaw) + v.z * Math.cos(i.yaw) }));
        const inside = rings.some((g) => model.some((p) => p.x > g.x0 && p.x < g.x1 && p.z > g.z0 && p.z < g.z1 && pointInRing(p, g.r)));
        const vault = vaults.find((s) => segmentGap(i.x, i.z, s.a, s.b) < 2);
        return inside || vault ? [{ at: near(i.x, i.z), what: `lamp-wall-lantern ${inside ? "in a building" : ""}${vault ? ` by w${vault.id}` : ""}`.trim() }] : [];
      });
  },
  /**
   * A wall lantern of the generator's table hung within 2 m of the axis of a passage of the game's
   * own data (G-183), across its stretch under the passage's building and half a metre of each
   * mouth: the chunks' passages and the gates cut by hand (`GATE_PASSAGES`), which
   * `wall-lantern-in-building` misses with its `tunnel=building_passage` ways.
   */
  "wall-lantern-by-passage": () => {
    const passages = [...GATE_PASSAGES, ...MAP_CHUNKS.flatMap((c) => c.passages ?? [])].map((p) => ({ ...p, rings: passageRings(p.building) }));
    const lanterns = Object.values(LUBLIN_STREET_PROPS)
      .flat()
      .filter((i) => i.prop === "lamp-wall-lantern");
    return lanternsByPassages(lanterns, passages).map((l) => ({ at: near(l.x, l.z), what: `lamp-wall-lantern ${l.gap.toFixed(2)} m off the axis through ${l.building}` }));
  },
  /**
   * A wall lantern hung in front of a venue's board (G-158): the lantern of the drawn model
   * (`prop-lamps.ts`, turned by the piece's yaw) out in front of the board's face and over it,
   * along the wall and in height.
   */
  "wall-lantern-over-venue-board": () => {
    const boards = cityVenueBoards(WORLD_SCENERY);
    return Object.values(WORLD_STREET_PROPS)
      .flat()
      .filter((i) => i.prop === "lamp-wall-lantern")
      .flatMap((i) => {
        const head = LANTERN_HEAD.map((v) => ({ x: i.x + v.x * Math.cos(i.yaw) + v.z * Math.sin(i.yaw), y: i.y + v.y, z: i.z - v.x * Math.sin(i.yaw) + v.z * Math.cos(i.yaw) }));
        const b = boards.find((s) => {
          const len = Math.hypot(s.b.x - s.a.x, s.b.z - s.a.z);
          const along = head.map((v) => ((v.x - s.a.x) * (s.b.x - s.a.x) + (v.z - s.a.z) * (s.b.z - s.a.z)) / len);
          const off = head.map((v) => (v.x - s.a.x) * s.nx + (v.z - s.a.z) * s.nz);
          const ys = head.map((v) => v.y);
          return Math.max(...off) > 0.13 && Math.min(...off) < 3 && Math.max(...along) > 0 && Math.min(...along) < len && Math.max(...ys) > s.bottom && Math.min(...ys) < s.top;
        });
        return b ? [{ at: near(i.x, i.z), what: `lamp-wall-lantern over ${b.text}` }] : [];
      });
  },
  /** A passage through a building with an end off every chunk, where there is no ground to come out on. */
  "passage-off-map": () =>
    PASSAGES.filter((p) => [p.from, p.to].some(({ x, z }) => !MAP_CHUNKS.some(({ bounds: b }) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ))).map((p) => ({
      at: near(p.from.x, p.from.z),
      what: p.building,
    })),
  /**
   * A part of a building in the map data (`building:part`: a tower, a helmet, a nave, G-049) over
   * which the game's walls stop more than a storey under the part's own eaves.
   */
  "building-part-ignored": () => {
    const kept = MAP_CHUNKS.flatMap((c) => c.buildings.filter((b) => !clearedBuilding(b)));
    // The map's tags and place as the import corrects them (a part's height or a shift onto NMPT's, T-349).
    const fixes = new Map(TAG_CORRECTIONS.map((c) => [c.id, c]));
    return [...SOURCE_OSM.ways.values()].flatMap((w) => {
      const fix = fixes.get(`w${w.id}`);
      const d = fix?.shift ?? { x: 0, z: 0 };
      const t = { ...(w.tags ?? {}), ...(fix?.tags ?? {}) };
      const height = Number(t.height ?? NaN) - Number(t["roof:height"] ?? 0);
      const eaves = Number.isFinite(height) ? height : Number(t["building:levels"] ?? NaN) * 3.2;
      if (!t["building:part"] || t["building:part"] === "no" || t.building || !Number.isFinite(eaves)) return [];
      const pts = w.nodes.slice(1).flatMap((id) => {
        const n = SOURCE_OSM.nodes.get(id);
        return n ? [geoToWorld(n.lat, n.lon)] : [];
      });
      const c = { x: pts.reduce((s, p) => s + p.x, 0) / pts.length + d.x, z: pts.reduce((s, p) => s + p.z, 0) / pts.length + d.z };
      const over = kept.filter((b) => inOutline(c.x, c.z, b.outline, b.x, b.z));
      if (pts.length === 0 || over.length === 0) return [];
      const top = Math.max(...over.map((b) => b.y + b.height)) - Math.min(...over.map((b) => b.y + b.plinth));
      return top < eaves - 3.2 ? [{ at: near(c.x, c.z), what: `w${w.id} walls to ${eaves.toFixed(1)} m, the game's to ${top.toFixed(1)} m` }] : [];
    });
  },
  /** A `building:part` of the map on the map's ground with no building of the game round it: dropped (G-061). */
  "building-part-orphan": () => {
    const all = MAP_CHUNKS.flatMap((c) => c.buildings);
    return [...SOURCE_OSM.ways.values()].flatMap((w) => {
      const t = w.tags ?? {};
      if (!t["building:part"] || t["building:part"] === "no" || t.building) return [];
      const pts = w.nodes.slice(1).flatMap((id) => {
        const n = SOURCE_OSM.nodes.get(id);
        return n ? [geoToWorld(n.lat, n.lon)] : [];
      });
      if (pts.length === 0) return [];
      const c = { x: pts.reduce((s, p) => s + p.x, 0) / pts.length, z: pts.reduce((s, p) => s + p.z, 0) / pts.length };
      if (!inMap(c.x, c.z) || all.some((b) => inOutline(c.x, c.z, b.outline, b.x, b.z))) return [];
      return [{ at: near(c.x, c.z), what: `w${w.id} ${t.name ?? t["building:part"]}` }];
    });
  },
  /**
   * A marketplace of the map data (`amenity=marketplace`, G-064) with fewer than one stall per
   * 150 m² of its open ground (sampled every metre, the chunks' rectangles in, its buildings out):
   * a market square left as bare paving.
   */
  /**
   * A market stall in a marketplace whose tents the props plan maps from the orthophoto (G-964,
   * T-341: Targ na Ruskiej) standing under none of them, each tent grown by 0.3 m (`market-tents.ts`).
   */
  "market-stall-off-tent": () => {
    const plan = JSON.parse(readFileSync(join(__dirname, "../../../docs/world/lublin-props.todo.json"), "utf8")) as { items: (TentMarket & { kind: string })[] };
    const markets = plan.items.filter((g) => g.kind === "market" && (g.tents?.length ?? 0) > 0 && g.polygon);
    const stalls = Object.values(WORLD_STREET_PROPS)
      .flat()
      .filter((i) => i.prop === "market-stall");
    return stallsOffTents(markets, stalls);
  },
  /** A tent of the props plan's markets lying over a building by more than 2 m² (G-964, `market-tents.ts`). */
  "market-tent-on-building": () => {
    const plan = JSON.parse(readFileSync(join(__dirname, "../../../docs/world/lublin-props.todo.json"), "utf8")) as { items: (TentMarket & { kind: string })[] };
    return tentsOnBuildings(plan.items.filter((g) => g.kind === "market" && (g.tents?.length ?? 0) > 0), inBuilding);
  },
  /** A market of the props plan with no tents mapped from the orthophoto (tracking, G-964): Giełda na Kresowej and the Bazar left to map. */
  "market-without-tents": () => {
    const plan = JSON.parse(readFileSync(join(__dirname, "../../../docs/world/lublin-props.todo.json"), "utf8")) as { items: (TentMarket & { kind: string })[] };
    return marketsWithoutTents(plan.items.filter((g) => g.kind === "market" && g.polygon));
  },
  "marketplace-empty": () => {
    const stalls = Object.values(WORLD_STREET_PROPS)
      .flat()
      .filter((i) => i.prop === "market-stall");
    return [...SOURCE_OSM.ways.values()].flatMap((w) => {
      if (w.tags?.amenity !== "marketplace") return [];
      const ring = w.nodes.flatMap((id) => {
        const n = SOURCE_OSM.nodes.get(id);
        return n ? [geoToWorld(n.lat, n.lon)] : [];
      });
      if (ring.length < 4) return [];
      const xs = ring.map((p) => p.x);
      const zs = ring.map((p) => p.z);
      let area = 0;
      for (let x = Math.floor(Math.min(...xs)) + 0.5; x < Math.max(...xs); x++)
        for (let z = Math.floor(Math.min(...zs)) + 0.5; z < Math.max(...zs); z++) if (onChunk(x, z) && pointInRing({ x, z }, ring) && !inBuilding(x, z)) area++;
      const n = stalls.filter((i) => pointInRing(i, ring)).length;
      return area >= 150 && n * 150 < area ? [{ at: near(ring[0]!.x, ring[0]!.z), what: `w${w.id} ${w.tags.name ?? ""}: ${n} stalls on ${area} m²` }] : [];
    });
  },
  /**
   * A church with parts from the map lifted onto it (its nave, turrets, chapels, G-049) whose block
   * the renderer still crowns with bell towers of its own, matching nothing in the data (G-057).
   */
  "church-towers-over-parts": () => {
    const sources = MAP_CHUNKS.flatMap((c) => c.buildings.filter((b) => !clearedBuilding(b))).map((b): BuildingSource => {
      const view = buildingView(b) as BuildingSource["view"];
      return { ring: cleanRing(view.outline.map((p) => ({ x: p.x + b.x, z: p.z + b.z }))), view, at: { x: b.x, y: b.y, z: b.z } };
    });
    const lifted = sources.filter((s) => s.view.soffit !== undefined);
    return sources.flatMap((s, i) => {
      if (s.view.use !== "church" || s.view.soffit !== undefined || !lifted.some((p) => pointInRing(centroid(p.ring), s.ring))) return [];
      const sink = new MeshSink();
      planFarBuilding(sink, facadeFrame(mapBuilding(i + 1, s, () => null, lifted), () => null));
      const top = Math.max(...sink.positions.filter((_, k) => k % 3 === 1)) - (s.at.y + s.view.height + (s.view.roof ?? 0));
      return top > 0.5 ? [{ at: near(s.at.x, s.at.z), what: `${s.view.name ?? "church"}: ${top.toFixed(1)} m over its roof` }] : [];
    });
  },
  /**
   * An interior (ADR-0061) of a map building reaching out of its outline by more than 0.3 m
   * anywhere along a room's walls (sampled every 0.5 m), or over its eaves.
   */
  "interior-outside-building": () =>
    INTERIORS.flatMap((i) => {
      if (i.building === null) return [];
      const b = MAP_CHUNKS.flatMap((c) => c.buildings).find((m) => m.id === i.building);
      if (!b) return [{ at: i.id, what: `${i.building} not on the map` }];
      const ring = worldOutline(b);
      return i.rooms.flatMap((r) => {
        const edge: Pt[] = [{ x: r.maxX, z: r.maxZ }];
        for (let x = r.minX; x <= r.maxX; x += 0.5) edge.push({ x, z: r.minZ }, { x, z: r.maxZ });
        for (let z = r.minZ; z <= r.maxZ; z += 0.5) edge.push({ x: r.minX, z }, { x: r.maxX, z });
        const out = edge.filter((p) => !inOutline(p.x, p.z, b.outline, b.x, b.z) && outlineGap([p], ring) > 0.3);
        const eaves = b.y + b.height;
        if (out.length === 0 && r.top <= eaves) return [];
        return [{ at: near(r.minX, r.minZ), what: out.length > 0 ? `${i.id} ${out.length} wall points out of ${b.id}` : `${i.id} up to ${r.top.toFixed(1)}, eaves ${eaves.toFixed(1)}` }];
      });
    }),
  /**
   * An interior (ADR-0061) of a map building not starting at the building's door or passage
   * (G-094): the feet 0.3 m in from the doorway, on its floor, in no room of it, so the player
   * counts as inside only some way past the door. A door's doorway is its opening in the front
   * wall; a passage's is where its axis enters the outline from `from` (sampled every 0.01 m).
   */
  "interior-entrance-gap": () =>
    INTERIORS.flatMap((i) => {
      if (i.building === null) return [];
      const b = MAP_CHUNKS.flatMap((c) => c.buildings).find((m) => m.id === i.building);
      if (!b) return [{ at: i.id, what: `${i.building} not on the map` }];
      const doors = [...ROOM_SITES, CAPSULE_SITE].filter((s) => s.building === i.building).flatMap((s) =>
        [CLINIC_DOOR, KOI_DOOR, CAPSULE_DOOR].filter((d) => d.at.x > s.rect.minX && d.at.x < s.rect.maxX && Math.abs(d.at.z - s.front) < 1.5).map((d) => ({ x: d.at.x, y: d.at.y, z: d.at.z - s.faces * 0.3 })),
      );
      const passages = PASSAGES.filter((p) => p.building === i.building).flatMap((p) => {
        const len = Math.hypot(p.to.x - p.from.x, p.to.z - p.from.z);
        const dx = (p.to.x - p.from.x) / len;
        const dz = (p.to.z - p.from.z) / len;
        let s = 0;
        while (s < len && !inOutline(p.from.x + dx * s, p.from.z + dz * s, b.outline, b.x, b.z)) s += 0.01;
        if (s === 0 || s >= len) return [];
        const x = p.from.x + dx * (s + 0.3);
        const z = p.from.z + dz * (s + 0.3);
        return [{ x, y: p.floor ?? groundY(x, z), z }];
      });
      return [...doors, ...passages].flatMap((e) =>
        interiorAt({ x: e.x, y: e.y + 0.1, z: e.z })?.id === i.id ? [] : [{ at: near(e.x, e.z), what: `${i.id}: 0.3 m behind the facade of ${i.building} at ${e.x.toFixed(1)}, ${e.z.toFixed(1)} not inside` }],
      );
    }),
  /**
   * A building whose map data gives its roof a shape (`roof:shape`: a gable, a mansard, a dome, an
   * onion helmet, ADR-0064) that the renderer draws as another, a hipped roof most of all (G-056).
   */
  "roof-shape-ignored": () =>
    MAP_CHUNKS.flatMap((c) => c.buildings.filter((b) => !clearedBuilding(b) && b.roofShape !== undefined)).flatMap((b, i) => {
      const view = buildingView(b) as BuildingSource["view"];
      const source: BuildingSource = { ring: cleanRing(view.outline.map((p) => ({ x: p.x + b.x, z: p.z + b.z }))), view, at: { x: b.x, y: b.y, z: b.z } };
      const drawn = facadeFrame(mapBuilding(i + 1, source, () => null), () => null).style.roof;
      const want = (b.roof ?? 0) <= 0.3 ? "flat" : ROOF_KIND[b.roofShape!];
      return drawn === want ? [] : [{ at: near(b.x, b.z), what: `${b.id} ${b.name ?? ""} roof:shape=${b.roofShape} drawn as ${drawn}` }];
    }),
  /**
   * A building or part of a landmark recipe (ADR-0062) the map city does not draw from it: missing
   * from the map, or not matched by its position, so it gets the tenements' facade instead.
   */
  "landmark-recipe-unmatched": () => {
    const byId = new Map(MAP_CHUNKS.flatMap((c) => c.buildings.map((b) => [b.id, b] as const)));
    return LANDMARK_RECIPES.flatMap((r) =>
      r.parts.flatMap((p) => {
        const b = byId.get(p.osm);
        const view = b ? buildingView(b) : null;
        if (b && view?.kind === "building" && landmarkAt(b.x, b.z, view.outline.length)?.part.osm === p.osm) return [];
        return [{ at: b ? near(b.x, b.z) : "-", what: `${r.key} ${p.osm} ${b ? "drawn as a tenement" : "not in the map"}` }];
      }),
    );
  },
  /**
   * A public building drawn as a house (G-097, G-120): its own tags say an office of government, a
   * town hall, a court, a library, a theatre, a post office or an arts centre (A), or a point of a
   * town hall, a court, a theatre, a library or an arts centre lies in its plain outline at the
   * same street address or with none on either (B, as G-051); its use is neither civic, historic
   * nor church.
   */
  "civic-as-residential": () => {
    const points = [...SOURCE_OSM.nodes.values()].filter((n) => CIVIC_POINT.has(n.tags?.amenity ?? "")).map((n) => ({ at: geoToWorld(n.lat, n.lon), tags: n.tags! }));
    return MAP_CHUNKS.flatMap((c) => c.buildings.filter((b) => !clearedBuilding(b) && b.soffit === undefined && !PUBLIC_USE.has(b.use))).flatMap((b) => {
      const t = osmTags(b.id);
      if (t.office === "government" || t.government !== undefined || CIVIC_OWN.has(t.amenity ?? "")) return [{ at: near(b.x, b.z), what: `A ${b.id} ${t.name ?? ""} ${b.use}` }];
      if (!PLAIN_BUILDING.has(t.building ?? "")) return [];
      const own = addressOf(t);
      const p = points.find((q) => inOutline(q.at.x, q.at.z, b.outline, b.x, b.z) && (own === undefined || addressOf(q.tags) === undefined || addressOf(q.tags) === own));
      return p ? [{ at: near(b.x, b.z), what: `B ${b.id} amenity=${p.tags.amenity} ${p.tags.name ?? ""} ${b.use}` }] : [];
    });
  },
  /**
   * A building or a lifted part with fractional `building:levels` and no height whose walls over
   * its plinth (a part's from the building's base, as the map counts its storeys) top the storeys'
   * `levels × 3.2 m` (a shop floor 0.8 m more) by more than 0.5 m: the half storey rounded up to a
   * whole one (G-116). A height measured in GUGiK LoD1 or LoD2 (`source: "lod1"`, `"lod2"`) or set by a
   * correction from them (`source: "height"`, `corrections-landmarks.ts`) is not counted in storeys.
   */
  "fractional-levels-rounded": () =>
    MAP_CHUNKS.flatMap((c) => c.buildings.filter((b) => !clearedBuilding(b))).flatMap((b) => {
      const t = osmTags(b.id);
      const levels = Number((t["building:levels"] ?? "").replace(",", "."));
      if (b.source === "lod1" || b.source === "lod2" || b.source === "height" || t.height !== undefined || t["building:height"] !== undefined || !Number.isFinite(levels) || Number.isInteger(levels)) return [];
      const walls = b.height - b.plinth;
      const shop = b.use === "commercial" || b.shopfront === true ? 0.8 : 0;
      return walls > levels * 3.2 + shop + 0.5 ? [{ at: near(b.x, b.z), what: `${b.id} building:levels=${t["building:levels"]}: walls ${walls.toFixed(1)} m` }] : [];
    }),
  /**
   * A metre of a sidewalk mapped on its own (`footway=sidewalk`, off bridges and tunnels, 3 m and
   * more inside the chunks, off zebras) gone under the asphalt of the street it runs along (G-082):
   * the nearest carriageway within 15 m runs parallel to it (|cos| > 0.9), its axis is closer than
   * half the street's width from the map's tags, and the game's ground there is road with no
   * sidewalk or footway on it. One finding per piece between the world's 1 m grid lines (`world-samples.ts`, G-756).
   */
  "sidewalk-under-carriageway": () => {
    const lines = extractFeatures(SOURCE_OSM).lines;
    const roads = lines.filter((l) => CARRIAGEWAYS.has(l.tags.highway ?? "") && l.tags.area !== "yes" && l.tags.tunnel === undefined && Number(l.tags.layer ?? 0) >= 0);
    const segs = roads.flatMap((l) => l.line.slice(1).map((b, i) => ({ l, a: l.line[i]!, b })));
    const deep = (x: number, z: number) => MAP_CHUNKS.some(({ bounds: b }) => x > b.minX + 3 && x < b.maxX - 3 && z > b.minZ + 3 && z < b.maxZ - 3);
    const nearest = (x: number, z: number) => {
      let best: { d: number; road: (typeof roads)[number]; tx: number; tz: number } | null = null;
      for (const { l, a, b } of segs) {
        if (Math.min(a.x, b.x) > x + 15 || Math.max(a.x, b.x) < x - 15 || Math.min(a.z, b.z) > z + 15 || Math.max(a.z, b.z) < z - 15) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const len = Math.hypot(dx, dz);
        if (len < 1e-3) continue;
        // Not `segmentDistance` of core: the parameter divides by `len * len` of the rounded length, another rounding than `dx * dx + dz * dz`.
        const k = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (len * len)));
        const d = Math.hypot(a.x + dx * k - x, a.z + dz * k - z);
        if (d <= 15 && (!best || d < best.d)) best = { d, road: l, tx: dx / len, tz: dz / len };
      }
      return best;
    };
    return lines.flatMap((l) => {
      const t = l.tags;
      if (t.footway !== "sidewalk" || t.tunnel !== undefined || Number(t.layer ?? 0) < 0 || (t.bridge !== undefined && t.bridge !== "no")) return [];
      return l.line.slice(1).flatMap((b, i) => {
        const a = l.line[i]!;
        const len = Math.hypot(b.x - a.x, b.z - a.z);
        const out: Finding[] = [];
        for (const { x, z } of segmentPieces(a, b, 1)) {
          if (!deep(x, z)) continue;
          const surfaces = surfacesAt(x, z);
          if (surfaces.includes("crossing") || !surfaces.includes("road") || surfaces.includes("sidewalk") || surfaces.includes("footway")) continue;
          const n = nearest(x, z);
          if (!n || Math.abs(((b.x - a.x) * n.tx + (b.z - a.z) * n.tz) / len) < 0.9 || n.d >= roadWidth(n.road.tags) / 2) continue;
          out.push({ at: near(x, z), what: `${l.id} under ${n.road.id} ${n.road.tags.name ?? ""}` });
        }
        return out;
      });
    });
  },
  /**
   * A metre of a footway mapped on its own (`highway=footway`, not a crossing, off bridges and
   * tunnels, 3 m and more inside the chunks) that the asphalt of the street it runs along covers
   * (G-655): the nearest carriageway within 15 m runs parallel to it (|cos| > 0.9), its axis is
   * closer than half the street's width from the map's tags, and the game's ground there is the
   * asphalt alone: the ground a partition (ADR-0078 step 3), the asphalt cut the footway's band
   * away (before it, road and the footway's paving at once). One finding per piece between the world's 1 m grid lines (`world-samples.ts`, G-756).
   */
  "footway-on-carriageway": () => footwaysOnCarriageway(),
  /**
   * A zigzag or step of 0.1 m and more within 3 m of arc in the kerb the game draws (the edges of
   * the sidewalk pieces facing a carriageway), off the places where the map's street axis zigzags
   * itself (`kerb-jag.ts`, the user's question of 15.11). One finding a vertex, in 10 m squares.
   */
  "kerb-jag": () => kerbJag(MAP_CHUNKS, ROAD_CHAINS.map((c) => c.points)),
  /** A carriageway zebra more than 5 degrees off the perpendicular to its street (`crossing-shape.ts`). */
  "crossing-shape-skew": () => crossingSkew(MAP_CHUNKS, ROAD_CHAINS.map((c) => c.points), CROSSING_WAYS()),
  /** A zebra whose stripes (0.3 m2 and more) lie outside its piece (`crossing-shape.ts`). */
  "crossing-shape-overhang": () => crossingOverhang(MAP_CHUNKS),
  /** A zebra whose cyan edge lines (3 m and more) lie off the carriageway, cobbles and squares (`crossing-shape.ts`). */
  "crossing-shape-glow": () => crossingGlow(MAP_CHUNKS),
  /** A zebra whose end is more than 0.15 m off the kerb along its axis (`crossing-shape.ts`). */
  "crossing-shape-kerb": () => crossingKerb(MAP_CHUNKS),
  /** A zebra more than 30 degrees off the map's foot path through its middle, not a sidewalk (`crossing-shape.ts`, G-836 round 2). */
  "crossing-off-path": () => crossingOffPath(MAP_CHUNKS, FOOT_PATHS()),
  /** A zebra the game's asphalt runs on past by more than a metre along its axis (`crossing-shape.ts`, G-836 round 2). */
  "crossing-short-of-asphalt": () => crossingShortOfAsphalt(MAP_CHUNKS),
  /** A metre of a fitted street's edge (T-046, G-655) with a metre and more of bare ground before the lawn or pavement past it (`kerb-strip-bare.ts`). */
  "kerb-strip-bare": () => KERB_STRIP_BARE(),
  /**
   * A centre or lane line stepping 0.3 m and more sideways where it goes on along one street (G-675,
   * `marking-step.ts`): one street by the nearest map carriageway's name (its way when unnamed) within its half width and a metre.
   */
  "marking-step": () => {
    const nearest = nearestAxis(streetRoads(withoutReplaced(extractFeatures(SOURCE_OSM)).lines.map((l) => correctedLine(l))));
    const street = (p: Pt) => {
      const n = nearest(p.x, p.z);
      return n && n.d <= roadWidth(n.road.tags) / 2 + 1 ? (n.road.tags.name ?? n.road.id) : null;
    };
    return markingSteps(LUBLIN_CHUNKS.flatMap((c) => c.markings), street);
  },
  /**
   * A street narrowed to its mapped sidewalks (G-082) although they run along less than half of it
   * on either side (G-112): the width came from where a sidewalk turns in to a junction's crossing.
   * A width measured on the orthophoto (ADR-0080 PR 10) is no fit to the sidewalks, nor BDOT10k's
   * in the districts on the street graph (ADR-0104 pkt 4, `bdot-ways.ts`).
   */
  "kerb-fit-sparse": () => FITTED().flatMap((r) => (r.cover * 2 < 1 && !orthoSides(r.id) && !BDOT_WAYS().has(r.id) ? [{ at: r.at, what: `${r.id} ${r.name}: ${r.width.toFixed(1)} m, sidewalks along ${(r.cover * 100).toFixed(0)} %` }] : [])),
  /** A two-way street (no `oneway`) narrowed to its mapped sidewalks below two 2.25 m lanes (G-113). */
  "two-way-fit-narrow": () => FITTED().flatMap((r) => (!r.oneway && r.width < 4.4 ? [{ at: r.at, what: `${r.id} ${r.name}: ${r.width.toFixed(1)} m` }] : [])),
  /** A venue's board (ADR-0064 stage 4) reaching into the building next door, which stands out in front of its wall (G-159). */
  "venue-board-in-neighbour": () => signsIn([MAP_SIGN_KIND.venue]),
  /** A banner or a superstructure's ad (ADR-0051) sticking into the building next door (G-157). */
  "banner-in-neighbour": () => signsIn([MAP_SIGN_KIND.ad]),
  /** A holo-ad or a blade sign (ADR-0044) sticking into the building next door (G-157). */
  "holo-or-blade-in-neighbour": () => signsIn([MAP_SIGN_KIND.holo, MAP_SIGN_KIND.blade]),
  /** A neon tube under the cornice (ADR-0044) running on into the building next door (G-170). */
  "tube-in-neighbour": () => signsIn([MAP_SIGN_KIND.tube]),
  /** A game neon's or the map's flat sign's plate cut by a string course or cornice sticking out of a wall past the outline (`sign-cornice.ts`, G-191). */
  "sign-in-cornice": () => signsInCornice(),
  /** The map's wall furniture (lanterns, cameras, plates, baskets) cut by a trim band past the outline (`facade-solids.ts`, G-1672). */
  "prop-in-cornice": () => propsInCornice(),
  /** A flat sign or the wall furniture in a door's or a game doorway's surround (`facade-solids.ts`, G-1672). */
  "prop-in-door-frame": () => propsInDoorFrames(),
  /** A flat sign or the wall furniture in a portico's balcony (`facade-solids.ts`, G-1672). */
  "prop-in-balcony": () => propsInBalconies(),
  /** A span's cable or lantern over the street (ADR-0051) under 2.5 m over the paving drawn under it, or in it (G-268). */
  "cable-low": () => lowCables().low.map((l) => ({ at: near(l.x, l.z), what: `${l.building}: ${l.clearance.toFixed(2)} m over the paving` })),
  /** The metro line on the map (ADR-0071) under a protected area or a historic building or church, sampled every 5 m (G-314, G-315). */
  "metro-line-protected": () => metroLineProtected().map((f) => ({ at: near(f.x, f.z), what: `${f.line}: under ${f.what}` })),
  /** A metro pavilion (ADR-0071 stage 2) standing in a building of the map. */
  "metro-entrance-in-building": () => metroInBuilding(),
  /** A metro pavilion under 15 m from a monument, church or public building, 10 m from a memorial, artwork or fountain, its dig 3 m from an archaeological site. */
  "metro-entrance-near-heritage": () => metroNearHeritage(SOURCE_OSM, (id) => { const t = osmTags(id); return t.historic !== undefined || t.heritage !== undefined || t.amenity === "place_of_worship"; }),
  /** A metro pavilion's opening without 3 m free in front, furniture in it, a walkers' lane through it or a car's lane closer than a pavement. */
  "metro-entrance-blocked": () => metroBlocked(Object.values(WORLD_STREET_PROPS).flat(), CROWD_LANES, cars),
  /** A metro pavilion's shaft dug beyond its outline or without a wall on a side other than the opening. */
  "metro-shaft-open": () => metroShaftOpen(),
  /** A point of a 0.5 m grid in the 3 m in front of a metro pavilion's opening on no ground surface of the map: the exit onto bare terrain (G-332). */
  "metro-exit-bare": () => metroExitBare(),
  /** A ray of sight between the street out of a metro pavilion's opening and its hall stopped by the terrain in the air of the shaft (G-377). */
  "metro-shaft-ray": () => metroShaftRay(),
  /**
   * A building of OSM centred off the map with over 2 m² of it on a chunk, not in the game and not
   * left off on purpose (`edge-buildings.ts`, G-556): the map's edge dropped it whole.
   */
  "edge-building-dropped": () => edgeBuildingsDropped(osmBuildings(SOURCE_OSM), LUBLIN_CHUNKS.map((c) => c.bounds), new Set(LUBLIN_CHUNKS.flatMap((c) => c.buildings.map((b) => b.id)))),
  /** An outline OSM tags `building=construction` that LoD1 2024 covers for half its area or more, with no solid in the game: a finished building the map has not caught up with (`construction-built.ts`, G-872). */
  "osm-construction-built": () => {
    const areas = extractFeatures(SOURCE_OSM).areas;
    return constructionBuilt(areas, lod1UnderSites(areas), new Set(LUBLIN_CHUNKS.flatMap((c) => c.buildings.map((b) => b.id))));
  },
  /** A building site's land the import keeps (`loadStructures`) round a building of the game OSM still tags `building=construction`: the plot of a finished building (`construction-built.ts`, G-872). */
  "construction-landuse-built": () => {
    const buildings = LUBLIN_CHUNKS.flatMap((c) => c.buildings);
    return siteLandBuilt(IMPORT_STRUCTURES(), buildings, new Set(buildings.filter((b) => osmTags(b.id).building === "construction").map((b) => b.id)));
  },
  /** A point of a 0.5 m grid on bare terrain in a shops' or market's area, by a shop's or public building's walls or at a stop (`landuse-bare.ts`, decision 5.11). */
  "landuse-bare": () => LANDUSE_BARE(),
  /** A `landuse-bare` sample the orthophoto's cover shows green or light paving: what the import lays a lawn or paving on (ADR-0077 step 1.1, `bare-on-cover.ts`). */
  "bare-on-cover": () => bareOnCover(LANDUSE_BARE(), MAP_REGIONS.map((r) => readCover(r.slug)).filter((c) => c !== undefined)),
  /** A 0.5 m sample of bare terrain on the cover's green in a gap up to 3 m across between two lawns of the map: a lawn the bare ground rule cut (curator's review of G-1724, G-1743, `fill-removed-on-green.ts`). */
  "fill-removed-on-green": () => fillRemovedOnGreen(MAP_CHUNKS, MAP_REGIONS.map((r) => readCover(r.slug)).filter((c) => c !== undefined)),
  /** A 0.5 m sample of the orthophoto's green under the paving the bare ground rule laid: a lawn taken for a square (ADR-0077 step 1.2, T-285, `fill-on-green.ts`). */
  "fill-on-green": () => fillOnGreen(generatedCity().stats, MAP_REGIONS.map((r) => readCover(r.slug)).filter((c) => c !== undefined)),
  /** A 0.5 m sample of the orthophoto's green under a carriageway or pavement past the map's bands by a node where a one-way street's lanes split or join: a lane laid onto a lawn (G-825, `lane-place-on-green.ts`). */
  "lane-place-on-green": () =>
    lanePlaceOnGreen(withoutReplaced(extractFeatures(SOURCE_OSM)).lines.map((l) => correctedLine(l)), MAP_CHUNKS, MAP_REGIONS.map((r) => readCover(r.slug)).filter((c) => c !== undefined)),
  /** A 0.5 m sample of the orthophoto's paving or asphalt under grass no lawn of the map holds nor the bare ground rule laid, 0.6-3.3 m from a carriageway: a strip to a lawn laid as the lawn's over the kerb's pavement (G-825, `lawn-strip-on-paving.ts`). */
  /**
   * The sidewalks' uniformity (the user's decision of 26.11, `sidewalk-kinds.ts`): along a street with
   * a carriageway, stretch by stretch from junction to junction, the strip by the kerb paved as its
   * district's rule has it (`sidewalk-rules.ts`), no gap of bare ground in the walk, no step between its
   * pieces, no jump of its width with room beside it.
   */
  "sidewalk-surface-patch": () => sidewalkPatches(SIDEWALKS()),
  "sidewalk-gap": () => sidewalkGaps(SIDEWALKS()),
  "sidewalk-step": () => sidewalkSteps(SIDEWALKS()),
  "sidewalk-width-jump": () => sidewalkWidthJumps(SIDEWALKS()),
  "lawn-strip-on-paving": () =>
    lawnStripOnPaving(
      MAP_CHUNKS,
      mapLawns(SOURCE_OSM),
      generatedCity().stats.flatMap((c) => c.fills.filter((f) => f.surface === "grass").map((f) => Array.from({ length: f.outline.length >> 1 }, (_, k) => ({ x: f.outline[2 * k]!, z: f.outline[2 * k + 1]! })))),
      MAP_REGIONS.map((r) => readCover(r.slug)).filter((c) => c !== undefined),
    ),
  /** A run under 5 m of grass or square 0.3 m past a carriageway's edge with the other of the two on both sides: a strip by the kerb whose surface flips every few metres (G-825 r4, `kerb-fill-flicker.ts`). */
  "kerb-fill-flicker": () => kerbFillFlicker(MAP_CHUNKS),
  /** A 0.5 m sample under a lawn the bare ground rule laid that the leaf-off flight shows as paving under crowns: a pavement under trees taken for a tree's bed (G-764, `fill-on-green.ts`). */
  "lawn-on-leafoff-paving": () => lawnOnLeafOffPaving(generatedCity().stats, MAP_REGIONS.map((r) => readCover(r.slug)).filter((c) => c !== undefined)),
  /** A piece the bare ground rule laid whose triangles cover other than its area by over 0.01 m²: a ring touching itself (G-764, `fill-area.ts`). */
  "fill-area-mismatch": () => fillAreaMismatch(generatedCity().stats),
  /** A hole under 0.5 m² between the pieces the bare ground rule laid that nothing else covers: dark terrain between two fills (G-769, `fill-gap.ts`). */
  "fill-gap": () => {
    const city = generatedCity();
    return fillGap(city.stats, city.chunks);
  },
  /** A 0.5 m sample of a piece laid in a pedestrian street's frontage inside a building site of the map (`fill-construction.ts`, G-866). */
  "fill-on-construction": () => fillOnConstruction(IMPORT_STRUCTURES(), LUBLIN_CHUNKS),
  /** A point of a 0.25 m grid on bare terrain in a gap of up to 3 m between a carriageway and its pavement, outside `landuse-bare`'s cells (`kerb-gap-bare.ts`, G-522). */
  "kerb-gap-bare": () => KERB_GAP_BARE(),
  /** A point of a 0.25 m grid in a pavement no paving of the map explains, a metre wide and more, by a carriageway the map gives no width: its asphalt laid as a pavement (`kerb-fill.ts`, G-570). */
  "kerb-fill-wide-estimated": () => kerbFillWideEstimated(FILL_WORLD()),
  /** A bus stop of the map within 2 m of a pavement no paving of the map explains: its bay laid as a pavement (`kerb-fill.ts`, G-570). */
  "bus-stop-on-fill": () => busStopOnFill(FILL_WORLD()),
  /**
   * A tree drawn lower than 0.6 of its measured height (OSM `height` or NMPT less NMT, `tree-heights.ts`, G-422). The
   * baseline's are by walls: their crowns grow only as far as clear of the facades.
   */
  "tree-height-vs-nmpt": () => treesBelowMeasured(cityMeasuredTrees(), Object.values(WORLD_STREET_PROPS).flat()),
  /** A tree drawn at the random size of its seed: no OSM `height` and no surface model over it (`tree-heights.ts`, audit of ADR-0077 gap 4). */
  /** A tree sized by the eaves of a building past its OSM outline, not by its crown: its height over the reading 2 m off the outlines by more than 3 m (`tree-heights.ts`). */
  "tree-roof-capture": () => treesRoofCaptured(),
  "tree-unmeasured": () => treesUnmeasured(cityMeasuredPieces(Object.values(WORLD_STREET_PROPS).flat()), Object.values(WORLD_STREET_PROPS).flat()),
  /** A 10 m square with 40 m² of crown or more on the orthophoto cover, 80% of it further than 6 m from every tree of the game: crowns OSM has no tree node under (G-797, `canopy-trees.ts`). */
  "canopy-without-tree": () => canopyWithoutTree(MAP_REGIONS.map((r) => readCover(r.slug)).filter((c) => c !== undefined), Object.values(WORLD_STREET_PROPS).flat(), CLEARED_BUILDINGS),
  /** A tree whose trunk lies in an OSM building or building part (ruins aside), a building site, a market or a canopy: a roof or a shell taken for a crown (G-815, `tree-structures.ts`). */
  "tree-in-structure": () => treesInStructure(IMPORT_STRUCTURES(), Object.values(WORLD_STREET_PROPS).flat()),
  /** A tree whose trunk lies 2 m or nearer to a bridge's deck: the deck's height read as a crown (G-815, `tree-structures.ts`). */
  "tree-by-deck": () => treesByDeck(deckRings(MAP_CHUNKS), Object.values(WORLD_STREET_PROPS).flat()),
  /** A tree under or beside a bridge's deck whose drawn crown reaches up into it: the lime through Zamkowa's viaduct (G-070, `tree-deck-crown.ts`). */
  "tree-crown-through-deck": () => treesThroughDeck([...BRIDGE_DECKS.values()].flat(), Object.values(WORLD_STREET_PROPS).flat()),
  /** A piece of furniture standing more than 5 cm under the paving drawn at its point: a bench's legs in a raised sidewalk (G-258, `prop-sunk.ts`). */
  "prop-sunk": () => propsSunk(Object.values(WORLD_STREET_PROPS).flat(), groundY),
  /** A bike parked at a rack, as the renderer places its model, with a tyre more than 5 cm over the ground: level on a slope by the Fara (G-1019, `bike-wheels.ts`). */
  "bike-wheel-floating": () => bikeWheelsFloating(Object.values(WORLD_STREET_PROPS).flat(), scanProps(), groundY),
  /** A street lamp whose lantern hangs inside a tree's drawn crown: the light in the leaves (G-267, `lamp-crown.ts`). */
  "lamp-in-crown": () => lampsInCrown(Object.values(WORLD_STREET_PROPS).flat()),
  /** A street lamp on a low wall's line, as the game draws both, that breaks the wall or stands in it, not on its crown (G-1122, `lamp-walls.ts`). */
  "lamp-in-low-wall": () => {
    const pieces = drawnStreetPieces(WORLD_SCENERY);
    return lampsInLowWalls(pieces, mapWalls(MAP_CHUNKS), pieces);
  },
  /**
   * A street lamp on a low wall's crown whose drawn base hangs over the wall's faces or stacks its own pedestal on a plinth, not a
   * balustrade's pier (G-1122, the curator's review of #1408, `lamp-piers.ts`): the renderer's model of each lamp as drawn.
   */
  "lamp-plinth-overhang": () => {
    const pieces = drawnStreetPieces(WORLD_SCENERY);
    return lampBaseFaults(pieces, pieces, (l) => propModel(l.prop, shapeOf(l.prop, l.variant)).sink);
  },
  /** A street lamp just out of the reach of the rule that stands it on a low wall's crown, within 1 m of its axis: by the wall (G-1122, `lamp-walls.ts`). */
  "lamp-near-low-wall": () => lampsBesideLowWalls(drawnStreetPieces(WORLD_SCENERY), mapWalls(MAP_CHUNKS)),
  /** A street lamp on the crown of a monument's wall: the city walls, the parish church's foundations (G-1122, `lamp-walls.ts`). */
  "lamp-on-monument-wall": () => {
    const pieces = drawnStreetPieces(WORLD_SCENERY);
    return lampsOnMonuments(pieces, mapWalls(MAP_CHUNKS), pieces, new Set(FARA_RUIN_IDS));
  },
  /** A tree OSM names a genus of the renderer's models (`genus`, `species`: Quercus, Populus...) drawn as another one: the oaks and the "Baobab" of Plac Litewski as limes and maples (G-423, `tree-species.ts`). */
  "tree-species-ignored": () => treesOfOtherSpecies(cityNamedTrees(), Object.values(WORLD_STREET_PROPS).flat()),
  // The building sites' pieces of ADR-0087 against the ground the game draws (`site-pieces.ts`): on a carriageway or pavement, through a wall, a gate with no way in.
  // A crane before a listed building's front (G-894), a piece before a venue's board (G-893).
  ...siteChecks(
    () => Object.values(WORLD_STREET_PROPS).flat(),
    () => siteGroundOf(new Site(MAP_CHUNKS), MAP_CHUNKS),
    () => LUBLIN_CONSTRUCTION_SITES,
    () => siteBuildingsOf(MAP_CHUNKS, osmTags),
    () => cityVenueBoards(WORLD_SCENERY),
  ),
  // The market's furniture of ADR-0058 stage 3 against the map data (`market-pieces.ts`).
  ...marketChecks(SOURCE_OSM, Object.values(WORLD_STREET_PROPS).flat(), CROWD_LANES),
  // The decals of ADR-0058 stage 6 against the drawn walls, signs, hosts and carriageways (`decal-pieces.ts`).
  ...decalChecks(Object.values(WORLD_STREET_PROPS).flat(), lublinDecalWorld()),
  // The doors on the facades of ADR-0058 stage 9 against the drawn walls, panes, boards and passages (`door-pieces.ts`).
  ...doorChecks(WORLD_SCENERY, Object.values(WORLD_STREET_PROPS).flat(), cityVenueBoards(WORLD_SCENERY)),
  /** A staircase's door on a wall facing only a way under ground, a yard's wall (G-197, `door-streets.ts`). */
  "door-faces-underground": () =>
    doorsFacingUnderground(WORLD_SCENERY, Object.values(WORLD_STREET_PROPS).flat(), cityVenueBoards(WORLD_SCENERY), extractFeatures(SOURCE_OSM).lines, loadEntrances().map((e) => e.p)),
  /** An entrance of the map by a drawn wall a door may take, with no door within 2 m: its slots turned down (G-781, `entrance-no-door.ts`). */
  "entrance-no-door": () => entrancesWithoutDoor(loadEntrances(), lublinDoorWalls(), Object.values(WORLD_STREET_PROPS).flat(), ENTRANCE_REACH),
  /** A node of the current OSM extract's furniture (trees, benches, bollards...) with no piece of its kind within 3 m: the plan of 29.10 lacked it (G-099, `osm-furniture.ts`). */
  "osm-furniture-missing": () => osmFurnitureMissing(loadFurniture(), Object.values(WORLD_STREET_PROPS).flat()),
  /** A row of bollards OSM maps as a way, with fewer posts along it than one every 2.5 m (G-818, `osm-furniture.ts`). */
  "osm-bollard-line-missing": () => osmBollardLineMissing(loadBollardLines(), Object.values(WORLD_STREET_PROPS).flat()),
  // The vehicles of ADR-0058 stage 4 as drawn against their bodies in the simulation (`vehicle-pieces.ts`).
  ...vehicleChecks(PARKED_CARS),
  // The drones of ADR-0058 stage 7 flown round the lanes the renderer plans from the scenery, and the
  // low patrols of stage 7b through theirs (`drone-pieces.ts`, `patrol-pieces.ts`).
  ...droneChecks(WORLD_SCENERY, streetAxes(LUBLIN_CHUNKS), groundY, planDroneLanes, PATROL_LANES),
  ...patrolChecks(PATROL_LANES, (zones) => airMesh(WORLD_SCENERY, zones, scanProps(), worldSceneryId), surfaceY),
  /** `patrolChecks`' pool against the paving, computed in a process of its own (`scan-cache.ts`): 5 s under coverage. */
  "drone-low-pool": () => madeFindings("drone-low-pool"),
  /** A low patrol's searchlight pool, laid where the views lay it (`cityPatrolWorld`), sinking into the drawn paving: a dark middle (G-293). */
  "drone-low-pool-sunk": () => poolSunk(PATROL_LANES(), cityPatrolWorld().surfaceAt, DRAWN_PAVING()),
  /** Two overlapping pieces of the drawn paving at different heights over the ground where they meet: a step, patches and the depth flickering (G-301, `paving-overlap.ts`). */
  "paving-overlap-step": () => pavingOverlapSteps(PAVING_LAID().drawn, PAVING_LAID().laid),
  /** An outline of the ground in the tables, off the bridges, two of whose edges cross, adjacent ones aside (G-659; ADR-0078 stage 2 takes it to 0, `ground-strips.ts`). */
  "ground-ring-self-cross": () => groundRingSelfCross(MAP_CHUNKS),
  /** A m² of the tables' ground under two pieces or more, on a 0.25 m raster: the strips laid over each other in draw order (ADR-0078 stage 3 takes it to about 0, `ground-strips.ts`). */
  "ground-strip-overlap": () => groundStripOverlap(STRIP_RASTERS()),
  /** A m² of bare gaps up to 1.25 m wide between the tables' ground pieces off the buildings (G-864), on a 0.25 m raster (ADR-0078 stage 5 brings it down, `ground-strips.ts`). */
  "ground-strip-gap": () => GROUND_STRIP_GAP(),
  /**
   * A 10 m square with 2 m² and more of bare terrain within 8 m of a pedestrian street's axis (inside
   * the Old Town's walls 6 m of a residential one's) that no other kind of bare ground has: the strips
   * between the setts and the tenements (`frontage-bare.ts`, G-855). After the four kinds whose squares
   * it leaves to them, so that each pays for its own findings (G-1689: it paid for the ground's gaps).
   */
  "frontage-bare": () =>
    frontageBare(
      cityFrontageWorld(
        withoutReplaced(extractFeatures(SOURCE_OSM)).lines.map((l) => correctedLine(l)),
        LANDUSE_WORLD(),
        squaresOf([...LANDUSE_BARE(), ...KERB_GAP_BARE(), ...KERB_STRIP_BARE(), ...GROUND_STRIP_GAP()]),
        IMPORT_STRUCTURES()
          .filter((s) => s.kind === "construction")
          .map((s) => s.ring),
      ),
    ),
  /** A piece of the tables' ground lifted over the steps, on a flight's outline by over 0.01 m²: it breaks through the lowest tread (G-777, `ground-over-steps.ts`). */
  "ground-over-steps": () => groundOverSteps(MAP_CHUNKS),
  /** Two pieces of the drawn paving overlapping in one plane: the depth flickers between them with every move of the camera (G-320, `paving-coplanar.ts`). */
  "paving-coplanar": () => pavingCoplanar(mapGround(WORLD_SCENERY)),
  /** A point of a 0.5 m grid (0.25 m²) of the map data's water the import lays as grass: the Bystrzyca by Nabrzeże (T-295, `water-under-grass.ts`). */
  "water-under-grass": () => waterUnderGrass(cityWaterWorld(SOURCE_OSM)),
  /** A metre of a stream's line on the surface the import lays as grass, its band cut out under a lawn or a marsh: the Czechówka (G-1506, `water-under-grass.ts`). */
  "stream-hidden": () => streamHidden(cityStreamWorld(SOURCE_OSM)),
  /** A drawn lawn with over 20 m² of it under a square's or a cobbled area's paving, which lies over it: Plac Litewski's lawns (G-421, `grass-under-paving.ts`). */
  "grass-under-paving": () => grassUnderPavingFindings(WORLD_SCENERY),
  /** A lawn or a bed the curator added to the map with under half of it green on the orthophoto cover (G-627, `added-grass.ts`). */
  "added-grass-off-green": () => addedGrassOffGreen(ADDED_AREAS, MAP_REGIONS.map((r) => readCover(r.slug)).filter((c) => c !== undefined)),
  /** An area of paving or asphalt the curator added to the map with half of it or more green on the orthophoto cover (G-670, `added-grass.ts`). */
  "added-paving-on-green": () => addedPavingOnGreen(ADDED_AREAS, MAP_REGIONS.map((r) => readCover(r.slug)).filter((c) => c !== undefined)),
  /** A building the curator added to the map whose ring, also off the map, takes in an OSM way open to the sky: a solid across a street or a flight (G-677, `added-solid-over-way.ts`). */
  "added-solid-over-way": () => addedSolidOverWay(ADDED_AREAS, extractFeatures(SOURCE_OSM).lines),
  /** A car with physics the content stands for good whose footprint reaches onto a lane of an OSM road for cars, a nameless one too, off the map's car parks (G-1143, k1440, `static-car-on-lane.ts`). */
  "static-car-on-lane": () => staticCarsOnLane(CONTENT_CARS, cityLaneWorld(SOURCE_OSM)),
  /** A paving the renderer lays whose brightness against the lawns is off the orthophoto's committed medians by over 0.25, the fountains' floor aside (G-734, `paving-albedo.ts`). */
  "paving-albedo-drift": () => {
    const medians = readMedians();
    return pavingAlbedoDrift(planToGrass(albedoSurfaces(orthoPavingKeys(), medians)), medians);
  },
  /** A flight of steps laid off the brightness of the castle's stairs against the lawns on the orthophoto by over 0.25, near or from far (G-850, `paving-albedo.ts`). */
  "steps-albedo-drift": () => stepsAlbedoDrift(),
  /** A point of a 0.5 m grid of drawn grass of a lawn the map lays above the ground, in a building or off the garage under it: VIVO's roof garden (G-647, `raised-green.ts`). */
  "raised-green-on-ground": () => raisedGreenOnGround(cityRaisedGreenWorld(SOURCE_OSM)),
  /** Road markings, zebras and flights on a bridge's deck drawn under its carriageway (G-301, `deck-paint.ts`). */
  "paint-under-deck": () => DECK_PAINT().under,
  /** Road markings and zebras beside a deck pulled up off the terrain towards it (G-301, `deck-paint.ts`). */
  "paint-lifted-by-deck": () => DECK_PAINT().lifted,
  /** A low patrol coming into sight or going 2 px large or more from anywhere on a street (`patrol-sight.ts`). */
  "drone-low-pop": () => popSight(PATROL_LANES(), streetEyes(WORLD_SCENERY, surfaceY), patrolModelSpan()),
  // The still crowd of ADR-0058 stage 8 against the game's buildings, roads, paving, kept furniture and moving crowd (`figure-pieces.ts`).
  ...figureChecks(Object.values(WORLD_STREET_PROPS).flat(), {
    inBuilding,
    onRoad: (x, z) => surfacesAt(x, z).some((s) => s === "road" || s === "crossing"),
    surfaceY,
    crowdSpots: [...CROWD_SPOTS.map((s) => s.at), ...ACTIVITY_SPOTS.map((s) => s.at)],
    crowdLanes: CROWD_LANES.map((l) => [...l.points, l.points[0]!].map(([x, z]) => ({ x, z }))),
  }),
  // The map's walls, fences and hedges (ADR-0077) against the doors, roads, steps, buildings and the crowd's lanes (`barrier-pieces.ts`).
  ...barrierChecks(Object.values(WORLD_BARRIERS).flat(), {
    doors: [
      ...Object.values(WORLD_STREET_PROPS)
        .flat()
        .filter((i) => i.prop === "door")
        .map(facadeDoor),
      ...[CLINIC_DOOR, KOI_DOOR].flatMap((d) => [1, -1].map((s): ScanDoor => ({ x: d.at.x, z: d.at.z, ox: d.along === "x" ? 0 : s, oz: d.along === "x" ? s : 0, width: d.width }))),
      ...[1, -1].map((s): ScanDoor => ({ x: CAPSULE_DOOR.at.x, z: CAPSULE_DOOR.at.z, ox: 0, oz: s, width: CAPSULE_DOOR.width })),
    ],
    onCrossing: (x, z) => surfacesAt(x, z).includes("crossing"),
    carLanes: TRAFFIC_ROUTES.map((r) => r.points.map(([x, z]) => ({ x, z }))),
    onSteps: (x, z) => surfacesAt(x, z).includes("steps"),
    inBuilding: (x, z) => (inBuilding(x, z) ? nearestWall(x, z).d : 0),
    crowdLanes: CROWD_LANES.map((l) => [...l.points, l.points[0]!].map(([x, z]) => ({ x, z }))),
    // A lamp on a wall's crown (its foot within 2 cm of the crown drawn at its point, G-1122) stands on it, not in its way, where the
    // wall's top under it runs inside the solid it stands on, the wall's pier from the ground to over the crown (its first prism).
    inFurniture: (x, z, wall) =>
      inFootprint(x, z, 0) ||
      drawnFurniture().some(x, z, x, z, (f) => {
        if (distanceToPiece(f, x, z) > 0) return false;
        const top = crownAt(wall, x, z);
        const [pier] = furniturePrisms(f);
        return !(onCrown(f) && pier !== undefined && top - f.y >= pier.bottom && top - f.y <= pier.top);
      }),
    spots: [...CROWD_SPOTS.map((s) => s.at), ...ACTIVITY_SPOTS.map((s) => s.at)],
  }),
  // How much of the map's barriers the game keeps, and the ruins' low walls (`barrier-cover.ts`); the parish church's
  // foundations aside: their tops lie level as the hologram's plinth (`levelTop`, T-348), held by `fara-holo.test.ts`.
  ...barrierCoverChecks(
    MAP_CHUNKS,
    Object.values(WORLD_BARRIERS).flat(),
    extractFeatures(SOURCE_OSM)
      .areas.filter((a) => a.tags.historic === "ruins" && a.tags.building === undefined && a.id !== FARA_RUIN_AREA)
      .map((a) => a.ring),
    pointInRing,
  ),
  /**
   * The contract sites' fights (ADR-0110, G-1014, `contract-world.ts`), measured in the simulation's
   * world. Rule 1: a crew's character (a post, a bodyguard, the twin, the lookout, the ambush) the
   * player sees from her eyes by the job's giver, or within 25 m of the giver and less than a storey
   * (3 m) above or below.
   */
  "contract-spawn-in-sight": () => contractSpawnsInSight(),
  /** Rule 4: a guarded site (a mark, a crate, the data) with no way in from 25 m off or a stair to its goal over cells no guard sees crouched. */
  "contract-no-quiet-way": () => contractApproaches().quiet,
  /** Rule 4: a guarded site with no front: a cell 15-30 m off, walked to the goal, the crew in sight standing and cover crouched. */
  "contract-no-loud-front": () => contractApproaches().loud,
};

/** A building's own tags in the map data, by the game's id (`w…`, `r…`, a split's `/n` dropped). */
/** The tags of the areas the import adds (`ADDED_AREAS`: a building's parts NMPT shows, T-349), by id. */
const ADDED_TAGS: ReadonlyMap<string, Readonly<Record<string, string>>> = new Map(ADDED_AREAS.map((a) => [a.id, a.tags]));
const osmTags = (id: string): Readonly<Record<string, string>> => {
  const added = ADDED_TAGS.get(id);
  if (added) return added;
  const key = id.split("/")[0]!;
  const n = Number(key.slice(1));
  return (key.startsWith("r") ? SOURCE_OSM.relations.get(n)?.tags : SOURCE_OSM.ways.get(n)?.tags) ?? {};
};
const PUBLIC_USE = new Set(["civic", "historic", "church"]);
const CIVIC_OWN = new Set(["townhall", "courthouse", "library", "theatre", "post_office", "arts_centre"]);
const CIVIC_POINT = new Set(["townhall", "courthouse", "theatre", "library", "arts_centre"]);
const PLAIN_BUILDING = new Set(["yes", "public", "government", "civic"]);

/** The carriageways of the map's lines, by `highway` (the importer's `ROAD_WIDTH`). */
const CARRIAGEWAYS = new Set(["motorway", "trunk", "primary", "primary_link", "secondary", "secondary_link", "tertiary", "tertiary_link", "unclassified", "residential", "living_street", "service", "busway", "road"]);

/** The nearest of `roads`' axes to a point within 15 m: the road, its distance and direction there. */
const nearestAxis = (roads: readonly Line[]) => {
  const cell = 15;
  const grid = new Map<string, { l: Line; a: Pt; b: Pt }[]>();
  for (const l of roads)
    for (let i = 0; i + 1 < l.line.length; i++) {
      const [a, b] = [l.line[i]!, l.line[i + 1]!];
      for (let gx = Math.floor(Math.min(a.x, b.x) / cell); gx <= Math.floor(Math.max(a.x, b.x) / cell); gx++)
        for (let gz = Math.floor(Math.min(a.z, b.z) / cell); gz <= Math.floor(Math.max(a.z, b.z) / cell); gz++) grid.set(`${gx},${gz}`, [...(grid.get(`${gx},${gz}`) ?? []), { l, a, b }]);
    }
  return (x: number, z: number) => {
    let best: { d: number; road: Line; tx: number; tz: number } | null = null;
    for (let gx = Math.floor(x / cell) - 1; gx <= Math.floor(x / cell) + 1; gx++)
      for (let gz = Math.floor(z / cell) - 1; gz <= Math.floor(z / cell) + 1; gz++)
        for (const { l, a, b } of grid.get(`${gx},${gz}`) ?? []) {
          const [dx, dz] = [b.x - a.x, b.z - a.z];
          const len = Math.hypot(dx, dz);
          if (len < 1e-3) continue;
          // Not `segmentDistance` of core: the parameter divides by `len * len` of the rounded length, another rounding than `dx * dx + dz * dz`.
          const k = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (len * len)));
          const d = Math.hypot(a.x + dx * k - x, a.z + dz * k - z);
          if (d <= 15 && (!best || d < best.d)) best = { d, road: l, tx: dx / len, tz: dz / len };
        }
    return best;
  };
};

/** Whether (x, z) is on a carriageway's piece: its asphalt or a zebra, a piece of its own since the ground is a partition (ADR-0078 step 3). */
const onCarriageway = (x: number, z: number): boolean => surfacesAt(x, z).some((s) => s === "road" || s === "crossing");

/** The map's carriageways at street level, off tunnels. */
const streetRoads = (lines: readonly Line[]) => lines.filter((l) => CARRIAGEWAYS.has(l.tags.highway ?? "") && l.tags.area !== "yes" && l.tags.tunnel === undefined && Number(l.tags.layer ?? 0) >= 0);

/** The metres of the map's footways under the asphalt of the street they run along (`footway-on-carriageway`). */
const footwaysOnCarriageway = (): Finding[] => {
  const lines = extractFeatures(SOURCE_OSM).lines;
  const nearest = nearestAxis(streetRoads(lines));
  const deep = (x: number, z: number) => MAP_CHUNKS.some(({ bounds: b }) => x > b.minX + 3 && x < b.maxX - 3 && z > b.minZ + 3 && z < b.maxZ - 3);
  return lines.flatMap((l) => {
    const t = l.tags;
    if (t.highway !== "footway" || t.footway === "crossing" || t.area === "yes" || t.tunnel !== undefined || Number(t.layer ?? 0) < 0 || (t.bridge !== undefined && t.bridge !== "no")) return [];
    return l.line.slice(1).flatMap((b, i) => {
      const a = l.line[i]!;
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      const out: Finding[] = [];
      for (const { x, z } of segmentPieces(a, b, 1)) {
        if (!deep(x, z)) continue;
        const surfaces = surfacesAt(x, z);
        // The ground a partition (ADR-0078 step 3): the asphalt over a footway's band cuts it, so the footway's axis lies on asphalt alone.
        if (surfaces.length !== 1 || surfaces[0] !== "road") continue;
        const n = nearest(x, z);
        if (!n || Math.abs(((b.x - a.x) * n.tx + (b.z - a.z) * n.tz) / len) < 0.9 || n.d >= roadWidth(n.road.tags) / 2) continue;
        out.push({ at: near(x, z), what: `${l.id} on ${n.road.id} ${n.road.tags.name ?? ""}` });
      }
      return out;
    });
  });
};

/**
 * The map's streets without `width` or `lanes` whose asphalt in the game is narrower than the
 * importer's width by type (by over 0.5 m, the median over samples every 2 m more than 3 m inside
 * the chunks, measured across from the axis every 5 cm): the ones fitted to their sidewalks. With
 * `cover`, the larger share of the street's samples that a mapped sidewalk runs along on one side
 * (parallel, beside it, its axis on the carriageway by type).
 */
/** The streets' ways BDOT10k measures in the districts on the street graph (none while the graph is off). */
const BDOT_WAYS = (() => {
  let memo: ReadonlyMap<string, unknown> | null = null;
  return () => (memo ??= bdotWays(extractFeatures(SOURCE_OSM).lines));
})();

const FITTED = (() => {
  let memo: { id: string; name: string; at: string; width: number; cover: number; oneway: boolean }[] | null = null;
  return () => {
    if (memo) return memo;
    const lines = extractFeatures(SOURCE_OSM).lines;
    const walks = lines.filter((l) => l.tags.footway === "sidewalk").flatMap((l) => l.line.slice(1).map((b, i) => ({ a: l.line[i]!, b })));
    const deep = (x: number, z: number) => MAP_CHUNKS.some(({ bounds: b }) => x > b.minX + 3 && x < b.maxX - 3 && z > b.minZ + 3 && z < b.maxZ - 3);
    memo = lines.flatMap((l) => {
      const t = l.tags;
      if (!CARRIAGEWAYS.has(t.highway ?? "") || t.area === "yes" || t.tunnel !== undefined || Number(t.layer ?? 0) < 0 || t.width !== undefined || t["width:carriageway"] !== undefined || t.lanes !== undefined) return [];
      const w = roadWidth(t);
      const widths: number[] = [];
      const sides = [0, 0];
      let total = 0;
      for (let i = 0; i + 1 < l.line.length; i++) {
        const a = l.line[i]!;
        const b = l.line[i + 1]!;
        const len = Math.hypot(b.x - a.x, b.z - a.z);
        if (len < 1e-3) continue;
        const [tx, tz] = [(b.x - a.x) / len, (b.z - a.z) / len];
        // The walks within reach of the stretch: a walk's nearest point lies under `w / 2` across, so with both within
        // 26 degrees (0.9) under `w / 1.8` away.
        const by = walks.filter(
          (q) =>
            Math.min(q.a.x, q.b.x) <= Math.max(a.x, b.x) + w / 1.8 &&
            Math.max(q.a.x, q.b.x) >= Math.min(a.x, b.x) - w / 1.8 &&
            Math.min(q.a.z, q.b.z) <= Math.max(a.z, b.z) + w / 1.8 &&
            Math.max(q.a.z, q.b.z) >= Math.min(a.z, b.z) - w / 1.8,
        );
        for (let s = 0; s < len; s += 2) {
          const x = a.x + tx * s;
          const z = a.z + tz * s;
          total++;
          const side = [false, false];
          for (const q of by) {
            const dx = q.b.x - q.a.x;
            const dz = q.b.z - q.a.z;
            const ql = Math.hypot(dx, dz);
            if (ql < 1e-3 || Math.abs((dx * tx + dz * tz) / ql) < 0.9) continue;
            const k = ((x - q.a.x) * dx + (z - q.a.z) * dz) / (ql * ql);
            if (k < 0 || k > 1) continue;
            const across = (q.a.z + dz * k - z) * tx - (q.a.x + dx * k - x) * tz;
            if (Math.abs(across) < w / 2) side[across >= 0 ? 0 : 1] = true;
          }
          side.forEach((on, k) => (sides[k]! += on ? 1 : 0));
          if (!deep(x, z) || !onCarriageway(x, z)) continue;
          const reach = (sgn: number) => {
            let d = 0;
            while (d < w / 2 + 1 && onCarriageway(x - tz * sgn * (d + 0.05), z + tx * sgn * (d + 0.05))) d += 0.05;
            return d;
          };
          widths.push(reach(1) + reach(-1));
        }
      }
      if (widths.length < 5) return [];
      const width = [...widths].sort((p, q) => p - q)[Math.floor(widths.length / 2)]!;
      if (width >= w - 0.5) return [];
      return [{ id: l.id, name: t.name ?? "", at: near(l.line[0]!.x, l.line[0]!.z), width, cover: Math.max(...sides) / (total || 1), oneway: oneway(t) }];
    });
    return memo;
  };
})();

/** The renderer's roof for each `roof:shape` (ADR-0064). */
const ROOF_KIND: Readonly<Record<string, string>> = { gabled: "gable", "half-hipped": "half-hip", mansard: "mansard", hipped: "hip", pyramidal: "pyramid", skillion: "skillion", dome: "dome", onion: "onion", flat: "flat" };

describe("the glitch scan (ADR-0054)", () => {
  it("stacks the house by the Evangelical church 5 m back from it instead of over it (G-050; Grodzka 36a by the gate is listed and has none, G-066)", () => {
    const house = MAP_CHUNKS.flatMap((c) => c.buildings.map((b) => ({ b, district: c.district }))).find(({ b }) => b.id === "w66324576")!;
    const gate = MAP_CHUNKS.flatMap((c) => c.buildings).find((b) => b.id === "r6476361")!;
    const view = buildingView(house.b, house.district);
    if (view.kind !== "building") throw new Error("not a building");
    expect(view.vertical?.rise).toBeGreaterThan(0);
    const tiers = tiersOf(view, house.b, worldOutline(house.b), 1);
    expect(tiers.length).toBeGreaterThan(0);
    const gateTop = gate.y + gate.height + (gate.roof ?? 0);
    for (const t of tiers) if (t.y1 > gateTop) expect(ringGap(t.ring, worldOutline(gate))).toBeGreaterThanOrEqual(5);
  });

  it("finds a listed landmark at a default height, and no landmark at a mapped height or building off the list (G-204)", () => {
    const chapel = { id: "w66258167", x: 941, z: 214.6, source: "default" as const, name: "Kaplica" };
    expect(landmarksAtDefaultHeight(["w66258167"], [chapel])).toEqual([{ at: "941,215", what: "w66258167 Kaplica" }]);
    expect(landmarksAtDefaultHeight(["w66258167"], [{ ...chapel, id: "w66258167/1" }])).toHaveLength(1);
    expect(landmarksAtDefaultHeight(["w66258167"], [{ ...chapel, source: "height" }, { ...chapel, source: "levels" }])).toEqual([]);
    expect(landmarksAtDefaultHeight(["w450180469"], [chapel])).toEqual([]);
  });

  it("finds a measured building over 4 m above the surface model, and none within 4 m or unmeasured (G-708)", () => {
    const terrace = { id: "w232362965", x: 708.1, z: 100.7, y: -15.6, height: 16.7 };
    expect(buildingsOverSurface(BUILDING_SURFACE, [terrace])).toEqual([{ at: "708,101", what: "w232362965: middle of the roof y 1.1, surface y -8.9" }]);
    expect(buildingsOverSurface(BUILDING_SURFACE, [{ ...terrace, id: "w232362965/1" }])).toHaveLength(1);
    expect(buildingsOverSurface(BUILDING_SURFACE, [{ ...terrace, height: 10.6 }, { ...terrace, height: 6, roof: 4 }])).toEqual([]);
    expect(buildingsOverSurface(BUILDING_SURFACE, [{ ...terrace, height: 6, roof: 20 }])).toHaveLength(1);
    expect(buildingsOverSurface(BUILDING_SURFACE, [{ ...terrace, id: "w1" }])).toEqual([]);
  });

  it("measures the surface model under every building of stare-miasto-1-1, not only the corrected ones (G-708)", () => {
    const cell = MAP_CHUNKS.find((c) => c.id === "stare-miasto-1-1")!.buildings.map((b) => b.id.split("/")[0]!);
    // 54 since Podwale (ADR-0114): w106936650 on the edge x 760 went to podwale-0-1.
    expect(cell).toHaveLength(54);
    expect(cell.filter((id) => BUILDING_SURFACE[id] === undefined)).toEqual([]);
  });

  it("finds a building over 3 m off its LoD1 height, and none within 3 m, unmatched or among the exceptions (ADR-0077)", () => {
    const square = [-5, -5, 5, -5, 5, 5, -5, 5];
    const house = { id: "w1", x: 100, z: 50, outline: square, height: 13, roof: 2, use: "residential", source: "default" };
    const lod1 = [{ id: "L1", height: 7, ground: 200, ring: [0, 2, 4, 6].map((i) => ({ x: square[i]! + 100, z: square[i + 1]! + 50 })) }];
    const plain = () => false;
    expect(heightsOffLod1([house], lod1, plain)).toEqual([{ at: "100,50", what: "w1 default: middle of the roof 14.0 m, LoD1 7 m (IoU 1.00)" }]);
    expect(heightsOffLod1([{ ...house, height: 8 }], lod1, plain)).toEqual([]);
    expect(heightsOffLod1([{ ...house, x: 106 }], lod1, plain)).toEqual([]);
    expect(heightsOffLod1([{ ...house, use: "church" }, { ...house, id: "w2", mappedTower: true as const }], lod1, plain)).toEqual([]);
    expect(heightsOffLod1([house], lod1, () => true)).toEqual([]);
    // A building site LoD1 caught being built keeps its storeys (G-1587); one LoD1 shows finished stays measured.
    const site = (levels: string) => (id: string): Record<string, string> => (id === "w1" ? { building: "construction", "building:levels": levels } : {});
    expect(heightsOffLod1([house], lod1, plain, site("4"))).toEqual([]);
    expect(heightsOffLod1([house], lod1, plain, site("2"))).toHaveLength(1);
    const helmet = { ...house, id: "w3", outline: [-1, -1, 1, -1, 1, 1, -1, 1], soffit: 13 };
    expect(heightsOffLod1([house, helmet], lod1, plain)).toEqual([]);
    // A historic building takes LoD1 like the rest (G-632); a landmark of the list is the landmarks' check's.
    expect(heightsOffLod1([{ ...house, use: "historic" }], lod1, plain)).toHaveLength(1);
    const teatr = { ...house, id: "w67508958", use: "civic" };
    expect(heightsOffLod1([teatr], lod1, plain)).toEqual([]);
    expect(landmarksOffLod1([teatr, house, { ...teatr, use: "church" }], lod1)).toEqual([{ at: "100,50", what: "w67508958 default: middle of the roof 14.0 m, LoD1 7 m (IoU 1.00)" }]);
  });

  it("finds a flat building over 3 m above its LoD2 eaves under a steep roof, and none with a roof, a gentle LoD2 roof or among the exceptions (G-639)", () => {
    const square = [-5, -5, 5, -5, 5, 5, -5, 5];
    const ring = [0, 2, 4, 6].map((i) => ({ x: square[i]! + 100, z: square[i + 1]! + 50 }));
    const lod2 = [{ id: "L2", ground: 200, eaves: 5, ridge: 18.2, mainEaves: 10.7, mainRidge: 18.2, roofType: 1130, ring }];
    const palace = { id: "w1", x: 100, z: 50, outline: square, height: 18.1, use: "historic", source: "lod1" };
    const plain = () => false;
    expect(flatOverLod2Roof([palace], lod2, plain)).toEqual([{ at: "100,50", what: "w1 lod1: flat at 18.1 m, LoD2 eaves 10.7 m, ridge 18.2 m (IoU 1.00)" }]);
    // The main mass's eaves count, not an annex's: 13 m stands within 3 m of 10.7.
    expect(flatOverLod2Roof([{ ...palace, height: 13 }], lod2, plain)).toEqual([]);
    expect(flatOverLod2Roof([{ ...palace, height: 10.7, roof: 7.5, roofShape: "hipped" }], lod2, plain)).toEqual([]);
    expect(flatOverLod2Roof([palace], [{ ...lod2[0]!, mainEaves: 15 }], plain)).toEqual([]);
    expect(flatOverLod2Roof([{ ...palace, use: "church" }, { ...palace, id: "w67508958" }], lod2, plain)).toEqual([]);
    expect(flatOverLod2Roof([palace], lod2, () => true)).toEqual([]);
    // A building with its eaves and ridge from LoD2: LoD1 anywhere between them is no finding.
    const lod1 = [{ id: "L1", height: 18.1, ground: 200, ring }];
    expect(heightsOffLod1([{ ...palace, height: 10.7, roof: 7.5, source: "lod2" }], lod1, plain)).toEqual([]);
    expect(heightsOffLod1([{ ...palace, height: 10.7, roof: 3, source: "lod2" }], lod1, plain)).toEqual([{ at: "100,50", what: "w1 lod2: eaves 10.7 m, ridge 13.7 m, LoD1 18.1 m (IoU 1.00)" }]);
  });

  it("finds a LoD2 ridge drawn across LoD2's and a building off its main eaves set by a sliver, none when right (G-639)", () => {
    const long = [-10, -5, 10, -5, 10, 5, -10, 5];
    const ring = [0, 2, 4, 6].map((i) => ({ x: long[i]! + 100, z: long[i + 1]! + 50 }));
    const lod2 = [{ id: "L2", ground: 200, eaves: 11.3, ridge: 18, mainEaves: 13, mainRidge: 18, shellEaves: 11.3, ridgeDir: 90, roofType: 1030, ring }];
    const house = { id: "w1", x: 100, z: 50, outline: long, height: 13, roof: 5, roofShape: "gabled", use: "residential", source: "lod2" };
    // The outline's long axis runs along x (0°), LoD2's ridge along z (90°).
    expect(lod2RidgeAcross([house], lod2)).toEqual([{ at: "100,50", what: "w1 gabled: ridge 90° off LoD2's" }]);
    expect(lod2RidgeAcross([{ ...house, roofAcross: true as const }], lod2)).toEqual([]);
    expect(lod2RidgeAcross([{ ...house, roofShape: "hipped" }, { ...house, source: "lod1" }], lod2)).toEqual([]);
    const plain = () => false;
    expect(lod2SliverEaves([house], lod2, plain, plain)).toEqual([]);
    const flat = { ...house, height: 15.6, roof: 0, source: "lod1" };
    expect(lod2SliverEaves([flat], lod2, plain, plain)).toEqual([{ at: "100,50", what: "w1 lod1: at 15.6 m, LoD2 eaves 13 m, sliver 11.3 m" }]);
    expect(lod2SliverEaves([{ ...house, height: 11.3 }], lod2, plain, plain)).toHaveLength(1);
    expect(lod2SliverEaves([flat], lod2, plain, () => true)).toEqual([]);
    expect(lod2SliverEaves([flat], [{ ...lod2[0]!, shellEaves: 12.5 }], plain, plain)).toEqual([]);
  });

  it("finds a building drawn with fewer storeys than its building:levels, and none with them all or with no tag (G-629)", () => {
    const house = { id: "w1", x: 613, z: 129, outline: [], height: 15.3, use: "residential", source: "lod1", levels: 1 };
    const tags = (levels?: string) => (): Readonly<Record<string, string>> => (levels === undefined ? {} : { "building:levels": levels });
    expect(levelsTagLost([house], tags("4"))).toEqual([{ at: "613,129", what: "w1 lod1: 1 storeys of building:levels=4" }]);
    expect(levelsTagLost([{ ...house, levels: 4 }], tags("4"))).toEqual([]);
    expect(levelsTagLost([{ ...house, levels: 4 }], tags("4.5"))).toEqual([]);
    expect(levelsTagLost([house], tags())).toEqual([]);
    expect(levelsTagLost([{ ...house, soffit: 10 }], tags("4"))).toEqual([]);
    // A gate's outline under its tower (G-684): the tag counts the tower's storeys, a part lifted onto it.
    const gate = { ...house, outline: [-5, -5, 5, -5, 5, 5, -5, 5], levels: 2 };
    const tower = { ...house, id: "w2", outline: [-2, -2, 2, -2, 2, 2, -2, 2], soffit: 10, levels: 5 };
    expect(levelsTagLost([gate, tower], tags("5"))).toEqual([]);
    expect(levelsTagLost([gate, { ...tower, levels: 3 }], tags("5"))).toHaveLength(1);
    expect(levelsTagLost([gate, { ...tower, x: 640 }], tags("5"))).toHaveLength(1);
  });

  it("finds a tower of the map without a height at a default one, and none with a height mapped or measured, nor a plain building (G-224)", () => {
    const belfry = { id: "w680377807", x: 879.1, z: 545, source: "default" as const };
    const tags = { building: "yes", man_made: "tower", "tower:type": "bell_tower" };
    expect(towersAtDefaultHeight([belfry], () => tags)).toEqual([{ at: "879,545", what: "w680377807 bell_tower" }]);
    expect(towersAtDefaultHeight([{ ...belfry, id: "w680377807/1" }], () => ({ building: "yes", man_made: "tower" }))).toHaveLength(1);
    expect(towersAtDefaultHeight([belfry], () => ({ building: "yes", "tower:type": "bell_tower" }))).toHaveLength(1);
    expect(towersAtDefaultHeight([{ ...belfry, source: "height" }, { ...belfry, source: "levels" }], () => tags), "corrected or sized").toEqual([]);
    for (const k of ["height", "building:height", "building:levels"]) expect(towersAtDefaultHeight([belfry], () => ({ ...tags, [k]: "18" })), k).toEqual([]);
    expect(towersAtDefaultHeight([belfry], () => ({ building: "church" })), "no tower").toEqual([]);
  });

  it("finds a tower of the map with no building of the game for it, and none built whole or split, nor a way that is no tower (G-098)", () => {
    const belfry = { id: "w1090997970", x: 161.2, z: -228.4, tags: { man_made: "tower", "tower:type": "bell_tower" } };
    expect(towersSkipped([belfry], new Set())).toEqual([{ at: "161,-228", what: "w1090997970 bell_tower" }]);
    expect(towersSkipped([{ ...belfry, tags: { man_made: "tower" } }], new Set(["w66264082"])), "no tower:type").toEqual([{ at: "161,-228", what: "w1090997970 tower" }]);
    expect(towersSkipped([belfry], new Set(["w1090997970"])), "built").toEqual([]);
    expect(towersSkipped([{ ...belfry, tags: { "tower:type": "bell_tower", building: "yes" } }], new Set()), "no man_made=tower").toEqual([]);
  });

  it("finds a church at a default height unmeasured or clearly over its measured roof, and none within the margin nor a plain building (G-216)", () => {
    const nave = { id: "w69916021", x: 284.4, z: -11.9, y: -1.8, height: 17.6, roof: 6.8, use: "church", source: "default" as const, name: "Cerkiew" };
    const roof = { w69916021: { eaves: 6.8, ridge: 11.4 } };
    expect(churchesOverSurface(roof, [nave])).toEqual([{ at: "284,-12", what: "w69916021 Cerkiew eaves 15.8/6.8, ridge 22.6/11.4" }]);
    expect(churchesOverSurface({}, [nave]), "unmeasured").toEqual([{ at: "284,-12", what: "w69916021 Cerkiew default, unmeasured" }]);
    expect(churchesOverSurface({}, [{ ...nave, source: "height" }]), "unmeasured, mapped").toEqual([]);
    const fitted = { ...nave, height: 8.6, roof: 4.6, source: "height" as const };
    expect(churchesOverSurface(roof, [fitted, { ...fitted, id: "w69916021/1", height: 10, roof: 3.2 }]), "within 1.5 m").toEqual([]);
    expect(churchesOverSurface(roof, [{ ...fitted, id: "w69916021/1", height: 10.2 }]), "eaves over, split piece").toHaveLength(1);
    expect(churchesOverSurface(roof, [{ ...fitted, roof: 6.2 }]), "ridge over").toHaveLength(1);
    expect(churchesOverSurface(roof, [{ ...nave, use: "residential" }]), "not a church").toEqual([]);
  });

  it("finds a flight of steps between parallel walls further apart than its band plus 1 m, and none past each condition (G-203)", () => {
    // A 16 m run along x, walls 4.9 m to its left and right: 9.8 m apart.
    const way = (id: string, tags: Record<string, string>, ...pts: [number, number][]) => ({ id, tags, line: pts.map(([x, z]) => ({ x, z })) });
    const run = way("w1", { highway: "steps" }, [0, 0], [16, 0]);
    const left = way("w2", { barrier: "wall" }, [-1, 4.9], [17, 4.9]);
    const right = way("w3", { barrier: "retaining_wall" }, [17, -4.9], [-1, -4.9]);
    const band = (w: number) => () => w;
    expect(stepsNarrowerThanWalls([run, left, right], band(3))).toEqual([{ at: "8,0", what: "w1 3.0 m between walls 9.8 m apart" }]);
    // The walls no further apart than the band plus 1 m.
    expect(stepsNarrowerThanWalls([run, left, right], band(8.8))).toEqual([]);
    expect(stepsNarrowerThanWalls([run, left, right], band(8.7))).toHaveLength(1);
    // Not steps, not walls.
    expect(stepsNarrowerThanWalls([{ ...run, tags: { highway: "footway" } }, left, right], band(3))).toEqual([]);
    expect(stepsNarrowerThanWalls([run, { ...left, tags: { barrier: "fence" } }, right], band(3))).toEqual([]);
    // Another way between the walls: they flank both (twin flights round a middle wall).
    expect(stepsNarrowerThanWalls([run, left, right, way("w8", { highway: "steps" }, [8, 3], [12, 3])], band(3))).toHaveLength(1);
    expect(stepsNarrowerThanWalls([run, left, right, way("w8", { highway: "steps" }, [6, 3], [10, 3])], band(3))).toEqual([]);
    // A wall on one side only, or both on the same side.
    expect(stepsNarrowerThanWalls([run, left], band(3))).toEqual([]);
    expect(stepsNarrowerThanWalls([run, left, way("w4", { barrier: "wall" }, [-1, 2], [17, 2])], band(1))).toEqual([]);
    // A wall past 15 m off the axis, one turned 40° from the run, one that ends before the run's middle.
    expect(stepsNarrowerThanWalls([run, left, way("w5", { barrier: "wall" }, [17, -15.5], [-1, -15.5])], band(3))).toEqual([]);
    expect(stepsNarrowerThanWalls([run, left, way("w6", { barrier: "wall" }, [8 - 6, -4.9 - 5], [8 + 6, -4.9 + 5])], band(3))).toEqual([]);
    expect(stepsNarrowerThanWalls([run, left, way("w7", { barrier: "wall" }, [-1, -4.9], [7, -4.9])], band(3))).toEqual([]);
    // The band across a run: the points on its surface either side of the middle, none when the middle is off it.
    const strip = (half: number) => (p: { x: number; z: number }) => Math.abs(p.z) <= half;
    expect(bandAcross(strip(5), { x: 8, z: 0 }, { x: 0, z: 1 })).toBeCloseTo(10, 0);
    expect(bandAcross(strip(1.5), { x: 8, z: 0 }, { x: 0, z: 1 })).toBeCloseTo(3, 0);
    expect(bandAcross(() => false, { x: 8, z: 0 }, { x: 0, z: 1 })).toBe(0);
  });

  it("finds a lamp or a candelabrum inside a band of steps, and no lamp off it or other piece on it (G-203)", () => {
    const flight = (p: { x: number; z: number }) => p.x > 0 && p.x < 16 && Math.abs(p.z) < 5;
    const lamp = { prop: "lamp-candelabra", x: 8, z: 4 };
    expect(lampsOnSteps([lamp], flight)).toEqual([{ at: "8,4", what: "lamp-candelabra on steps" }]);
    expect(lampsOnSteps([{ ...lamp, prop: "lamp-pastoral" }], flight)).toHaveLength(1);
    expect(lampsOnSteps([{ ...lamp, z: 5.5 }], flight)).toEqual([]);
    expect(lampsOnSteps([{ ...lamp, prop: "shrubs" }], flight)).toEqual([]);
  });

  it("finds a plain lamp beside a styled one, and none farther off or beside another plain one (G-259)", () => {
    const pastoral = { prop: "lamp-pastoral", x: 0, z: 0 };
    const pole = { prop: "lamp-modern-pole", x: 1, z: 0 };
    expect(plainLampsByStyled([pastoral, pole], 8)).toEqual([{ at: "1,0", what: "lamp-modern-pole 1.0 m from lamp-pastoral" }]);
    expect(plainLampsByStyled([{ ...pastoral, prop: "lamp-wall-lantern" }, { ...pole, prop: "lamp-road", x: 7 }], 8)).toHaveLength(1);
    expect(plainLampsByStyled([pastoral, { ...pole, x: 9 }], 8)).toEqual([]);
    expect(plainLampsByStyled([{ ...pastoral, prop: "lamp-road" }, pole], 8)).toEqual([]);
    expect(plainLampsByStyled([{ ...pastoral, prop: "lamp-park" }, pole], 8)).toEqual([]);
  });

  it("finds a plain lamp inside the Old Town's walls, and none outside them or of a styled kind (G-264)", () => {
    const square = [{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 10, z: 10 }, { x: 0, z: 10 }];
    const inside = (p: { x: number; z: number }) => pointInRing(p, square);
    expect(plainLampsIn([{ prop: "lamp-road", x: 5, z: 5 }], inside)).toEqual([{ at: "5,5", what: "lamp-road in the Old Town" }]);
    expect(plainLampsIn([{ prop: "lamp-modern-pole", x: 1, z: 9 }], inside)).toHaveLength(1);
    expect(plainLampsIn([{ prop: "lamp-road", x: 15, z: 5 }], inside)).toEqual([]);
    expect(plainLampsIn([{ prop: "lamp-pastoral", x: 5, z: 5 }], inside)).toEqual([]);
  });

  it("finds a way whose lamps change from styled to plain along it, and none at its ends or lit one way (G-266)", () => {
    const way = { id: 1, pts: Array.from({ length: 101 }, (_, k) => ({ x: k, z: 0 })) };
    const pastoral = { prop: "lamp-pastoral", x: 30, z: 5 };
    const pole = { prop: "lamp-modern-pole", x: 70, z: -5 };
    expect(mixedLampWays([way], [pastoral, pole], 8, 15)).toEqual([{ at: "70,-5", what: "w1: 1 plain and 1 styled lamps" }]);
    expect(mixedLampWays([way], [pastoral, { ...pole, x: 95 }], 8, 15)).toEqual([]);
    expect(mixedLampWays([way], [pastoral, { ...pole, z: -12 }], 8, 15)).toEqual([]);
    expect(mixedLampWays([way], [pastoral, { ...pole, prop: "lamp-pastoral" }], 8, 15)).toEqual([]);
  });

  it("keeps Plac po Farze and the Rynek inside the Old Town's ring and the streets past its walls out of it (G-264)", () => {
    for (const p of [{ x: 653.9, z: 39.3 }, { x: 653.5, z: 46.6 }, { x: 582.4, z: -61.2 }]) expect(pointInRing(p, OLD_TOWN_RING)).toBe(true);
    // Królewska, the road east of the walls and Kowalska: the plan's road lamps of the Old Town's edges.
    for (const p of [{ x: 655.1, z: -204.1 }, { x: 749.8, z: 7.8 }, { x: 729.1, z: 126.2 }, { x: 622, z: 152.9 }]) expect(pointInRing(p, OLD_TOWN_RING)).toBe(false);
  });

  it("finds a wall lantern within 2 m of a gate's axis cut by hand, in its vault or its mouth, and none on the street past its fronts (G-183)", () => {
    // Brama Krakowska's axis from GATE_PASSAGES, under a gate house whose fronts cross it 6.45 and 26.55 m along, as the map's.
    const { from, to } = GATE_PASSAGES.find((p) => p.building === "r7224409")!;
    const len = Math.hypot(to.x - from.x, to.z - from.z);
    const [ux, uz] = [(to.x - from.x) / len, (to.z - from.z) / len];
    const at = (s: number, off: number) => ({ x: from.x + ux * s - uz * off, z: from.z + uz * s + ux * off });
    const gate = { building: "r7224409", from, to, rings: [[at(6.45, -8), at(26.55, -8), at(26.55, 8), at(6.45, 8)]] };
    const [mouth, vault, aside, pastFront, onStreet] = [at(26.8, 1.6), at(16, -1.2), at(16, 2.5), at(27.55, 1), at(30.2, 1.6)];
    const found = lanternsByPassages([mouth, vault, aside, pastFront, onStreet], [gate]);
    expect(found.map((f) => [f.x, f.z, f.building])).toEqual([
      [mouth.x, mouth.z, "r7224409"],
      [vault.x, vault.z, "r7224409"],
    ]);
    expect(lanternsByPassages([vault], [{ ...gate, rings: [] }])).toEqual([]);
    expect(lanternsByPassages([vault], [])).toEqual([]);
  });

  describe("kerb car parks (G-189)", () => {
    const street = [[0, 0] as const, [40, 0] as const];
    const park = (orientation: string | undefined, ring: readonly [number, number][]) => ({
      id: "w1",
      osmId: 1,
      tags: { amenity: "parking", parking: "street_side", ...(orientation ? { orientation } : {}) },
      ring: ring.map(([x, z]) => ({ x, z })),
      holes: 0,
    });
    const car = (x: number, z: number, yaw: number) => ({ chunk: "c", x, y: 0, z, yaw, model: "sedan" as const, tint: 0 });
    const deep = park(undefined, [[10, 4], [30, 4], [30, 10], [10, 10]]);
    const [along, aslant, across] = [Math.PI / 2, Math.PI / 6, 0];

    it("finds a deep untagged strip's car across the kerb, and one along it beside a car aslant", () => {
      expect(bayCarsMisturned([deep], [car(15, 7, across)]).map((f) => f.what)).toEqual(["sedan in w1 (untagged deep) across the kerb, not aslant"]);
      expect(bayCarsMisturned([deep], [car(15, 7, along), car(22, 7, aslant)]).map((f) => f.what)).toEqual(["sedan in w1 (untagged deep) along the kerb beside a car aslant"]);
      expect(bayCarsMisturned([deep], [car(15, 7, along)])).toEqual([]);
      expect(bayCarsMisturned([deep], [car(15, 7, aslant), car(22, 7, aslant)])).toEqual([]);
    });

    it("finds a strip by a meter past its kerb holding under half its bays' cars, and only that", () => {
      const meter = { furniture: [{ x: 20, z: 10.5, r: 0.3 }], footways: [] };
      const none = { furniture: [], footways: [] };
      const one = [car(15, 7, aslant)];
      const three = [car(15, 7, aslant), car(20, 7, aslant), car(25, 7, aslant)];
      expect(bayStripsSparse([deep], one, [street], meter)).toHaveLength(1);
      expect(bayStripsSparse([deep], three, [street], meter)).toEqual([]);
      expect(bayStripsSparse([deep], one, [street], none)).toEqual([]);
      expect(bayStripsSparse([deep], [], [street], meter).map((f) => f.what)).toEqual(["w1 (untagged deep, 20.0 m): 0 cars of 4.8"]);
      expect(bayStripsSparse([deep], [], [street], meter, { w1: "known" })).toEqual([]);
      expect(bayStripsSparse([deep], one, [street], meter, { w1: "known" })).toHaveLength(1);
      expect(bayStripsEmptyKnown([deep], [], { w1: "known" }).map((f) => f.what)).toEqual(["w1: known"]);
      expect(bayStripsEmptyKnown([deep], one, { w1: "known" })).toEqual([]);
      expect(bayStripsEmptyKnown([deep], [], {})).toEqual([]);
      expect(bayStripsSparse([deep], one, [street], { furniture: [], footways: [[{ x: 5, z: 11 }, { x: 35, z: 11 }]] })).toHaveLength(1);
    });

    it("finds a strip's stretch over 10 m by a street for deliveries with no car parked in it (G-190)", () => {
      const lane = park(undefined, [[0, 4], [30, 4], [30, 6.5], [0, 6.5]]);
      const deliveries = { points: street, cars: false };
      const parallel = (x: number) => car(x, 5.2, Math.PI / 2);
      expect(kerbStripsOffCarStreets([lane], [deliveries], []).map((f) => f.what)).toEqual(["w1: 30.0 m by a street for deliveries without a car"]);
      expect(kerbStripsOffCarStreets([lane], [deliveries], [3, 10, 17, 24].map(parallel))).toEqual([]);
      expect(kerbStripsOffCarStreets([lane], [deliveries], [3, 10].map(parallel))).toHaveLength(1);
      expect(kerbStripsOffCarStreets([lane], [{ points: street, cars: true }], [])).toEqual([]);
      expect(kerbStripsOffCarStreets([lane], [deliveries, { points: [[0, 5.5] as const, [40, 5.5] as const], cars: true }], [])).toEqual([]);
    });
  });
});

/**
 * The ratchet: one test per kind, so each stays far under the time limit on a loaded CI runner,
 * where the whole scan in a single test went over 20 s under coverage (PR #80, 7.5 s alone).
 * The report and the base's files are written once the kinds have run: with `-t <kind>` only
 * that kind's file.
 */
/** The kinds computed in a process of their own (`scan-cache.ts`). */
const MADE: readonly MadeKind[] = ["walk-blocked", "drone-low-pool"];

describe("the glitch scan against its baseline (ADR-0054)", () => {
  const mode = process.env.GLITCH_BASELINE;
  // ADR-0114 E4: with `SEKI_SCAN_TILES` (`pnpm scan:tiles`) the keys of those tiles alone, against their part of the base.
  const scope = scanScope(idList(process.env[SCAN_TILES_ENV]), idList(process.env[MAP_TILES_ENV]), readIndex(), CONTENT_REACH);
  // ADR-0114 E4 part 2: a scan of tiles keeps their findings under their fingerprints (`pnpm scan:tiles --changed`).
  const keep = scope.tiles ? startKeeping(scope.tiles, idList(process.env[MAP_TILES_ENV]), readIndex(), CONTENT_REACH) : undefined;
  const found: Record<string, Finding[]> = {};
  const diffs: { d: KindDiff; keys: Map<string, FoundKey>; base: Map<string, number> }[] = [];
  afterAll(() => {
    const counts = Object.fromEntries(Object.entries(found).map(([k, f]) => [k, f.length]));
    const keys = Object.fromEntries(diffs.map(({ d, keys: m }) => [d.kind, Object.fromEntries([...m].map(([key, f]) => [key, f.n]))]));
    const lines = diffs.flatMap(({ d }) => formatDiff(d, Infinity));
    mkdirSync("reports", { recursive: true });
    writeFileSync("reports/glitch-scan.json", JSON.stringify({ ...(scope.tiles ? { tiles: scope.tiles } : {}), counts, keys, found }, null, 2));
    writeFileSync("reports/glitch-scan-diff.txt", lines.length ? `${lines.join("\n")}\n` : "");
    if (keep && diffs.length === Object.keys(CHECKS).length) keep(new Map(diffs.map(({ d, keys: m }) => [d.kind, m])));
    if (mode === "update" || mode === "accept") {
      for (const { d, keys: m, base } of diffs) writeKind(BASE, d.kind, scope.baseAfter(readKind(BASE, d.kind), mode === "accept" ? accepted(m) : pruned(base, m)));
      if (!scope.tiles && diffs.length === Object.keys(CHECKS).length) for (const k of baseKinds(BASE)) if (!(k in CHECKS)) dropKind(BASE, k);
      const added = diffs.flatMap(({ d }) => (mode === "accept" ? d.added.map((a) => `  + ${describeKey(d.kind, a.key)}: ${a.what}`) : []));
      const removed = diffs.reduce((n, { d }) => n + d.removed.length, 0);
      process.stdout.write(`GLITCH_BASELINE=${mode}: ${removed} key(s) removed or come down${added.length ? `, ${added.length} added:\n${added.join("\n")}` : ""}\n`);
    }
    if (lines.length) process.stdout.write(`The scan against its base (all in reports/glitch-scan-diff.txt):\n${diffs.flatMap(({ d }) => formatDiff(d)).join("\n")}\n`);
    // The hits per cell of the map's coverage register (docs/mapa-pokrycie.md), for its report: the whole scan's.
    if (!scope.tiles) writeFileSync("reports/map-coverage-hits.json", JSON.stringify(hitsPerCell(found, MAP_CHUNKS), null, 2));
  });
  const title = (k: string) => `finds no new place of ${k} (baseline/${k}.txt)`;
  const CITY_KINDS = ["fill-on-green", "lawn-strip-on-paving", "lawn-on-leafoff-paving", "fill-area-mismatch", "fill-gap"];
  // The kinds computed in a process of their own start it here, cold, for the kinds' tests before
  // theirs to run meanwhile: only when their test runs (not filtered out with `-t`).
  // Vitest takes the hook's fixtures from a pattern in its first argument, the suite in its second.
  // eslint-disable-next-line no-empty-pattern
  beforeAll(({}, suite) => {
    const runs = (k: string) => suite.tasks.some((t) => t.name === title(k) && t.mode === "run");
    if (MADE.some(runs)) startMade();
    // The generated city the fill kinds share (cold in CI: about 9 s on main), here once for all of
    // them rather than in whichever of their tests runs first (`fill-on-green` paid for it, #983, #995).
    for (const k of CITY_KINDS) if (!(k in CHECKS)) throw new Error(`no kind ${k} in the scan`);
    if (CITY_KINDS.some(runs)) generatedCity();
  }, 20_000);
  // The same for what one slow kind (or a few) reads of the whole city, each table in a hook of its own, so it leaves the
  // kind's test only its own check (G-2118: laid in the test, these took it past 60% of the limit on slow CI runners).
  const PREPARED: readonly (readonly [readonly string[], () => unknown])[] = [
    [["sign-in-cornice", "prop-in-cornice", "prop-in-door-frame", "prop-in-balcony"], cityTrim],
    [["cable-low"], laidCables],
    [["paving-overlap-step"], PAVING_LAID],
  ];
  for (const [kinds, prepare] of PREPARED) {
    for (const k of kinds) if (!(k in CHECKS)) throw new Error(`no kind ${k} in the scan`);
    // eslint-disable-next-line no-empty-pattern
    beforeAll(({}, suite) => {
      if (suite.tasks.some((t) => kinds.some((k) => t.name === title(k)) && t.mode === "run")) prepare();
    }, 20_000);
  }
  for (const [k, check] of Object.entries(CHECKS)) {
    it(title(k), async () => {
      found[k] = await check();
      const keys = scope.within(keysOf(k, found[k], MAP_CHUNKS));
      const base = scope.within(readKind(BASE, k));
      const d = diffKind(k, base, keys);
      diffs.push({ d, keys, base });
      if (mode !== "accept" && fails(d)) expect.fail(`${formatDiff(d).join("\n")}\n(a new place of a glitch: fix it, or take it in on purpose with GLITCH_BASELINE=accept, README.md)`);
    });
  }
  // The process of the kinds finds what this process finds: the same modules loaded by Node through
  // `node-resolve.ts` and its transform of types, not Vite's, and the findings back through
  // `node:v8`. On a chunk (a slope by the steps of Podzamcze, 11 findings), against the whole
  // city's findings the kind's test awaited: no second process.
  it("finds in the kinds' own process the walk-blocked of a chunk this process finds (scan-cache.ts)", async () => {
    const chunk = "podzamcze-1-0";
    const own = cityWalkBlocked(chunk);
    expect(own.length).toBeGreaterThan(0);
    expect((await madeFindings("walk-blocked")).filter((f) => f.what.startsWith(`${chunk} `))).toEqual(own);
  });
  // After every kind has run: a cell of the coverage register is `czyste` only with no hit of the scan in it.
  it("holds no hit in a cell the coverage register calls czyste (docs/mapa-pokrycie.json)", () => {
    if (scope.tiles || Object.keys(found).length < Object.keys(CHECKS).length) return;
    const register = JSON.parse(readFileSync(join(__dirname, "../../../docs/mapa-pokrycie.json"), "utf8")) as CoverageRegister;
    expect(registerProblems(register, MAP_CHUNKS, hitsPerCell(found, MAP_CHUNKS))).toEqual([]);
  });
});
