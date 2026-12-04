import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { BAZAR_LAMPS, RUSKA_LAMPS, SCENE_LAMP_GROUPS, TARG_MARKET_DETAIL, groundY } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { MeshSink } from "../src/renderer/mesh-sink";
import { cellKey } from "../src/renderer/mapcity/map-index";
import { HALO_KIND } from "../src/renderer/mapcity/prop-batch";
import { PROP_BLOCK } from "../src/renderer/mapcity/prop-shapes";
import { NO_GLOW, planSceneHalos, sceneLampGlow } from "../src/renderer/mapcity/scene-lamp-halos";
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
    const planned = planSceneHalos(sink, () => true, [RUSKA_LAMPS]);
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
    const glowing = planSceneHalos(new MeshSink(), (x, z) => blocks.has(cellKey(x, z, PROP_BLOCK)));
    expect(glowing.length).toBeGreaterThan(RUSKA_LAMPS.lamps.length + BAZAR_LAMPS.lamps.length);
    expect(halo!.getTotalVertices()).toBe(8 * glowing.length);
  });
});
