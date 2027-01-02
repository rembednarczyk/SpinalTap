p='packages/engine/test/fewer-pixels.test.ts'
s=open(p).read()
i=s.index('  it("makes no program of its own without'); j=s.index('  it("keeps its place behind whatever')
s=s[:i]+'''  it("compiles today's programs without the parameter and with the slider's way, its own only for a picture drawn up", async () => {
    const programs = async (pixels?: FewerPixels) => {
      const g = game("high", pixels);
      g.scene.render();
      await new Promise((done) => setTimeout(done, 20));
      return g.page.calls.filter((c) => c.name === "shaderSource").map((c) => c.args[1] as string);
    };
    const today = await programs();
    expect(today.length).toBeGreaterThan(10);
    expect(today.some((text) => text.includes("grainSeed"))).toBe(false);
    expect(await programs(plain(0.85))).toEqual(today);
    expect((await programs(up(0.85))).filter((text) => text.includes("grainSeed"))).toHaveLength(1);
  });

'''+s[j:]
s=s.replace('''  pass.onApply({ setFloat''','''  pass.onApplyObservable.notifyObservers({ setFloat''')
s=s.replace('''renderer.lineArt!.postProcess.onApply(new Proxy''','''renderer.lineArt!.postProcess.onApplyObservable.notifyObservers(new Proxy''')
open(p,'w').write(s)
