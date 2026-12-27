p='packages/engine/src/renderer/character-models.ts'
s=open(p).read()
def r(a,b):
    global s
    assert s.count(a)==1,a
    s=s.replace(a,b)
r('''    Promise.all([own, needs ? this.donorsOf(spec) : NO_DONORS])
      .catch((err: unknown) => {
        // A donor failed, not the model: that waits in the pool for the next try, also when it is still on its way.
        own.then((model) => this.pooled(model, poolKey), () => undefined);
        throw err;
      })
      .then(([model, donors]) => {
''','''    const files = [spec.url, ...lenders];
    const report = (err: unknown): void => {
      const failed = files.find((url) => library.retries.waits(url)) ?? spec.url;
      console.warn(`[models] ${failed} failed to load, asking again in ${library.retries.failed(failed)} s`, err);
    };
    const retry = (): void => {
      this.loading.delete(rig);
      this.giveBack(wearing);
      this.again(rig, choice, name, manifest === this.manifest ? files : []);
    };
    Promise.all([own, needs ? this.donorsOf(spec) : NO_DONORS])
      .then(([model, donors]) => {
''')
a=s.index('''      })
      .catch((err: unknown) => {
        this.loading.delete(rig);
        this.giveBack(wearing);
''')
b=s.index('  /** Returns the rig\'s model, if any, to the pool;')
s=s[:a]+'''      }, async (err: unknown) => {
        report(err);
        // A donor failed, not the model: that goes to the pool for the next try. The next try waits for one still on its
        // way, or it would find the pool empty and make a second (G-1940).
        await own.then((model) => this.pooled(model, poolKey), () => undefined);
        retry();
      })
      .catch((err: unknown) => {
        report(err);
        retry();
      });
  }

'''+s[b:]
open(p,'w').write(s)

p='packages/engine/test/model-retry.test.ts'
s=open(p).read()
a=s.index('  it("its own file coming after a donor failed is not')
b=s.index('  it("a file come for someone else ends')
s=s[:a]+'''  it.each([
    ["3 s, before the donor is asked for again", 3, 1],
    ["8 s, after it", 8, 1],
    ["8 s, and the donor fails twice", 8, 2],
    ["20 s, and the donor fails twice", 20, 2],
  ])("its own file on its way for %s: one model for each character", async (_, held, fails) => {
    const net = serve({ "second.vrm": fails }, ["own.vrm"]);
    const s = stage();
    const rigs = [s.spawn(TETSU), s.spawn(BORROWER)];
    await s.frames(held);
    net.release("own.vrm");
    await s.settled();
    expect(s.lost()).toBe(0);
    // Whatever is left of the donor's 5 s, and the 10 s after its second failure.
    await s.seconds(fails === 1 ? 5 - Math.min(5, held) : 15);
    expect(rigs.every((rig) => s.models.of(rig))).toBe(true);
    expect(await s.legsOf(rigs[0]!)).toBe("second.vrm");
    expect(s.standing()).toBe(2);
    expect([net.times("own.vrm"), net.times("second.vrm")]).toEqual([1, fails + 1]);
  });

  it("its own file cut off after a donor failed is asked for by its own clock", async () => {
    const net = serve({ "second.vrm": 1 }, ["own.vrm"]);
    const s = stage();
    const rig = s.spawn(TETSU);
    await s.frames(8);
    net.cut("own.vrm");
    await s.settled();
    await s.seconds(4);
    expect(net.times("own.vrm")).toBe(1);
    await s.frames(1);
    expect(net.times("own.vrm")).toBe(2);
    net.release("own.vrm");
    await s.settled();
    expect(s.models.of(rig)).toBeDefined();
    expect(s.standing()).toBe(1);
  });

  it("a character gone while its own file is on its way after a donor failed leaves its model to the next one", async () => {
    const net = serve({ "second.vrm": 1 }, ["own.vrm"]);
    const s = stage();
    s.leave(s.spawn(BORROWER));
    await s.frames(8);
    net.release("own.vrm");
    await s.settled();
    expect([s.models.variantsOf("own.vrm"), s.lost(), s.standing()]).toEqual([0, 0, 1]);
    const next = s.spawn(BORROWER);
    await s.settled();
    expect(s.models.of(next)).toBeDefined();
    expect(s.standing()).toBe(1);
  });

  it("a character dressed by a new manifest while it waited is not dressed again when the wait ends", async () => {
    serve({ "second.vrm": 1 });
    const s = stage();
    const rig = s.spawn(TETSU);
    await s.settled();
    // The new manifest does without the file that failed; its caller dresses everyone on screen.
    const { fixer: _fixer, ...next } = MANIFEST;
    s.models.setManifest(next);
    s.models.dress(rig, TETSU, "again");
    await s.settled();
    const worn = s.models.of(rig)?.model;
    expect(worn).toBeDefined();
    await s.seconds(6);
    expect(s.models.of(rig)?.model).toBe(worn);
    expect([s.standing(), s.lost()]).toEqual([1, 0]);
  });

'''+s[b:]
r('''  /** Models drawn on nobody,''','''  /** Seconds of frames while a held file keeps its characters loading. */
  const frames = async (n: number) => {
    for (let s = 0; s < n; s++) {
      models.update(1, s);
      for (let i = 0; i < 20; i++) await tick();
    }
  };
  /** Models drawn on nobody,''')
r('leave, settled, seconds, lost','leave, settled, seconds, frames, lost')
r('''  it("a character the new manifest has no model for''','''  it("donors ready for the old manifest lend nothing to a character that comes after the new one", async () => {
    serve();
    const s = stage();
    const first = s.spawn(TETSU);
    await s.settled();
    expect(await s.legsOf(first)).toBe("second.vrm");
    s.leave(first);
    s.models.setManifest(NEXT);
    const next = s.spawn(TETSU);
    await s.settled();
    expect(await s.legsOf(next)).toBe("donor.vrm");
  });

  it("a character the new manifest has no model for''')
open(p,'w').write(s)
