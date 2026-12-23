import "./fonts";
import { degToRad } from "@seki/core";
import { BabylonRenderer, BrowserInput, PerfProbe, PreviewStage, Stage, SynthAudio, VehicleTelemetry, whenSceneReady } from "@seki/engine";
import { audioSampleManifest } from "./audio-manifest";
import { loadModelManifest } from "./model-manifest";
import { STORY_SOURCES } from "@seki/narrative";
import { IndexedDbSaveStore, MemorySaveStore, SavePersistence } from "@seki/persistence";
import { FixedStepLoop, SIM_DT, playerFootstep } from "@seki/sim";
import { DEFAULT_SETTINGS, GameUi, createUiStore, translate, PAD_AIM_EVENT } from "@seki/ui";
import { createRoot } from "react-dom/client";
import { browserClock } from "./browser-clock";
import type { DebugApi } from "./debug-api";
import { createFrameLog, wireDebug } from "./debug-wiring";
import { GameSession } from "./game-session";
import { CarAudio } from "./presenters/car-audio";
import { feedOwnCarLamps } from "./presenters/car-lamps";
import { bindGameplayFx } from "./presenters/gameplay-fx";
import { hearHovers } from "./presenters/hover-audio";
import { buttonModesFor, keymapFor } from "./controls";
import { pushToastTimed } from "./controllers/shared";
import { bindAudioMix } from "./controllers/audio-mix";
import { cityPropUrls } from "./city-prop-files";
import { bindCrashWatch } from "./crash-watch";
import { bindHotkeys } from "./hotkeys";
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
import { bindBackdrop, startReference } from "./reference-mode";
import { bootParams, tryOuts } from "./boot-params";
import { bootMapUpdated, bootTiles } from "./boot-tiles";

declare global {
  interface Window {
    __seki?: DebugApi;
  }
}

const boot = bootParams(location.search);
const reference = boot.reference;
// Coarse pointer = phone or tablet; ?touch forces the on-screen pad (testing on desktop).
const touchDevice = boot.touch || window.matchMedia("(pointer: coarse)").matches;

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
const quality = boot.quality ?? settings.quality;
const renderQuality = quality;
const stage = new Stage(canvas, { reference, quality: renderQuality });
// Buildings and vehicles from the CC0 city kit (public/city/README.md, ADR-0022); ?city=off keeps
// the plain blocks. The reference frame uses it too: the scene is ready only once it is in.
// Lublin is drawn to the horizon from the map (ADR-0045): no far city of the old streets.
const cityOn = boot.city;
const renderer = new BabylonRenderer(stage, {
  cityKit: cityOn ? new URL("city/city-kit.glb", document.baseURI).href : null,
  // The props' files (`city-prop-files.ts`), after the kit; ?city=off leaves them out too.
  cityProps: cityOn ? cityPropUrls(document.baseURI) : null,
  // The looks' close-ups in files of their own, loaded when a car of that look comes near (4.12).
  vehicleCloseUps: cityOn ? new URL("city/vehicles/", document.baseURI).href : null,
  farCity: false,
  // The grain of the city's plaster, brick, asphalt and roofs (ADR-0092).
  detailTextures: new URL("textures/", document.baseURI).href,
  ...tryOuts(boot), ...(boot.crowdTrial?.people ? { crowdDistance: 0 } : {}),
});
// The driven car's telemetry (ADR-0097 §3), a developer's mode: made only behind `?telemetry=1`.
const telemetry = boot.telemetry ? new VehicleTelemetry(stage.scene) : null;

// The character menu's 3D preview: a second scene on the same engine and canvas (ADR-0015).
const preview = new PreviewStage(stage.engine, canvas, { quality: renderQuality });
// Imported character models: models/manifest.json next to the game, ?models=<url> for another
// cast, ?models=off for the procedural one. The reference frame stays procedural so the NPR
// snapshot does not depend on downloads; perf tests pass `off` for the same reason.
if (boot.models !== null) {
  // CC0 weapon models replace the box pistols (see public/weapons/README.md).
  const weapons = new URL("weapons/", document.baseURI);
  const weaponModels = Object.fromEntries(["pistol", "revolver", "smg", "shotgun", "rifle", "baton", "blade"].map((k) => [k, new URL(`${k}.glb`, weapons).href]));
  // The loading screen waits for the manifest and loads its files (ADR-0057).
  const manifest = loadModelManifest(boot.models);
  renderer.loading.loadCharacterModels(manifest, boot.ktx2 ? { decoder: new URL("ktx2/", document.baseURI).href } : null);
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
  samples: boot.recordedAudio ? audioSampleManifest(new URL("audio/", document.baseURI).href) : {},
  voiceUrl: (key) => new URL(`voice/en/${key}.ogg`, document.baseURI).href,
});
applyVolumes(audio, settings);
const ui = createUiStore();
const probe = new PerfProbe(stage.engine, stage.scene);

const carAudio = new CarAudio(audio);
// The trials (`?tlum=`, `?koszt=`) start a game by themselves: their saves stay in memory, not over the player's.
const session = new GameSession({
  render: renderer,
  audio,
  persistence: new SavePersistence(boot.crowdTrial || boot.cost ? new MemorySaveStore() : new IndexedDbSaveStore()),
  download: (fileName, text) => {
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: fileName });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  },
  ui,
  preview,
  story: STORY_SOURCES,
  seed: () => boot.seed ?? randomSeed(),
  now: () => new Date(),
  touch: touchDevice,
  // A phone buzzes in a fight; a desktop has no motor.
  haptics: touchDevice ? webHaptics() : null,
  // The crowd follows the graphics quality (ADR-0041), the traffic the crowd (ADR-0050), the sky the run's seed and
  // clock (ADR-0112), unless the address says otherwise.
  crowd: boot.crowd ?? quality,
  ...(boot.traffic ? { traffic: boot.traffic } : {}), ...(boot.weather ? { weather: boot.weather } : {}),
  hints: { seen: loadHintsSeen(storage), save: (seen) => saveHintsSeen(storage, seen) },
  // The GPS route's search in a slice of each frame (ADR-0115 B3); the reference frame finds it at once, the same in every run.
  ...(reference ? {} : { workClock: browserClock }),
  // The map's tiles round the player (ADR-0115 B3c6d3): those round the boot point are in, the rest stream in.
  tiles: bootTiles(),
  // A new map deployed in the session (ADR-0115 B3c8d4): the game asks to save and reload.
  mapUpdated: bootMapUpdated,
  wake: boot.wake,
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

const frames = createFrameLog();
/** False while the reference frame waits for its start: the frames update the scene but draw nothing. */
let drawScene = !reference;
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
/**
 * The first frame of a start skips the scene (ADR-0057): the browser paints the loading screen
 * before that frame's update builds the new game's city, which took 1.7 s under SwiftShader.
 */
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
    // The car she drives (ADR-0097): its doors, its engine's start and stop, its revs. Before the ways out below: silent on the loading screen and under the menu too (G-1876).
    carAudio.frame(session.sim, stage.engine.getDeltaTime() / 1000, session.running);
    // The repulsors' hum of the cars on them round her, each from where it is (ADR-0116, ADR-0111); silent there too (G-1985).
    hearHovers(audio.hover, session.sim, renderer.cameraTargetTransform, session.running);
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
    renderer.frame(dt, frames.simClock === null ? dt : Math.max(0, tick - frames.simClock) * SIM_DT);
    if (frames.simClock !== null) frames.simClock = tick;
    const player = renderer.cameraTargetTransform;
    // Her footfalls in the picture lead the footsteps' sound (user notes of 18.11); her gait, stats
    // and clothes make the step itself (user notes of 13.12).
    const body = player ? session.sim.player() : undefined;
    const step = body ? playerFootstep(session.sim.domain, body) : undefined;
    if (player) audio.setListener({ position: player.position, yaw: player.yaw, speed: player.speed, footfalls: renderer.footfalls.take(), ...(step ? { step } : {}) });
    // The driven car's telemetry, a developer's mode (ADR-0097 §3), with the frame drawn.
    if (telemetry) feedTelemetry(telemetry, session.sim);
    // A frame waits for the GPU to catch up (G-029); the reference still is drawn as it comes.
    // Behind the loading screen the preparation draws its own warm-up frames (ADR-0057).
    if (!drawScene || session.preparing || (!reference && !stage.pacer.canDraw)) return;
    stage.scene.render();
    if (!reference) stage.pacer.drawn();
    frames.drawn++;
    frames.viewAim = renderer.rig.viewAim;
  },
});

bindBackdrop(ui, renderer.rig, reference);

// Music ducks under conversations; the volumes follow the settings live.
bindAudioMix(ui, audio, settings);

// System keys and pointer-lock driven pause.
bindHotkeys({ window, document }, session, input, audio, { touch: touchDevice, reference });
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

const debug = wireDebug({ session, ui, loop, stage, renderer, preview, probe, frames, reference });
window.__seki = debug;
if (boot.crowdTrial) void import("./crowd-trial").then(({ startCrowdTrial }) => startCrowdTrial({ params: boot.crowdTrial!, quality, stage, renderer, debug, session, probe, ui }));
if (boot.cost) void import("./city-cost").then(({ startCityCost }) => startCityCost({ params: boot.cost!, quality, stage, renderer, debug, session, probe, ui }));

bindGameplayFx(session.bus, renderer.effects, () => session.sim.player()?.id);

if (reference) startReference({ session, ui, uiRoot, input, loop, debug });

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
