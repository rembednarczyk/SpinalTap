import { type EffectDescriptor, type HeatState, NO_HEAT } from "@seki/core";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CITY_BUILD_MS, buildCity, setup, steps } from "./story-helpers";

/*
 * G-2043: the city goes on behind the title, whose cover is half transparent, so the effects of the game left (the glow of
 * a pursuit, the overdrive, the scanner) stayed on it. The way to the title now takes them all off as another game does,
 * with the renderer's `clear`, and the next game shows only its own.
 */

const chase: HeatState = { level: 2, faction: "tessen", searching: false, lastKnown: { x: 40, y: 0, z: -12 }, searchLeft: 30, cooldown: 0 };

/** A game in a pursuit, in the overdrive, just hit, with the scanner on; `on` is what the renderer has on the screen since its last `clear`. */
const inTrouble = () => {
  const t = setup();
  const { session, ui, render } = t;
  const lasting = new Map<string, boolean>();
  const views = new Set<number>();
  const [played, spawned] = [render.playEffect.bind(render), render.spawn.bind(render)];
  render.clear = () => {
    lasting.clear();
    views.clear();
  };
  render.playEffect = (e: EffectDescriptor) => {
    if (e.kind === "heat") lasting.set("heat", e.level > 0);
    if (e.kind === "overdrive") lasting.set("overdrive", e.active);
    played(e);
  };
  render.spawn = (id, view, at) => {
    views.add(id);
    spawned(id, view, at);
  };
  session.newGame();
  steps(session, 1);
  const save = session.saves.snapshot();
  session.bus.emit("HeatChanged", { level: 2, previous: 0, searching: false, lastKnown: null, searchLeft: 30 });
  render.playEffect({ kind: "overdrive", active: true });
  const me = session.sim.player()!.id;
  session.bus.emit("DamageDealt", { sourceId: 999, targetId: me, amount: 20, critical: false, zone: "torso", at: { x: 0, y: 1, z: 0 } } as unknown as Parameters<typeof session.bus.emit<"DamageDealt">>[1]);
  ui.setState({ scanning: true });
  const on = () => {
    const { scanning, hurtFlash } = ui.getState();
    return [...[...lasting].filter(([, lit]) => lit).map(([kind]) => kind), ...(scanning ? ["scanner"] : []), ...(hurtFlash > 0 ? ["hurt"] : [])];
  };
  const load = (heat: HeatState): void => session.restore({ ...save, domain: { ...save.domain, heat } }, false);
  return { ...t, on, views, load, me };
};
let g: ReturnType<typeof inTrouble>;

beforeAll(buildCity, CITY_BUILD_MS);
beforeEach(() => void (g = inTrouble()));

describe("the screen's effects on the way to the title (G-2043)", () => {
  it("are all off, and stay off with the city drawn behind it", () => {
    expect(g.on()).toEqual(["heat", "overdrive", "scanner", "hurt"]);
    g.session.pause();
    g.session.quitToTitle();
    expect(g.on()).toEqual([]);
    g.session.render(0);
    g.session.render(0);
    expect(g.on()).toEqual([]);
    expect(g.views.has(g.me)).toBe(true);
  });

  it("do not come back with a new game or a calm load, straight from the game or by the title", () => {
    for (const byTitle of [true, false]) {
      for (const start of [() => g.session.newGame(), () => g.load(NO_HEAT)]) {
        g = inTrouble();
        if (byTitle) g.session.quitToTitle();
        start();
        g.session.render(0);
        expect(g.on(), `by the title: ${byTitle}`).toEqual([]);
      }
    }
  });

  it("come back from the title with a game saved in a pursuit: its glow alone", () => {
    g.session.quitToTitle();
    g.load(chase);
    expect(g.on()).toEqual(["heat"]);
  });
});
