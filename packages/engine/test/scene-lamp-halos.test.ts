import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { BAZAR_LAMPS, RUSKA_LAMPS, SCENE_LAMP_GROUPS, TARG_MARKET_DETAIL, groundY } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { MeshSink } from "../src/renderer/mesh-sink";
import { POOL_LIFT } from "../src/renderer/mapcity/lamp-pool";
import { cellKey } from "../src/renderer/mapcity/map-index";
import { HALO_KIND } from "../src/renderer/mapcity/prop-batch";
import { PROP_BLOCK } from "../src/renderer/mapcity/prop-shapes";
import { NO_GLOW, glowingLamps, planSceneHalo, sceneLampGlow } from "../src/renderer/mapcity/scene-lamp-halos";
import { StreetProps } from "../src/renderer/mapcity/street-props";

/**
 * The scenes' lights seen from afar (the user's 4.12): the toon shader lights round only the few nearest, so a market
 * 150 m off was dark till the eye came near. Their bulbs glow and pool on the ground at night as the street lamps'
 * do (ADR-0047), in the halos' one mesh.
 */
describe("the scenes' lights' glow from afar", () => {
  it("is decided for every scene's light: a glow, or none on purpose", () => {
    for (const l of SCENE_LAMP_GROUPS.flatMap((g) => g.lamps)) {
      const none = NO_GLOW.some((p) => l.key.startsWith(p));
      expect(sceneLampGlow(l.key) === null, l.key).toBe(none);
    }
  });

  it("puts a sprite at each festoon and a pool on the ground under it", () => {
    const sink = new MeshSink();
    const planned = glowingLamps(() => true, [RUSKA_LAMPS]);
    for (const l of planned) planSceneHalo(sink, l);
    expect(planned).toHaveLength(RUSKA_LAMPS.lamps.length);
    // Two quads a light: the sprite at the bulb, the pool on the ground.
    expect(sink.vertexCount).toBe(8 * planned.length);
    const l = RUSKA_LAMPS.lamps[0]!;
    const kind = (v: number) => sink.uvs2[v * 2 + 1];
    expect(kind(0)).toBe(HALO_KIND.sprite);
    expect(sink.positions.slice(0, 3)).toEqual([l.at.x, l.at.y, l.at.z]);
    expect(kind(4)).toBe(HALO_KIND.pool);
    expect(sink.positions[4 * 3 + 1]).toBeCloseTo(groundY(l.at.x, l.at.z) + 0.24, 5);
  });

  it("joins the city's halo mesh where the market's furniture stands, from any distance", () => {
    const scene = new Scene(new NullEngine());
    const props = new StreetProps({ scene, materials: new ToonMaterials(scene), quality: "high", now: () => 0 });
    props.spawn(1, TARG_MARKET_DETAIL, { x: 0, y: 0, z: 0 });
    props.flush();
    // Far off: no light of the shader reaches, the glow is there.
    props.update({ x: RUSKA_LAMPS.centre.x + 400, y: 2, z: RUSKA_LAMPS.centre.z });
    const halo = props.meshes.find((m) => m.name === "props-halo");
    expect(halo).toBeDefined();
    // Every glowing light in the markets' blocks: their festoons, and the bulbs and pavilions standing among them.
    const blocks = new Set(TARG_MARKET_DETAIL.map((i) => cellKey(i.x, i.z, PROP_BLOCK)));
    const glowing = glowingLamps((block) => blocks.has(block));
    expect(glowing.length).toBeGreaterThan(RUSKA_LAMPS.lamps.length + BAZAR_LAMPS.lamps.length);
    expect(halo!.getTotalVertices()).toBe(8 * glowing.length);
  });

  it("lays their pools along the ground drawn there (G-2101)", () => {
    const scene = new Scene(new NullEngine());
    const at = RUSKA_LAMPS.centre;
    const slope = (x: number, z: number) => groundY(at.x, at.z) + 0.2 * (x - at.x) - 0.1 * (z - at.z);
    const props = new StreetProps({ scene, materials: new ToonMaterials(scene), quality: "high", now: () => 0, ground: slope });
    props.spawn(1, TARG_MARKET_DETAIL, { x: 0, y: 0, z: 0 });
    props.flush();
    const [p, uv, uv2] = ["position", "uv", "uv2"].map((kind) => props.meshes.find((m) => m.name === "props-halo")!.getVerticesData(kind)!);
    // A light over the market's own middle, where that slope is near the ground its foot is on.
    const lit = Array.from({ length: p!.length / 3 }, (_, v) => v).filter((v) => uv2![v * 2 + 1] === HALO_KIND.pool && Math.hypot(p![v * 3]! - at.x, p![v * 3 + 2]! - at.z) < 6);
    expect(lit.length).toBeGreaterThan(3);
    for (const v of lit) expect(p![v * 3 + 1]).toBeCloseTo(slope(p![v * 3]! + uv![v * 2]! * uv2![v * 2]!, p![v * 3 + 2]! + uv![v * 2 + 1]! * uv2![v * 2]!) + POOL_LIFT, 3);
  });
});
