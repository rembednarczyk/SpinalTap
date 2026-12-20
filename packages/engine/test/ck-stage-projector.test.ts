import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { type GameClock, hm } from "@seki/core";
import { SCREEN, STAGE, STAGE_SPOTS, type StageShow, stageShow } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { type AbstractMesh, Scene, Vector3 } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { CkStageView } from "../src/renderer/ck-stage/ck-stage-view";

/**
 * The cinema's projector on its cart before Centrum Kultury is wheeled out only for the film (G-1846, as the loungers
 * in G-1830; ADR-0111 §3: the cinema in the evening, 19 to 24 on its days): by day the side busker plays 1.5 m off its
 * cart. While it is out, its projectionist stands at it and everyone else of the programme keeps clear of it.
 */

const SEED = 11;
const DAY = 86400;
const at = (day: number, hour: number, minute = 0): GameClock => ({ seconds: (day - 1) * DAY + hm(hour, minute) * 60 });
/** Who else is on the square while the projector is out keeps this far off its cart (m): the cart's half and a body. */
const CLEAR = 1.5;

/** The projectionist's place and the cart before it, towards the picture: where the simulation's role stands, not the plan's constant. */
const projectionist = () => STAGE_SPOTS.find((s) => s.id === "ck-projectionist")!;
const cartAt = () => {
  const p = projectionist().at;
  const yaw = Math.atan2(SCREEN.x - p.x, SCREEN.z - p.z);
  return { x: p.x + Math.sin(yaw) * 0.75, y: p.y, z: p.z + Math.cos(yaw) * 0.75 };
};
const offCart = (x: number, z: number): number => Math.hypot(cartAt().x - x, cartAt().z - z);

/** Whether the mesh draws the cart: a vertex within 0.5 m of its middle, at its body's height (0.1 to 0.8 m up, under the beam's lens). */
const cartDrawn = (mesh: AbstractMesh): boolean => {
  const v = mesh.getVerticesData("position");
  if (!v) return false;
  const w = mesh.computeWorldMatrix(true);
  const c = cartAt();
  for (let i = 0; i < v.length; i += 3) {
    const q = Vector3.TransformCoordinates(new Vector3(v[i]!, v[i + 1]!, v[i + 2]!), w);
    if (Math.hypot(q.x - c.x, q.z - c.z) < 0.5 && q.y - c.y > 0.1 && q.y - c.y < 0.8) return true;
  }
  return false;
};

/** The day whose afternoon has the busker and the juggler at the side and whose evening is the film. */
const sideThenFilm = (): number => {
  for (let day = 1; day <= 60; day++) {
    if (stageShow(SEED, at(day, 18, 59))?.acts.join("+") === "buskers+circus" && stageShow(SEED, at(day, 19))?.acts.includes("cinema")) return day;
  }
  throw new Error("no day with the side acts and the film");
};

const square = () => {
  const scene = new Scene(new NullEngine());
  const materials = new ToonMaterials(scene);
  const view = new CkStageView(() => scene, () => materials);
  const projector = (clock: GameClock, city = true): { out: boolean; show: StageShow | null } => {
    const show = stageShow(SEED, clock);
    view.set(show?.acts ?? null);
    view.frame({ x: STAGE.x, z: STAGE.z }, 1 / 60, city);
    return { out: scene.meshes.some((m) => m.isEnabled() && cartDrawn(m)), show };
  };
  return { projector, dispose: () => scene.dispose() };
};

describe("the cinema's projector before Centrum Kultury (G-1846)", () => {
  it("is out from 19:00 on a film's evening to midnight, not by day nor just before nor after", () => {
    const day = sideThenFilm();
    const sq = square();
    for (const [h, m] of [[9, 0], [12, 0], [15, 30], [18, 59], [0, 0]] as const) {
      expect(sq.projector(at(h === 0 ? day + 1 : day, h, m)).out, `${h}:${m}`).toBe(false);
    }
    for (const [h, m] of [[19, 0], [21, 0], [23, 59]] as const) expect(sq.projector(at(day, h, m)).out, `${h}:${m}`).toBe(true);
    // Out of the city (no map city, a closed hall) it goes with the rest of the square, the film on or not.
    expect(sq.projector(at(day, 21), false).out).toBe(false);
    sq.dispose();
  });

  it("would stand by the side busker just before the film: it plays under 1.5 m off the cart at 18:59", () => {
    const day = sideThenFilm();
    const sq = square();
    const before = sq.projector(at(day, 18, 59));
    expect(before.out).toBe(false);
    expect(Math.min(...before.show!.artists.map((a) => offCart(a.spot.at.x, a.spot.at.z)))).toBeLessThan(CLEAR);
    sq.dispose();
  });

  it("is not out on an evening of the holo show", () => {
    const sq = square();
    let holo = 0;
    for (let day = 1; day <= 30; day++) {
      const l = sq.projector(at(day, 20));
      if (!l.show!.acts.includes("holo")) continue;
      holo++;
      expect(l.out, `day ${day}`).toBe(false);
    }
    expect(holo).toBeGreaterThan(0);
    sq.dispose();
  });

  it(`while out, has its projectionist at it and everyone else of the programme at least ${CLEAR} m off, at every quarter hour of 30 days`, () => {
    const sq = square();
    let out = 0;
    let closest = Infinity;
    for (let day = 1; day <= 30; day++) {
      for (let q = 0; q < 96; q++) {
        const l = sq.projector(at(day, Math.floor(q / 4), (q % 4) * 15));
        if (!l.out) continue;
        out++;
        expect(l.show, `day ${day} q ${q}`).not.toBeNull();
        const roles = l.show!.artists.map((a) => a.spot);
        expect(roles.filter((s) => s.id === "ck-projectionist")).toHaveLength(1);
        for (const s of [...roles.filter((r) => r.id !== "ck-projectionist"), ...l.show!.audience]) closest = Math.min(closest, offCart(s.at.x, s.at.z));
      }
    }
    expect(out).toBeGreaterThan(0);
    expect(closest).toBeGreaterThanOrEqual(CLEAR);
    sq.dispose();
  });
});
