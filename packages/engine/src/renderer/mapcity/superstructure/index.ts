import type { MeshSink } from "../../mesh-sink";
import type { FacadeFrame, Wall } from "../facade-frame";
import type { PropPlacer } from "../facade-props";
import { BIG_DISH_ROOF, streetSide } from "../vertical-plan";
import { superColorsOf, superDesignOf } from "./assigned";
import { type Level, type Sinks, SuperFrame, type Pt, superFront, superSite } from "./frame";
import type { Ledger } from "./load";
import { slope } from "./parts";
import type { Envelope } from "./types/kind";

/**
 * The superstructures of 2077 (ADR-0143, P3b, `?look=elewacje`) as the cells take them: the detailed or the phone's house
 * in the near mesh, its outline in the far one, its ad and the bloom of its light in the sign mesh. Each function says
 * whether the building has one; without one the caller goes on with the tiers of `vertical-plan.ts`.
 */

/** Draws the superstructure of a building into `sinks`; false: it has none. */
export const drawSuper = (sinks: Sinks, f: FacadeFrame, level: Level, ledger: Ledger | null = null): boolean => {
  const d = superDesignOf(f);
  const site = d && superSite(f);
  if (!d || !site) return false;
  const fr = new SuperFrame(sinks, site, level, ledger);
  if (d.slope && fr.full) {
    const { u0, u1, back, out, high, behind } = d.slope;
    slope(fr, u0, u1, back, out, high, behind?.[0], behind?.[1]);
    fr.bed = high;
  }
  d.draw(fr, superColorsOf(f, d), f.b.rise ?? 0, superFront(f)?.bay ?? 3);
  return true;
};

/** What hangs and stands on the superstructure of a building; null: it has none. */
export const superEnvelope = (f: FacadeFrame): Envelope | null => {
  const d = superDesignOf(f);
  const front = d && superFront(f);
  return front ? d.envelope(front.length, superColorsOf(f, d), f.b.rise ?? 0, front.bay) : null;
};

/** The near superstructure and the props on its roof (`place`, ADR-0058). */
export const planNearSuper = (sink: MeshSink, f: FacadeFrame, lite: boolean, place?: PropPlacer): boolean => {
  if (!drawSuper({ solid: sink, signs: null }, f, lite ? "medium" : "full")) return false;
  const out = streetSide(f);
  const pad = superEnvelope(f)?.roofPad;
  const site = superSite(f);
  if (!pad || !place || !out || !site) return true;
  const fr = new SuperFrame({ solid: null, signs: null }, site, "full");
  const at = (a: number, b: number) => fr.world([pad.u0 + (pad.u1 - pad.u0) * a, pad.v, pad.w0 + (pad.w1 - pad.w0) * b] as Pt);
  if (pad.big) {
    place({ kind: "dish-big", at: fr.world([pad.big.u, pad.v, pad.big.w]), out });
    return true;
  }
  place({ kind: "dish-roof", at: at(0.32, 0.3), out });
  place({ kind: "antenna", at: at(0.6, 0.15), out });
  if (pad.u1 - pad.u0 >= BIG_DISH_ROOF && pad.w1 - pad.w0 >= BIG_DISH_ROOF) place({ kind: "dish-big", at: at(0.5, 0.78), out });
  return true;
};

/** The far one: the outline and the heart's light. */
export const planFarSuper = (sink: MeshSink, f: FacadeFrame): boolean => drawSuper({ solid: sink, signs: null }, f, "far");

/** Its ad and the bloom of its light, in the cell's sign mesh; the bloom not on a phone. */
export const planSuperSigns = (signs: MeshSink, f: FacadeFrame, lite: boolean): boolean => {
  if (!drawSuper({ solid: null, signs }, f, lite ? "medium" : "full")) return false;
  const site = superSite(f);
  const ad = superEnvelope(f)?.adWall;
  if (site && ad) new SuperFrame({ solid: null, signs }, site, "full").part("ad").ad(ad.corners, ad.color, ad.cell);
  return true;
};

/** The front under a superstructure of 2077, for what hangs before it over the street. */
export const superFrontWalls = (f: FacadeFrame): readonly Wall[] => {
  const w = superDesignOf(f) && superFront(f);
  return w ? [w] : [];
};
