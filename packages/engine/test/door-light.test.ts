import { describe, expect, it } from "vitest";
import { DOOR_MARK } from "../src/npr/dusk-look";
import type { ToonMaterials } from "../src/npr/toon-material";
import type { MeshSink } from "../src/renderer/mesh-sink";
import { nearSink, newBlock } from "../src/renderer/mapcity/prop-block";
import type { WorldProp } from "../src/renderer/mapcity/prop-batch";
import type { PropPoles } from "../src/renderer/mapcity/prop-poles";

/** The dusk look's mark on the doors (ADR-0143 P1b): their paint alone, and only in the look. */

const poles = { isPole: () => false, models: null, pole: null, props: null, dog: null } as unknown as PropPoles;
const prop = (kind: string, x: number): WorldProp => ({ prop: kind, x, y: 0, z: 0, yaw: 0.4, scale: 1, shape: 0, variant: 3 }) as unknown as WorldProp;
const baked = (pieces: WorldProp[], on?: boolean): MeshSink => {
  const materials = on === undefined ? {} : { materials: { dusk: { on } } as unknown as ToonMaterials };
  return nearSink({ quality: "high", poles, ...materials }, { ...newBlock("20:20"), pieces: new Map([[1, pieces]]) });
};
const alphas = (s: MeshSink): number[] => s.colors.filter((_, i) => i % 4 === 3);

describe("the light on the doors", () => {
  it("marks the paint of a door and leaves its glass, its lamp and its colours", () => {
    const [plain, lit] = [baked([prop("door", 0)]), baked([prop("door", 0)], true)];
    expect(alphas(plain)).toContain(1);
    expect(alphas(plain)).not.toContain(DOOR_MARK);
    expect(alphas(lit)).toEqual(alphas(plain).map((a) => (a === 1 ? DOOR_MARK : a)));
    expect(lit.colors.filter((_, i) => i % 4 !== 3)).toEqual(plain.colors.filter((_, i) => i % 4 !== 3));
  });

  it("marks nothing without the look, nor the bench and the planter before it and after it", () => {
    const row = [prop("bench", 5), prop("door", 0), prop("planter", 9)];
    expect(alphas(baked(row, false))).toEqual(alphas(baked(row)));
    const [bench, planter] = [baked([row[0]!]).vertexCount, baked([row[2]!]).vertexCount];
    const [all, was] = [alphas(baked(row, true)), alphas(baked(row))];
    expect(all.slice(0, bench)).toEqual(was.slice(0, bench));
    expect(all.slice(-planter)).toEqual(was.slice(-planter));
    expect(all).toContain(DOOR_MARK);
  });
});
