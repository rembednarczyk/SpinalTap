import type { Transform } from "@seki/core";
import { metroStation } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { frameFocus } from "../src/renderer/frame-focus";

/**
 * What `BabylonRenderer.frame` hands its parts (#1349): the shadow and light slots follow the
 * figure the camera follows, else the camera; the plaques' names and the cells' build order go to
 * the destination's platform on a metro ride.
 */

const EYE = { x: 0, y: 1.2, z: -2600 };
const walking: Transform = { position: { x: 300, y: 2, z: -60 }, yaw: 0, pitch: 0, speed: 1 };
const driving: Transform = { ...walking, seat: "driver" };
const RIDE = { from: "targ", to: "kanal", seconds: 7 } as const;

describe("frameFocus", () => {
  it("on foot and at the wheel: the figure for the light and the names", () => {
    expect(frameFocus(walking, null, EYE)).toEqual({ light: walking.position, place: walking.position });
    expect(frameFocus(driving, null, EYE)).toEqual({ light: driving.position, place: driving.position });
  });

  it("on a metro ride: the light in the car, the names and the cells at the destination's platform", () => {
    const at = frameFocus(null, RIDE, EYE);
    expect(at.light).toEqual(EYE);
    expect(at.place).toEqual(metroStation("kanal").arrival);
  });

  it("without a figure (the reference view, the title): the camera", () => {
    expect(frameFocus(null, null, EYE)).toEqual({ light: EYE, place: EYE });
  });
});
