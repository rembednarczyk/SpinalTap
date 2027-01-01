import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { RawTexture, Scene, VertexBuffer } from "../src/babylon";
import { MeshSink } from "../src/renderer/mesh-sink";
import { Signage } from "../src/renderer/signage";
import { BLOCK_REACH, SIGN_REACH, chunkSignage, planSignage, signageParts } from "../src/renderer/signage-plan";
import { shuffled, splitMarket } from "./fixtures/split-market";

/**
 * The street signage per chunk (ADR-0115 C2): each chunk's part, planned from the chunks round it, is its part of the whole
 * city's plan, whatever order the chunks are asked for in, and the mesh of the chunks shown is the whole plan's restricted to them.
 */

const flat = () => 0;
/** The old market cut in nine, and a copy of it 400 m away (out of `SIGN_REACH`): seams through blocks, props listed twice. */
const TABLE = splitMarket(3, 2, 400);
const WHOLE = signageParts(TABLE, flat);

const dump = (s: MeshSink) => ({ positions: s.positions, normals: s.normals, colors: s.colors, uvs: s.uvs, uvs2: s.uvs2, indices: s.indices });

/** The whole plan's parts of the chunks given, in the table's order. */
const restricted = (ids: ReadonlySet<string>, whole = WHOLE): MeshSink => {
  const sink = new MeshSink();
  for (const c of TABLE) if (ids.has(c.id)) sink.append(whole.get(c.id) as MeshSink);
  return sink;
};

describe("the signage per chunk (ADR-0115 C2)", () => {
  it("the split market signs as the whole market, the parts of the whole plan put together", () => {
    const whole = planSignage(TABLE, flat);
    // Both copies signed, with signs on the chunks cut through: the measure is not empty.
    expect(whole.vertexCount).toBeGreaterThan(100);
    expect(dump(restricted(new Set(TABLE.map((c) => c.id))))).toEqual(dump(whole));
    expect([...WHOLE.values()].filter((s) => !s.empty).length).toBeGreaterThanOrEqual(4);
    // The same building is signed once, by the first chunk listing it.
    expect(planSignage([...TABLE, ...TABLE.map((c) => ({ ...c, id: `${c.id}-again` }))], flat).vertexCount).toBe(whole.vertexCount);
  });

  it("gives each chunk its part of the whole plan, asked for in any order", () => {
    for (const seed of [0, 1, 2]) {
      const order = seed === 0 ? [...TABLE].reverse() : shuffled(TABLE, seed);
      const part = chunkSignage(TABLE, flat);
      for (const c of order) expect(dump(part(c.id)), `${c.id}, order ${seed}`).toEqual(dump(WHOLE.get(c.id) as MeshSink));
    }
  });

  it("reaches no further than the props can matter", () => {
    // A block's half diagonal in the market stays within the reach the parts read round them.
    for (const c of TABLE) for (const p of c.props) if (p.view.kind === "block") expect(Math.hypot(p.view.size.x, p.view.size.z) / 2).toBeLessThanOrEqual(BLOCK_REACH);
    expect(SIGN_REACH).toBeLessThan(400);
  });

  it("shows the chunks given, in the table's order, as they enter, leave and enter again", () => {
    const scene = new Scene(new NullEngine());
    const signage = new Signage(scene, TABLE, RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, scene));
    const positions = () => Array.from(signage.mesh?.getVerticesData(VertexBuffer.PositionKind) ?? []);
    // The game's signage stands on Lublin's ground.
    const onGround = signageParts(TABLE);
    // In the 32 bits the mesh and the card hold them in (G-2042).
    const expected = (ids: readonly string[]) => Array.from(new Float32Array(restricted(new Set(ids), onGround).positions));
    expect(signage.mesh).toBeNull();
    const first = TABLE.slice(0, 5).map((c) => c.id);
    const second = TABLE.slice(3, 12).map((c) => c.id);
    for (const ids of [first, [...first, ...second].reverse(), second, [], shuffled(first, 7), first]) {
      signage.show(ids);
      expect(positions(), ids.join()).toEqual(expected(ids));
      // One mesh at a time: the chunks gone take their signs with them.
      expect(scene.meshes.filter((m) => m.material === signage.material).length).toBe(signage.mesh ? 1 : 0);
    }
    scene.dispose();
  });
});
