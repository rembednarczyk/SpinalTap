import { describe, expect, it } from "vitest";
import { type BootParams, bootParams, tryOuts } from "../src/boot-params";

/** What the address asks of the start, out of `main.tsx` (god object hunt 22.12, H8). */

const PLAYER: BootParams = {
  reference: false,
  touch: false,
  seed: null,
  wake: true,
  quality: null,
  crowd: null,
  traffic: null,
  weather: null,
  city: true,
  cover: null,
  fullMotion: true,
  clothGives: true,
  telemetry: false,
  models: "./models/manifest.json",
  look: null,
  sheetShading: true,
  pixels: null,
  textures: null,
  crowdTrial: null,
  cost: null,
  recordedAudio: true,
};

describe("bootParams", () => {
  it("asks nothing of a player's start", () => {
    expect(bootParams("")).toEqual(PLAYER);
    expect(bootParams("?utm=x")).toEqual(PLAYER);
  });

  it("holds the reference frame's seed, sky and procedural cast, and lets the address change them", () => {
    expect(bootParams("?reference")).toEqual({ ...PLAYER, reference: true, seed: 42, wake: false, weather: "rain", models: null });
    expect(bootParams("?reference&seed=7&weather=fog&models=./a.json&wake=on")).toEqual({
      ...PLAYER, reference: true, seed: 7, wake: false, weather: "fog", models: "./a.json",
    });
  });

  it("starts a run of a fixed seed in control unless it asks for the waking", () => {
    expect(bootParams("?seed=7")).toEqual({ ...PLAYER, seed: 7, wake: false });
    expect(bootParams("?seed=7&wake=on")).toEqual({ ...PLAYER, seed: 7 });
    expect(bootParams("?seed=0").seed).toBe(0);
    // An empty seed is a random one, and still a spec's address.
    expect(bootParams("?seed=")).toEqual({ ...PLAYER, wake: false });
  });

  it.each(["low", "medium", "high"] as const)("takes %s for the quality, the crowd and the traffic", (v) => {
    expect(bootParams(`?quality=${v}&crowd=${v}&traffic=${v}`)).toEqual({ ...PLAYER, quality: v, crowd: v, traffic: v });
  });

  it("empties the streets with off, which is no quality", () => {
    expect(bootParams("?quality=off&crowd=off&traffic=off")).toEqual({ ...PLAYER, crowd: "off", traffic: "off" });
  });

  it("passes over a value it does not know", () => {
    expect(bootParams("?quality=ultra&crowd=1&traffic=&weather=snow&cover=mid&telemetry=on&city=no&audio=0")).toEqual(PLAYER);
  });

  it("reads the developer's and the tests' switches", () => {
    expect(bootParams("?touch&city=off&cover=low&telemetry=1&models=off&audio=off")).toEqual({
      ...PLAYER, touch: true, city: false, cover: "low", telemetry: true, models: null, recordedAudio: false,
    });
    expect(bootParams("?cover=high").cover).toBe("high");
    expect(bootParams("?models=").models).toBe("");
  });

  it("takes the characters' textures the address names and leaves the rest to the settings (ADR-0076)", () => {
    expect(bootParams("?tekstury=ktx2")).toEqual({ ...PLAYER, textures: "light" });
    expect(bootParams("?tekstury=zwykle")).toEqual({ ...PLAYER, textures: "standard" });
    for (const none of ["?tekstury=", "?tekstury=png", "?tekstury=constructor", "?ktx2"]) expect(bootParams(none).textures, none).toBeNull();
  });

  it("takes the share of pixels and the way of the trial of fewer (ADR-0079 K2), drawn up to today's size where no way is named", () => {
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

  it("measures the crowd trial on today's textures unless the address names others, so the measurements compare", () => {
    for (const trial of ["proba", "proba,46,panel", "panel"]) {
      expect(bootParams(`?tlum=${trial}`).textures, trial).toBe("standard");
      expect(bootParams(`?tlum=${trial}&tekstury=png`).textures, trial).toBe("standard");
      expect(bootParams(`?tlum=${trial}&tekstury=ktx2`).textures, trial).toBe("light");
    }
    // A mistyped variant is the player's game, with the player's textures.
    expect(bootParams("?tlum=probka").textures).toBeNull();
  });

  it("compiles in the parts of the trial look the address names, all but the paint, the fronts and the light on the people with full (ADR-0143)", () => {
    const today = { ink: false, rooms: false, towers: false, facades: false, dusk: false, paint: false, neons: false, wet: false, figures: false };
    expect(bootParams("?look=kreska").look).toEqual({ ...today, ink: true });
    expect(bootParams("?look=okna").look).toEqual({ ...today, rooms: true });
    expect(bootParams("?look=wieze").look).toEqual({ ...today, towers: true });
    expect(bootParams("?look=wieze,kreska").look).toEqual({ ...today, ink: true, towers: true });
    expect(bootParams("?look=elewacje").look).toEqual({ ...today, facades: true });
    expect(bootParams("?look=farba").look).toEqual({ ...today, paint: true });
    expect(bootParams("?look=neony").look).toEqual({ ...today, neons: true });
    expect(bootParams("?look=mokro").look).toEqual({ ...today, wet: true });
    // The fronts of 2077 join `full` once P3a is accepted, the paint if the user takes it once the whole look is there (26.12).
    const full = { ink: true, rooms: true, towers: true, facades: false, dusk: true, paint: false, neons: true, wet: true, figures: false };
    expect(bootParams("?look=full").look).toEqual(full);
    expect(bootParams("?look=full,elewacje").look).toEqual({ ...full, facades: true });
    expect(bootParams("?look=full,farba").look).toEqual({ ...full, paint: true });
    expect(bootParams("?look=full,farba,elewacje").look).toEqual({ ...full, paint: true, facades: true });
    expect(bootParams("?reference&look=full").look).toEqual(full);
    // Nothing it knows is the player's look, with no trial program at all.
    // The neons' light on the people is the user's to turn on, once seen (28.12).
    expect(bootParams("?look=postacie").look).toEqual({ ...today, figures: true });
    expect(bootParams("?look=full,postacie").look).toEqual({ ...full, figures: true });
    for (const none of ["?look=", "?look=off", "?look=FULL", "?look=kreskaokna"]) expect(bootParams(none).look).toBeNull();
  });

  it("hands the renderer what the address tries out, and not so much as a key where it tries nothing (ADR-0143)", () => {
    expect(tryOuts(bootParams("?look=kreska&cover=low"))).toEqual({ look: { ink: true, rooms: false, towers: false, facades: false, dusk: false, paint: false, neons: false, wet: false, figures: false }, coverPreview: "low" });
    expect(Object.keys(tryOuts(bootParams("?look=full")))).toEqual(["look"]);
    expect(Object.keys(tryOuts(bootParams("")))).toEqual([]);
    // The heroine's old movement, to compare with (G-2252): nothing else turns the new one off.
    for (const sheet of ["", "?shading=sheet", "?shading=arkusz", "?shading="]) expect([bootParams(sheet).sheetShading, tryOuts(bootParams(sheet))], sheet).toEqual([true, {}]);
    expect([bootParams("?shading=dawne").sheetShading, tryOuts(bootParams("?shading=dawne"))]).toEqual([false, { sheetShading: false }]);
    expect(tryOuts(bootParams("?ruch=dawny"))).toEqual({ fullMotion: false });
    expect(bootParams("?ruch=dawny").fullMotion).toBe(false);
    expect(bootParams("?ruch=pelny").fullMotion).toBe(true);
  });

  it("reads the crowd trial's variants (T0, `?tlum=`), each on its own seed and in control from the start", () => {
    const trial = (value: string) => bootParams(`?tlum=${value}`).crowdTrial;
    const plain = { people: "quality", shadow: true, outline: true, panel: false };
    expect(bootParams("?tlum=proba")).toEqual({ ...PLAYER, seed: 3, wake: false, textures: "standard", crowdTrial: plain });
    expect(bootParams("?tlum=proba&seed=8").seed).toBe(8);
    expect(trial("proba,46")).toEqual({ ...plain, people: 46 });
    expect(trial("proba,128")).toEqual({ ...plain, people: 128 });
    expect(trial("proba,46,bez-cienia")).toEqual({ ...plain, people: 46, shadow: false });
    expect(trial("proba,bez-obrysu")).toEqual({ ...plain, outline: false });
    expect(trial("proba,46,bez-cienia,bez-obrysu,panel")).toEqual({ people: 46, shadow: false, outline: false, panel: true });
    expect(trial("panel")).toEqual({ people: null, shadow: true, outline: true, panel: true });
  });

  it("takes any other crowd trial as none, so a mistyped variant is the player's game and measures nothing", () => {
    for (const value of ["", "46", "probka", "proba,47", "proba,46,128", "proba,46,46", "proba,bezcienia", "panel,proba", "panel,46", "bez-cienia", "proba,"]) expect(bootParams(`?tlum=${value}`), value).toEqual(PLAYER);
    expect(bootParams("?reference&tlum=proba").crowdTrial).toBeNull();
  });

  it("reads the cost trial's runs (ADR-0079 E3b, `?koszt=`): its own game, in the rain, which the address may change", () => {
    const run = { run: "city", off: [], step: 0 } as const;
    expect(bootParams("?koszt=miasto")).toEqual({ ...PLAYER, seed: 3, wake: false, weather: "rain", cost: run });
    expect(bootParams("?koszt=miasto&weather=clear&tlum=panel")).toMatchObject({ weather: "clear", crowdTrial: null });
    expect(bootParams("?koszt=wyglad").cost).toEqual({ ...run, run: "look" });
    expect(bootParams("?koszt=wyglad&krok=3&look=kreska").cost).toEqual({ ...run, run: "look", step: 3 });
    expect(bootParams("?koszt=karta")).toEqual({ ...PLAYER, seed: 3, wake: false, weather: "rain", cost: { ...run, run: "card" } });
    // On Krakowskie Przedmieście in place of the Rynek.
    expect(bootParams("?koszt=karta,ulica").cost).toEqual({ ...run, run: "card", off: ["street"] });
    for (const step of ["-1", "x", "1.5", ""]) expect(bootParams(`?koszt=wyglad&krok=${step}`).cost?.step, step).toBe(0);
  });

  it("reads what the cost trial's panel leaves out, by hand", () => {
    const off = (value: string) => bootParams(`?koszt=${value}`).cost;
    expect(off("panel")).toEqual({ run: "panel", off: [], step: 0 });
    expect(off("panel,bez-cienia,bez-kreski,bez-obrysu,bez-efektow,bez-odbic,bez-mebli,bez-dali,polowa-pikseli,bez-symulacji")?.off).toEqual([
      "shadow", "ink", "outline", "post", "wet", "furniture", "far", "resolution", "simulation",
    ]);
  });

  it("takes any other cost trial as none", () => {
    for (const value of ["", "miasta", "miasto,bez-cienia", "miasto,ulica", "karta,ulica,ulica", "karta,ulica,bez-cienia", "wyglad,bez-cienia", "karta,bez-cienia", "kart", "panel,cien", "panel,", "panel,toString", "panel,bez-cienia,bez-cienia", "bez-cienia"]) expect(bootParams(`?koszt=${value}`), value).toEqual(PLAYER);
    expect(bootParams("?reference&koszt=miasto").cost).toBeNull();
  });
});
