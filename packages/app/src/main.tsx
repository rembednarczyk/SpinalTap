import "./fonts";
import { degToRad, weatherIdOf } from "@seki/core";
import { BabylonRenderer, BrowserInput, PerfProbe, PreviewStage, Stage, SynthAudio, VehicleTelemetry, captureFrame, whenSceneReady } from "@seki/engine";
import { audioSampleManifest } from "./audio-manifest";
import { loadModelManifest } from "./model-manifest";
import { STORY_SOURCES } from "@seki/narrative";
import { IndexedDbSaveStore, SavePersistence } from "@seki/persistence";
import { FixedStepLoop, SIM_DT, ground, koiPoint, playerFootstep } from "@seki/sim";
import { DEFAULT_SETTINGS, GameUi, createUiStore, translate, PAD_AIM_EVENT } from "@seki/ui";
import { createRoot } from "react-dom/client";
import { browserClock } from "./browser-clock";
import { type DebugApi, createDebugApi } from "./debug-api";
import { GameSession } from "./game-session";
import { CarAudio } from "./presenters/car-audio";
import { feedOwnCarLamps } from "./presenters/car-lamps";
import { hoversHeard } from "./presenters/hover-audio";
import { buttonModesFor, keymapFor } from "./controls";
import { pushToastTimed } from "./controllers/shared";
import { bindAudioMix } from "./controllers/audio-mix";
import { bindCrashWatch } from "./crash-watch";
import { bindPageHidden } from "./page-lifecycle";
import { pointerFocus } from "./pointer-focus";
import { feedTouchFire } from "./touch-fire";
import { connectWorldRays } from "./world-rays";
import { feedAimAssist } from "./aim-assist-feed";
import { feedDrivingAssist } from "./driving-assist-feed";
import { feedCkStage } from "./presenters/ck-stage-feed";
import { feedTelemetry } from "./telemetry-feed";
import { feedLookTuning, viewLook } from "./look-tuning";
import { type SettingsStorage, applyEffects, applyVolumes, defaultAimMode, defaultRenderResolution, loadHintsSeen, loadSettings, saveHintsSeen, saveSettings } from "./settings";
import { webHaptics } from "./haptics";
import { type PadMenuTarget, createPadAimFeed, feedPadMenu } from "./pad-menu-feed";
import { bootMapUpdated, bootTiles } from "./boot-tiles";

declare global {
  interface Window {
    __seki?: DebugApi;
  }
}

const params = new URLSearchParams(location.search);
const reference = params.has("reference");
const seedParam = params.get("seed");
// Coarse pointer = phone or tablet; ?touch forces the on-screen pad (testing on desktop).
const touchDevice = params.has("touch") || window.matchMedia("(pointer: coarse)").matches;

const randomSeed = (): number => {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] ?? 1;
};

const canvas = document.getElementById("game-canvas") as HTMLCanvasElement;
const uiRoot = document.getElementById("ui-root") as HTMLElement;

// Accessing localStorage itself throws when site data is blocked.
const storage = ((): SettingsStorage | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
})();
// The reference frame never shows hints (the NPR snapshot is of the scene alone).
// A system-wide "reduce motion" turns the flashes and the glitch down from the start (ADR-0028).
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
// High quality everywhere by default (user decision 1.11); a phone that struggles goes to Low in the settings.
// A dense touch screen renders a share of its pixels by default (graphics options 14.11); the reference frame all of them.
const renderResolution = reference ? 1 : defaultRenderResolution(touchDevice, window.devicePixelRatio);
// On a touch device the aim button toggles by default (user, 14.11); a mouse keeps holding it.
const aimMode = defaultAimMode(touchDevice);
const deviceDefaults = { ...DEFAULT_SETTINGS, hints: !reference, reduceFlashes: reducedMotion, cameraMotion: !reducedMotion, renderResolution, aimMode } as const;
// The reference frame ignores saved settings so the NPR snapshot never depends on the profile.
const settings = reference ? deviceDefaults : loadSettings(storage, deviceDefaults);
const qualityParam = params.get("quality");
// ?quality wins over the saved setting, so tests and bug reports can force any tier (ADR-0036).
const quality = qualityParam === "low" || qualityParam === "medium" || qualityParam === "high" ? qualityParam : settings.quality;
const renderQuality = quality;
const crowdParam = params.get("crowd");
const trafficParam = params.get("traffic");
// The reference frame holds its sky (ADR-0112 §5): the rain, wet streets with no fog or smog, as the NPR snapshot was taken.
const weatherParam = weatherIdOf(params.get("weather")) ?? (reference ? "rain" : null);
const stage = new Stage(canvas, { reference, quality: renderQuality });
// Buildings and vehicles from the CC0 city kit (public/city/README.md, ADR-0022); ?city=off keeps
// the plain blocks. The reference frame uses it too: the scene is ready only once it is in.
// Lublin is drawn to the horizon from the map (ADR-0045): no far city of the old streets.
const cityOn = params.get("city") !== "off";
// The cover preview (ADR-0129 stage 1), a developer's mode: the heroine goes in and out of cover on a loop.
const coverPreview = params.get("cover");
const renderer = new BabylonRenderer(stage, {
  cityKit: cityOn ? new URL("city/city-kit.glb", document.baseURI).href : null,
  // Facade props (ADR-0058), the CC-BY street furniture (ADR-0063), the vehicles (ADR-0058 stage 4), the drones (stage 7), the still crowd (stage 8), and the capsule room (ADR-0063 stage 3), after the kit; ?city=off leaves them out too.
  // The Kozioł GT's close-up, out of vehicle-props.glb into a file of its own (ADR-0131, 18.12), comes with them, in parallel: at hand as before (the first car is a Kozioł).
  cityProps: cityOn ? ["city/city-props.glb", "city/street-props.glb", "city/market-props.glb", "city/door-props.glb", "city/vehicle-props.glb", "city/vehicles/veh-koziol-hi.glb", "city/vehicles/veh-porsche.glb", "city/vehicles/veh-datsun.glb", "city/vehicles/veh-tessen.glb", "city/vehicles/veh-cyber.glb", "city/drone-props.glb", "city/crowd-props.glb", "city/room-props.glb", "city/extra-props.glb", "city/room-detail-props.glb", "city/room-detail-doki-props.glb", "city/room-detail-stare-props.glb", "city/room-detail-w3-props.glb", "city/room-detail-metro-props.glb", "city/room-detail-alchemia-props.glb", "city/room-detail-galeria-props.glb", "city/room-detail-kits-props.glb", "city/room-detail-myjnia-props.glb", "city/room-detail-sceny-props.glb", "city/room-detail-krakowskie-props.glb", "city/room-detail-brama-props.glb", "city/room-detail-t1-props.glb", "city/room-detail-t2-props.glb", "city/room-detail-rynek-props.glb", "city/room-detail-grodzka-props.glb", "city/room-detail-deptak-props.glb", "city/room-detail-w3-out-props.glb", "city/room-detail-trasa-props.glb", "city/room-detail-klinika-props.glb", "city/room-detail-zamkowy-props.glb", "city/room-detail-dworzec-props.glb", "city/room-detail-fara-props.glb", "city/room-detail-katedralny-props.glb", "city/room-detail-targ-props.glb", "city/loot-props.glb"].map((f) => new URL(f, document.baseURI).href) : null,
  // The looks' close-ups in files of their own, loaded when a car of that look comes near (4.12).
  vehicleCloseUps: cityOn ? new URL("city/vehicles/", document.baseURI).href : null,
  farCity: false,
  // The grain of the city's plaster, brick, asphalt and roofs (ADR-0092).
  detailTextures: new URL("textures/", document.baseURI).href,
  ...(coverPreview === "low" || coverPreview === "high" ? { coverPreview } : {}),
});
// The driven car's telemetry (ADR-0097 §3), a developer's mode: made only behind `?telemetry=1`.
const telemetry = params.get("telemetry") === "1" ? new VehicleTelemetry(stage.scene) : null;

// The character menu's 3D preview: a second scene on the same engine and canvas (ADR-0015).
const preview = new PreviewStage(stage.engine, canvas, { quality: renderQuality });
// Imported character models: models/manifest.json next to the game, ?models=<url> for another
// cast, ?models=off for the procedural one. The reference frame stays procedural so the NPR
// snapshot does not depend on downloads; perf tests pass `off` for the same reason.
const modelsParam = params.get("models");
if (modelsParam !== "off" && (modelsParam || !reference)) {
  // CC0 weapon models replace the box pistols (see public/weapons/README.md).
  const weapons = new URL("weapons/", document.baseURI);
  const weaponModels = Object.fromEntries(["pistol", "revolver", "smg", "shotgun", "rifle", "baton", "blade"].map((k) => [k, new URL(`${k}.glb`, weapons).href]));
  // The loading screen waits for the manifest and loads its files (ADR-0057).
  const manifest = loadModelManifest(modelsParam ?? "./models/manifest.json");
  renderer.loading.loadCharacterModels(manifest);
  // The menu's preview dresses Seki now, not when the menu first opens (decision 13.11).
  void manifest.then((m) => {
    preview.setModels(m, weaponModels);
    preview.warm();
  });
  renderer.loading.setWeaponModels(weaponModels);
  preview.setModels({}, weaponModels);
}
const input = new BrowserInput(canvas);
// Recorded CC0 sounds from public/audio, loaded after the first gesture; ?audio=off keeps the
// pure synth. Anything missing or undecodable (e.g. Vorbis on old Safari) is synthesized.
// Voiced lines (ADR-0060) by key from public/voice/en; a key without a file stays a subtitle.
const audio = new SynthAudio({
  samples: params.get("audio") === "off" ? {} : audioSampleManifest(new URL("audio/", document.baseURI).href),
  voiceUrl: (key) => new URL(`voice/en/${key}.ogg`, document.baseURI).href,
});
applyVolumes(audio, settings);
const ui = createUiStore();
const probe = new PerfProbe(stage.engine, stage.scene);

const carAudio = new CarAudio(audio);
const session = new GameSession({
  render: renderer,
  audio,
  persistence: new SavePersistence(new IndexedDbSaveStore()),
  download: (fileName, text) => {
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: fileName });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  },
  ui,
  preview,
  story: STORY_SOURCES,
  seed: () => (seedParam ? Number(seedParam) : reference ? 42 : randomSeed()),
  now: () => new Date(),
  touch: touchDevice,
  // A phone buzzes in a fight; a desktop has no motor.
  haptics: touchDevice ? webHaptics() : null,
  // The crowd follows the graphics quality (ADR-0041); ?crowd=off|low|medium|high overrides it.
  crowd: crowdParam === "off" || crowdParam === "low" || crowdParam === "medium" || crowdParam === "high" ? crowdParam : quality,
  // The traffic follows the crowd (ADR-0050); ?traffic=off|low|medium|high overrides it.
  ...(trafficParam === "off" || trafficParam === "low" || trafficParam === "medium" || trafficParam === "high" ? { traffic: trafficParam } : {}),
  // The sky follows the run's seed and clock (ADR-0112); ?weather=clear|overcast|drizzle|rain|storm|fog|smog holds one.
  ...(weatherParam ? { weather: weatherParam } : {}),
  hints: { seen: loadHintsSeen(storage), save: (seen) => saveHintsSeen(storage, seen) },
  // The GPS route's search in a slice of each frame (ADR-0115 B3); the reference frame finds it at once, the same in every run.
  ...(reference ? {} : { workClock: browserClock }),
  // The map's tiles round the player (ADR-0115 B3c6d3): those round the boot point are in, the rest stream in.
  tiles: bootTiles(),
  // A new map deployed in the session (ADR-0115 B3c8d4): the game asks to save and reload.
  mapUpdated: bootMapUpdated,
  // The first waking (17.12) on a player's new game; a fixed seed is a spec's or a repro's run, which starts in
  // control as before unless it asks for it (`?wake=on`), and the reference frame never plays it.
  wake: !reference && (seedParam === null || params.get("wake") === "on"),
  settings: {
    applied: { ...settings, quality },
    save: (next) => saveSettings(storage, next),
    reload: () => location.reload(),
  },
  onFocusChange: pointerFocus({
    screen: () => ui.getState().screen,
    setEnabled: (on) => (input.enabled = on),
    lock: () => input.requestPointerLock(),
    release: () => input.releasePointerLock(),
    touch: touchDevice,
    gesture: () => navigator.userActivation?.isActive,
  }),
});
// The simulation's own rays through its solids, for the TPP camera (ADR-0045) and lying bodies (G-458).
connectWorldRays(renderer, () => session.sim);

// The shoulder key swaps the TPP side in play; the settings remember it like the menu's choice (G-275).
input.shoulder.onChange = (left) => session.intents.changeSettings({ shoulder: left ? "left" : "right" });

/** Controls from the settings: key bindings, hold or toggle buttons and the field of view. */
let controlsFor: unknown = null;
const applyControls = (s: typeof settings) => {
  if (controlsFor === s) return;
  controlsFor = s;
  input.keymap = keymapFor(s.bindings);
  input.setButtonModes(buttonModesFor(s));
  input.shoulder.left = s.shoulder === "left";
  feedLookTuning(input, s);
  renderer.rig.horizontalFov = degToRad(s.horizontalFov);
  renderer.rig.cameraMotion = s.cameraMotion;
  applyEffects(renderer, s);
};

/** Frames drawn after the renderer updated its camera and city in them (debug `frames()`, G-013). */
let framesDrawn = 0;
/** The FPP viewmodel's aim in the last frame drawn, which `capture()` reads (not in a frame posed but skipped). */
let drawnViewAim = 0;
/**
 * The sim's tick the last frame was drawn at while the figures run on the simulation's clock (debug
 * `simClock`, ADR-0128 stage 2), else null: each frame then moves their walks, eases and idles by the
 * steps since the last one, none without a step, so a frozen game settles on the same picture each run.
 */
let simClockTick: number | null = null;
/** False while the reference frame waits for its start: the frames update the scene but draw nothing. */
let drawScene = !reference;
/**
 * The first frame of a start skips the scene (ADR-0057): the browser paints the loading screen
 * before that frame's update builds the new game's city, which took 1.7 s under SwiftShader.
 */
/** Where the pad's menu keys go (ADR-0107): the UI's key handlers, and Start to the pause. */
const padMenu: PadMenuTarget = {
  inControl: () => session.inControl,
  paused: () => session.screen === "paused",
  pause: () => session.pause(),
  resume: () => session.resume(),
  press: (key, code) => window.dispatchEvent(new KeyboardEvent("keydown", { key, code, bubbles: true, cancelable: true })),
};
/** The stick's angle for the dialogue wheel (ADR-0107 stage 2), as an event on the window. */
const padAim = createPadAimFeed((angle) => window.dispatchEvent(new CustomEvent(PAD_AIM_EVENT, { detail: angle })));
let loadingPainted = false;
const loop = new FixedStepLoop(browserClock, {
  update: () => {
    const s = ui.getState().settings;
    applyControls(s);
    feedTouchFire(input.virtualPad, s, session.sim.player());
    feedAimAssist(input.aimAssist, s, session.sim, input.shoulder.left);
    feedDrivingAssist(s, session.sim);
    const frame = input.poll();
    // The pad in menus and conversations (ADR-0107): its keys reach the UI as the keyboard's;
    // in a conversation the stick points at a slot of the wheel instead (stage 2).
    const talking = ui.getState().dialogue !== null;
    input.stickAsMenuKeys(!talking);
    feedPadMenu(input.takeMenuKeys(), padMenu);
    padAim(talking, input.menuAim);
    // The camera takes the shoulder of the frame the shots start from, in the same step (G-275).
    renderer.rig.leftShoulder = frame.leftShoulder === true;
    // Each device's sensitivity is the adapter's (ADR-0072); the zoom and ADS slowdown stay here.
    // The assist's pull goes on after them, so it turns the view by the angle it means.
    session.step(input.aimAssist.apply(viewLook(frame, s, renderer.rig.lookScale), SIM_DT));
    // The car she drives: its stops and reversing lamp off her pedal and gear, its indicators off the stalk (ADR-0134 stage 4).
    feedOwnCarLamps(renderer.vehicles.own, session.sim, input.stalk.take());
  },
  render: (alpha) => {
    if (session.preparing !== loadingPainted) {
      loadingPainted = session.preparing;
      if (loadingPainted) return;
    }
    session.render(alpha);
    // The menu covers the game, which stays frozen: draw only the preview (and the menu colour).
    if (session.characterScreenOpen) {
      // The preview waits for the GPU as the game does (G-029, G-031): it redraws every frame.
      if (!stage.pacer.canDraw) return;
      preview.render(stage.engine.getDeltaTime() / 1000);
      stage.pacer.drawn();
      return;
    }
    renderer.effects.setScanning(ui.getState().scanning);
    const dt = stage.engine.getDeltaTime() / 1000;
    const tick = session.sim.tick;
    // What is on before Centrum Kultury (ADR-0111 stage 3a): the film's beam and picture, the stage's light.
    feedCkStage(renderer.ckStage, session.sim);
    renderer.frame(dt, simClockTick === null ? dt : Math.max(0, tick - simClockTick) * SIM_DT);
    if (simClockTick !== null) simClockTick = tick;
    const player = renderer.cameraTargetTransform;
    // Her footfalls in the picture lead the footsteps' sound (user notes of 18.11); her gait, stats
    // and clothes make the step itself (user notes of 13.12).
    const body = player ? session.sim.player() : undefined;
    const step = body ? playerFootstep(session.sim.domain, body) : undefined;
    if (player) audio.setListener({ position: player.position, yaw: player.yaw, speed: player.speed, footfalls: renderer.footfalls.take(), ...(step ? { step } : {}) });
    // The repulsors' hum of the cars on them round her, each from where it is (ADR-0116, ADR-0111).
    if (player) audio.hover.set({ position: player.position, yaw: player.yaw, speed: player.speed }, hoversHeard(session.sim, player.position));
    // The car she drives (ADR-0097): its doors, its engine's start and stop, its revs.
    carAudio.frame(session.sim, stage.engine.getDeltaTime() / 1000);
    // The driven car's telemetry, a developer's mode (ADR-0097 §3), with the frame drawn.
    if (telemetry) feedTelemetry(telemetry, session.sim);
    // A frame waits for the GPU to catch up (G-029); the reference still is drawn as it comes.
    // Behind the loading screen the preparation draws its own warm-up frames (ADR-0057).
    if (!drawScene || session.preparing || (!reference && !stage.pacer.canDraw)) return;
    stage.scene.render();
    if (!reference) stage.pacer.drawn();
    framesDrawn++;
    drawnViewAim = renderer.rig.viewAim;
  },
});

// Title screen backdrop: from the corner of Plac Litewski by the wreck, down the deptak.
const TITLE_VIEW = { position: ground(146, -49, 2.2), target: ground(232, -64, 3.5) };
// Reference frame for NPR snapshots: Seki on the deptak in front of Neon Koi, under its sign.
const REFERENCE_VIEW = { position: koiPoint(2.83, 1.66, 5.59), target: koiPoint(5.5, 1.15, 0.9) };
const REFERENCE_SPOT = koiPoint(4.6, 0, 0.6);

let lastScreen: string | null = null;
/** Fixed camera on the title screen and in reference mode; reacts to screen changes only. */
const applyBackdrop = () => {
  const screen = ui.getState().screen;
  if (screen === lastScreen) return;
  lastScreen = screen;
  if (screen === "title" || reference) {
    const view = reference ? REFERENCE_VIEW : TITLE_VIEW;
    renderer.rig.setReferenceView(view.position, view.target);
  } else {
    renderer.rig.setReferenceView(null);
  }
};
ui.subscribe(applyBackdrop);
applyBackdrop();

// Music ducks under conversations; the volumes follow the settings live.
bindAudioMix(ui, audio, settings);

// System keys and pointer-lock driven pause.
window.addEventListener("keydown", (e) => {
  audio.unlock();
  if (e.code === "F5") {
    e.preventDefault();
    void session.saves.saveAsync("quick");
  } else if (e.code === "F9") {
    e.preventDefault();
    void session.saves.loadAsync("quick");
  } else if (e.code === "Escape") {
    // With pointer lock the browser consumes Esc and pointerlockchange pauses instead.
    if (session.screen === "paused") session.resume();
    else if (!input.locked) session.pause();
  } else if (e.code === "KeyP" && !e.repeat) {
    // P pauses too, as in most PC games (Esc is taken by the browser while the mouse is locked).
    if (session.screen === "paused") session.resume();
    else if (session.inControl) {
      input.releasePointerLock();
      session.pause();
    }
  }
});
window.addEventListener("pointerdown", () => {
  audio.unlock();
  audio.startAmbience();
  if (session.inControl && !touchDevice) input.requestPointerLock();
});
document.addEventListener("pointerlockchange", () => {
  if (!input.locked && session.inControl && !reference) session.pause();
});
// A phone kills a tab in the background without warning: autosave the moment it hides.
if (!reference) bindPageHidden(document, window, () => session.pageHidden());
// A broken frame or a lost GPU context gets a notice instead of a silent black screen (gap audit).
bindCrashWatch(window, canvas, () => performance.now(), (r) => {
  const locale = ui.getState().settings.locale;
  if (r.kind === "error") pushToastTimed(ui, "system", translate(locale, "crash.error"), translate(locale, "crash.errorText", { message: r.message, version: __APP_VERSION__ }), true);
  else if (r.kind === "context-lost") pushToastTimed(ui, "system", translate(locale, "crash.contextLost"), translate(locale, "crash.contextLostText"), true);
  else pushToastTimed(ui, "system", translate(locale, "crash.contextRestored"));
});

createRoot(uiRoot).render(<GameUi store={ui} intents={session.intents} touch={touchDevice ? input.virtualPad : undefined} version={__APP_VERSION__} />);

const debug = createDebugApi(session, ui, loop, () => probe.sample(), (position, target) => renderer.rig.setReferenceView(position, target),
  () => renderer.stats.dressedCount,
  () => renderer.rig.camera.position.y,
  () => preview.state,
  () => renderer.stats.modelsLoading,
  () => renderer.stats.citySettled,
);
debug.capture = () => captureFrame(stage);
debug.camera = () => {
  const { position: p, rotation: r } = renderer.rig.camera;
  return { x: p.x, y: p.y, z: p.z, yaw: r.y, pitch: r.x };
};
debug.frames = () => framesDrawn;
debug.simClock = (on) => {
  simClockTick = on ? session.sim.tick : null;
  // The film grain is drawn afresh each frame; held, its pattern stays (the reference frame has none).
  if (!reference) renderer.grading.pipeline.grain.animated = !on;
};
debug.viewAim = () => drawnViewAim;
debug.ownLamps = () => {
  const id = session.sim.session.driving;
  const rear = id === null ? null : renderer.vehicles.own.rear(id, 0);
  return rear && { side: renderer.vehicles.own.hand.side, tail: rear.tail, reversing: rear.backwards, drawn: renderer.vehicles.indicators.drawn };
};
debug.probeRenders = () => renderer.stats.wetProbeRenders;
window.__seki = debug;

// Wave 1 effects over the whole frame (ADR-0030): hits on the player, quickhack uploads, heat
// and the scanner's focus. The scanner itself follows the store in the render loop.
session.bus.on("DamageDealt", (e) => {
  if (e.targetId === session.sim.player()?.id) renderer.effects.gameplayFx({ kind: "player-hurt", amount: e.amount });
});
session.bus.on("QuickhackStarted", () => renderer.effects.gameplayFx({ kind: "quickhack", phase: "started" }));
session.bus.on("QuickhackApplied", () => renderer.effects.gameplayFx({ kind: "quickhack", phase: "applied" }));
session.bus.on("HeatChanged", (e) => renderer.effects.gameplayFx({ kind: "heat", level: e.level, searching: e.searching }));
session.bus.on("ScanFocusChanged", (e) => renderer.effects.setScanFocus(e.targetId, e.kind));
// Wave 2 (ADR-0036): dash and reflection effects. The metro car goes through `MetroController`,
// which also hands it back after a load in the car.
session.bus.on("Dashed", (e) => renderer.effects.gameplayFx({ kind: "dash", entityId: e.entityId, at: e.at, air: e.air }));
session.bus.on("ProjectileReflected", (e) => renderer.effects.gameplayFx({ kind: "reflect", defenderId: e.defenderId, at: e.at, to: e.to }));

if (reference) {
  // The snapshot guards the 3D look only; the HUD has its own component tests.
  uiRoot.style.display = "none";
  session.newGame();
  input.enabled = false;
  loop.paused = true;
  debug.teleport(REFERENCE_SPOT.x, REFERENCE_SPOT.z, Math.PI - 0.3);
  session.render(0);
  ui.setState({ toasts: [] });
}

/**
 * The reference frame is a still: rendering stops once it is drawn complete. Under SwiftShader a
 * frame of Lublin takes about 600 ms, and a canvas redrawn that slowly never gives the snapshot
 * two equal captures within its timeout (ADR-0046: the cause, not a longer timeout).
 * Its frames build the city but draw only once the loading screen's preparation is over (G-001,
 * ADR-0057): the city in, every shader compiled and warmed up. SwiftShader rasterizes behind the
 * page, so each frame drawn while Lublin streamed in or shaders compiled queued seconds of GPU
 * work that the snapshot's first readback waited out. A drawn frame can ask for more shaders
 * (shadows, the probe); the still is the first after which the scene stays ready.
 */
stage.engine.runRenderLoop(() => {
  if (reference) drawScene = session.screen === "playing";
  // A game stepped by hand (tests, the still) builds the city whole each frame (#1355).
  renderer.loading.stepped = loop.paused;
  loop.frame();
  if (!reference || !drawScene || !stage.scene.isReady(true)) return;
  stage.engine.stopRenderLoop();
  debug.still = true;
});
// The title's Lublin loaded and compiled; on a slow machine that may take minutes (G-1595).
whenSceneReady(stage.scene, () => {
  debug.ready = true;
});
