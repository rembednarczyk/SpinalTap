import re
def sub(p, pairs):
    s=open(p,encoding='utf8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,a,s.count(a))
        s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
A='packages/app/src/'
sub(A+'controllers/autosave-controller.ts',[
("""   * A save now could be loaded into: playing, in control""","""   * A save now could be loaded into: the game not stopped, playing, in control"""),
(""" * pending save, written at the first safe moment the step loop reaches; the page going away is
 * written at once, or not at all when the moment is not safe.
 */""",""" * pending save, written at the first safe moment with its picture drawn (`drawn`); the page going away is
 * written at once, or not at all when the moment is not safe.
 */"""),
("""  private hiddenTick: number | null = null;
""","""  private hiddenTick: number | null = null;
  /**
   * A whole picture came after the last thing that changed what there is to draw. What cannot be drawn is no save to
   * load: it would end the same, over the last good one (G-2190).
   */
  private seen = false;
"""),
("""    deps.bus.on("InteriorEntered", (e) => {
""","""    deps.bus.on("InteriorEntered", (e) => {
      this.seen = false;
"""),
("""this.request("interior");
    });
  }
""","""this.request("interior");
    });
    deps.bus.on("InteriorLeft", () => void (this.seen = false));
  }
"""),
("""  request(trigger: AutosaveTrigger): void {
""","""  request(trigger: AutosaveTrigger): void {
    // The interval and the page hiding come of no change in the game.
    if (trigger !== "interval" && trigger !== "hidden") this.seen = false;
"""),
("""    this.hiddenTick = null;
    this.savedTick = null;
""","""    this.hiddenTick = null;
    this.seen = false;
    this.savedTick = null;
"""),
("""  /** After each simulation step: notice a new district and the interval, then write if it is safe. */""","""  /** After each simulation step: notice a new district and the interval. */"""),
("""      this.deps.view.damaged();
    }
    if (this.failedTick""","""      this.deps.view.damaged();
    }
  }

  /** A frame of the game threw: until a whole one there is no telling whether it can be drawn. */
  undrawn(): void {
    this.seen = false;
  }

  /**
   * The picture of the game as its last step left it is on the screen, whole. While the game goes on (`stepping`) what
   * is due is written now and not in the step: that one may be the first nothing can draw.
   */
  drawn(stepping: boolean): void {
    this.seen = true;
    if (!stepping) return;
    const sim = this.deps.sim();
    if (this.failedTick"""),
("""   * In the air it waits for the landing instead: a hidden page steps no further, so the save is
   * written once the player is back and she is on the floor (G-335).
""","""   * In the air it waits for the landing instead: a hidden page steps no further, so the save is
   * written once the player is back and she is on the floor (G-335). So does a place no picture has shown yet (G-2190).
"""),
("""    if (this.deps.airborne()) {
      this.request""","""    if (this.deps.airborne() || !this.seen) {
      this.request"""),
])
sub(A+'controllers/compose.ts',[
("""  /** The last frame threw (`GameSession.pictureLost`). */
  pictureLost(): boolean;
""",""),
(""" Nor over the last good save while no
    // picture gets through, or once that stopped the game: a load of what cannot be drawn would end the same (G-2190).
"""," Nor over the last good save once\n    // no picture gets through and that stopped the game: a load would end the same (G-2190).\n"),
("!s.pictureLost() && ",""),
])
sub(A+'game-session.ts',[
("""  /** The last frame threw and no whole one came after it yet, as the page's loop tells (`runFrames`). */
  pictureLost = false;
""",""),
("""      pictureLost: () => this.pictureLost,
""",""),
("""  syncHud(): void {
    this.loop.syncHud();
  }
""","""  /** The frame `render` prepared is drawn, whole (`drawPicture`). */
  pictureDrawn(): void {
    this.loop.pictureDrawn();
  }

  /** A frame threw, as the page's loop tells (`runFrames`). */
  pictureLost(): void {
    this.c.autosave.undrawn();
  }

  syncHud(): void {
    this.loop.syncHud();
  }
"""),
])
sub(A+'session-loop.ts',[
("""  private failed: Simulation | null = null;
""","""  private failed: Simulation | null = null;
  /** The last frame prepared shows the world as it is, not the one held for tiles on their way. */
  private current = false;
"""),
("""    const holding = this.holding();
    if (holding) this.heldFrames++;
""","""    const holding = this.holding();
    this.current = !holding;
    if (holding) this.heldFrames++;
"""),
("""  /** The simulation steps: playing, no panel up""","""  /** The frame `render` prepared is on the screen, whole: the autosave's moment. */
  pictureDrawn(): void {
    if (this.current) this.deps.controllers().autosave.drawn(this.running);
  }

  /** The simulation steps: playing, no panel up"""),
])
sub(A+'game-stop.ts',[
("""  /** The game in the frames: told whether the last one got through, as its autosave waits for one that did. */
  readonly session: { pictureLost: boolean };""","""  /** The game in the frames: told of one that threw, as its autosave waits for a picture that got through. */
  readonly session: { pictureLost(): void };"""),
("""    frame();
    session.pictureLost = false;
""","""    frame();
"""),
("    session.pictureLost = true;\n","    session.pictureLost();\n"),
])
sub(A+'game-frame.ts',[
("""/** The audio's part in a frame (`SynthAudio`). */""","""/** What draws the scene, and tells when the card has room for a frame (`Stage`). */
export interface PictureStage {
  readonly scene: { render(): void };
  readonly pacer: { readonly canDraw: boolean; drawn(): void };
}

/**
 * Draws the game and tells the session once the picture is whole: only then is what it shows worth an autosave (G-2190).
 * False when the card has no room for a frame (G-029); not `paced`, the reference still, is drawn as it comes.
 */
export const drawPicture = ({ scene, pacer }: PictureStage, session: { pictureDrawn(): void }, paced: boolean): boolean => {
  if (paced && !pacer.canDraw) return false;
  scene.render();
  if (paced) pacer.drawn();
  session.pictureDrawn();
  return true;
};

/** The audio's part in a frame (`SynthAudio`). */"""),
])
sub(A+'main.tsx',[
("""    // A frame waits for the GPU to catch up (G-029); the reference still is drawn as it comes.
    // Behind the loading screen the preparation draws its own warm-up frames (ADR-0057).
    if (!drawScene || session.preparing || (!reference && !stage.pacer.canDraw)) return;
    stage.scene.render();
    if (!reference) stage.pacer.drawn();
""","""    // Behind the loading screen the preparation draws its own warm-up frames (ADR-0057).
    if (!drawScene || session.preparing || !drawPicture(stage, session, !reference)) return;
"""),
])
