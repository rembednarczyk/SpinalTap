import sys
for w in ("v-limity-wt","v-limity-base"):
    p=f"/tmp/claude-0/s/999399459739/scratchpad/{w}/packages/engine/test/v-limity-sonda.test.ts"
    t=open(p).read()
    t=t.replace('| "ok" | "slow"','| "ok" | "late"')
    t=t.replace('  done = true;\n  r.end(f);\n','  done = true;\n  if (m === "late") realTimeout(() => r.end(f), 400); else r.end(f);\n')
    t=t.replace('it.each<Mode>(["ok", "silent", "half", 500, 404])("plik','it.each<Mode>(["late", "silent", "half", 500, 404])("plik').replace('m !== "ok"','m !== "late"').replace('m === "ok" ? 1 : 2','m === "late" ? 1 : 2')
    t=t.replace('await setup("ok")','await setup("late")')
    t=t.replace('''  it("odejscie i zamkniecie''','''  it("stroj zdjety i zalozony, model A-B-A, plik pozno: jedna kurtka na A", async () => {
    const s = await setup("late");
    s.on(1); s.lo.set(s.rig, BARE, "c"); s.on(0); s.lo.set(s.rig, JACKET, "c");
    expect(s.lo.dress.firstComing(s.rig)).toBe(true);
    expect(await until(() => s.j().length > 0)).toBe(true); await sleep(100);
    expect(s.j()).toHaveLength(1); expect(s.owner()).toBe(0); expect(asked.length).toBe(1);
    expect(s.lo.dress.firstComing(s.rig)).toBe(false);
    s.scene.dispose(); s.e.dispose();
  });
  it("odejscie i zamkniecie''')
    open(p,"w").write(t)
