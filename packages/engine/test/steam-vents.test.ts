import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Color4, type ParticleSystem, Scene, type Vector3 } from "../src/babylon";
import { TODAY_LOOK } from "../src/npr/city-look";
import { FLUE_TOP } from "../src/renderer/mapcity/facade2077/story";
import { STEAM_REACH, SteamVents, steamFor } from "../src/renderer/steam-vents";
import { nullRenderer } from "./fixtures/null-renderer";

/*
 * The street's steam steams near the camera only (#957): a running particle system is a draw call wherever the
 * camera is, and every vent of Krakowskie Przedmieście cost one in W-3's night scene at the other end of the city.
 */

/** A vent's system as the culling sees it: started or not, and its puffs (a running one has some, a reset one none). */
interface Fake {
  readonly at: Vector3;
  started: boolean;
  puffs: number;
}

const tint = new Color4(1, 1, 1, 0.3);
const vents = () => {
  const made: Fake[] = [];
  const make = (_scene: Scene, at: Vector3): ParticleSystem => {
    const f: Fake = { at, started: true, puffs: 12 };
    made.push(f);
    return {
      start: () => {
        f.started = true;
        f.puffs = 12;
      },
      stop: () => {
        f.started = false;
      },
      reset: () => {
        f.puffs = 0;
      },
    } as unknown as ParticleSystem;
  };
  const steam = new SteamVents(
    new Scene(new NullEngine()),
    [
      { at: { x: 0, y: 0, z: 0 }, tint, rate: 20 },
      { at: { x: 400, y: 0, z: 0 }, tint, rate: 20 },
    ],
    make,
  );
  return { steam, made };
};

describe("the street's steam (#957)", () => {
  it("steams none until the camera comes, then only the vents within its reach", () => {
    const { steam, made } = vents();
    expect(made.map((f) => [f.started, f.puffs])).toEqual([
      [false, 0],
      [false, 0],
    ]);
    steam.follow({ x: STEAM_REACH - 1, z: 0 });
    expect(steam.running).toBe(1);
    expect(made.map((f) => f.started)).toEqual([true, false]);
  });

  it("stops a vent left behind and drops its puffs at once, so it draws nothing far off", () => {
    const { steam, made } = vents();
    steam.follow({ x: 0, z: 0 });
    steam.follow({ x: 400, z: 0 });
    expect(made[0]).toMatchObject({ started: false, puffs: 0 });
    expect(made[1]).toMatchObject({ started: true });
    expect(steam.running).toBe(1);
  });
});

describe("the steam among the neons (ADR-0143 P1d-2)", () => {
  it("takes the light a man high over its vent and by the signs 5 m up, as thin as ever, while it steams", () => {
    const puffs: Partial<ParticleSystem>[] = [];
    const make = (): ParticleSystem => {
      const ps = { start: () => {}, stop: () => {}, reset: () => {} } as unknown as ParticleSystem;
      puffs.push(ps);
      return ps;
    };
    const steam = new SteamVents(new Scene(new NullEngine()), [{ at: { x: 3, y: 2, z: 4 }, tint, rate: 20 }, { at: { x: 400, y: 0, z: 0 }, tint, rate: 20 }], make);
    const asked: number[][] = [];
    const neon = { field: {}, steamAt: (x: number, y: number, z: number, own: unknown) => (expect(own).toBe(tint), asked.push([x, y, z]), { r: y / 10, g: 0.2, b: 0.1 }) } as unknown as Parameters<SteamVents["follow"]>[1];
    // The first look only starts it; without the neons it keeps its colour.
    steam.follow({ x: 0, z: 0 }, neon);
    steam.follow({ x: 0, z: 0 });
    steam.follow({ x: 0, z: 0 }, { ...neon!, field: null });
    expect(asked).toEqual([]);
    steam.follow({ x: 0, z: 0 }, neon);
    expect(asked).toEqual([[3, 3.5, 4], [3, 7, 4]]);
    const { color1, color2, colorDead } = puffs[0]!;
    expect([color1!, color2!, colorDead!].map((c) => [c.r, c.g, c.b, c.a])).toEqual([[0.35, 0.2, 0.1, 0.3], [0.7, 0.2, 0.1, expect.closeTo(0.24, 6)], [0.7, 0.2, 0.1, 0]]);
    expect(puffs[1]!.color1).toBeUndefined();
  });
});

describe("the steam by the look of the city (ADR-0143, P3a-2)", () => {
  /** Where a renderer with these materials steams. */
  const places = (facades: boolean, reference = false): readonly { readonly x: number; readonly z: number }[] | null => {
    const at: Vector3[] = [];
    const make = (_scene: Scene, p: Vector3) => {
      at.push(p);
      return { stop: () => {}, reset: () => {} } as unknown as ParticleSystem;
    };
    return steamFor(new Scene(new NullEngine()), { cityLook: { ...TODAY_LOOK, facades } }, reference, make) ? at : null;
  };
  const overFlue = (list: readonly { readonly x: number; readonly z: number }[]) => list.filter((p) => Math.hypot(p.x - FLUE_TOP.x, p.z - FLUE_TOP.z) < 1).length;

  it("rises over the ramen's flue with the fronts of 2077 on, and not in the player's game", () => {
    const [off, on] = [places(false)!, places(true)!];
    expect(off.length).toBeGreaterThan(3);
    expect(overFlue(off)).toBe(0);
    expect(overFlue(on)).toBe(1);
    expect(on.length).toBe(off.length + 1);
  });

  it("is none in the reference picture", () => {
    expect(places(true, true)).toBeNull();
  });

  it("is none in the whole renderer's reference picture either, and there in its game", () => {
    const steaming = (options: { readonly reference?: boolean }): number => {
      const renderer = nullRenderer({}, options);
      return (renderer as unknown as { stage: { scene: Scene } }).stage.scene.particleSystems.filter((p) => p.name.startsWith("steam-")).length;
    };
    expect(steaming({ reference: true })).toBe(0);
    expect(steaming({})).toBe(places(false)!.length);
  });
});
