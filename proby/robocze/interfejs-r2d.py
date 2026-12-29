def sub(p, pairs):
    s=open(p,encoding='utf8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,a,s.count(a))
        s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
T='packages/app/test/'
sub(T+'broken-step-session.test.ts',[
("const playing = async () => {","const playing = async (tiles?: SessionTiles) => {"),
("autosaveIntervalTicks: INTERVAL });\n  session.newGame();","autosaveIntervalTicks: INTERVAL, ...(tiles ? { tiles } : {}) });\n  session.newGame();"),
('import { GameSession } from "../src/game-session";','import { GameSession } from "../src/game-session";\nimport type { SessionTiles } from "../src/session-deps";'),
("""  it("paused, the pictures go on""","""  it("the picture held for tiles on their way shows the place before: the save waits for the new one", async () => {
    const round = { in: true };
    const g = await playing({ ready: () => round.in, pump: () => {}, stuck: () => [], holds: () => true } as unknown as SessionTiles);
    g.session.step(frame());
    g.session.bus.emit("InteriorLeft", { interiorId: "clinic" });
    round.in = false;
    g.session.render(0);
    g.session.pictureDrawn();
    g.session.pageHidden();
    await flush();
    expect(g.store.autos).toBe(1);
    round.in = true;
    await g.play(1);
    expect(g.store.autos).toBe(2);
  });

  it("paused, the pictures go on"""),
])
sub(T+'autosave-retry.test.ts',[
("""describe("an autosave that failed (G-1881)", () => {
""","""describe("the page hidden before the picture of what asked for the save (G-2190)", () => {
  it.each(["quest-step", "quest", "contract", "district", "interior"] as const)("%s: written at that picture", async (trigger) => {
    broken = false;
    const g = make(maybe);
    g.autosave.drawn(true);
    g.autosave.request(trigger);
    await g.hide();
    expect(g.writes).toHaveBeenCalledTimes(0);
    g.autosave.drawn(true);
    await settle();
    expect(g.writes).toHaveBeenCalledTimes(1);
  });

  it("the interval changes nothing in the picture: the page hiding writes at once", async () => {
    broken = false;
    const g = make(maybe);
    g.autosave.drawn(true);
    g.autosave.request("interval");
    await g.hide();
    expect(g.writes).toHaveBeenCalledTimes(1);
  });
});

describe("an autosave that failed (G-1881)", () => {
"""),
])
