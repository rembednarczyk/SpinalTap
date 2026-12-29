import type { Scene } from "../../babylon";
import type { CityKit } from "../city-kit";
import { GeometrySink } from "../city-kit-data";
import { type AlchemiaParts, alchemiaParts } from "./alchemia-geometry";
import { SlicedMesh } from "./sliced-mesh";

/** Alchemia's meshes in the order they are built: what the street sees first. */
const MESHES = [
  ["outside", "alchemia"],
  ["tiers", "alchemia-tiers"],
  ["inside", "alchemia-inside"],
] as const satisfies readonly (readonly [keyof AlchemiaParts, string])[];

/** Alchemia's three meshes under way or made (G-2265): over the frames ahead of the eye, or what is left of them at once. */
export class AlchemiaBuild {
  private kit: CityKit | null = null;
  private meshes: Readonly<Record<keyof AlchemiaParts, SlicedMesh<GeometrySink>>> | null = null;

  constructor(private readonly scene: Scene) {}

  mesh(key: keyof AlchemiaParts) {
    return this.meshes?.[key].mesh ?? null;
  }

  /** Builds `keys` on with the kit, in the order of `MESHES`, until `stop()`. A new kit starts them anew. True once they are whole. */
  run(kit: CityKit, keys: readonly (keyof AlchemiaParts)[], stop: () => boolean): boolean {
    if (kit !== this.kit) this.start(kit);
    return MESHES.every(([key]) => !keys.includes(key) || this.meshes![key].run(stop));
  }

  private start(kit: CityKit): void {
    this.dispose();
    this.kit = kit;
    const parts = alchemiaParts(kit.data);
    const [outside, tiers, inside] = MESHES.map(([key, name]) => new SlicedMesh(this.scene, name, kit.material, parts[key], () => new GeometrySink()));
    this.meshes = { outside: outside!, tiers: tiers!, inside: inside! };
  }

  /** All of it goes, whole or under way; the next `run` starts anew. */
  dispose(): void {
    for (const m of Object.values(this.meshes ?? {})) m.dispose();
    this.meshes = null;
    this.kit = null;
  }
}
