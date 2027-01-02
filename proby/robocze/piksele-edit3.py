def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        assert s.count(a)==1,(path,a,s.count(a))
        s=s.replace(a,b)
    open(path,'w').write(s)
sub('packages/app/src/game-frame.ts',[('''/** The audio's part in a frame (`SynthAudio`). */''','''/**
 * Draws the character menu in place of the game, straight to the whole canvas, also where the game's picture is smaller
 * (ADR-0079 K2). It waits for the card as the game does (G-029, G-031): it redraws every frame.
 */
export const drawMenu = ({ engine, pacer, wholeCanvas }: MenuStage, preview: { render(dt: number): void }): void => {
  if (!pacer.canDraw) return;
  wholeCanvas(() => preview.render(engine.getDeltaTime() / 1000));
  pacer.drawn();
};

/** The audio's part in a frame (`SynthAudio`). */'''),
('''/**
 * Draws the game and tells''','''/** What the character menu is drawn on (`Stage`). */
export interface MenuStage extends Pick<PictureStage, "pacer"> {
  readonly engine: { getDeltaTime(): number };
  readonly wholeCanvas: (draw: () => void) => void;
}

/**
 * Draws the game and tells''')])
sub('packages/app/src/main.tsx',[('import { drawPicture,','import { drawMenu, drawPicture,'),
('''      // The preview waits for the GPU as the game does (G-029, G-031): it redraws every frame.
      if (!stage.pacer.canDraw) return;
      stage.wholeCanvas(() => preview.render(stage.engine.getDeltaTime() / 1000));
      stage.pacer.drawn();
''','''      drawMenu(stage, preview);
''')])
sub('packages/engine/src/renderer/stage.ts',[('''  wholeCanvas(draw: () => void): void {
    if (this.larger) this.larger.whole(draw);
    else draw();
  }
''','''  readonly wholeCanvas = (draw: () => void): void => {
    if (this.larger) this.larger.whole(draw);
    else draw();
  };
''')])
sub('packages/ui/src/credits/credits.ts',[
('"icons" | "app";','"icons" | "app" | "code";'),
('"icons", "app"];','"icons", "app", "code"];'),
('id: "amd-fsr-1", section: "app"','id: "amd-fsr-1", section: "code"'),
('''  // The upscaling of `engine/src/npr/fewer-pixels.ts` (ADR-0079 K2), code and no file of its own.
''','''  // Its edge-adaptive upsampling (EASU) alone, in `engine/src/npr/fewer-pixels.ts` (ADR-0079 K2): code, no file of its own.
'''),
])
sub('packages/ui/src/credits/use-credits.ts',[('  app: "credits.section.app",\n','  app: "credits.section.app",\n  code: "credits.section.code",\n')])
sub('packages/ui/src/i18n/en.ts',[('  "credits.section.app": "App icon",\n','  "credits.section.app": "App icon",\n  "credits.section.code": "Code",\n')])
sub('packages/ui/src/i18n/pl.ts',[('  "credits.section.app": "Ikona aplikacji",\n','  "credits.section.app": "Ikona aplikacji",\n  "credits.section.code": "Kod",\n')])
sub('packages/ui/test/credits.test.tsx',[('''  it("names the game's own work in the player's language''','''  it("names the code written after another's, apart from the files (ADR-0079 K2)", () => {
    mount({ screen: "title" });
    fireEvent.click(screen.getByRole("button", { name: "Credits" }));
    const code = screen.getByTestId("credits-code");
    expect(code.querySelector("h4")!.textContent).toBe("Code");
    const row = code.querySelector('[data-credit="amd-fsr-1"]')!;
    expect(row.textContent).toBe("FidelityFX Super Resolution 1.0 by Advanced Micro Devices, Inc. · MIT · changed for the game");
    expect([...row.querySelectorAll("a")].map((a) => a.getAttribute("href"))).toEqual(["https://github.com/GPUOpen-Effects/FidelityFX-FSR", "https://opensource.org/license/mit"]);
  });

  it("names the game's own work in the player's language''')])
sub('packages/app/test/character-textures.test.ts',[('''  it("takes the quality as before''','''  it("hands the stage the share of pixels the address names, and not so much as a key without it (ADR-0079 K2)", async () => {
    await open("?piksele=0.85");
    expect(page.calls[0]).toEqual(["stage", { reference: false, quality: "high", pixels: { share: 0.85, way: "upscale" } }]);
    for (const today of ["", "?piksele=0.5", "?reference&piksele=0.85"]) {
      await open(today);
      expect(Object.keys(page.calls[0]![1] as object), today).toEqual(["reference", "quality"]);
    }
  });

  it("takes the quality as before''')])
sub('packages/app/test/boot-params.test.ts',[('''  it("measures the crowd trial on today's textures''','''  it("takes the share of pixels and the way of the trial of fewer (ADR-0079 K2), drawn up to today's size where no way is named", () => {
    expect(bootParams("?piksele=0.85")).toEqual({ ...PLAYER, pixels: { share: 0.85, way: "upscale" } });
    for (const share of [1, 0.85, 0.7]) {
      expect(bootParams(`?piksele=${share},skala`).pixels).toEqual({ share, way: "upscale" });
      expect(bootParams(`?piksele=${share},zwykle`).pixels).toEqual({ share, way: "plain" });
    }
    // With the measurement it is for.
    expect(bootParams("?koszt=moc&piksele=0.85")).toMatchObject({ cost: { run: "power" }, pixels: { share: 0.85, way: "upscale" } });
  });

  it("takes a mistyped share or way as none: the player's picture, not another share's", () => {
    for (const none of ["", "0.6", "0.5", "0,85", "85", "0.850", "1.0", "skala", "0.85,", "0.85,ostro", "0.85,upscale", "0.85,toString", "0.85,skala,zwykle", "0.85,skala,"]) expect(bootParams(`?piksele=${none}`), none).toEqual(PLAYER);
    // The reference still is compared pixel by pixel.
    expect(bootParams("?reference&piksele=0.85").pixels).toBeNull();
  });

  it("measures the crowd trial on today's textures''')])
