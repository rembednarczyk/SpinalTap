import type { EntityId, ViewDescriptor } from "@seki/core";
import { describe, expect, it } from "vitest";
import { GAME_PROPS } from "../../sim/src/content/street-props";
import { DOOR_PANES_GLSL, DOOR_PANES_MAIN_GLSL } from "../src/npr/door-panes";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import type { RendererOptions } from "../src/renderer/babylon-renderer";
import { CLINIC_DOOR } from "../src/renderer/clinic-door";
import { CLINIC_SIGN, isClinicSign } from "../src/renderer/clinic-sign";
import { MeshSink } from "../src/renderer/mesh-sink";
import type { Stage } from "../src/renderer/stage";
import { testSite } from "./superstructure-load";
import { nullRenderer } from "./fixtures/null-renderer";
import { SuperFrame } from "../src/renderer/mapcity/superstructure/frame";

/** The clinic's door and sign as the renderer hangs them (ADR-0143 P3a-3 c): of 2077 where the fronts are, the door with the rooms too, as they were in the player's game. */

const FULL: NonNullable<RendererOptions["look"]> = { ink: true, rooms: true, towers: true, facades: true, dusk: true, paint: true, neons: true, wet: true, figures: true };
const LOOKS = [undefined, { ...FULL, facades: false }] as const;
const DOOR = { kind: "block", material: "glass", size: { x: CLINIC_DOOR.wide, y: CLINIC_DOOR.high, z: 0.08 } } as Extract<ViewDescriptor, { kind: "block" }>;
const SHUT = { x: CLINIC_DOOR.x, y: 0.8, z: CLINIC_DOOR.z };
const SIGN = GAME_PROPS.find((p) => p.view.kind === "neon" && isClinicSign(p.view))!;

const hung = (look: RendererOptions["look"], view: ViewDescriptor, at: { readonly x: number; readonly y: number; readonly z: number }) => {
  const r = nullRenderer(look ? { look } : {});
  const id = 7 as EntityId;
  r.spawn(id, view, { position: { ...at }, yaw: 0, pitch: 0, speed: 0 });
  const { scene } = (r as unknown as { stage: Stage }).stage;
  return { r, id, scene, mesh: scene.getMeshByName("e7-mesh") ?? scene.getMeshByName("e7") };
};

describe("the clinic's door and sign in the game", () => {
  it("has the door of the portal where the fronts of 2077 or the rooms behind the glass are, and its plate of glass elsewhere", () => {
    for (const look of [FULL, { ...FULL, facades: false }, { ...FULL, rooms: false }]) expect(hung(look, DOOR, SHUT).mesh!.getTotalVertices(), JSON.stringify(look)).toBeGreaterThan(500);
    for (const look of [undefined, { ...FULL, facades: false, rooms: false }]) expect(hung(look, DOOR, SHUT).mesh!.getTotalVertices(), JSON.stringify(look)).toBeLessThan(100);
  });

  it("slides the new door with the game's", () => {
    const { r, id, scene, mesh } = hung(FULL, DOOR, SHUT);
    const middle = (): number => {
      mesh!.computeWorldMatrix(true);
      return mesh!.getBoundingInfo().boundingBox.centerWorld.x;
    };
    const shut = middle();
    r.updateTransform(id, { position: { ...SHUT, x: SHUT.x + 1.5 }, yaw: 0, pitch: 0, speed: 0 });
    scene.render();
    expect(middle() - shut).toBeCloseTo(1.5, 3);
  });

  it("hangs KLINIKA past the portal where the fronts of 2077 are, and over the door elsewhere", () => {
    const at = (look: RendererOptions["look"]): readonly number[] => {
      const { mesh } = hung(look, SIGN.view, SIGN.center);
      mesh!.computeWorldMatrix(true);
      return mesh!.getAbsolutePosition().asArray();
    };
    const { x, y, z } = SIGN.center;
    for (const look of LOOKS) expect(at(look)).toEqual([x, y, z].map((v) => expect.closeTo(v, 3)));
    expect(at(FULL)).toEqual([x + CLINIC_SIGN.along, y, z - CLINIC_SIGN.out].map((v) => expect.closeTo(v, 3)));
  });

  it("draws the room behind the door's panes after the shop windows' and before the dusk on all glass", () => {
    const order = [TOON_FRAGMENT.indexOf(DOOR_PANES_GLSL), TOON_FRAGMENT.indexOf("vec4 glass = facadeGlass("), TOON_FRAGMENT.indexOf(DOOR_PANES_MAIN_GLSL), TOON_FRAGMENT.indexOf("glass.rgb *= duskGlass(facadeGlow)")];
    expect(order[0]).toBeGreaterThan(0);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
});

describe("a tank's hoop (G-2268)", () => {
  it("is as round as the tank: each corner's normal points away from its axis", () => {
    const drawn = (part: string): MeshSink => {
      const solid = new MeshSink();
      const fr = new SuperFrame({ solid, signs: new MeshSink() }, testSite(20), "full");
      fr.part(part);
      fr.tube(5, 2, 1, 1.22, 1.5, 1.5, 14, () => [0.4, 0.4, 0.4]);
      return solid;
    };
    /** The least that a corner's normal agrees with the way from the axis to it. */
    const least = (s: MeshSink): number => {
      const [xs, zs] = [0, 2].map((k) => Array.from({ length: s.vertexCount }, (_, i) => s.positions[3 * i + k]!)) as [number[], number[]];
      const [cx, cz] = [xs, zs].map((v) => (Math.min(...v) + Math.max(...v)) / 2) as [number, number];
      return Math.min(...xs.flatMap((x, i) => {
        if (Math.abs(s.normals[3 * i + 1]!) > 0.5) return [];
        const [dx, dz] = [x - cx, zs[i]! - cz];
        return [(dx * s.normals[3 * i]! + dz * s.normals[3 * i + 2]!) / Math.hypot(dx, dz)];
      }));
    };
    expect(least(drawn("hoop"))).toBeGreaterThan(0.999);
    // A pipe of so many sides stays faceted.
    expect(least(drawn("pipe"))).toBeLessThan(0.98);
  });
});
