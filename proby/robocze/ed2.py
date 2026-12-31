import re
p='packages/core/test/decals.test.ts'; s=open(p).read()
s=s.replace("width: 1, height: 0.5, lift: GRAFFITI_MAX_LIFT })","width: 1, lift: GRAFFITI_MAX_LIFT })")
s=s.replace("{ design: 7, width: 6.3, height: 6.3, lift: GRAFFITI_MAX_LIFT, band: true });\n    expect(graffitiLayout(banded)).toEqual({ design: 7, width: 6.3, height: 6.3, lift: GRAFFITI_MAX_LIFT, band: true });",
"{ design: 32, width: GRAFFITI_MAX_WIDTH, lift: GRAFFITI_MAX_LIFT, band: true, age: 2, hue: 7, glow: true });\n    expect(graffitiLayout(banded)).toEqual({ design: 32, width: GRAFFITI_MAX_WIDTH, height: graffitiHeight(32, GRAFFITI_MAX_WIDTH), lift: GRAFFITI_MAX_LIFT, band: true, age: 2, hue: 7, glow: true });")
s=s.replace("{ design: 7, width: 1, height: 1, lift: 1 }","{ design: 7, width: 1, lift: 1 }").replace("GRAFFITI_MAX_LIFT,","GRAFFITI_MAX_LIFT,\n  GRAFFITI_MAX_WIDTH,\n  graffitiHeight,",1)
open(p,'w').write(s)
p='packages/engine/test/decal-models.test.ts'; s=open(p).read()
s=s.replace("import { LAYER, graffitiModel }","import { PAINT_OUT, graffitiModel }").replace("graffitiVariant, hostFace,","graffitiHeight, graffitiVariant, hostFace,")
a=s.index('  it("lies flat in its layers'); b=s.index('  it("lies on the plinth band')
s=s[:a]+'''  it("is one quad off the wall in its design's own proportions, its uv the design's place in the atlas", () => {
    for (let design = 0; design < GRAFFITI_DESIGNS; design++) {
      for (const [width, lift] of [[0.6, 0.3], [6, 12.5]] as const) {
        const g = graffitiModel({ design, width, lift });
        const height = graffitiHeight(design, width);
        expect(g.vertexCount, `design ${design}`).toBe(4);
        for (const p of points(g)) {
          expect(Math.abs(p.x)).toBeCloseTo(width / 2, 9);
          expect([0, 1]).toContain(Math.round(((p.y - lift) / height) * 1e6) / 1e6);
          expect(p.z).toBe(PAINT_OUT);
        }
        const [us, vs] = [0, 1].map((k) => [0, 1, 2, 3].map((i) => g.uvs[i * 2 + k]!));
        expect((Math.max(...us!) - Math.min(...us!)) / (Math.max(...vs!) - Math.min(...vs!))).toBeCloseTo(width / height, 3);
        expect(g.uvs.every((v) => Number.isInteger(v) && v > 0)).toBe(true);
        for (let i = 0; i < 4; i++) {
          expect([g.normals[i * 3], g.normals[i * 3 + 1], g.normals[i * 3 + 2]]).toEqual([0, 0, 1]);
          // Read from the left: the reader's left is the piece's +x, the picture's top its +y.
          expect(g.uvs[i * 2]).toBe(g.positions[i * 3]! > 0 ? Math.min(...us!) : Math.max(...us!));
          expect(g.uvs[i * 2 + 1]).toBe(g.positions[i * 3 + 1]! > lift + EPS ? Math.min(...vs!) : Math.max(...vs!));
        }
      }
    }
  });

'''+s[b:]
s=s.replace("width: 1.4, height: 0.5, lift: 0.2","width: 1.4, lift: 0.2").replace("graffitiModel({ design, width: 2, height: 1, lift: 0.3 }).positions","graffitiModel({ design, width: 2, lift: 0.3 }).uvs").replace("          height: 0.6,\n","").replace("width: 1, height: 0.6, lift: 0.3","width: 1, lift: 0.3")
open(p,'w').write(s)
