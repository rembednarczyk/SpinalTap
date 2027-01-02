import { describe, expect, it } from "vitest";
import { bootParams } from "../src/boot-params";
import { CITY_PROP_FILES } from "../src/city-prop-files";
import { gameRendererOptions } from "../src/game-renderer";

/** The renderer's options every page of the game's picture starts with (ADR-0144), by the page's address. */

const BASE = "https://example.com/gra/index.html";
const optionsAt = (search: string) => gameRendererOptions(bootParams(search), BASE);
const GAME = {
  cityKit: "https://example.com/gra/city/city-kit.glb",
  cityProps: CITY_PROP_FILES.map((f) => `https://example.com/gra/city/${f}`),
  vehicleCloseUps: "https://example.com/gra/city/vehicles/",
  farCity: false,
  detailTextures: "https://example.com/gra/textures/",
};

describe("the renderer's options in the game (ADR-0144)", () => {
  it("for the player: the city's files next to the page, no try-outs named", () => {
    expect(optionsAt("")).toStrictEqual(GAME);
  });

  it("with ?city=off: no file of the city, the textures as ever", () => {
    expect(optionsAt("?city=off")).toStrictEqual({ ...GAME, cityKit: null, cityProps: null, vehicleCloseUps: null });
  });

  it("with what the address tries out, and no crowd of the game's own under the crowd trial's", () => {
    const boot = bootParams("?look=kreska&cover=low&tlum=proba");
    expect(boot.crowdTrial?.people).toBeTruthy();
    expect(gameRendererOptions(boot, BASE)).toStrictEqual({ ...GAME, look: boot.look, coverPreview: "low", crowdDistance: 0 });
  });

  it("with ?shading=dawne: the characters in the shading from before the sheet's, which is the engine's own default (ADR-0142 C4)", () => {
    expect(optionsAt("?shading=dawne")).toStrictEqual({ ...GAME, sheetShading: false });
    expect(optionsAt("?shading=sheet")).toStrictEqual(GAME);
  });

  it("with ?ubranie=sztywne: no clothes give way under an arm (G-2110)", () => {
    expect(optionsAt("?ubranie=sztywne")).toStrictEqual({ ...GAME, clothGives: false });
    expect(optionsAt("?ubranie=miekkie")).toStrictEqual(GAME);
  });

  it("with ?ruch=dawny: the heroine moves as before every bone of her clips showed (G-2252)", () => {
    expect(optionsAt("?ruch=dawny")).toStrictEqual({ ...GAME, fullMotion: false });
    expect(optionsAt("?ruch=pelny")).toStrictEqual(GAME);
  });

  it("with the crowd trial's panel alone: today's crowd is what it measures, so it stays", () => {
    const boot = bootParams("?tlum=panel");
    expect(boot.crowdTrial?.panel).toBe(true);
    expect(gameRendererOptions(boot, BASE)).toStrictEqual(GAME);
  });
});
