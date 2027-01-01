import { type AudioPort, type DomainEvents, type EventBus, METRO_PASS_FLAG, type MetroRide, type MetroStationId, type RenderPort, hasFlag, isMetroStationId, metroRideSeconds } from "@seki/core";
import { SIM_HZ, metroStationSite } from "@seki/sim";
import { type MetroIntents, type MetroRideVm, type UiStore, patchUi, translate } from "@seki/ui";
import { METRO_STATION_NAMES, metroFare, metroLine, metroMapVm, metroRefusalText } from "../metro";
import { type TimedLine, lineAt } from "../presenters/metro-ride-lines";
import type { SessionTiles } from "../session-deps";
import type { MetroScenes } from "./metro-scenes";
import type { Focus, SimRef } from "./shared";

/** Ride progress reaches the store in steps of 1/50. */
const PROGRESS_STEP = 0.02;

export interface MetroControllerDeps {
  readonly bus: EventBus<DomainEvents>;
  readonly sim: SimRef;
  /** The answer tells whether the game running at the call still runs (`SessionFlow.thisGame`). */
  readonly thisGame: () => () => boolean;
  readonly ui: UiStore;
  readonly audio: AudioPort;
  /** The car on screen from the departure, or a load in the car, to the arrival (ADR-0036). */
  readonly render?: Pick<RenderPort, "setMetroRide">;
  readonly focus: Focus;
  /** The kiosk may open now: playing, and no other panel on screen. */
  readonly canOpen: () => boolean;
  /** A hot contract: the platform is watched and takes nobody (ADR-0032). */
  readonly guarded: () => boolean;
  /** The ride's calls and scene in time (ADR-0117); no lines leave the ride quiet. */
  readonly scenes: Pick<MetroScenes, "script" | "forget">;
  /** A system toast (a refused ticket). */
  readonly toast?: (title: string, text: string) => void;
  /** The map's tiles (ADR-0115 B3c6d3): a ticket rides once the tiles round its stop are in; without them, at once. */
  readonly tiles?: SessionTiles;
}

interface Kiosk {
  readonly from: MetroStationId;
  /** Opened by an interaction: the simulation holds the player until `end-dialogue`. */
  readonly interaction: boolean;
  /** The destination of the first step (ADR-0071); the ticket is the second. */
  selected: MetroStationId | null;
}

interface Ride {
  readonly from: MetroStationId;
  readonly to: MetroStationId;
  readonly seconds: number;
  elapsed: number;
  readonly lines: readonly TimedLine[];
}

/**
 * The metro (ADR-0035, ADR-0071): the line map at the ticket kiosk, where a destination is chosen
 * first (the route and its preview show) and the ticket bought second, which sends `travel-metro`; and the
 * ride screen between `MetroDeparted` and `MetroArrived` with the ride's calls and scene as subtitles.
 * The simulation charges the fare and streams the destination; the engine draws the car, which this
 * controller hands it on the departure and on a load in the car, and takes back on the arrival.
 */
export class MetroController implements MetroIntents {
  private kiosk: Kiosk | null = null;
  private ride: Ride | null = null;
  private lastRide: MetroRideVm | null = null;
  /** Lets go of the tiles round the stops of the ride a ticket was bought for (ADR-0115 B3c8d); null with none held. */
  private stopHeld: (() => void) | null = null;
  /**
   * The ticket bought last, till its ride arrives: waiting for its stop's tiles, then `sent` to the simulation, which
   * answers with the ride or a refusal. A ticket bought over a waiting one takes its place (G-2045): one fare, one ride.
   */
  private ticket: { sent: boolean } | null = null;

  constructor(private readonly deps: MetroControllerDeps) {
    deps.bus.on("MetroDeparted", (e) => this.depart(e));
    deps.bus.on("MetroArrived", () => this.arrive());
    deps.bus.on("MetroRefused", (e) => {
      this.letGoOfStop();
      deps.audio.play("denied");
      const locale = deps.ui.getState().settings.locale;
      deps.toast?.(translate(locale, "metro.refused"), metroRefusalText(locale, e.reason));
    });
  }

  get isOpen(): boolean {
    return this.kiosk !== null;
  }

  get riding(): boolean {
    return this.ride !== null;
  }

  /** Shows the line map at the kiosk of `from`. */
  open(from: MetroStationId, interaction = true): void {
    if (this.kiosk || this.ride || !this.deps.canOpen()) return;
    this.kiosk = { from, interaction, selected: null };
    patchUi(this.deps.ui, { metroMap: this.mapVm(this.kiosk), prompt: null });
    this.deps.focus.panel();
  }

  /** First step: the route to `to` and its card; the platform the player stands on chooses nothing. */
  selectMetroStop(to: MetroStationId): void {
    const kiosk = this.kiosk;
    // An id from outside the line (a stale UI, the debug console) chooses nothing.
    if (!kiosk || !isMetroStationId(to) || to === kiosk.from || to === kiosk.selected) return;
    kiosk.selected = to;
    patchUi(this.deps.ui, { metroMap: this.mapVm(kiosk) });
  }

  /** Second step: the ticket to the chosen stop. */
  buyMetroTicket(): void {
    const kiosk = this.kiosk;
    const to = kiosk?.selected ?? null;
    if (!kiosk || to === null) return;
    // She is off already: another order would only be refused on the ride, and let go of its tiles (G-2045).
    if (this.ticket?.sent) {
      this.leave();
      return;
    }
    const eddies = this.deps.sim().domain.wallet.eddies;
    if (this.deps.guarded() || eddies < metroFare(kiosk.from, to, this.pass())) {
      this.deps.audio.play("denied");
      return;
    }
    // The rider is put on the far platform in the step the ticket is bought, and the streamer brings that district in
    // then: the tiles round the stop come first (World Partition's teleport waiting for streaming at its target). Held
    // till the ride arrives (B3c8d), with those round the stop she leaves: the game at the kiosk lets go of the tiles
    // off its ring, the stop's among them, and on the ride, out of the world, the street she left goes on (the traffic
    // drives there till she is back) while the tiles round her platform are the ones the frames ask for.
    const ticket = { sent: false };
    const ride = (): void => {
      ticket.sent = true;
      this.deps.sim().enqueue({ type: "travel-metro", to });
    };
    const tiles = this.deps.tiles;
    const stop = metroStationSite(to).node;
    this.letGoOfStop();
    this.ticket = ticket;
    if (tiles) {
      const both = [tiles.holdAt(stop), tiles.holdAt(metroStationSite(kiosk.from).node)];
      this.stopHeld = () => both.forEach((release) => release());
    }
    if (!tiles || tiles.ready(stop)) ride();
    else {
      // The ticket is the game's it was bought in: another one, which holds tiles of its own, or the title hears nothing of it (G-1993).
      const sameGame = this.deps.thisGame();
      const mine = (): boolean => this.ticket === ticket && sameGame();
      tiles.bring(stop).then(
        () => {
          if (mine()) ride();
        },
        () => {
          if (!mine()) return;
          this.letGoOfStop();
          this.deps.audio.play("denied");
          const { locale } = this.deps.ui.getState().settings;
          this.deps.toast?.(translate(locale, "metro.refused"), translate(locale, "metro.refusal.map"));
        },
      );
    }
    this.leave();
    this.deps.audio.play("ui-select");
  }

  closeMetro(): void {
    if (this.kiosk) this.leave();
  }

  /** Advances the ride screen by `dt` seconds of game time. */
  tick(dt: number): void {
    const ride = this.ride;
    if (!ride) return;
    ride.elapsed += dt;
    this.showRide();
  }

  /** Closes the kiosk without telling the simulation (a load, the title screen). */
  closeSilently(): void {
    this.kiosk = null;
    patchUi(this.deps.ui, { metroMap: null });
  }

  /**
   * A new game or a load: the old game's ride ends, and a game saved in the car rides on (ADR-0034).
   * The renderer's `clear` has dropped its car, so it gets the ride back with the seconds left: the
   * cells and the signs stream round the destination platform, not round the camera (ADR-0115).
   * The memory of the last scenes goes with the old game (ADR-0117 §5).
   */
  reset(): void {
    this.letGoOfStop();
    this.closeSilently();
    this.deps.scenes.forget();
    const was = this.ride !== null;
    this.ride = null;
    this.lastRide = null;
    patchUi(this.deps.ui, { metroRide: null });
    const ride = this.deps.sim().domain.metro.ride;
    if (ride) this.resume(ride);
    // Out of the car the street comes back (G-1048).
    else if (was) this.deps.audio.setMetroRide?.(false);
  }

  /** She holds Hideo's standing pass (ADR-0108, Wierni hologramu): every fare is nothing. */
  private pass(): boolean {
    return hasFlag(this.deps.sim().domain.flags, METRO_PASS_FLAG);
  }

  private mapVm(kiosk: Kiosk) {
    return metroMapVm(kiosk.from, this.deps.guarded(), this.deps.ui.getState().settings.locale, kiosk.selected, this.pass());
  }

  private leave(): void {
    const kiosk = this.kiosk;
    this.closeSilently();
    if (kiosk?.interaction) this.deps.sim().enqueue({ type: "end-dialogue" });
    this.deps.focus.settle();
  }

  /** The ticket is over, its ride arrived or never to be: nothing waits for its tiles any more. */
  private letGoOfStop(): void {
    this.ticket = null;
    this.stopHeld?.();
    this.stopHeld = null;
  }

  private depart(e: DomainEvents["MetroDeparted"]): void {
    if (this.kiosk) this.closeSilently();
    this.board(e.from, e.to, e.seconds, 0);
  }

  /** The ride of a loaded game: `arriveTick` counts from the loaded simulation's tick. */
  private resume(ride: MetroRide): void {
    const left = Math.max(0, ride.arriveTick - this.deps.sim().tick) / SIM_HZ;
    const seconds = Math.max(left, metroRideSeconds(ride.from, ride.to));
    this.board(ride.from, ride.to, seconds, seconds - left);
  }

  /** Into the car with `elapsed` of its `seconds` gone. */
  private board(from: MetroStationId, to: MetroStationId, seconds: number, elapsed: number): void {
    const script = this.deps.scenes.script(from, to, seconds);
    this.ride = { from, to, seconds: Math.max(0.1, seconds), elapsed, lines: script.lines };
    // The car seats the scene's people and the extras of the hour (ADR-0117 §6).
    this.deps.render?.setMetroRide?.({ from, to, seconds: Math.max(0.1, seconds - elapsed), cast: script.cast });
    // Down in the tunnel the street's rain, thunder and traffic stay above (G-1048).
    this.deps.audio.setMetroRide?.(true);
    patchUi(this.deps.ui, { prompt: null });
    this.showRide();
  }

  private arrive(): void {
    this.letGoOfStop();
    this.deps.render?.setMetroRide?.(null);
    if (!this.ride) return;
    this.deps.audio.setMetroRide?.(false);
    this.ride = null;
    this.lastRide = null;
    patchUi(this.deps.ui, { metroRide: null });
    this.deps.focus.settle();
  }

  private showRide(): void {
    const ride = this.ride;
    if (!ride) return;
    const progress = Math.min(1, Math.round(ride.elapsed / ride.seconds / PROGRESS_STEP) * PROGRESS_STEP);
    // One line at a time, each up as long as it takes to read (ADR-0117 §4).
    const line = lineAt(ride.lines, ride.elapsed);
    const caption = line ? { speaker: line.speaker, text: line.text } : null;
    const prev = this.lastRide;
    if (prev && prev.progress === progress && prev.caption?.text === caption?.text) return;
    this.lastRide = { line: metroLine(this.deps.ui.getState().settings.locale), fromName: METRO_STATION_NAMES[ride.from], toName: METRO_STATION_NAMES[ride.to], progress, caption };
    patchUi(this.deps.ui, { metroRide: this.lastRide });
  }
}
