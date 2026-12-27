import { describe, expect, it } from "vitest";
import { RendererLoading } from "../src/renderer/renderer-loading";

/** The models' manifest that comes once the game is on (G-2129): the files the start left out come in the background as after a start that had it. */

const flush = async (): Promise<void> => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

const session = () => {
  const calls: string[] = [];
  const lives: (() => boolean)[] = [];
  const deps = {
    stage: {
      scene: { meshes: [], getEngine: () => ({ getCaps: () => ({ instancedArrays: true }) }), whenReadyAsync: async () => {}, isReady: () => true, render: () => {} },
      pacer: { canDraw: true, canWarmUp: true, drawn: () => {} },
    },
    materials: { setShadowMatrix: () => {} },
    shadow: { update: () => null },
    characters: {
      setCharacterModels: () => calls.push("cast"),
      modelLoading: { start: async () => [], clothes: () => () => false, meshes: () => [], rest: (live: () => boolean) => (calls.push("rest"), lives.push(live)) },
    },
    cityKit: async () => {},
    cityWaiting: () => 0,
    gbuffer: null,
  };
  const loading = new RendererLoading(deps as unknown as ConstructorParameters<typeof RendererLoading>[0]);
  const start = async (): Promise<void> => {
    let over = false;
    void loading.prepare({ x: 0, y: 0, z: 0 }, () => {}).then(() => (over = true));
    for (let frames = 0; !over && frames < 100; frames++) {
      await flush();
      loading.tick();
    }
    expect(over).toBe(true);
  };
  return { loading, start, calls, lives };
};

describe("the models' manifest that comes late (G-2129)", () => {
  it("in play, the rest of its files follows at once and stops with the title", async () => {
    const s = session();
    await s.start();
    expect(s.calls).toEqual(["rest"]);
    s.loading.setCharacterModels({});
    expect(s.calls).toEqual(["rest", "cast", "rest"]);
    expect(s.lives[1]!()).toBe(true);
    s.loading.cancel();
    expect(s.lives[1]!()).toBe(false);
  });

  it("before the start, behind the loading screen or on the title, it is left to the start", async () => {
    const s = session();
    s.loading.setCharacterModels({});
    expect(s.calls).toEqual(["cast"]);
    await s.start();
    const again = s.start();
    s.loading.setCharacterModels({});
    expect(s.calls).toEqual(["cast", "rest", "cast"]);
    await again;
    expect(s.calls).toEqual(["cast", "rest", "cast", "rest"]);
    s.loading.cancel();
    s.loading.setCharacterModels({});
    expect(s.calls.slice(4)).toEqual(["cast"]);
  });
});
