import type { StreetPropKind } from "@seki/core";
import { groundY } from "@seki/sim";
import type { KitModel } from "../city-kit-data";
import { type CityProps, type PropXform, addPropToSink, pointSeed, propHash } from "../city-props";
import type { MeshSink } from "../mesh-sink";
import { bakeMarketDressing, pieceXform } from "./market-models";
import { type WorldProp, bake } from "./prop-batch";
import { RACK_SHAPES, RACK_SLOTS, bikeRackWithBikes } from "./prop-e2";
import { PROP_SHAPES } from "./prop-shapes";
import { bikeRack } from "./prop-street";
import { type BikeTilt, type GroundAt, bikeTilt, tiltXform } from "./rack-tilt";

export { hasLanterns, lanternModel, lanternXforms, pieceXform } from "./market-models";

/**
 * Street furniture drawn as CC-BY models of `street-props.glb` (ADR-0063, the second Sketchfab pack,
 * docs/plany/assety-paczka-2.md, tools/city_street.py): drinks machines, ticket machines and the
 * cameras on their masts take a model of their kind once the props files have loaded, and one
 * market stall in three gets two paper lanterns under its canopy (`market-models.ts`). Each model was fitted into its kind's solid
 * (sim `content/lublin/furniture.ts`) when it was baked, and stands where the procedural piece stood,
 * so the simulation does not change. Baked into the street furniture's block mesh like the poles:
 * vertices, not draw calls. Pure functions of the pieces.
 *
 * ADR-0058 stage 2 adds cash machines, hydrants, planters, food carts and containers (CC0 and CC-BY) the same way,
 * and the bikes and scooters parked across a bike rack's hoops (`RACK_SHAPES`), the hoops staying
 * procedural; these kinds' solids came with them. Stage 3 adds the market's stock and the food
 * booths of `market-props.glb`, and the stalls' dressing (`market-models.ts`).
 */

/** Kinds with models of their own in the props files; the style of a model is its kind. */
const MODEL_KINDS: ReadonlySet<StreetPropKind> = new Set(["vending-machine", "ticket-machine", "cctv", "atm", "hydrant", "planter", "food-cart", "container", "market-goods", "food-stall"]);

/**
 * A piece's model of the props files, or null: no file, or a kind without one. A kind with shapes
 * (the drinks machines' liveries) takes the model by its shape, so the shapes side by side differ;
 * one without, by its position.
 */
export const streetModel = (props: CityProps | null, p: WorldProp): KitModel | null => {
  const pool = props && MODEL_KINDS.has(p.prop) ? (props.byStyle.get(p.prop) ?? []) : [];
  const pick = (PROP_SHAPES[p.prop] ?? 1) > 1 ? p.shape : propHash(pointSeed(p), 70);
  return pool.length > 0 ? (pool[pick % pool.length] ?? null) : null;
};

let hoops: MeshSink | null = null;

/** The bike and the scooter parked at the racks, or null without them. */
const parked = (props: CityProps) => {
  const bike = props.byStyle.get("parked-bike")?.[0];
  const scooter = props.byStyle.get("parked-scooter")?.[0];
  return bike && scooter ? { bike, scooter } : null;
};

/** The tilt of each slot's bike of a rack on the ground under its wheels (`rack-tilt.ts`, G-1019). */
export const rackTilts = (rack: WorldProp, ground: GroundAt = groundY): BikeTilt[] => RACK_SLOTS.map((x) => bikeTilt(rack, x, ground));

/** The xforms and models of what a rack's shape parks across its hoops, on the ground under their wheels (none without the models). */
export const rackXforms = (props: CityProps | null, rack: WorldProp, ground: GroundAt = groundY): { model: KitModel; xf: PropXform }[] => {
  const models = props ? parked(props) : null;
  if (!models || rack.prop !== "bike-rack") return [];
  const tilts = rackTilts(rack, ground);
  return (RACK_SHAPES[rack.shape] ?? RACK_SHAPES[0]!).flatMap((slot, i) =>
    slot ? [{ model: models[slot], xf: tiltXform(pieceXform(rack, { x: RACK_SLOTS[i]!, y: 0, z: 0 }), rack, tilts[i]!) }] : [],
  );
};

/** Bakes a bike rack: its hoops with the parked bikes of the props files, or the procedural ones without them (phones), each on the ground under its wheels. */
export const bakeRack = (sink: MeshSink, props: CityProps | null, rack: WorldProp, ground: GroundAt = groundY): void => {
  const bikes = rackXforms(props, rack, ground);
  if (!props || bikes.length === 0) {
    bake(sink, bikeRackWithBikes(rack.shape, rackTilts(rack, ground)), rack);
    return;
  }
  hoops ??= bikeRack();
  bake(sink, hoops, rack);
  for (const b of bikes) addPropToSink(sink, props, b.model, b.xf);
};

/**
 * Bakes a piece as its model (true: it stands in for the procedural one) or a stall with its
 * dressing (true); false for the rest, which keep their procedural model. Racks: `bakeRack`.
 */
export const bakeStreetModel = (sink: MeshSink, props: CityProps, p: WorldProp): boolean => {
  const m = streetModel(props, p);
  if (m) {
    addPropToSink(sink, props, m, pieceXform(p));
    // A booth's lanterns over its model.
    bakeMarketDressing(sink, props, p);
    return true;
  }
  return bakeMarketDressing(sink, props, p);
};
