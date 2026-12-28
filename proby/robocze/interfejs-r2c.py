def sub(p, pairs):
    s=open(p,encoding='utf8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,a,s.count(a))
        s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
T='packages/app/test/'
sub(T+'broken-step-session.test.ts',[
("""describe("the autosave once no picture gets through (G-2190)", () => {
""","""describe("the autosave once no picture gets through (G-2190)", () => {
  /** A step whose event asks for an autosave, the frame it falls in not drawn yet. */
  const ask = (g: Awaited<ReturnType<typeof playing>>, event: "InteriorEntered" | "InteriorLeft") => {
    g.session.step(frame());
    g.session.bus.emit(event, { interiorId: "clinic" });
    g.session.step(frame());
    g.session.render(0);
  };

  it("what a step asked for is written once the picture after it is whole, as that picture shows the game", async () => {
    const g = await playing();
    // The interval over and a place entered in the frame that is the first to fail.
    for (let i = 0; i < INTERVAL + 1; i++) g.session.step(frame());
    ask(g, "InteriorEntered");
    await flush();
    expect(g.store.autos).toBe(1);
    g.session.pictureLost();
    g.session.pageHidden();
    await flush();
    expect(g.store.autos).toBe(1);
    g.session.step(frame());
    g.session.render(0);
    const { tick } = g.session.sim;
    g.session.pictureDrawn();
    await flush();
    expect(g.store.autos).toBe(2);
    expect(JSON.parse((await g.store.get(AUTOSAVE_SLOT))!)).toMatchObject({ tick });
  });

  it.each(["InteriorEntered", "InteriorLeft"] as const)("the page hidden between %s and its first picture: written at that picture, also within the cooldown of places", async (event) => {
    const g = await playing();
    ask(g, event);
    g.session.pageHidden();
    await flush();
    expect(g.store.autos).toBe(1);
    g.session.pictureDrawn();
    await flush();
    expect(g.store.autos).toBe(2);
  });

  it("the page hidden before a new game's first picture leaves the last game's save", async () => {
    const g = await playing();
    g.session.newGame();
    g.session.step(frame());
    g.session.render(0);
    g.session.pageHidden();
    await flush();
    expect(g.store.autos).toBe(1);
  });

  it("a step the card had no room to draw is no reason to lose the save as the page hides", async () => {
    const g = await playing();
    g.session.step(frame());
    g.session.render(0);
    g.session.pageHidden();
    await flush();
    expect(g.store.autos).toBe(2);
  });

  it("paused, the pictures go on and nothing is written till the game does", async () => {
    const g = await playing();
    ask(g, "InteriorLeft");
    g.session["c"].autosave.request("quest");
    g.session.pause();
    g.session.pictureDrawn();
    await flush();
    expect(g.store.autos).toBe(1);
    g.session.resume();
    await g.play(1);
    expect(g.store.autos).toBe(2);
  });

"""),
("    g.session.pictureLost = true;\n    await g.play(INTERVAL + 1);\n","""    for (let i = 0; i < INTERVAL + 1; i++) {
      g.session.step(frame());
      g.session.render(0);
      g.session.pictureLost();
    }
"""),
("    g.session.pictureLost = false;\n",""),
])
sub(T+'game-stop.test.tsx',[
('import { gameLoop } from "../src/game-frame";','import { drawPicture, gameLoop } from "../src/game-frame";'),
("""  const faults = { step: null as Error | null, picture: null as Error | null };
""","""  const faults = { step: null as Error | null, picture: null as Error | null, scene: null as Error | null };
  /** The card's room for a frame, and the scene the page draws after the session's part. */
  const stage = {
    pacer: { canDraw: true, frames: 0, drawn: () => void stage.pacer.frames++ },
    scene: { render: () => { if (faults.scene) throw faults.scene; } },
  };
"""),
("""      session.render(alpha);
      pictures++;
""","""      session.render(alpha);
      if (drawPicture(stage, session, true)) pictures++;
"""),
("faults, turn, turns, saves,","faults, stage, turn, turns, saves,"),
("""    expect(p.session.pictureLost).toBe(true);
    p.faults[where] = null;
    p.turn(1);
    expect(p.session.pictureLost).toBe(false);
    p.turn(29);
""","""    p.faults[where] = null;
    p.turn(30);
"""),
("""describe("an error in every frame", () => {
""","""describe("the autosave asked for by a place no picture can show (G-2190)", () => {
  const AUTO = "auto";
  const inPlay = async () => {
    const p = page();
    const write = vi.spyOn(p.persistence, "save");
    run(() => p.session.newGame());
    p.turn(5);
    const autos = () => write.mock.calls.filter(([slot]) => slot === AUTO).length;
    const settle = () => act(async () => {});
    p.session.pageHidden();
    await settle();
    expect(autos()).toBe(1);
    /** The next frame's step enters the clinic, more than the cooldown of places after the last save. */
    const enter = () => {
      p.session["c"].autosave["savedTick"] = null;
      const step = p.session.step.bind(p.session);
      p.session.step = (input) => {
        p.session.step = step;
        step(input);
        p.session.bus.emit("InteriorEntered", { interiorId: "clinic" });
        step(input);
      };
    };
    return { ...p, autos, settle, enter };
  };

  it("the frame that asks is the first to fail: the last good save stays, to the stopped game and past it", async () => {
    const p = await inPlay();
    p.enter();
    p.faults.scene = new Error("no picture");
    p.turn(1);
    await p.settle();
    expect(p.reports).toHaveLength(1);
    p.session.pageHidden();
    p.turn(60 * 3);
    p.session.pageHidden();
    await p.settle();
    expect(window_()).not.toBeNull();
    expect(p.autos()).toBe(1);
  });

  it("drawn, it is written in that very frame; with no room on the card in the next one that is", async () => {
    const p = await inPlay();
    p.enter();
    p.turn(1);
    await p.settle();
    expect(p.autos()).toBe(2);
    p.enter();
    p.stage.pacer.canDraw = false;
    const { frames } = p.stage.pacer;
    p.turn(3);
    await p.settle();
    expect(p.autos()).toBe(2);
    expect(p.stage.pacer.frames).toBe(frames);
    p.stage.pacer.canDraw = true;
    p.turn(1);
    await p.settle();
    expect(p.autos()).toBe(3);
    expect(p.stage.pacer.frames).toBe(frames + 1);
  });

  it("an error with nothing asked: hidden before the next whole picture, the page writes nothing", async () => {
    const p = await inPlay();
    p.faults.scene = new Error("no picture");
    p.turn(1);
    p.faults.scene = null;
    p.stage.pacer.canDraw = false;
    // A frame that came back but drew nothing says nothing of the picture.
    p.turn(1);
    p.session.pageHidden();
    await p.settle();
    expect(p.autos()).toBe(1);
    p.stage.pacer.canDraw = true;
    p.turn(1);
    await p.settle();
    expect(p.autos()).toBe(2);
  });

  it("the reference still is drawn whatever room the card has", () => {
    const drawn: string[] = [];
    const still = { scene: { render: () => void drawn.push("scene") }, pacer: { canDraw: false, drawn: () => void drawn.push("fence") } };
    const told = { pictureDrawn: () => void drawn.push("told") };
    expect(drawPicture(still, told, false)).toBe(true);
    expect(drawPicture(still, told, true)).toBe(false);
    expect(drawn).toEqual(["scene", "told"]);
  });
});

describe("an error in every frame", () => {
"""),
])
sub(T+'end-screen-load-session.test.ts',[
("""  it("comes up anew over a loaded game""","""  it("that would not draw is gone for this game alone, unseen: a load brings it up again (G-2190)", () => {
    const { session, ui } = onEndScreen();
    session.intents.partFailed("endScreen");
    expect(ui.getState().endScreen).toBeNull();
    expect(session.inControl).toBe(true);
    steps(session, RECALL_CALM_TICKS + 1);
    expect(ui.getState().endScreen).toBeNull();
    expect(session.sim.domain.flags).not.toContain(seenFlag(END_SCREEN));
    session.restore(session.saves.snapshot(), false);
    steps(session, RECALL_CALM_TICKS + 1);
    expect(ui.getState().endScreen).not.toBeNull();
  });

  it("comes up anew over a loaded game"""),
])
sub(T+'ui-part-session.test.tsx',[
("""const start = (): Game => {
  const game = mountGame({ seed: 7 });
""","""const start = (touch = false): Game => {
  const game = mountGame({ seed: 7, touch });
"""),
("""  it("the pause: back to the game,""","""  it("the phone's pad that will not draw at all: after the tries its pause alone, and the menu, the save and the way out behind it", () => {
    const game = start(true);
    const pad = () => screen.queryByTestId("touch-controls");
    const button = () => screen.queryByTestId("touch-pause");
    expect(pad()!.contains(button())).toBe(true);
    const { phone } = game.ui.getState();
    run(() => patchUi(game.ui, { phone: spoil(phone, "unread") }));
    expect(pad()).toBeNull();
    for (let i = 0; i < PART_RETRIES; i++) wait(PART_RETRY_MS);
    expect(pad()).toBeNull();
    expect(button()!.closest(".touch__top")!.closest(".ui-layer--touch")).not.toBeNull();
    fireEvent.click(button()!);
    expect(screen.queryByTestId("pause-menu")).not.toBeNull();
    // Gone under the menu, as the pad is, and back after it.
    expect(button()).toBeNull();
    run(() => game.session.resume());
    fireEvent.click(button()!);
    expect(game.session.screen).toBe("paused");
    run(() => patchUi(game.ui, { phone }));
    run(() => game.session.newGame());
    game.step(1);
    expect(game.session.screen).toBe("playing");
  });

  it("a way out that throws too: the rest of the page stands, and the error is told", () => {
    const game = start();
    const told: unknown[] = [];
    const queue = globalThis.queueMicrotask;
    vi.spyOn(globalThis, "queueMicrotask").mockImplementation((f) => queue(() => {
      try {
        f();
      } catch (error) {
        told.push(error);
      }
    }));
    game.session["c"].wait.closeWait = () => {
      throw new Error("no way out");
    };
    run(() => game.session.intents.openWait());
    expect(() => run(() => patchUi(game.ui, { wait: poison() }))).not.toThrow();
    expect(hud()).not.toBeNull();
    expect(document.querySelector(".toasts")).not.toBeNull();
    return Promise.resolve().then(() => expect(told).toEqual([new Error("no way out")]));
  });

  it("a talk that will not draw half way through it starts over with the next one", () => {
    const game = start();
    const { session, ui } = game;
    run(() => openPanel(session, "dialogue"));
    const first = ui.getState().dialogue!;
    run(() => session.intents.choose(0));
    expect(ui.getState().dialogue!.lines).not.toEqual(first.lines);
    run(() => patchUi(ui, { dialogue: poison() }));
    expect(session.narrative.inConversation).toBe(false);
    game.step(1);
    run(() => openPanel(session, "dialogue"));
    expect(ui.getState().dialogue!.lines).toEqual(first.lines);
  });

  it("the pause: back to the game,"""),
])
sub(T+'panel-keys-ui.test.tsx',[
("""  it("the answers keep up and down, round both ends""","""  it("down from the notice comes back to the button the focus left the window by (G-2191)", () => {
    const game = start();
    run(() => game.session.intents.openWait());
    run(() => patchUi(game.ui, { mapUpdated: true }));
    const stop = screen.getByTestId("wait-window").querySelector("button")!;
    stop.focus();
    pad("ArrowUp");
    expect(document.activeElement).toBe(reload());
    pad("ArrowDown");
    expect(document.activeElement).toBe(stop);
  });

  it("the answers keep up and down, round both ends"""),
])
