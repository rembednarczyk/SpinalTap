import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { AppearanceDescriptor, EntityId, Transform } from "@seki/core";
import { type TransformNode, Vector3 } from "../src/babylon";
import { setWeaponDrawn } from "../src/renderer/characters";
import { drawnOf } from "../src/renderer/loadout";
import { armScene, worldOf } from "./arm-scene";
import { disposeModelScenes } from "./game-models";

/* ADR-0132 E14j in the game's own figure: Seki's model takes each weapon from where it hangs on her, and changes one for another. */

const scene = armScene();
const DT = 1 / 60;
const armed = (active: "primary" | "secondary" | "melee", melee: "blade" | "baton" = "blade"): AppearanceDescriptor => ({ weapons: { primary: "rifle", secondary: "pistol", melee, active }, garments: {}, implants: [] });
beforeAll(() => scene.warm(), 60_000);
afterAll(disposeModelScenes);

type Dressed = Awaited<ReturnType<typeof scene.dressed>>;
const seki = async (look: AppearanceDescriptor): Promise<Dressed> => {
  const d = await scene.dressed("seki");
  scene.stage.views.setAppearance(d.id, look);
  await scene.stage.ready();
  setWeaponDrawn(d.rig, false);
  scene.go(d, { dt: DT }, 40);
  return d;
};
const inBody = ({ rig }: Dressed, n: TransformNode): Vector3 => Vector3.TransformCoordinates(worldOf(n), rig.body.getWorldMatrix().clone().invert());
/** Pictures until the draw (or putting away) is over. */
const pictures = (d: Dressed, drawn: boolean) => {
  setWeaponDrawn(d.rig, drawn);
  return Array.from({ length: 26 }, () => {
    scene.go(d, { dt: DT }, 1);
    const w = drawnOf(d.rig)!;
    const fist = w.held.parent!.name.includes("fist") ? inBody(d, w.held.parent as TransformNode) : null;
    return { drawn: d.rig.drawn, way: w.way, fist, stowed: inBody(d, w.stowed), at: inBody(d, d.rig.drawn >= 0.5 ? w.held : w.stowed), shoulder: inBody(d, d.bones[1].shoulder), wrist: inBody(d, d.bones[1].wrist), chest: d.rig.chest!.rotationQuaternion!.y };
  });
};

describe("Seki's hand takes the weapon where it hangs (ADR-0132 E14j)", () => {
  it.each([["hip", armed("secondary")], ["back", armed("primary")], ["shoulder", armed("melee")], ["belt", armed("melee", "baton")]] as const)("%s", async (way, look) => {
    const d = await seki(look);
    const home = inBody(d, d.bones[1].shoulder);
    for (const drawn of [true, false]) {
      const rows = pictures(d, drawn);
      const k = rows.findIndex((r) => r.drawn >= 0.5 !== !drawn);
      const change = drawn ? rows[k]! : rows[k - 1]!;
      expect(change.way).toBe(way);
      // Out of its place it is in the hand alone, and the other way about.
      const { held, stowed } = drawnOf(d.rig)!;
      expect([held.isEnabled(), stowed.isEnabled()]).toEqual([drawn, !drawn]);
      if (change.fist) expect(Vector3.Distance(change.fist, change.stowed)).toBeLessThan(0.04);
      expect(Vector3.Distance(change.at, change.stowed)).toBeLessThan(0.01);
      rows.slice(1).forEach((r, i) => expect(Vector3.Distance(r.at, rows[i]!.at), `picture ${i + 1}`).toBeLessThan(0.18));
      // The joint of the shoulder goes along for the baton alone, and is back after it.
      const moved = Vector3.Distance(change.shoulder, home);
      if (way === "belt") expect(moved).toBeGreaterThan(0.05);
      else expect(moved).toBeLessThan(0.02);
      expect(Vector3.Distance(rows.at(-1)!.shoulder, home)).toBeLessThan(0.02);
      // The chest the model showed turned is the rig's own again.
      for (const r of rows) expect(Math.abs(r.chest)).toBeLessThan(0.1);
    }
    scene.leave(d);
  }, 30_000);

  it("the pistol goes back to its holster before the rifle comes out, in the time the two had", async () => {
    const d = await seki(armed("secondary"));
    pictures(d, true);
    scene.stage.views.setAppearance(d.id, armed("primary"));
    const rows = pictures(d, true).concat(pictures(d, true));
    const change = rows.findIndex((r) => r.way === "back");
    expect(rows[0]!.way).toBe("hip");
    expect(rows[change - 1]!.drawn).toBeLessThanOrEqual(0.36);
    expect(rows[change - 1]!.drawn).toBeGreaterThan(0.25);
    expect(rows.findIndex((r) => r.way === "back" && r.drawn >= 1) * DT).toBeLessThan(0.6);
    // The hand is on the rifle as it comes off the back, not left behind at the holster.
    const at = rows.findIndex((r, i) => i >= change && r.drawn >= 0.5);
    expect(Vector3.Distance(rows[at]!.wrist, rows[at]!.stowed)).toBeLessThan(0.14);
    scene.leave(d);
  }, 30_000);

  it("changing her mind before the pistol is away, she keeps it", async () => {
    const d = await seki(armed("secondary"));
    pictures(d, true);
    scene.stage.views.setAppearance(d.id, armed("primary"));
    scene.go(d, { dt: DT }, 4);
    scene.stage.views.setAppearance(d.id, armed("secondary"));
    for (const r of pictures(d, true)) expect(r.way).toBe("hip");
    expect(d.rig.drawn).toBe(1);
    // Nor does the rifle turn up as she puts it away later.
    for (const row of pictures(d, false)) expect(row.way).toBe("hip");
    scene.leave(d);
  }, 30_000);

  it("put away already, or not seen, she has the other weapon at once", async () => {
    const d = await seki(armed("secondary"));
    const { kit } = scene.stage.views as unknown as { kit: { arm(...a: unknown[]): void } };
    const arm = vi.spyOn(kit, "arm");
    scene.stage.views.setAppearance(d.id, armed("primary"));
    expect(drawnOf(d.rig)!.way).toBe("back");
    pictures(d, true);
    expect(arm).toHaveBeenCalledTimes(1);
    arm.mockRestore();
    d.rig.root.setEnabled(false);
    scene.stage.views.setAppearance(d.id, armed("secondary"));
    expect(drawnOf(d.rig)!.way).toBe("hip");
    d.rig.root.setEnabled(true);
    scene.leave(d);
  }, 30_000);

  it("the fingers close on the grip as the hand comes to it, not before", async () => {
    const d = await seki(armed("secondary"));
    setWeaponDrawn(d.rig, true);
    const closed = Array.from({ length: 13 }, () => {
      scene.go(d, { dt: DT }, 1);
      return d.rig.hands.hold[1];
    });
    expect(d.rig.hands.fist[1]).toBeCloseTo(1, 1);
    expect(closed[8]!).toBeLessThan(0.1);
    expect(closed[10]!).toBeGreaterThan(0.3);
    expect(closed[10]!).toBeLessThan(0.9);
    expect(closed[12]!).toBeCloseTo(1, 1);
    scene.leave(d);
  }, 30_000);

  it("hidden while she changes weapons, she has the other one in the next picture", async () => {
    const d = await seki(armed("secondary"));
    pictures(d, true);
    scene.stage.views.setAppearance(d.id, armed("primary"));
    scene.go(d, { dt: DT }, 1);
    expect(drawnOf(d.rig)!.way).toBe("hip");
    d.rig.root.setEnabled(false);
    scene.go(d, { dt: DT }, 1);
    expect(drawnOf(d.rig)!.way).toBe("back");
    expect((scene.stage.views as unknown as { kit: { heldOf(id: EntityId): unknown } }).kit.heldOf(d.id)).toBe("rifle");
    d.rig.root.setEnabled(true);
    scene.leave(d);
  }, 30_000);

  it("killed half way through drawing the blade: it lands by her, and neither hand jumps", async () => {
    const d = await seki(armed("melee"));
    setWeaponDrawn(d.rig, true);
    scene.go(d, { dt: DT }, 13);
    expect(d.rig.drawn).toBeGreaterThan(0.5);
    const blade = drawnOf(d.rig)!.held;
    const from = worldOf(blade);
    const wrists = (): Vector3[] => d.bones.map((b) => worldOf(b.wrist));
    const rows = [wrists()];
    const dead = { health: 0, unconscious: true, dead: true } as unknown as Partial<Transform>;
    let pace = 0;
    for (let i = 0; i < 90; i++) {
      scene.go(d, { dt: DT, with: dead }, 1);
      rows.push(wrists());
      if (i === 1) pace = Vector3.Distance(worldOf(blade), from) / (2 * DT);
    }
    // Straight out from the back, faster than one dropped from a hand.
    expect(pace).toBeGreaterThan(1.2);
    const end = worldOf(blade);
    expect(Math.hypot(end.x, end.z)).toBeGreaterThan(0.45);
    expect(Math.hypot(end.x, end.z)).toBeLessThan(0.8);
    const steps = rows.slice(1).map((r, i) => Math.max(...r.map((w, side) => Vector3.Distance(w, rows[i]![side]!))));
    expect(Math.max(...steps)).toBeLessThan(0.16);
    scene.leave(d);
  }, 30_000);

  it("killed with it in hand, the blade only drops; killed as she changed weapons, she has the new look", async () => {
    const dead = { health: 0, unconscious: true, dead: true } as unknown as Partial<Transform>;
    const d = await seki(armed("melee"));
    pictures(d, true);
    const blade = drawnOf(d.rig)!.held;
    const from = worldOf(blade);
    scene.go(d, { dt: DT, with: dead }, 2);
    const now = worldOf(blade);
    expect(Math.hypot(now.x - from.x, now.z - from.z) / (2 * DT)).toBeLessThan(0.8);
    scene.leave(d);
    const other = await seki(armed("secondary"));
    pictures(other, true);
    scene.stage.views.setAppearance(other.id, armed("primary"));
    scene.go(other, { dt: DT, with: dead }, 1);
    expect(drawnOf(other.rig)!.way).toBe("back");
    scene.leave(other);
  }, 30_000);
});
