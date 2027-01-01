import { type ActivityId, type BreachDaemonId, type DomainEvents, type DomainState, EMPTY_INPUT, type InputFrame, type MetroStationId, formatClock } from "@seki/core";
import type { PerfSample, PreviewState } from "@seki/engine";
import { type Entity, type FixedStepLoop, TRAFFIC_ROUTES, clinicPoint, koiPoint, w3 } from "@seki/sim";
import type { UiStore } from "@seki/ui";
import { seatInNearestCar } from "./debug-car";
import type { GameSession } from "./game-session";

/** Test hook exposed as window.__seki. Used by Playwright smoke, snapshot and perf checks. */
export interface DebugApi {
  ready: boolean;
  /** The reference frame has stopped rendering: it is a still from now on (snapshot and budgets). */
  still: boolean;
  /** The next frame as a PNG data URL, read from the canvas (the NPR snapshot, ADR-0046). */
  capture?: () => string;
  /** Where the renderer's camera stood in its last frame, yaw and pitch in radians. */
  camera?: () => { x: number; y: number; z: number; yaw: number; pitch: number };
  /** How far the FPP viewmodel was aimed in the last frame drawn, the one `capture()` reads (0 hip .. 1 aimed). */
  viewAim?: () => number;
  /**
   * Frames the renderer has drawn the game in. The camera and `citySettled()` follow a teleport
   * only in the next one, so a shot waits for this to grow past its value after the step.
   */
  frames?: () => number;
  /**
   * The characters, the crowd and the cars on the simulation's clock (ADR-0128 stage 2), the film grain held: a
   * frame moves their walks, eases and idles by the steps since the one before, none in a frozen game, so a
   * snapshot of moving figures comes out the same each frame and each run. Off: on the browser's clock again.
   */
  simClock?: (on: boolean) => void;
  /** Renders of the wet-asphalt probe so far, null on low quality without one (G-114). */
  probeRenders?: () => number | null;
  state(): {
    screen: string;
    hp: number;
    eddies: number;
    alias: string | null;
    objective: string | null;
    cameraMode: string;
    tick: number;
    dialogue: boolean;
    flags: readonly string[];
    player: { x: number; y: number; z: number } | null;
    /** Ladder the player is on (ADR-0021), null off ladders. */
    climbing: string | null;
    /** In the air (a jump or a fall). */
    airborne: boolean;
    district: string | null;
    loadedChunks: readonly string[];
    /** Game time, "HH:MM". */
    clock: string;
    /** Residents of the crowd in the world (ADR-0041). */
    residents: number;
    /** Vehicles driving round the player (ADR-0050). */
    vehicles: number;
    /** At the wheel of a car (ADR-0097), and getting in or out of it ("enter", "exit"), else null. */
    driving: boolean;
    carAct: string | null;
  };
  perf(): PerfSample;
  /**
   * The street's cars round the player (ADR-0050): where each is, its heading and speed (m/s), and the lane it drives
   * (`TrafficRoute.id`) with its own index there: a test picks one car by name, not by where the traffic stands.
   */
  cars(): { x: number; y: number; z: number; yaw: number; speed: number; lane: string; index: number }[];
  /** The characters doing something (ADR-0040, a carry of ADR-0128 too), where they are and how fast they go: the e2e finds a carrier by it. */
  doing(): { id: number; activity: ActivityId; x: number; y: number; z: number; speed: number }[];
  /** Seats her at the wheel of the parked sedan nearest to her by the break-in (ADR-0134 stage 4 e2e): false without one. */
  seatInNearestCar(): boolean;
  /**
   * The lamps of the car she drives as the renderer drew them last frame (ADR-0134 stage 4): her stalk's side (-1 left,
   * 0 none, 1 right), her rear lamps' level (1 the stops) and reversing lamp, the cars' indicators drawn; null on foot.
   */
  ownLamps?: () => { side: number; tail: number; reversing: boolean; drawn: number } | null;
  /** Sets the damage (0..1) of the car she drives (ADR-0097 §5; the smoke's screenshots); false on foot. */
  damageCar(damage: number): boolean;
  /** Sets the damage (0..1) of the parked car nearest to her (ADR-0130 stage 7; its smoke's screenshots): its place, null with none. */
  damageParked(damage: number): string | null;
  setPaused(paused: boolean): void;
  /** Brings in the map's tiles round (x, z) (ADR-0115 B3c6d3): a teleport there waits for it; at once when the whole city is in. */
  tilesAt(x: number, z: number): Promise<void>;
  /**
   * The map's tiles in memory, content and the traffic's layers, and the frames the picture held for tiles round the
   * player not in yet (ADR-0115 B3c8d3: the browser's memory spec); null when the whole city is in.
   */
  tiles(): { content: readonly string[]; traffic: readonly string[]; heldFrames: number } | null;
  /**
   * Moves the player; `y` is the floor to stand on (a roof, the overpass deck), Lublin's ground by default. Where the
   * map's tiles are not in, the game holds till they come, as it does for her own way there, and only then is she put on
   * the ground (G-2317); tiles that did not come are named in the console.
   */
  teleport(x: number, z: number, yaw?: number, pitch?: number, y?: number): void;
  /**
   * Restarts the running game from its own snapshot with part of the domain replaced, e.g. to
   * start a test in the middle of the main thread. The world is rebuilt as a load would.
   * Throws where the player cannot save (the same gate, G-256).
   */
  jump(domain: Partial<DomainState>): void;
  step(n: number, input?: Partial<InputFrame>): void;
  /** Lets game time pass (the wait command), applied on the next step. */
  wait(minutes: number): void;
  /** Fixed camera for inspection shots; null returns to the player camera. */
  view(position: { x: number; y: number; z: number } | null, target?: { x: number; y: number; z: number }): void;
  /** Characters currently wearing an imported model. */
  dressed(): number;
  /** Character models still loading (ADR-0046: measure once none is). */
  modelsLoading(): number;
  /** Lublin's city is drawn in detail round the camera (ADR-0045): no near cell is still waiting, no wet-probe render due (G-114). */
  citySettled(): boolean;
  /** Height of the game camera in metres (crouch checks). */
  cameraY(): number;
  /** What the character menu's 3D preview shows; null without one. */
  preview(): PreviewState | null;
  /**
   * Puts a domain event on the bus as if the simulation had sent it (ADR-0028 HUD checks:
   * PhoneMessage, ContractDebrief, HeatChanged...), then refreshes the HUD.
   */
  emit<K extends keyof DomainEvents>(type: K, payload: DomainEvents[K]): void;
  /** Opens the breach minigame for a terminal, as the terminals of the simulation will. */
  breach(terminalKey: string, daemons?: readonly BreachDaemonId[]): void;
  /** Opens the metro line map as the kiosk at `from` would (ADR-0035). */
  metro(from: MetroStationId): void;
  /** The NPC preview (ADR-0128): the character `id` shows `activity` (a carry, say) until the simulation gives it another. */
  activity(id: number, activity: ActivityId | null): void;
  /**
   * A point of a set piece in its own coordinates, in the world (ADR-0045): W-3's are the
   * world's x and z with y over its floor (ADR-0082), the clinic and Neon Koi are turned into
   * their tenements.
   */
  place(frame: PlaceFrame, x: number, y: number, z: number): { x: number; y: number; z: number };
  /**
   * Sprints along a route of (x, z) waypoints, turning towards each one, stepping the
   * simulation in the page; stops at a waypoint it cannot reach. Returns how many it reached.
   */
  walk(route: readonly (readonly [number, number])[], maxSteps?: number): number;
  session: GameSession;
}

export type PlaceFrame = "w3" | "clinic" | "koi";

const FRAMES: Readonly<Record<PlaceFrame, (x: number, y: number, z: number) => { x: number; y: number; z: number }>> = { w3, clinic: clinicPoint, koi: koiPoint };

/** Shortest turn from `a` to `b`, radians. */
const turn = (a: number, b: number): number => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** A character doing something, for `doing()`: none without an activity. */
const doingOf = (e: Entity): ReturnType<DebugApi["doing"]> =>
  e.activity ? [{ id: e.id, activity: e.activity, x: e.position.x, y: e.position.y, z: e.position.z, speed: Math.hypot(e.velocity?.x ?? 0, e.velocity?.z ?? 0) }] : [];

/** A car of the street's traffic, for `cars()`: none for another entity. */
const carOf = ({ position: p, yaw, vehicle: v }: Entity): ReturnType<DebugApi["cars"]> =>
  v ? [{ x: p.x, y: p.y, z: p.z, yaw, speed: v.v, lane: TRAFFIC_ROUTES[v.route]?.id ?? "?", index: v.index }] : [];

/** The parked car nearest to her given `damage` in the session, as a crash into it would (ADR-0130 §4): its place. */
const damageParked = (session: GameSession, damage: number): string | null => {
  const p = session.sim.player();
  if (!p) return null;
  const far = (e: Entity) => Math.hypot(e.position.x - p.position.x, e.position.z - p.position.z);
  const near = [...session.sim.world.with("parkedCar")].sort((a, b) => far(a) - far(b))[0];
  if (!near) return null;
  session.sim.session.street.parkedDamage.set(near.parkedCar.place, Math.min(1, Math.max(0, damage)));
  return near.parkedCar.place;
};

/** What the debug API reads off the renderer; a test without one leaves it out. */
export interface RendererReads {
  readonly dressed: () => number;
  readonly cameraY: () => number;
  readonly preview: () => PreviewState | null;
  readonly modelsLoading: () => number;
  readonly citySettled: () => boolean;
}

/** Puts her at the place, on the ground of the map (ADR-0045) unless a height is given (a deck, a roof). */
const teleport = ({ sim, tiles }: GameSession, { x, z, yaw, pitch }: { x: number; z: number; yaw: number; pitch: number }, y?: number): void => {
  const p = sim.player();
  if (!p) return;
  const put = (height: number): void => void (p.position = p.prevPosition = { x, y: height, z });
  const ground = (): number => sim.streamer.ground.heightAt(x, z);
  if (y !== undefined || !tiles || tiles.ready({ x, z })) put(y ?? ground());
  else {
    // At her own height till the ground there can be read: no step is taken before that (`SessionLoop.holding`).
    put(p.position.y);
    const held = p.position;
    tiles.bring({ x, z }).then(() => {
      if (p.position === held) put(ground());
    }, console.error);
  }
  p.yaw = p.prevYaw = yaw;
  p.pitch = pitch;
};

export const createDebugApi = (
  session: GameSession,
  ui: UiStore,
  loop: FixedStepLoop,
  perf: () => PerfSample,
  setView: DebugApi["view"],
  { dressed = () => 0, cameraY = () => 0, preview = () => null, modelsLoading = () => 0, citySettled = () => true }: Partial<RendererReads> = {},
): DebugApi => ({
  ready: false,
  still: false,
  session,
  state() {
    const sim = session.sim;
    const p = sim.player();
    const s = ui.getState();
    return {
      screen: s.screen,
      hp: s.hp,
      eddies: sim.domain.wallet.eddies,
      alias: sim.domain.character.alias,
      objective: s.objective,
      cameraMode: sim.domain.preferences.cameraMode,
      tick: sim.tick,
      dialogue: s.dialogue !== null,
      flags: sim.domain.flags,
      player: p ? { x: p.position.x, y: p.position.y, z: p.position.z } : null,
      climbing: p?.climb?.ladder ?? null,
      airborne: p?.fall !== undefined,
      district: sim.district,
      loadedChunks: sim.streamer.loadedChunks,
      clock: formatClock(sim.clock),
      residents: [...sim.world].filter((e) => e.view?.kind === "crowd").length,
      vehicles: [...sim.world].filter((e) => e.vehicle !== undefined).length,
      driving: sim.session.driving !== null,
      carAct: sim.session.carAct?.kind ?? null,
    };
  },
  perf,
  cars: () => [...session.sim.world].flatMap(carOf),
  doing: () => [...session.sim.world].flatMap(doingOf),
  damageCar(damage) {
    const car = [...session.sim.world].find((e) => e.id === session.sim.session.driving)?.car;
    if (!car) return false;
    car.damage = Math.min(1, Math.max(0, damage));
    return true;
  },
  damageParked: (damage) => damageParked(session, damage),
  seatInNearestCar: () => seatInNearestCar(session),
  setPaused(paused) {
    loop.paused = paused;
  },
  tilesAt(x, z) {
    return session.tiles ? session.tiles.bring({ x, z }) : Promise.resolve();
  },
  tiles() {
    const memory = session.tiles?.inMemory?.();
    return memory ? { ...memory, heldFrames: session.heldFrames } : null;
  },
  teleport: (x, z, yaw = 0, pitch = 0, y) => teleport(session, { x, z, yaw, pitch }, y),
  jump(domain) {
    // A snapshot the player could not save (in a grip, a ride, a panel) loads into a game that
    // drifts from this one (G-256, G-253): a test would start from a state no load can give.
    if (!session.saves.canSave()) throw new Error("jump: can't save right now (a takedown, a panel, a ride, the air, death or the title)");
    const snapshot = session.saves.snapshot();
    // Straight into play: a test jumping mid-story steps at once, no loading screen (ADR-0057).
    session.restore({ ...snapshot, domain: { ...snapshot.domain, ...domain } }, false);
  },
  view: setView,
  dressed,
  modelsLoading,
  citySettled,
  cameraY,
  preview,
  emit(type, payload) {
    session.bus.emit(type, payload);
    session.syncHud();
  },
  breach(terminalKey, daemons) {
    session.debug.openBreach(terminalKey, daemons);
  },
  metro(from) {
    session.debug.openMetro(from);
  },
  activity: (id, activity) => session.debug.showActivity(id, activity),
  wait(minutes) {
    session.sim.enqueue({ type: "wait", minutes });
  },
  step(n, input = {}) {
    for (let i = 0; i < n; i++) session.step({ ...EMPTY_INPUT, ...input });
    session.render(0);
  },
  place(frame, x, y, z) {
    return FRAMES[frame](x, y, z);
  },
  walk(route, maxSteps = 1500) {
    let reached = 0;
    for (const [x, z] of route) {
      let steps = 0;
      for (; steps < maxSteps; steps++) {
        const p = session.sim.player();
        if (!p || Math.hypot(x - p.position.x, z - p.position.z) < 0.6) break;
        const lookYaw = turn(p.yaw, Math.atan2(x - p.position.x, z - p.position.z));
        session.step({ ...EMPTY_INPUT, moveZ: 1, sprint: true, lookYaw });
      }
      if (steps >= maxSteps) break;
      reached++;
    }
    session.render(0);
    return reached;
  },
});
