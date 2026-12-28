import re
def sub(p, pairs):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==1,(p,a[:60],s.count(a)); s=s.replace(a,b)
    open(p,'w').write(s)
sub('packages/sim/src/loop/fixed-step-loop.ts',[
("""  render(alpha: number): void;
}
""","""  render(alpha: number): void;
  /**
   * True while `update` does not step the world (the pause, a menu that stands the clock): the picture then holds
   * where it was between the last two steps, and goes on from there, owing nothing for the time it stood (G-1941).
   */
  stands?(): boolean;
}
"""),
("""  private last: number | null = null;
""","""  private last: number | null = null;
  /** How far past the last step (ms) the picture holds while the world stands; null while it goes. */
  private stood: number | null = null;
"""),
("""      this.accumulator += elapsed;
      while (this.accumulator >= this.stepMs && steps < this.maxSteps) {
        this.callbacks.update();
        this.accumulator -= this.stepMs;
        steps += 1;
      }
""","""      if (this.stands()) this.stood ??= this.accumulator;
      if (this.stood !== null && !this.stands()) {
        // On again since the last frame: the time between them was the pause's.
        this.accumulator = this.stood;
        this.stood = null;
      } else this.accumulator += elapsed;
      while (this.accumulator >= this.stepMs && steps < this.maxSteps) {
        this.callbacks.update();
        this.accumulator -= this.stepMs;
        steps += 1;
        this.turned();
      }
"""),
("""    this.callbacks.render(this.paused ? 0 : this.accumulator / this.stepMs);
    return steps;
  }
""","""    this.callbacks.render(this.paused ? 0 : (this.stood ?? this.accumulator) / this.stepMs);
    return steps;
  }

  private stands(): boolean {
    return this.callbacks.stands?.() ?? false;
  }

  /** The world stopped or went on within an update: the picture ends the step it was in, never goes back in it. */
  private turned(): void {
    const stands = this.stands();
    if (stands) this.stood ??= this.stepMs;
    else if (this.stood !== null) {
      this.stood = null;
      this.accumulator = 0;
    }
  }
"""),
])
sub('packages/app/src/session-loop.ts',[
("    if (!screen.running || this.holding()) return;","    if (!this.running) return;"),
("""  /** Asks for the tiles round `at`;""","""  /** The simulation steps: playing, no panel up that stands the clock, and the tiles round her in. */
  get running(): boolean {
    return this.deps.screen.running && !this.holding();
  }

  /**
   * The world on the screen stands (G-1941): a game under way that does not step, whatever stops it. Not the title,
   * whose city goes on behind it (G-2043), nor death, where she still falls.
   */
  get still(): boolean {
    const { screen } = this.deps.screen;
    return (screen === "playing" || screen === "paused") && !this.running;
  }

  /** Asks for the tiles round `at`;"""),
])
sub('packages/app/src/game-session.ts',[
("""  /** The clock runs: playing, with no menu or panel up that stands it. */
  get running(): boolean {
    return this.view.running;
  }
""","""  /** The clock runs: playing, with no menu or panel up that stands it, and the tiles round her in. */
  get running(): boolean {
    return this.loop.running;
  }

  /** The world on the screen stands (`SessionLoop.still`): nothing of it moves nor sounds a step. */
  get still(): boolean {
    return this.loop.still;
  }
"""),
])
sub('packages/engine/src/renderer/babylon-renderer.ts',[
("""   * simulation's (ADR-0128 stage 2), so a frozen game holds their walks while the city and the light settle.
   */
  frame(dt: number, figures = dt): void {""","""   * simulation's (ADR-0128 stage 2), so a frozen game holds their walks while the city and the light settle. `world` is
   * the clock of all else the game moves (the drones, the metro, the camera, the fight's effects): 0 in a pause (G-1941).
   */
  frame(dt: number, figures = dt, world = dt): void {"""),
("    this.metro.update(dt);","    this.metro.update(world);"),
("    this.drones.update(dt, ","    this.drones.update(world, "),
("    this.alchemia.parking.update(dt, ","    this.alchemia.parking.update(world, "),
("    this.rig.update(target, dt);","    this.rig.update(target, world);"),
("    this.fx.update(dt);","    this.fx.update(dt, world);"),
])
sub('packages/engine/src/renderer/screen-fx.ts',[
("""  /** After the camera has moved: VFX, muzzle light, atmosphere, palette, post-process, grade, rain. */
  update(dt: number): void {""","""  /** After the camera has moved: VFX, muzzle light, atmosphere, palette, post-process, grade, rain. The fight's effects go by `world`, 0 in a pause. */
  update(dt: number, world = dt): void {"""),
("    this.effects.update(dt);\n    this.updateMuzzles(dt);\n    this.lasers.update(dt,","    this.effects.update(world);\n    this.updateMuzzles(world);\n    this.lasers.update(world,"),
("    this.trails.update(dt,","    this.trails.update(world,"),
("this.flash.life -= dt;","this.flash.life -= world;"),
("    this.fx.update(dt);","    this.fx.update(world);"),
("    this.grading.update(dt);\n    this.deps.speedLines.update(dt);","    this.grading.update(world);\n    this.deps.speedLines.update(world);"),
])
