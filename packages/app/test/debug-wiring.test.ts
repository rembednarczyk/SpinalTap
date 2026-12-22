import { createUiStore } from "@seki/ui";
import { describe, expect, it, vi } from "vitest";
import { type DebugParts, createFrameLog, wireDebug } from "../src/debug-wiring";

/** What only the renderer knows, on the debug API: out of `main.tsx` (god object hunt 22.12, H8). */

const wire = ({ reference = false, driving = null as number | null } = {}) => {
  const frames = createFrameLog();
  const grain = { animated: true };
  const session = { sim: { tick: 7, session: { driving } } };
  const rear = vi.fn(() => ({ tail: 1, backwards: true }));
  const setReferenceView = vi.fn();
  const renderer = {
    rig: { setReferenceView, camera: { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0.4, y: 0.5 } } },
    stats: { dressedCount: 11, modelsLoading: 12, citySettled: false, wetProbeRenders: 13 },
    grading: { pipeline: { grain } },
    vehicles: { own: { rear, hand: { side: -1 } }, indicators: { drawn: 4 } },
  };
  const sample = { fps: 60 };
  const debug = wireDebug({
    session, ui: createUiStore(), loop: { paused: false }, stage: {}, renderer, preview: { state: "preview" }, probe: { sample: () => sample }, frames, reference,
  } as unknown as DebugParts);
  return { debug, frames, grain, session, rear, setReferenceView, sample };
};

describe("wireDebug", () => {
  it("reads each number off its own place in the renderer", () => {
    const { debug, sample } = wire();
    expect([debug.dressed(), debug.modelsLoading(), debug.citySettled(), debug.cameraY(), debug.preview(), debug.probeRenders?.()]).toEqual([11, 12, false, 2, "preview", 13]);
    expect(debug.camera?.()).toEqual({ x: 1, y: 2, z: 3, yaw: 0.5, pitch: 0.4 });
    expect(debug.perf()).toBe(sample);
  });

  it("follows the loop's frames", () => {
    const { debug, frames } = wire();
    expect([debug.frames?.(), debug.viewAim?.()]).toEqual([0, 0]);
    frames.drawn = 3;
    frames.viewAim = 0.5;
    expect([debug.frames?.(), debug.viewAim?.()]).toEqual([3, 0.5]);
  });

  it("puts the figures on the simulation's clock with the grain held, and back", () => {
    const { debug, frames, grain } = wire();
    debug.simClock?.(true);
    expect([frames.simClock, grain.animated]).toEqual([7, false]);
    debug.simClock?.(false);
    expect([frames.simClock, grain.animated]).toEqual([null, true]);
  });

  it("leaves the reference frame's grain alone", () => {
    const { debug, frames, grain } = wire({ reference: true });
    debug.simClock?.(true);
    expect([frames.simClock, grain.animated]).toEqual([7, true]);
  });

  it("tells the lamps of the car she drives, null on foot", () => {
    expect(wire().debug.ownLamps?.()).toBeNull();
    const { debug, rear } = wire({ driving: 5 });
    expect(debug.ownLamps?.()).toEqual({ side: -1, tail: 1, reversing: true, drawn: 4 });
    expect(rear).toHaveBeenCalledWith(5, 0);
  });

  it("holds the camera where a test asks", () => {
    const { debug, setReferenceView } = wire();
    debug.view({ x: 1, y: 1, z: 1 }, { x: 2, y: 2, z: 2 });
    expect(setReferenceView).toHaveBeenCalledWith({ x: 1, y: 1, z: 1 }, { x: 2, y: 2, z: 2 });
  });
});
