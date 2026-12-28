def sub(p, pairs):
    s=open(p,encoding='utf8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,a,s.count(a))
        s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
T='packages/app/test/'
sub('packages/ui/src/touch/touch-controls.tsx',[
("""  const session = useSessionIntents();
  const toggleCharacter""","""  const toggleCharacter"""),
("""      <button type="button" className="touch__btn touch__btn--small" aria-label={t("touch.pause")} onClick={() => session.pause()}>
        II
      </button>
    </div>
  );
};
""","""      <PauseButton />
    </div>
  );
};

const PauseButton = () => {
  const t = useT();
  const session = useSessionIntents();
  return (
    <button type="button" className="touch__btn touch__btn--small" aria-label={t("touch.pause")} data-testid="touch-pause" onClick={() => session.pause()}>
      II
    </button>
  );
};

/** In place of a pad that will not draw (G-2190): the pause, a phone's only way to the save and out of the game. */
export const TouchPause = () => (
  <div className="touch ui-layer ui-layer--touch">
    <div className="touch__top">
      <PauseButton />
    </div>
  </div>
);
"""),
])
sub('packages/ui/src/game-ui.tsx',[
('import { TouchControls } from','import { TouchControls, TouchPause } from'),
('<Part id="touch">','<Part id="touch" instead={() => <TouchPause />}>'),
])
sub('packages/app/src/controllers/end-screen-controller.ts',[
("""import { endScreenVm }""","""import type { Simulation } from "@seki/sim";
import { endScreenVm }"""),
("""  private open = false;
""","""  private open = false;
  /** The game whose screen would not draw (`closeFailed`). */
  private undrawn: Simulation | null = null;
"""),
("if (this.open || sim.session","if (this.open || this.undrawn === sim || sim.session"),
("""  /** Closes the screen without marking""","""  /** The screen would not draw (G-2190): not seen, so a load brings it up again, and this game goes on without it. */
  closeFailed(): void {
    this.undrawn = this.deps.sim();
    this.closeSilently();
    this.deps.focus.settle();
  }

  /** Closes the screen without marking"""),
])
sub('packages/app/src/session-screen.ts',[("c.endScreen.closeEndScreen()","c.endScreen.closeFailed()")])

# tests
sub(T+'frame-mend.test.ts',[("session: { pictureLost: false }","session: { pictureLost: () => {} }")])
sub(T+'autosave-retry.test.ts',[
("""    autosave.step();
    await settle();
  };""","""    autosave.step();
    autosave.drawn(true);
    await settle();
  };"""),
])
