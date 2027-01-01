import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { CINEMA_SEAT, SCREEN, STAGE } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import type { PointLightDef } from "../src/npr/lighting";
import { ToonMaterials } from "../src/npr/toon-material";
import { CkStageState } from "../src/renderer/ck-stage/ck-stage-lights";
import { FILM_LAMP_KEY, PICTURE, STAGE_LAMP_KEY, filmLamp, lensAt, loungerPlaces, onLounger, pictureCorners, stageLamp, stageLook } from "../src/renderer/ck-stage/ck-stage-plan";
import { CkStageView } from "../src/renderer/ck-stage/ck-stage-view";

/**
 * The square before Centrum Kultury in the picture (ADR-0111 stage 3a): what it shows follows the simulation's
 * programme (the film only while the cinema is on, the stage's light for its acts after dark), its loungers offer a seat.
 */

const fakeMaterials = () => {
  const lights = new Map<string, PointLightDef>();
  return { lights, addLight: (k: string, l: PointLightDef) => void lights.set(k, l), removeLight: (k: string) => void lights.delete(k) };
};

describe("the square before Centrum Kultury in the picture (ADR-0111 stage 3a)", () => {
  it("shows the film only while the cinema is on, at any light", () => {
    for (const day of [0, 0.3, 1]) {
      expect(stageLook(["cinema"], day).film).toBe(true);
      expect(stageLook(["holo"], day).film).toBe(false);
      expect(stageLook(["buskers", "circus"], day).film).toBe(false);
      expect(stageLook(null, day).film).toBe(false);
    }
  });

  it("lights the stage for its acts only after dusk: on just under 0.5, off just over it", () => {
    for (const acts of [["buskers"], ["circus"], ["buskers", "circus"], ["rehearsal", "mural"], ["holo"]] as const) {
      expect(stageLook(acts, 0.49).stageLight, acts.join("+")).toBe(true);
      expect(stageLook(acts, 0.51).stageLight, acts.join("+")).toBe(false);
    }
    // The mural is on the facade and the film has its projector: no stage light for them, nor at night with nothing on.
    expect(stageLook(["mural"], 0).stageLight).toBe(false);
    expect(stageLook(["cinema"], 0).stageLight).toBe(false);
    expect(stageLook(null, 0).stageLight).toBe(false);
  });

  it("puts a lounger at each of the cinema's places, the player's among them, and seats one just within its reach (0.5 m)", () => {
    const places = loungerPlaces();
    expect(places).toHaveLength(4);
    expect(places.some((p) => p.x === CINEMA_SEAT.at.x && p.z === CINEMA_SEAT.at.z)).toBe(true);
    for (const p of places) {
      expect(onLounger(p.x + 0.49, p.z)).toBe(true);
      expect(onLounger(p.x, p.z - 0.51)).toBe(false);
    }
    expect(onLounger(STAGE.x, STAGE.z)).toBe(false);
  });

  it("throws the picture onto the north facade, facing the audience, from the lens over the audience's heads", () => {
    const c = pictureCorners();
    const mid = { x: (c[0].x + c[2].x) / 2, z: (c[0].z + c[2].z) / 2 };
    expect(Math.hypot(mid.x - SCREEN.x, mid.z - SCREEN.z)).toBeLessThan(0.2);
    expect(Math.hypot(c[0].x - c[1].x, c[0].z - c[1].z)).toBeCloseTo(PICTURE.width, 3);
    expect(c[2].y - c[1].y).toBeCloseTo(PICTURE.height, 3);
    // Seen from the audience, the picture's front: its normal points at every lounger.
    const n = { x: -(c[1].z - c[0].z), z: c[1].x - c[0].x };
    for (const p of loungerPlaces()) expect(Math.sign(n.x * (p.x - mid.x) + n.z * (p.z - mid.z))).toBe(Math.sign(n.x * (lensAt().x - mid.x) + n.z * (lensAt().z - mid.z)));
    expect(lensAt().y - CINEMA_SEAT.at.y).toBeGreaterThan(0.8);
  });

  it("registers the film's light while the cinema is on and the stage's after dark, near the eye only", () => {
    const m = fakeMaterials();
    const state = new CkStageState(m);
    const eye = { x: STAGE.x, z: STAGE.z };
    state.set(["cinema"]);
    state.setDaylight(0.1);
    state.update(eye);
    expect(state.lightsOn).toEqual([FILM_LAMP_KEY]);
    state.set(["buskers"]);
    state.update(eye);
    expect(state.lightsOn).toEqual([STAGE_LAMP_KEY]);
    expect([...m.lights.keys()]).toEqual([STAGE_LAMP_KEY]);
    state.setDaylight(0.9);
    state.update(eye);
    expect(m.lights.size).toBe(0);
    state.setDaylight(0.1);
    state.update(eye, false);
    expect(m.lights.size).toBe(0);
    state.set(null);
    state.update(eye);
    expect(m.lights.size).toBe(0);
  });

  it("registers a light just within the scenes' lights' reach of the eye (60 m), not just past it", () => {
    for (const [acts, lamp, key] of [
      [["cinema"], filmLamp(), FILM_LAMP_KEY],
      [["circus"], stageLamp(), STAGE_LAMP_KEY],
    ] as const) {
      const state = new CkStageState(fakeMaterials());
      state.set(acts);
      state.setDaylight(0);
      state.update({ x: lamp.position.x + 59.99, z: lamp.position.z });
      expect(state.lightsOn).toEqual([key]);
      state.update({ x: lamp.position.x + 60.01, z: lamp.position.z });
      expect(state.lightsOn).toEqual([]);
    }
  });

  it("makes its things once the eye comes within 200 m of the square in the city, and shows the film, the loungers and the projector only while it is on", () => {
    const scene = new Scene(new NullEngine());
    const materials = new ToonMaterials(scene);
    const view = new CkStageView(() => scene, () => materials);
    view.set(["cinema"]);
    view.frame({ x: STAGE.x + 200.01, z: STAGE.z }, 0.016, true);
    expect(view.debug.built).toBe(false);
    view.frame({ x: STAGE.x, z: STAGE.z }, 0.016, false);
    expect(view.debug.built).toBe(false);
    expect(view.seatAt(CINEMA_SEAT.at.x, CINEMA_SEAT.at.z)).toBe(false);
    view.frame({ x: STAGE.x + 199.99, z: STAGE.z }, 0.016, true);
    expect(view.debug.built).toBe(true);
    expect(view.seatAt(CINEMA_SEAT.at.x, CINEMA_SEAT.at.z)).toBe(true);
    const film = scene.getMeshByName("ck-stage-film")!;
    const loungers = scene.getMeshByName("ck-stage-loungers")!;
    const projector = scene.getMeshByName("ck-stage-projector")!;
    expect(film.isEnabled()).toBe(true);
    expect(loungers.isEnabled()).toBe(true);
    expect(projector.isEnabled()).toBe(true);
    view.set(["holo"]);
    view.frame({ x: STAGE.x, z: STAGE.z }, 0.016, true);
    expect(film.isEnabled()).toBe(false);
    // The loungers go with the film (G-1830): no seat on them either.
    expect(loungers.isEnabled()).toBe(false);
    expect(view.seatAt(CINEMA_SEAT.at.x, CINEMA_SEAT.at.z)).toBe(false);
    // So does the projector on its cart (G-1846).
    expect(projector.isEnabled()).toBe(false);
    view.set(["cinema"]);
    view.frame({ x: STAGE.x, z: STAGE.z }, 0.016, false);
    expect(film.isEnabled()).toBe(false);
    expect(loungers.isEnabled()).toBe(false);
    expect(projector.isEnabled()).toBe(false);
    scene.dispose();
  });
});
