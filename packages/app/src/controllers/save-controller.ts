import { type AudioPort, CorruptSaveError, type Locale, type PersistencePort, type SaveSnapshot } from "@seki/core";
import type { NarrativeRuntime } from "@seki/narrative";
import { decodeSave, encodeSave } from "@seki/persistence";
import { type MessageKey, type MessageParams, type UiState, type UiStore, patchUi, translate } from "@seki/ui";
import { describeObjective } from "../objective";
import { SlotDifficulties } from "../presenters/difficulty";
import { errorWords, loadErrorText, saveErrorText } from "../presenters/save-error";
import { type SimRef, pushToastTimed } from "./shared";

export interface SaveControllerDeps {
  readonly persistence: PersistencePort;
  readonly ui: UiStore;
  readonly audio: AudioPort;
  readonly narrative: NarrativeRuntime;
  readonly sim: SimRef;
  readonly now: () => Date;
  /** A save is allowed now: no conversation, shop or bag open, no takedown under way, and a game running. */
  readonly canSave: () => boolean;
  /** She is in the air (a jump, a fall, a mantle), which a save does not keep (G-335): no save of the player's now. */
  readonly airborne: () => boolean;
  /** Replaces the running game with a loaded snapshot. */
  readonly restore: (snapshot: SaveSnapshot, play?: () => void) => void;
  /** A load is asked for: the answer tells whether nothing was since, a new game or the way to the title (`SessionFlow.askStart`). */
  readonly askStart: () => () => boolean;
  /** The answer tells whether the game running at the call still runs (`SessionFlow.thisGame`). */
  readonly thisGame: () => () => boolean;
  /** Hands a file to the player (a download in the browser); without it a slot cannot be exported. */
  readonly download?: (fileName: string, text: string) => void;
}

/** The slot an imported file goes to; the list names it apart from the player's own slots. */
export const IMPORT_SLOT = "import";

/** The file name of an exported slot: the game, the slot and the day, e.g. `seki-senshi-slot-1-2026-10-31.json`. */
export const exportFileName = (slot: string, date: Date): string =>
  `seki-senshi-${slot}-${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}.json`;

/**
 * When a slot was saved, as its label shows it: day, month and time, written as the language
 * writes dates. Polish keeps the format the game always had (pl-PL), English is en-GB.
 */
export const slotDateLabel = (date: Date, locale: Locale): string =>
  date.toLocaleString(locale === "pl" ? "pl-PL" : "en-GB", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/** Saves, loads and the slot list (asynchronous persistence around the running game). */
export class SaveController {
  /** The preset of each slot, for its label (ADR-0066). */
  private readonly difficulties = new SlotDifficulties();

  /** The last reading of the list asked for: only its answer is shown, a slower earlier one is out of date. */
  private listing = 0;

  constructor(private readonly deps: SaveControllerDeps) {}

  private get locale(): Locale {
    return this.deps.ui.getState().settings.locale;
  }

  /** The toasts speak the language of the moment (ADR-0056). */
  private t(key: MessageKey, params?: MessageParams): string {
    return translate(this.locale, key, params);
  }

  save(slot: string): void {
    void this.saveAsync(slot);
  }

  load(slot: string): void {
    void this.loadAsync(slot);
  }

  exportSave(slot: string): void {
    void this.exportAsync(slot);
  }

  importSave(text: string): void {
    void this.importAsync(text);
  }

  /**
   * Reads a save file the player picked (an export from `exportAsync`, gap audit Platformy) into
   * its own slot, after the same checksum, migration and validation as a load; the player then
   * loads it from the list. A bad file changes nothing.
   */
  async importAsync(text: string): Promise<boolean> {
    const { ui } = this.deps;
    try {
      const snapshot = decodeSave(IMPORT_SLOT, text);
      await this.deps.persistence.save(IMPORT_SLOT, snapshot);
      this.difficulties.remember(IMPORT_SLOT, snapshot);
      pushToastTimed(ui, "system", this.t("save.imported"), snapshot.meta.label);
      return true;
    } catch (e) {
      const why = e instanceof CorruptSaveError ? this.t("save.corruptFile") : errorWords(e);
      pushToastTimed(ui, "system", this.t("save.importFailed"), why, true);
      return false;
    } finally {
      await this.refreshSlots();
    }
  }

  /**
   * Writes a slot to a file the player keeps (gap audit, Platformy): the same encoded form as in
   * the store, with its checksum and schema version, so a later import reads it as a save.
   */
  async exportAsync(slot: string): Promise<boolean> {
    const { ui, download } = this.deps;
    if (!download) {
      pushToastTimed(ui, "system", this.t("save.exportFailed"));
      return false;
    }
    try {
      const snapshot = await this.deps.persistence.load(slot);
      if (!snapshot) {
        pushToastTimed(ui, "system", this.t("save.emptySlot"), slot);
        return false;
      }
      download(exportFileName(slot, this.deps.now()), encodeSave(snapshot));
      pushToastTimed(ui, "system", this.t("save.exported"), snapshot.meta.label);
      return true;
    } catch (e) {
      const text = e instanceof CorruptSaveError ? this.t("save.corruptFile") : errorWords(e);
      pushToastTimed(ui, "system", this.t("save.exportFailed"), text, true);
      return false;
    }
  }

  /** The gate of every save of the player's (a takedown, a panel, a ride, the air, death, the title). */
  canSave(): boolean {
    return this.deps.canSave() && !this.deps.airborne();
  }

  snapshot(): SaveSnapshot {
    const sim = this.deps.sim();
    const { objective } = describeObjective(sim.domain, this.locale);
    // The street calms down as the loaded game would (G-240): the game goes on as after a load.
    sim.calmForSave();
    return sim.snapshot(this.deps.narrative.saveState(), slotDateLabel(this.deps.now(), this.locale), objective ?? "");
  }

  /**
   * Writes a slot without the player's checks or toasts (the autosave has its own). The
   * snapshot is taken and encoded synchronously, before the store's first await.
   */
  async write(slot: string): Promise<void> {
    await this.put(slot, this.snapshot());
    await this.refreshSlots();
  }

  async saveAsync(slot: string): Promise<boolean> {
    const { ui } = this.deps;
    if (!this.deps.canSave()) {
      pushToastTimed(ui, "system", this.t("save.unavailable"));
      return false;
    }
    if (this.deps.airborne()) {
      pushToastTimed(ui, "system", this.t("save.airborne"));
      return false;
    }
    const mine = this.deps.thisGame();
    patchUi(ui, { busy: true });
    try {
      await this.put(slot, this.snapshot());
      // Another game by now, or the title: not its save to announce (G-2044). A failure is told all the same, as the autosave's.
      if (!mine()) return true;
      this.deps.audio.play("save");
      pushToastTimed(ui, "system", this.t("save.saved"), slot === "quick" ? this.t("slots.quick") : slot);
      return true;
    } catch (e) {
      pushToastTimed(ui, "system", this.t("save.failed"), saveErrorText(this.locale, e), true);
      return false;
    } finally {
      patchUi(ui, { busy: false });
      await this.refreshSlots();
    }
  }

  /**
   * Loads `slot` into the running game; `play` runs once it is on screen (a start save's card). Another start or the way
   * to the title while the slot is read voids the load, whatever the slot turns out to hold, without a word (G-1990).
   */
  async loadAsync(slot: string, play?: () => void): Promise<boolean> {
    const { ui } = this.deps;
    const wanted = this.deps.askStart();
    let read = false;
    patchUi(ui, { busy: true });
    try {
      const snapshot = await this.deps.persistence.load(slot);
      read = true;
      if (!wanted()) return false;
      if (!snapshot) {
        pushToastTimed(ui, "system", this.t("save.emptySlot"), slot);
        return false;
      }
      // Told once the game is on: behind the loading screen, where messages show too (G-1989), the start may yet fail.
      this.deps.restore(snapshot, () => {
        pushToastTimed(ui, "system", this.t("save.loaded"), snapshot.meta.label);
        play?.();
      });
      return true;
    } catch (e) {
      if (!wanted()) return false;
      pushToastTimed(ui, "system", this.t("save.loadFailed"), loadErrorText(ui.getState().settings.locale, e, read), true);
      return false;
    } finally {
      patchUi(ui, { busy: false });
    }
  }

  /**
   * Stores a snapshot made outside the running game (a start save, ADR-0082) the way the game
   * stores its own: the slot remembers the preset it is played on, for its label in the list.
   */
  async writeSnapshot(slot: string, snapshot: SaveSnapshot): Promise<void> {
    await this.put(slot, snapshot);
  }

  /** Stores a slot and remembers the preset it was played on. */
  private async put(slot: string, snapshot: SaveSnapshot): Promise<void> {
    await this.deps.persistence.save(slot, snapshot);
    this.difficulties.remember(slot, snapshot);
  }

  /** Reads the list of saves. When it cannot be read the known slots stay and the list says so: no answer is not "no saves" (G-1878). */
  async refreshSlots(): Promise<void> {
    const listing = ++this.listing;
    const show = (patch: Partial<Pick<UiState, "slots" | "hasSaves" | "slotsUnread">>) => {
      if (listing === this.listing) patchUi(this.deps.ui, patch);
    };
    try {
      const { persistence } = this.deps;
      const slots = await this.difficulties.label(await persistence.list(), (slot) => persistence.load(slot));
      show({ slots, hasSaves: slots.length > 0, slotsUnread: false });
    } catch (e) {
      console.error(e);
      show({ slotsUnread: true });
    }
  }
}
