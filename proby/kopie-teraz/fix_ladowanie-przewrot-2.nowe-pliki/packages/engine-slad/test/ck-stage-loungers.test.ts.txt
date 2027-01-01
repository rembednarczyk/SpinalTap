import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { type GameClock, hm } from "@seki/core";
import { CINEMA_SEAT, STAGE, type StageShow, stageShow } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { type AbstractMesh, Scene, Vector3 } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { loungerPlaces } from "../src/renderer/ck-stage/ck-stage-plan";
import { CkStageView } from "../src/renderer/ck-stage/ck-stage-view";

/**
 * The cinema's loungers before Centrum Kultury are set out only for the film (G-1830, ADR-0111 §3: the cinema in the
 * evening, 19 to 24 on its days): by day their places are the stage's, the side busker and juggler play 1.4 to 1.8 m off
 * them. While they are out, whoever else is on the square stands clear of every lounger.
 */

const SEED = 11;
const DAY = 86400;
const at = (day: number, hour: number, minute = 0): GameClock => ({ seconds: (day - 1) * DAY + hm(hour, minute) * 60 });
/** Who stands on the square while the loungers are out keeps this far off each lounger's place (m): its frame and a body. */
const CLEAR = 1.5;

const nearestLounger = (x: number, z: number): number => Math.min(...loungerPlaces().map((p) => Math.hypot(p.x - x, p.z - z)));

/** The day whose afternoon has the busker and the juggler at the side and whose evening is the film. */
const sideThenFilm = (): number => {
  for (let day = 1; day <= 60; day++) {
    if (stageShow(SEED, at(day, 18, 59))?.acts.join("+") === "buskers+circus" && stageShow(SEED, at(day, 19))?.acts.includes("cinema")) return day;
  }
  throw new Error("no day with the side acts and the film");
};

/** Whether the mesh draws a seat at the place: a vertex within 0.5 m of it, at a sitter's hips (0.2 to 1 m up). */
const seatDrawn = (mesh: AbstractMesh, p: { readonly x: number; readonly y: number; readonly z: number }): boolean => {
  const v = mesh.getVerticesData("position");
  if (!v) return false;
  const w = mesh.computeWorldMatrix(true);
  for (let i = 0; i < v.length; i += 3) {
    const q = Vector3.TransformCoordinates(new Vector3(v[i]!, v[i + 1]!, v[i + 2]!), w);
    if (Math.hypot(q.x - p.x, q.z - p.z) < 0.5 && q.y - p.y > 0.2 && q.y - p.y < 1) return true;
  }
  return false;
};

const square = () => {
  const scene = new Scene(new NullEngine());
  const materials = new ToonMaterials(scene);
  const view = new CkStageView(() => scene, () => materials);
  const loungers = (clock: GameClock): { out: boolean; seat: boolean; show: StageShow | null } => {
    const show = stageShow(SEED, clock);
    view.set(show?.acts ?? null);
    view.frame({ x: STAGE.x, z: STAGE.z }, 1 / 60, true);
    const out = loungerPlaces().every((p) => scene.meshes.some((m) => m.isEnabled() && seatDrawn(m, p)));
    return { out, seat: view.seatAt(CINEMA_SEAT.at.x, CINEMA_SEAT.at.z), show };
  };
  return { loungers, dispose: () => scene.dispose() };
};

describe("the cinema's loungers before Centrum Kultury (G-1830)", () => {
  it("are out from 19:00 on a film's evening to midnight, not by day nor just before", () => {
    const day = sideThenFilm();
    const sq = square();
    for (const [h, m] of [[9, 0], [12, 0], [15, 30], [18, 59], [0, 0]] as const) {
      const l = sq.loungers(at(h === 0 ? day + 1 : day, h, m));
      expect(l.out, `${h}:${m}`).toBe(false);
      expect(l.seat, `${h}:${m}`).toBe(false);
    }
    for (const [h, m] of [[19, 0], [21, 0], [23, 59]] as const) {
      const l = sq.loungers(at(day, h, m));
      expect(l.out, `${h}:${m}`).toBe(true);
      expect(l.seat, `${h}:${m}`).toBe(true);
    }
    sq.dispose();
  });

  it("would stand among the side busker and juggler just before the film: they play under 2 m off a lounger at 18:59", () => {
    const day = sideThenFilm();
    const sq = square();
    const before = sq.loungers(at(day, 18, 59));
    expect(before.out).toBe(false);
    const near = before.show!.artists.map((a) => nearestLounger(a.spot.at.x, a.spot.at.z));
    expect(near).toHaveLength(2);
    for (const d of near) expect(d).toBeLessThan(2);
    sq.dispose();
  });

  it("are not out on an evening of the holo show", () => {
    const sq = square();
    let holo = 0;
    for (let day = 1; day <= 30; day++) {
      const l = sq.loungers(at(day, 20));
      if (!l.show!.acts.includes("holo")) continue;
      holo++;
      expect(l.out, `day ${day}`).toBe(false);
    }
    expect(holo).toBeGreaterThan(0);
    sq.dispose();
  });

  it(`while out, leave every artist and standing spectator of the programme at least ${CLEAR} m clear, at every quarter hour of 30 days`, () => {
    const sq = square();
    let out = 0;
    let closest = Infinity;
    for (let day = 1; day <= 30; day++) {
      for (let q = 0; q < 96; q++) {
        const l = sq.loungers(at(day, Math.floor(q / 4), (q % 4) * 15));
        if (!l.out) continue;
        out++;
        const standing = [...l.show!.artists.map((a) => a.spot), ...(l.show!.acts.includes("cinema") ? [] : l.show!.audience)];
        expect(standing.length).toBeGreaterThan(0);
        for (const s of standing) closest = Math.min(closest, nearestLounger(s.at.x, s.at.z));
      }
    }
    expect(out).toBeGreaterThan(0);
    expect(closest).toBeGreaterThanOrEqual(CLEAR);
    sq.dispose();
  });
});
