import { STANDING_LAMPS, type StreetPropKind, TREE_SPECIES, barrierVariant, siteCraneVariant, siteFenceVariant, siteScaffoldVariant, grateVariant, graffitiVariant, plateVariant, stickerVariant } from "@seki/core";
import type { RenderQuality } from "../../npr/quality";
import { GROWN_LEAVES, PHONE_LEAVES, THICK_LEAVES, shaped } from "./tree-plan";
import { MeshSink } from "../mesh-sink";
import { decalModel } from "./decal-models";
import { busShelter, busStop, cafeGarden, farMonument, fountainJets, kiosk, marketStall, monument, ticketMachine, vendingMachine } from "./prop-civic";
import { atm, bikeRackWithBikes, container, foodCart, hydrant } from "./prop-e2";
import { farTree, hangingBasket, planter, shrubs, tree } from "./prop-green";
import { doorOfShape } from "./prop-door";
import { barrierModel } from "./barrier-models";
import { grownShrub } from "./plants-grown";
import { siteModel } from "./construction";
import { figureStandIn } from "./figure-models";
import { clutterStandIn } from "./clutter-stand-in";
import { foodStall, marketGoods } from "./prop-market";
import { glow, paint, v3 } from "./prop-kit";
import { type PropLight, type PropModel, floodlight, lampCandelabra, lampModernPole, lampPark, lampPastoral, lampRoad, lampWallLantern } from "./prop-lamps";
import { onWall } from "./prop-lamp-mount";
import { LEAFY_STYLE, MONUMENT_SHAPE, PROP_SHAPES, grownOf, treeSpeciesOf, treeStyleOf } from "./prop-shapes";
import { GOAT_PHONE, koziolek } from "./koziolek";
import { aFrameSign, advertisingColumn, bench, bikeStation, bollard, bollardChain, bollardChainLow, bollardLow, cctv, flagpole, graniteBlock, manhole, streetCabinet, streetPlate, trafficSignal, trolleyPole, wasteBin } from "./prop-street";

export type { PropLight, PropModel };

const plain = (sink: MeshSink): PropModel => ({ sink, lights: [] });

/** The detailed model of every kind and shape (ADR-0047), in its own frame: front +z, foot at the origin. */
const MODELS: Readonly<Record<StreetPropKind, (shape: number) => PropModel>> = {
  // A standing lamp's shape is the low wall it stands on, its crown, kind and material (G-1122, `shapeOf`): 0 on the ground.
  "lamp-pastoral": (s) => onWall(lampPastoral(), s, "lamp-pastoral"),
  "lamp-wall-lantern": (s) => lampWallLantern(s),
  "lamp-candelabra": (s) => onWall(lampCandelabra(), s, "lamp-candelabra"),
  "lamp-modern-pole": (s) => onWall(lampModernPole(), s, "lamp-modern-pole"),
  "lamp-road": (s) => onWall(lampRoad(), s, "lamp-road"),
  "lamp-park": (s) => onWall(lampPark(), s, "lamp-park"),
  floodlight: () => floodlight(),
  bench: (s) => plain(bench(s)),
  bollard: () => plain(bollard()),
  tree: (s) => plain(tree(s)),
  shrubs: () => plain(shrubs()),
  planter: () => plain(planter()),
  "hanging-basket": () => plain(hangingBasket()),
  "waste-bin": (s) => plain(wasteBin(s)),
  "bike-rack": (s) => plain(bikeRackWithBikes(s)),
  "bike-station": () => plain(bikeStation()),
  "advertising-column": (s) => plain(advertisingColumn(s)),
  "a-frame-sign": () => plain(aFrameSign()),
  "street-plate": (s) => plain(streetPlate(s)),
  "street-cabinet": () => plain(streetCabinet()),
  manhole: () => plain(manhole()),
  "granite-block": () => plain(graniteBlock()),
  flagpole: (s) => plain(flagpole(s)),
  "traffic-signal": () => plain(trafficSignal()),
  "bus-shelter": () => plain(busShelter()),
  "bus-stop": () => plain(busStop()),
  "ticket-machine": () => plain(ticketMachine()),
  "vending-machine": (s) => plain(vendingMachine(s)),
  kiosk: () => plain(kiosk()),
  "cafe-garden": (s) => plain(cafeGarden(s)),
  "market-stall": (s) => plain(marketStall(s)),
  "trolley-pole": () => plain(trolleyPole()),
  "fountain-jets": () => plain(fountainJets()),
  monument: (s) => plain(monument(s)),
  artwork: (s) => plain(monument(s)),
  cctv: () => plain(cctv()),
  atm: () => plain(atm()),
  hydrant: () => plain(hydrant()),
  "food-cart": () => plain(foodCart()),
  container: (s) => plain(container(s)),
  "market-goods": (s) => plain(marketGoods(s)),
  "food-stall": () => plain(foodStall()),
  // ADR-0058 stage 6: the decals; the city builds each from its variant (`decal-models.ts`), these are their layout 0.
  graffiti: () => plain(decalModel("graffiti", graffitiVariant({ design: 0, width: 1.6, height: 0.8, lift: 0.3 }))!),
  "house-plate": () => plain(decalModel("house-plate", plateVariant({ number: 12, letter: 1, lift: 2.2 }))!),
  sticker: () => plain(decalModel("sticker", stickerVariant({ design: 0, host: 0, face: 0, lift: 1.5 }))!),
  "drain-grate": () => plain(decalModel("drain-grate", grateVariant({ casting: 0, slopeX: 0, slopeZ: 0 }))!),
  // A 1.2 x 2.3 m door of the model; the city bakes each door at its own size (`door-models.ts`).
  door: (s) => plain(doorOfShape(s)),
  // ADR-0058 stage 8: the city bakes a still figure only as a model of `crowd-props.glb` (`figure-models.ts`); this is the gallery's stand-in.
  figure: () => plain(figureStandIn()),
  // ADR-0077: the city bakes each barrier piece at its own length and height (`barrier-models.ts`); this is the gallery's 2 m wall.
  barrier: () => plain(barrierModel(barrierVariant({ kind: "wall", length: 2, height: 1, rise: 0, material: "plain" }), "high")),
  // ADR-0087 stage 1: the city bakes each building site's piece at its own variant (`construction/`); these are a panel with its ad, the gate, the board, a cabin.
  "site-fence": () => plain(siteModel("site-fence", siteFenceVariant({ length: 2.5, rise: 0, ad: 0, led: 0 }), "high")),
  "site-gate": () => plain(siteModel("site-gate", 0, "high")),
  "site-board": () => plain(siteModel("site-board", 0, "high")),
  "site-cabin": () => plain(siteModel("site-cabin", 0, "high")),
  // Stage 2: a crane 24 m high with a 30 m jib, a scaffold 8 m long and 10 m high with its banner.
  "site-crane": () => plain(siteModel("site-crane", siteCraneVariant({ height: 24, jib: 30, phase: 0 }), "high")),
  "site-scaffold": () => plain(siteModel("site-scaffold", siteScaffoldVariant({ length: 8, height: 10, rise: 0, banner: 0 }), "high")),
  // ADR-0096: the city bakes the odds and ends only as models of `extra-props.glb` (`clutter-models.ts`); this is the gallery's stand-in.
  clutter: (s) => plain(clutterStandIn(s)),
  // ADR-0098: the rooms' detail is only its models of `room-detail-props.glb` (`room-detail-models.ts`); the gallery's stand-in.
  "room-detail": (s) => plain(clutterStandIn(s)),
};

/** Every kind of the contract, in the order of `StreetPropKind` (the gallery's row). */
export const PROP_KINDS = Object.keys(MODELS) as StreetPropKind[];

const cache = new Map<string, PropModel>();

/** A kind's shape as its model reads it: a standing lamp's whole (its wall's crown, `shapeOf`), else one of its `PROP_SHAPES`. */
const modelShape = (kind: StreetPropKind, shape: number): number => (STANDING_LAMPS.has(kind) ? shape : shape % (PROP_SHAPES[kind] ?? 1));

/** Builds a kind's shape afresh (tests: the same shape gives the same geometry). */
export const buildPropModel = (kind: StreetPropKind, shape: number): PropModel => MODELS[kind](modelShape(kind, shape));

/** The detailed model of a kind's shape; built once, the same for the same shape. */
export const propModel = (kind: StreetPropKind, shape: number): PropModel => {
  const s = modelShape(kind, shape);
  const key = `${kind}:${s}`;
  let m = cache.get(key);
  if (!m) {
    m = buildPropModel(kind, s);
    cache.set(key, m);
  }
  return m;
};

let lowBollard: MeshSink | null = null;
const phoneTrees = new Map<number, MeshSink>();
let phoneGoat: MeshSink | null = null;

/** The phones' Koziołek on its plinth: the same goat, coarser (`GOAT_PHONE`). */
const phoneKoziolek = (): MeshSink => {
  const sink = new MeshSink();
  koziolek(sink, GOAT_PHONE);
  return sink;
};
/**
 * The phones' near tree (quality `low`): the game's original tree of the species, a few hundred
 * triangles, whatever the tree's style (LOD by quality, `docs/zasady-lokacji.md` §9). The leafy
 * tree, even with fewer leaves, took the phone scenes over their triangle ceilings
 * (`tools/perf-budgets.json`: W-3 515 thousand of 270, the deptak 1.66 million of 1.2).
 */
const phoneTree = (shape: number): MeshSink => {
  const classic = (shape % TREE_SPECIES) + TREE_SPECIES;
  let m = phoneTrees.get(classic);
  if (!m) phoneTrees.set(classic, (m = tree(classic)));
  return m;
};

const grown = new Map<string, MeshSink>();
/** The generator's plants of the full look, past their kinds' `PROP_SHAPES` (`toWorld`): its trees, their leaves lit by the street, and its shrubs. */
const grownModel = (kind: "tree" | "shrubs", shape: number): MeshSink => {
  const key = `${kind}:${shape}`;
  let m = grown.get(key);
  if (!m) grown.set(key, (m = kind === "tree" ? tree(shape, shaped(GROWN_LEAVES, treeSpeciesOf(shape))) : grownShrub(shape - 1)));
  return m;
};

const ownTrees = new Map<string, MeshSink>();
/** The full look's own trees by the clinic (`LEAFY_STYLE`), in leaves on the phones too: half as many triangles there, three to five thousand a tree. */
const ownTree = (shape: number, quality: RenderQuality): MeshSink => {
  const key = `${shape}:${quality === "low"}`;
  let m = ownTrees.get(key);
  if (!m) ownTrees.set(key, (m = tree(shape, shaped(quality === "low" ? PHONE_LEAVES : THICK_LEAVES, treeSpeciesOf(shape)))));
  return m;
};

/**
 * The mesh a near block bakes for a piece: its detailed model, but for the phones' bollards
 * (quality `low`), which take the post of about a hundred vertices (`bollardLow`), and their
 * trees, the original ones.
 */
export const nearModel = (kind: StreetPropKind, shape: number, quality: RenderQuality): MeshSink => {
  if (kind === "bollard" && quality === "low") return (lowBollard ??= bollardLow());
  if (kind === "tree" && treeStyleOf(shape) === LEAFY_STYLE) return ownTree(shape, quality);
  if (kind === "tree" && quality === "low") return phoneTree(shape);
  // The phones keep the shrubs' three blobs too.
  if ((kind === "tree" && grownOf(shape) !== null) || (kind === "shrubs" && shape > 0 && quality !== "low")) return grownModel(kind, shape);
  // The Koziołek in its coarse sweep on phones (LOD by quality, as the trees).
  if ((kind === "monument" || kind === "artwork") && shape === MONUMENT_SHAPE.koziolek && quality === "low") return (phoneGoat ??= phoneKoziolek());
  return propModel(kind, shape).sink;
};

const chains = new Map<string, MeshSink>();

/**
 * A bollard's chain ending `end` metres from the post (G-032), built once per centimetre: of links
 * but on phones (quality `low`), where it is two crossed strips (`bollardChainLow`).
 */
export const chainModel = (end: number, quality: RenderQuality = "high"): MeshSink => {
  const cm = Math.round(end * 100);
  const low = quality === "low";
  const key = `${low ? "low" : "links"}:${cm}`;
  let m = chains.get(key);
  if (!m) {
    m = low ? bollardChainLow(cm / 100) : bollardChain(cm / 100);
    chains.set(key, m);
  }
  return m;
};

/** A far lamp: a post up to its highest light and a lit block at every light. */
const farLamp = (model: PropModel, wall: boolean): MeshSink => {
  const sink = new MeshSink();
  const top = Math.max(...model.lights.map((l) => l.at.y));
  if (!wall) sink.box(v3(0, top / 2 - 0.1, 0), 0.16, top + 0.2, 0.16, paint("#1c1e22"), { bottom: false });
  for (const l of model.lights) {
    if (Math.hypot(l.at.x, l.at.z) > 0.2) sink.box(v3(l.at.x / 2, l.at.y + 0.25, l.at.z / 2), Math.abs(l.at.x) + 0.08, 0.08, Math.abs(l.at.z) + 0.08, paint("#1c1e22"));
    sink.box(l.at, 0.32, 0.36, 0.32, glow(l.color));
  }
  return sink;
};

const farTrees = new Map<number, MeshSink>();

/** A species' far tree, built once: the phones' detail tiles ask for it several times a tree (`Placement.model`, G-2132). */
const farTreeModel = (shape: number): MeshSink => {
  const species = treeSpeciesOf(shape);
  let m = farTrees.get(species);
  if (!m) farTrees.set(species, (m = farTree(species)));
  return m;
};

/**
 * The simplified model of tall kinds for the far mesh (trees, lamps, monuments, masts), or null
 * for kinds that are not drawn far away.
 */
export const farModel = (kind: StreetPropKind, shape: number): MeshSink | null => {
  if (kind === "tree") return farTreeModel(shape);
  if (kind.startsWith("lamp-")) return farLamp(propModel(kind, shape), kind === "lamp-wall-lantern");
  if (kind === "monument") return farMonument(shape);
  if (kind === "flagpole" || kind === "trolley-pole") {
    const h = kind === "flagpole" ? (shape === 1 ? 35 : 8.5) : 8;
    const sink = new MeshSink();
    sink.box(v3(0, h / 2 - 0.1, 0), 0.2, h + 0.2, 0.2, paint("#9ca1a7"), { bottom: false });
    return sink;
  }
  return null;
};
