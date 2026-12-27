import type { Mesh, Vector3 } from "../babylon";
import type { EntityId, ViewDescriptor } from "@seki/core";
import { FileGone, type FileRetries, fetchFile, fileRetriesOf, readable } from "../file-retry";
import type { MoonShadow } from "../npr/moon-shadow";
import type { ToonMaterials } from "../npr/toon-material";
import { CityKit } from "./city-kit";
import type { CityKitData } from "./city-kit-data";
import { type CityProps, mergeCityProps, parseCityProps } from "./city-props";
import { type DressBlock, isWalkedRoof } from "./dressing-plan";
import type { WorldDressing } from "./dressing";
import { modelBytesOf } from "./model-bytes";
import type { Stage } from "./stage";

export type BlockView = Extract<ViewDescriptor, { kind: "block" }>;

/** A skinned block waiting for the city kit. */
interface PendingSkin {
  readonly view: BlockView & { skin: NonNullable<BlockView["skin"]> };
  readonly center: Vector3;
  readonly box: Mesh | null;
}

export interface CityKitLoaderDeps {
  readonly stage: Stage;
  readonly materials: ToonMaterials;
  readonly shadow: MoonShadow;
  readonly dressing: WorldDressing;
  /** Blocks in view, for the walked-roof test (ADR-0027, C8). */
  readonly blocks: () => Iterable<DressBlock>;
  /** Phones: the cheap versions of the facade props (ADR-0058). */
  readonly lite?: boolean;
  /** The facade props have loaded (ADR-0058): the map city bakes them into its cells too. */
  readonly onProps?: (props: CityProps) => void;
}

/**
 * The city kit (ADR-0022): loads it in the background, holds the skinned blocks that stream in
 * before it is ready, and tells the dressing whether it has a kit to dress around.
 *
 * A file lost to the connection is asked for again (G-2130), but goes in only behind the next
 * loading screen (`enter`): a late kit builds every car's models and the props every cell of the
 * city round the player, 0.7 to 0.9 s in one frame on a desktop, so never on the street. Till then
 * the city stands as without the file.
 */
export class CityKitLoader {
  /** Buildings and vehicles from the city kit, once it has loaded. */
  private city: CityKit | null = null;
  private readonly pendingSkins = new Map<EntityId, PendingSkin>();
  private daylight = 0;
  private cityProps: CityProps | null = null;
  private settled: Promise<unknown> = Promise.resolve();
  private kitUrl = "";
  private propsUrls: readonly string[] = [];
  /** The props files in, merged in the order of their list whenever they came: the seeds pick models by it. */
  private readonly files = new Map<string, CityProps>();
  /** Bytes of the files that came late, until the next loading screen. */
  private readonly late = new Map<string, ArrayBuffer>();

  constructor(private readonly deps: CityKitLoaderDeps) {}

  /** The kit once it has loaded (its models and material also draw the street's vehicles, ADR-0050). */
  get kit(): CityKit | null {
    return this.city;
  }

  /** Settles once the kit and its props have loaded or failed; at once without a kit (ADR-0057). */
  get ready(): Promise<unknown> {
    return this.settled;
  }

  /** A loading screen waits for the first load, as `ready`, and puts in what has come late by now; it waits for no other try. */
  enter(): Promise<unknown> {
    this.settled = this.settled.then(() => this.putIn());
    return this.settled;
  }

  /** The facade props once they have loaded (ADR-0058). */
  get props(): CityProps | null {
    return this.cityProps;
  }

  /**
   * Loads the kit in the background, then the props files (the facade props of ADR-0058, the
   * street furniture of ADR-0063) if there are URLs for them; the scene is not ready (reference
   * frames wait) until all are in.
   */
  load(url: string, propsUrl: string | readonly string[] | null = null): void {
    const { scene } = this.deps.stage;
    const token = {};
    scene.addPendingData(token);
    this.kitUrl = url;
    this.propsUrls = propsUrl === null ? [] : typeof propsUrl === "string" ? [propsUrl] : propsUrl;
    const kit = CityKit.load(url)
      .then((data) => {
        if (scene.isDisposed) return false;
        this.takeKit(data);
        return true;
      })
      .catch((err: unknown) => {
        console.warn(`[city] ${url} failed to load, keeping plain blocks`, err);
        // The blocks wait on for a kit that may come (the props are asked for after it, as at the start).
        if (err instanceof FileGone) this.pendingSkins.clear();
        else {
          this.retries.failed(url);
          void this.again(url).then((came) => came && this.propsUrls.forEach((u) => void this.again(u)));
        }
        // The plain blocks get the procedural facades of every chunk (W9).
        this.deps.dressing.setKit("bare");
        return false;
      })
      .finally(() => scene.removePendingData(token));
    // Ready once every props file has loaded or failed, not just the first (the loading screen waits on it).
    this.settled = kit.then((loaded) => (loaded && this.propsUrls.length > 0 ? this.loadProps(this.propsUrls) : undefined));
  }

  private takeKit(data: CityKitData): void {
    const { scene, glow } = this.deps.stage;
    this.city = new CityKit(scene, this.deps.materials, glow, data, {
      onCovered: (box) => this.stepBack(box),
      walkedRoof: (center, size) => isWalkedRoof({ center, size }, this.deps.blocks()),
      lite: this.deps.lite === true,
    });
    this.city.setDaylight(this.daylight);
    for (const [id, p] of this.pendingSkins) this.city.add(id, p.view.skin, p.view.size, p.center, p.box);
    this.pendingSkins.clear();
    this.deps.dressing.setKit("kit");
  }

  /** Asks for a file until it comes, for the next loading screen; false when it will not. */
  private async again(url: string): Promise<boolean> {
    const live = () => !this.deps.stage.scene.isDisposed;
    const bytes = await this.retries.again(url, () => this.fetch(url), live);
    if (!bytes || !live()) return false;
    this.late.set(url, bytes);
    return true;
  }

  /** One download at a time with the cars' close-ups: the Kozioł's file is a prop of the city too (G-2130). */
  private fetch(url: string): Promise<ArrayBuffer> {
    return modelBytesOf(this.deps.stage.scene.getEngine()).get(url, fetchFile);
  }

  private get retries(): FileRetries {
    return fileRetriesOf(this.deps.stage.scene.getEngine());
  }

  /** The files that came late go in: the kit first, the props together with those in already. */
  private async putIn(): Promise<void> {
    const late = [...this.late];
    this.late.clear();
    let props = false;
    for (const [url, bytes] of late) {
      try {
        if (url === this.kitUrl) {
          const data = await CityKit.read(bytes);
          if (this.deps.stage.scene.isDisposed) return;
          this.takeKit(data);
        } else {
          this.files.set(url, parseCityProps(bytes));
          props = true;
        }
      } catch (err: unknown) {
        console.warn(`[city] ${url} came late and cannot be read, keeping the city without it`, err);
      }
    }
    if (props && !this.deps.stage.scene.isDisposed) this.takeProps();
  }

  private takeProps(): void {
    const files = this.propsUrls.flatMap((url) => this.files.get(url) ?? []);
    let props: CityProps;
    try {
      props = files.reduce(mergeCityProps);
    } catch (err: unknown) {
      console.warn("[city] the props files do not fit together, keeping the procedural decor", err);
      return;
    }
    this.cityProps = props;
    this.city?.setProps(props);
    this.deps.onProps?.(props);
  }

  /**
   * The props come after the kit, all files at once and merged: a file that fails leaves the
   * others; without any the procedural decor stays. Settles when all of them have.
   */
  private loadProps(urls: readonly string[]): Promise<void> {
    const { scene } = this.deps.stage;
    const token = {};
    scene.addPendingData(token);
    const one = async (url: string): Promise<void> => {
      try {
        const bytes = await this.fetch(url);
        this.files.set(url, readable(() => parseCityProps(bytes)));
      } catch (err: unknown) {
        console.warn(`[city] ${url} failed to load, keeping the procedural decor`, err);
        if (!(err instanceof FileGone)) {
          this.retries.failed(url);
          void this.again(url);
        }
      }
    };
    return Promise.all(urls.map(one))
      .then(() => {
        if (!scene.isDisposed && this.files.size > 0) this.takeProps();
      })
      .catch((err: unknown) => console.warn("[city] the props cannot go in, keeping the procedural decor", err))
      .finally(() => scene.removePendingData(token));
  }

  /**
   * A box the kit now draws stays for the camera and the moon shadow, hidden. Its faces would
   * sit exactly on the model's walls and speckle them with shadow acne, so it steps back a
   * little inside them.
   */
  private stepBack(box: Mesh): void {
    const size = box.getBoundingInfo().boundingBox.extendSize;
    const inset = (half: number) => (half > 0 ? Math.max(0.5, (half - Math.min(0.25, half * 0.1)) / half) : 1);
    box.unfreezeWorldMatrix();
    const top = Math.min(0.3, size.y * 0.1);
    box.scaling.set(inset(size.x), size.y > 0 ? (size.y * 2 - top) / (size.y * 2) : 1, inset(size.z));
    box.position.y -= top / 2;
    box.freezeWorldMatrix();
    this.deps.shadow.invalidateStatics();
  }

  /** A skinned block: drawn from the kit now, or once it has loaded. */
  addSkin(id: EntityId, view: BlockView & { skin: NonNullable<BlockView["skin"]> }, center: Vector3, box: Mesh | null): void {
    if (this.city) this.city.add(id, view.skin, view.size, center, box);
    else this.pendingSkins.set(id, { view, center, box });
  }

  /** Rebuilds the kit cells around a point (a ladder or a roof rail makes a roof walked). */
  touch(x: number, z: number): void {
    this.city?.touch(x, z);
  }

  remove(id: EntityId): void {
    this.city?.remove(id);
    this.pendingSkins.delete(id);
  }

  setDaylight(daylight: number): void {
    this.daylight = daylight;
    this.city?.setDaylight(daylight);
  }

  flush(): void {
    this.city?.flush();
  }

  /** Kit meshes built for skinned blocks (debug and tests). */
  get meshCount(): number {
    return this.city?.meshCount ?? 0;
  }
}
