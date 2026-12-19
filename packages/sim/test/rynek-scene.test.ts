import { World } from "miniplex";
import { describe, expect, it } from "vitest";
import { ROOM_DETAIL_SHAPES } from "@seki/core";
import { GRODZKA_LANTERN, KANAL_PROPS, RYNEK_DETAIL, RYNEK_FURNITURE, RYNEK_VENDING, TETSU_TABLE, WORLD_SCENERY, againstWall, inBuilding, nearestWall, pointAnchor } from "../src";
import { KANAL_ACTORS } from "../src/content/district-kanal";
import { ENCOUNTERS } from "../src/content/encounters";
import { RYNEK_FRONTS } from "../src/content/rynek-detail";
import { turnLocal } from "../src/content/lublin/furniture";
import type { Entity } from "../src/world/components";
import { propEntity } from "../src/world/factory";
import { rayGeometry } from "../src/world/hitscan";
import { type SolidEntity, collidersOf, overCollider } from "../src/world/solids";
import { pavingFoot } from "../src/content/laid-detail";

/*
 * The Rynek after its card (`docs/lokacje/rynek.md`, ADR-0102 point 5): Tetsu's table drawn where its solid stands, the
 * fronts' clusters at their walls' feet, the drinks machine at its encounter, the lantern at the mouth of Grodzka.
 */

const keyOf = (variant: number): string => ROOM_DETAIL_SHAPES[variant]!.key;
const modelOf = (key: string) => RYNEK_DETAIL.find((i) => i.prop === "room-detail" && keyOf(i.variant) === key)!;
const flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

describe("the Rynek's scene (ADR-0102 point 5)", () => {
  it("draws Tetsu's table by its model where its solid stands, humming, the block no more drawn", () => {
    const solid = KANAL_PROPS.find((p) => Math.abs(p.center.x - TETSU_TABLE.x) < 1e-9 && Math.abs(p.center.z - TETSU_TABLE.z) < 1e-9)!;
    expect(solid.solid).toBe(true);
    expect(solid.scenery).toBe(true);
    expect(flat(modelOf("rd-ry-table"), TETSU_TABLE)).toBeLessThan(1e-9);
    expect(ROOM_DETAIL_SHAPES.find((s) => s.key === "rd-ry-table")?.sound).toBe("hum");
    expect(WORLD_SCENERY.some((s) => s.view.kind === "street-props" && s.view.items === RYNEK_DETAIL)).toBe(true);
  });

  it("turns the table's solid with the table: its legs in, the walk by its corner out (G-1516)", () => {
    const prop = KANAL_PROPS.find((p) => Math.abs(p.center.x - TETSU_TABLE.x) < 1e-9 && Math.abs(p.center.z - TETSU_TABLE.z) < 1e-9)!;
    const colliders = collidersOf([propEntity(9000, prop, "rynek") as SolidEntity]);
    const solidAt = (x: number, z: number) => {
      const p = turnLocal(TETSU_TABLE.yaw, x, z);
      return colliders.some((c) => overCollider(c, TETSU_TABLE.x + p.x, TETSU_TABLE.z + p.z));
    };
    // The model's frame (`tools/blender/rooms/rynek.py`): the trestles' feet at x ±0.58, z ±0.28, the board 1.4 x 0.7.
    for (const [x, z] of [[-0.58, -0.28], [-0.58, 0.28], [0.58, -0.28], [0.58, 0.28], [-0.69, -0.34], [0.69, 0.34]] as const) expect(solidAt(x, z), `${x}, ${z}`).toBe(true);
    // Past the board's ends and its long sides, where one walks by it.
    for (const [x, z] of [[-0.95, 0], [0.95, 0], [0, -0.6], [0, 0.6], [-0.85, 0.5], [0.85, -0.5], [-0.85, -0.5], [0.85, 0.5]] as const) expect(solidAt(x, z), `${x}, ${z}`).toBe(false);
  });

  it("lets the camera through the table, as Grodzka's, the eye and the shot over its board; a body stops at it (G-1529)", () => {
    const prop = KANAL_PROPS.find((p) => Math.abs(p.center.x - TETSU_TABLE.x) < 1e-9 && Math.abs(p.center.z - TETSU_TABLE.z) < 1e-9)!;
    const world = new World<Entity>();
    world.add(propEntity(9000, prop, "rynek"));
    const floor = prop.center.y - 0.45;
    // Across the board's short side, 3 m each way of its middle.
    const side = turnLocal(TETSU_TABLE.yaw, 0, 1);
    const rayAt = (h: number, channel: "body" | "shot" | "sight" | "camera") =>
      rayGeometry(world, { x: TETSU_TABLE.x - side.x * 3, y: floor + h, z: TETSU_TABLE.z - side.z * 3 }, { x: side.x, y: 0, z: side.z }, 6, channel);
    expect(rayAt(0.5, "camera")).toBeNull();
    expect(rayAt(1.2, "sight")).toBeNull();
    expect(rayAt(1.2, "shot")).toBeNull();
    for (const channel of ["body", "shot", "sight"] as const) expect(rayAt(0.5, channel), channel).toBeCloseTo(3 - 0.35, 2);
  });

  it("leaves each front's cluster at its wall's foot, out of the house, near its neon", () => {
    const neon = (label: string) => KANAL_PROPS.find((p) => p.view.kind === "neon" && p.view.label === label)!.center;
    for (const [key, label] of [["rd-ry-denki", "DENKI"], ["rd-ry-sake", "SAKE"], ["rd-ry-karaoke", "KARAOKE"]] as const) {
      const m = modelOf(key);
      const front = neon(label);
      expect(inBuilding(m.x, m.z), key).toBe(false);
      expect(nearestWall(m.x, m.z).d, key).toBeLessThan(0.2);
      expect(flat(m, front), key).toBeLessThan(1);
      // Only drawn: on the drawn paving over the ground (G-1492), laid on it over its footprint (G-1517).
      expect(m.y, key).toBeCloseTo(pavingFoot(m), 5);
    }
  });

  it("puts the drinks machine where the vending encounter talks and a lantern at the mouth of Grodzka", () => {
    const vending = ENCOUNTERS.find((e) => e.id === "kanal_vending")!;
    expect(flat(RYNEK_VENDING.at, vending.at)).toBeLessThan(vending.radius);
    expect(inBuilding(RYNEK_VENDING.at.x, RYNEK_VENDING.at.z)).toBe(false);
    expect(flat(GRODZKA_LANTERN.at, { x: 577, z: -23 })).toBeLessThan(4);
    expect(RYNEK_FURNITURE.map((f) => f.prop)).toEqual(["vending-machine", "lamp-wall-lantern"]);
  });

  it("asks for each thing by the walls where it stands, as `againstWall` takes a point to the nearest wall however far (G-1528, G-1537)", () => {
    // The point in the code (`pointAnchor`) and where the wall put the thing: the neons, the machine, the lantern.
    const neons = KANAL_PROPS.filter((p) => p.view.kind === "neon");
    expect(neons.length).toBeGreaterThanOrEqual(4);
    for (const n of neons) expect(flat(pointAnchor(n.center), n.center), n.view.kind === "neon" ? n.view.label : "").toBeLessThan(0.3);
    for (const [name, p] of [["machine", RYNEK_VENDING.at], ["lantern", GRODZKA_LANTERN.at]] as const) expect(flat(pointAnchor(p), p), name).toBeLessThan(0.3);
    // The fronts by their walls, their clusters at them; Tetsu, his table, Mei and Hideo face away from theirs.
    for (const [key, front] of Object.entries(RYNEK_FRONTS)) {
      expect(nearestWall(front.x, front.z).d, key).toBeLessThan(0.3);
      expect(flat(modelOf(`rd-ry-${key}`), front), key).toBeLessThan(0.3);
    }
    const yawOf = (key: string) => KANAL_ACTORS.find((a) => a.spawn.key === key)!.spawn.yaw;
    const faceOf = (front: { x: number; z: number }) => againstWall(front.x, front.z).yaw;
    expect(TETSU_TABLE.yaw).toBe(faceOf(RYNEK_FRONTS.denki));
    expect(yawOf("tetsu")).toBe(faceOf(RYNEK_FRONTS.denki));
    expect(yawOf("mei")).toBe(faceOf(RYNEK_FRONTS.karaoke));
    expect(yawOf("hideo")).toBe(faceOf(RYNEK_FRONTS.sake));
  });
});
