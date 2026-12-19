import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Scene } from "../src/babylon";
import { whenSceneReady } from "../src/renderer/stage";

afterEach(() => vi.useRealTimers());

describe("whenSceneReady (G-1595)", () => {
  it("calls back once the scene is ready, even when its loading takes ten minutes, past Babylon's two", () => {
    vi.useFakeTimers();
    const scene = new Scene(new NullEngine());
    // A file still loading keeps the scene from being ready, as Lublin's props did behind the title.
    const file = {};
    scene.addPendingData(file);
    const ready = vi.fn();
    whenSceneReady(scene, ready);
    vi.advanceTimersByTime(600_000);
    expect(ready).not.toHaveBeenCalled();
    scene.removePendingData(file);
    vi.advanceTimersByTime(200);
    expect(ready).toHaveBeenCalledTimes(1);
    scene.dispose();
  });

  it("calls back at once for a scene already ready", () => {
    const scene = new Scene(new NullEngine());
    const ready = vi.fn();
    whenSceneReady(scene, ready);
    expect(ready).toHaveBeenCalledTimes(1);
    scene.dispose();
  });
});
