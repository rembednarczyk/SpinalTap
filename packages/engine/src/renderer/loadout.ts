import type { AppearanceDescriptor, GarmentMeshId, GarmentSlot, PaletteKey, WeaponLook, WeaponSlot } from "@seki/core";
import { type AbstractMesh, type Mesh, MeshBuilder, Quaternion, type Scene, TransformNode, Vector3 } from "../babylon";
import { fadeFigure } from "../npr/body-dither";
import type { PresetName } from "../npr/presets";
import type { ToonMaterials } from "../npr/toon-material";
import type { CharacterRig } from "./characters";
import { FACTION_COLORS } from "./faction-colors";
import { GarmentAssets, isSkinnedGarment } from "./garment-assets";
import { GarmentDresser } from "./garment-dress";
import { skinnedGarmentsOf } from "./garment-wear";
import { recolorSkin } from "./character-skin";
import type { VariantHat } from "./model-dress";
import { toonSourceOf } from "./model-library";
import type { AnchorBone, HumanoidRetarget } from "./model-rig";
import { meleeWrist } from "./melee-poses";
import { longGunInHands } from "./two-hand-hold";
import { type GunKind, LONG_GUN, MELEE_HOLD, WEAPON_MODEL, type WeaponMounts, isGunKind, isMeleeKind, muzzleInMount } from "./weapon-mount";
import { dressWeapon } from "./weapon-dress";

/** The node's world matrix now, its parents' first: the rig moved this frame, before the scene renders. */
const freshWorld = (node: TransformNode) => {
  const chain: TransformNode[] = [];
  for (let n: TransformNode | null = node; n; n = n.parent instanceof TransformNode ? n.parent : null) chain.unshift(n);
  for (const n of chain) n.computeWorldMatrix(true);
  return node.getWorldMatrix();
};

/**
 * Where a weapon is mounted. `stowedMelee` is the melee weapon put away, wherever it hangs: a
 * baton in the left holster, a blade across the back (G-355: it was `hipL`, which the blade is not on).
 */
type Place = "hand" | "hip" | "stowedMelee" | "back" | "model" | "long";

/**
 * Where a one-handed gun's mount point (the front of its grip, under the trigger guard) sits on
 * a model's hand, in the forearm's axes from the wrist (G-282): ahead of the wrist by the palm,
 * to the palm side, and up, so that the closed fingers go round the middle of the grip.
 */
const IN_FIST = { side: -0.018, ahead: 0.035, up: 0.01 };

/**
 * The blade is carried on the back (the baton hangs in the left hip holster): its holder sits
 * on the sling, turned against the long gun's diagonal so the two cross, the handle over the
 * right shoulder for the right hand, the blade flat on the back and a little off it, clear of the
 * gun. It rides `lift` metres up its own line, so the handle stands over the shoulder and the
 * tip ends at the hip, not at the knee.
 */
const BLADE_ON_BACK = { z: -0.035, turn: -1.4, lift: 0.12 } as const;

/** The plain gun's own boxes in a figure's hand and on its hip, which a weapon's model takes the place of. */
export const gunBoxesOf = (rig: CharacterRig): readonly TransformNode[] =>
  [rig.gunHand, rig.gunHip].flatMap((n) => n?.getChildren((c): c is TransformNode => /gun(Hand|Hip)Box$/.test(c.name)) ?? []);

export interface Mounted {
  readonly look: WeaponLook;
  readonly node: TransformNode;
}

/** An imported model dressed over the rig: its bones carry the gun and the garment add-ons. */
export interface DressedModel {
  readonly retarget: HumanoidRetarget;
  /** The model's meshes; VRoid "Tops" and "Bottoms" cloth takes the garment tints. */
  readonly meshes: readonly AbstractMesh[];
  /** Its variant's own hat (ADR-0076), off under a helmet. */
  readonly hat?: VariantHat | null;
}

/** Nodes made on a dressed model's bones; they go with the model. */
interface OnModel {
  readonly model: DressedModel;
  readonly hand: TransformNode | null;
  /** At the wrist, turned with the forearm and not the hand: the arm implant's rings sit here. */
  readonly forearm: TransformNode | null;
  /** Under the hand, in the closed fist: a one-handed gun hangs here. */
  readonly fist: TransformNode | null;
  readonly anchors: Partial<Record<AnchorBone, TransformNode>>;
  /** Model size against the rig's (head heights), for the add-ons. */
  readonly fit: number;
  /** Cloth meshes recoloured by a tint, with the material to give back. */
  readonly tinted: Map<AbstractMesh, AbstractMesh["material"]>;
}

interface State {
  look: AppearanceDescriptor;
  readonly name: string;
  readonly holsterR: TransformNode;
  readonly holsterL: TransformNode;
  readonly back: TransformNode;
  /** Positions of the holsters and the sling on the rig, before fitting them to a model's size. */
  readonly stowage: readonly { readonly node: TransformNode; readonly at: Vector3 }[];
  readonly mounted: Partial<Record<Place, Mounted>>;
  /** Visible implants (optics at the temples, rings on the right forearm). */
  implants: Mesh[];
  model: OnModel | null;
  /** The slot whose weapon left the hand (`letGo`, a death): mounted nowhere on the body again. */
  dropped: WeaponSlot | null;
}

/**
 * Garment tints on imported cloth (ADR-0015 E7), as the hue over the cloth's own shading.
 * Null keeps the model's own colours: Seki's jacket and the cargo trousers are what the
 * placeholder models already wear. The procedural rig keeps its preset colours.
 */
export const GARMENT_TINT: Readonly<Record<PaletteKey, string | null>> = {
  "jacket-seki": null,
  cargo: null,
  "jacket-hebi": FACTION_COLORS.hebi ?? null,
  "jacket-tessen": FACTION_COLORS.tessen ?? null,
  vest: "#6b7352",
  kevlar: "#56627a",
};

/** Garment slots whose tint recolours a model's cloth of that slot. */
const TINTED: readonly GarmentSlot[] = ["torso", "legs"];

/**
 * Which cloth of the procedural rigs a garment slot dresses (ADR-0036): tops and jackets
 * take the torso tint (with their sleeves), trousers the legs tint. Skin, hair, shoes and
 * cyberware keep their colours.
 */
export const RIG_GARMENT_PRESETS: Readonly<Partial<Record<GarmentSlot, readonly PresetName[]>>> = {
  torso: ["sekiTop", "fixerJacket", "gangerHood", "corpoUniform", "umeJacket", "moriJacket"],
  legs: ["sekiPants", "heroineLegs", "fixerPants", "gangerPants", "umeLegs"],
};

/** The tint a procedural rig's part takes from a look, or null to keep its preset colour. */
export const rigTintOf = (look: AppearanceDescriptor, preset: PresetName): string | null => {
  for (const slot of TINTED) {
    if (!RIG_GARMENT_PRESETS[slot]?.includes(preset)) continue;
    const key = look.garments[slot]?.tint;
    return key ? GARMENT_TINT[key] : null;
  }
  return null;
};

/**
 * Weapons and garment add-ons a character carries, from its `AppearanceDescriptor`: the
 * active weapon in hand while drawn, the sidearm in the right hip holster, the melee weapon
 * on the left hip and the long gun across the back while not in hand. Garment add-ons sit on
 * the procedural rig's head and body, or on the head and chest bones of the imported model
 * while one is dressed; torso and legs tints recolour the model's cloth. Only the copies in
 * use are enabled, since a hidden mesh still costs a draw call. The rig's built-in box pistol
 * goes once a look arrives. The same class dresses the world's characters and the menu preview.
 */
export class Loadouts {
  private readonly states = new Map<CharacterRig, State>();
  /** Models that arrived before the character's first look. */
  private readonly pending = new Map<CharacterRig, DressedModel>();
  /** The garments: rigid add-ons, shells of the model's cloth and skinned garment assets (ADR-0086). */
  readonly dress: GarmentDresser;

  constructor(
    private readonly scene: Scene,
    private readonly materials: ToonMaterials,
    private readonly mounts: WeaponMounts,
    private readonly onMeshes: (meshes: AbstractMesh[]) => void,
    garments: GarmentAssets = new GarmentAssets(scene, materials),
  ) {
    this.dress = new GarmentDresser(scene, materials, onMeshes, garments, (key) => GARMENT_TINT[key]);
  }

  set(rig: CharacterRig, look: AppearanceDescriptor, name: string): void {
    let s = this.states.get(rig);
    if (!s) {
      const node = (n: string, x: number, y: number, z: number) => {
        const t = new TransformNode(`${name}-${n}`, this.scene);
        t.parent = rig.body;
        t.position.set(x, y, z);
        return t;
      };
      // Holsters on their own nodes: the rig's gunHip bone is folded to zero while drawn.
      const hip = rig.gunHip?.position ?? { x: 0.165, y: rig.head.position.y * 0.56, z: 0.025 };
      const holsterR = node("holsterR", hip.x, hip.y, hip.z);
      holsterR.rotation.y = Math.PI;
      const holsterL = node("holsterL", -hip.x, hip.y + 0.05, -0.02);
      holsterL.rotation.set(0.15, 0, 0.12);
      // Across the back, muzzle down to the left, like a sling.
      const sling = node("sling", 0, rig.head.position.y * 0.8, -0.15);
      sling.rotation.set(0, 0, 0.7);
      // A hand mount puts the gun's top towards +Z; turned about the barrel, the gun lies flat on the back.
      const back = new TransformNode(`${name}-back`, this.scene);
      back.parent = sling;
      back.rotation.y = Math.PI / 2;
      const stowage = [holsterR, holsterL, sling].map((n) => ({ node: n, at: n.position.clone() }));
      s = { look, name, holsterR, holsterL, back, stowage, mounted: {}, implants: [], model: null, dropped: null };
      this.states.set(rig, s);
      const waiting = this.pending.get(rig);
      this.pending.delete(rig);
      if (waiting) s.model = this.onModel(rig, waiting, name);
    }
    s.look = look;
    for (const box of gunBoxesOf(rig)) box.scaling.setAll(0);
    this.arm(rig, s);
    this.tint(s);
    this.tintRig(rig, s);
    this.implant(rig, s);
    this.dress.dress(rig, name, look, s.model ? { ...s.model, ...s.model.model } : null);
  }

  /** The imported model over the rig (or null when it is taken off). Nothing of it is kept. */
  setModel(rig: CharacterRig, model: DressedModel | null): void {
    const s = this.states.get(rig);
    if (!s) {
      if (model) this.pending.set(rig, model);
      else this.pending.delete(rig);
      return;
    }
    if (s.model?.model === model) return;
    this.dropModel(rig, s);
    if (model) s.model = this.onModel(rig, model, s.name);
    this.fitStowage(s);
    this.arm(rig, s);
    this.tint(s);
    this.implant(rig, s);
    this.dress.dress(rig, s.name, s.look, s.model ? { ...s.model, ...s.model.model } : null);
  }

  has(rig: CharacterRig): boolean {
    return this.states.has(rig);
  }

  /** Garment add-ons on a character, and whether they hang on the imported model's bones. */
  attachments(rig: CharacterRig): { id: GarmentMeshId; onModel: boolean }[] {
    return this.dress.attachments(rig);
  }

  /** The character's look asks for a skinned garment (ADR-0086), which comes once it has its model. */
  wantsSkinned(rig: CharacterRig): boolean {
    const s = this.states.get(rig);
    return s !== undefined && skinnedGarmentsOf(s.look).length > 0;
  }

  /** Model meshes recoloured by a garment tint right now. */
  tinted(rig: CharacterRig): number {
    return this.states.get(rig)?.model?.tinted.size ?? 0;
  }

  /** Per frame: show each weapon where it currently is. */
  update(rig: CharacterRig): void {
    const s = this.states.get(rig);
    if (!s) return;
    const w = s.look.weapons;
    const drawn = rig.drawn >= 0.5;
    const dressed = (s.model?.hand ?? null) !== null;
    const stowed = (slot: WeaponSlot) => w.active !== slot || !drawn;
    this.show(s.mounted.hand, drawn && !dressed);
    this.show(s.mounted.model, drawn && dressed);
    this.show(s.mounted.hip, stowed("secondary"));
    this.show(s.mounted.stowedMelee, stowed("melee"));
    // On a ladder the long gun goes on the back, where the climbing hands leave it (G-282).
    const inHands = longGunInHands(rig);
    this.show(s.mounted.back, stowed("primary") || (rig.grip !== null && w.active === "primary" && !inHands));
    this.show(s.mounted.long, inHands);
    // A baton or blade in hand is cocked across the fist by the pose's wrist (melee-poses.ts); the
    // curved blade by its chord, as its handle leaves the blade's line at MELEE_HOLD's angle. Under
    // the melee clips the fist holds it as theirs does (ADR-0125 stage 2): the handle along the knuckles.
    const kind = w.active === "melee" && w.melee ? WEAPON_MODEL[w.melee].kind : null;
    const melee = kind !== null && isMeleeKind(kind);
    const wrist = melee ? -meleeWrist(rig, MELEE_HOLD[kind].handle) : 0;
    const held = melee && rig.meleeGrip ? rig.meleeGrip : null;
    const turn = held ? Quaternion.Slerp(Quaternion.RotationAxis(Vector3.Right(), wrist), held.turn, held.weight) : null;
    for (const m of [s.mounted.hand, s.mounted.model]) {
      if (!m) continue;
      m.node.rotationQuaternion = turn ? (m.node.rotationQuaternion ?? new Quaternion()).copyFrom(turn) : null;
      if (!turn) m.node.rotation.x = wrist;
    }
  }

  /**
   * The gun in hand of a character and, while it shows, its muzzle in the world (`at`) and the
   * barrel's direction (`dir`, unit), as the hands hold it now; null without a gun in hand.
   */
  muzzle(rig: CharacterRig, at: Vector3, dir: Vector3): { readonly kind: GunKind; readonly shown: boolean } | null {
    const s = this.states.get(rig);
    const w = s?.look.weapons;
    const look = w ? w[w.active] : null;
    const kind = look ? WEAPON_MODEL[look].kind : null;
    if (!s || !look || !isGunKind(kind)) return null;
    const held = [s.mounted.model, s.mounted.long, s.mounted.hand].find((m) => m?.look === look && m.node.isEnabled());
    if (!held) return { kind, shown: false };
    const world = freshWorld(held.node);
    const local = muzzleInMount(kind, "hand");
    Vector3.TransformCoordinatesToRef(local.at.scale(WEAPON_MODEL[look].scale), world, at);
    Vector3.TransformNormalToRef(local.dir, world, dir);
    dir.normalize();
    return { kind, shown: true };
  }

  /**
   * The weapon in hand leaves it (a death, the user 13.12): taken off the loadout, its slot is
   * mounted nowhere on the body again, and its holder goes to the caller still on the hand, to fall
   * (`DroppedWeapons`). Null unless one is drawn; `any`: one not drawn too (a body made dead by a load).
   */
  letGo(rig: CharacterRig, any = false): Mounted | null {
    const s = this.states.get(rig);
    const w = s?.look.weapons;
    if (!s || !w || s.dropped !== null || !w[w.active] || !(any || rig.drawn >= 0.5)) return null;
    const order: readonly Place[] = s.model?.hand ? ["long", "model", "hand"] : ["long", "hand", "model"];
    const place = order.find((p) => s.mounted[p]);
    const held = place && s.mounted[place];
    if (!place || !held) return null;
    delete s.mounted[place];
    s.dropped = w.active;
    // Off the figure, no fade of it comes to make the weapon solid again (G-2031).
    fadeFigure(held.node, 0);
    this.arm(rig, s);
    return held;
  }

  dispose(rig: CharacterRig): void {
    this.pending.delete(rig);
    const s = this.states.get(rig);
    if (!s) return;
    for (const m of Object.values(s.mounted)) m?.node.dispose();
    for (const m of s.implants) m.dispose();
    s.implants = [];
    this.dress.dispose(rig);
    this.dropModel(rig, s);
    s.holsterR.dispose();
    s.holsterL.dispose();
    s.back.parent?.dispose();
    this.states.delete(rig);
  }

  /** Mounts every weapon again, e.g. once weapon models become available. */
  remountAll(): void {
    for (const [rig, s] of this.states) {
      for (const m of Object.values(s.mounted)) m?.node.dispose();
      for (const key of Object.keys(s.mounted) as Place[]) delete s.mounted[key];
      this.arm(rig, s);
    }
  }

  private onModel(rig: CharacterRig, model: DressedModel, name: string): OnModel {
    const hand = new TransformNode(`${name}-bone-hand`, this.scene);
    const held = model.retarget.holdInRightHand(hand, Vector3.Zero());
    if (!held) hand.dispose();
    const fist = held ? new TransformNode(`${name}-bone-fist`, this.scene) : null;
    if (fist) {
      fist.parent = hand;
      const palm = model.retarget.reach.palm;
      fist.position.set(palm.x + IN_FIST.side, palm.y - IN_FIST.ahead, palm.z + IN_FIST.up);
    }
    const forearm = new TransformNode(`${name}-bone-forearm`, this.scene);
    const onForearm = model.retarget.holdOnRightForearm(forearm);
    if (!onForearm) forearm.dispose();
    const anchors: Partial<Record<AnchorBone, TransformNode>> = {};
    for (const bone of ["head", "chest"] as const) {
      const node = model.retarget.anchor(bone, `${name}-bone-${bone}`);
      if (node) anchors[bone] = node;
    }
    // A smaller or taller model gets smaller or bigger add-ons, within reason.
    const ratio = model.retarget.headHeight / (rig.head.position.y || 1);
    const fit = Number.isFinite(ratio) && ratio > 0 ? Math.min(1.25, Math.max(0.8, ratio)) : 1;
    return { model, hand: held ? hand : null, forearm: onForearm ? forearm : null, fist, anchors, fit, tinted: new Map() };
  }

  /** Takes everything off the model's bones and gives its cloth its own colours back. */
  private dropModel(rig: CharacterRig, s: State): void {
    const m = s.model;
    if (!m) return;
    s.mounted.model?.node.dispose();
    delete s.mounted.model;
    this.dress.dropModel(rig);
    for (const holder of [m.hand, m.forearm]) {
      if (!holder) continue;
      m.model.retarget.release(holder);
      holder.dispose();
    }
    for (const node of Object.values(m.anchors)) node?.dispose();
    for (const [mesh, material] of m.tinted) mesh.material = material;
    s.model = null;
  }

  private arm(rig: CharacterRig, s: State): void {
    const w = s.look.weapons;
    const kept = (slot: WeaponSlot): WeaponLook | null => (s.dropped === slot ? null : w[slot]);
    const active = kept(w.active);
    const kind = active ? WEAPON_MODEL[active].kind : null;
    // A long gun hangs on the body and both hands go to it; the rig poses them (G-282).
    rig.grip = rig.aiming && kind ? (LONG_GUN[kind] ?? null) : null;
    const long = rig.grip !== null;
    this.place(s, "hand", long ? null : rig.gunHand, active);
    this.place(s, "long", long ? rig.gunHold : null, active);
    this.place(s, "hip", s.holsterR, kept("secondary"));
    this.place(s, "stowedMelee", w.melee === "blade" ? (s.back.parent as TransformNode) : s.holsterL, kept("melee"));
    this.place(s, "back", s.back, kept("primary"));
    this.place(s, "model", long ? null : (s.model?.fist ?? null), active);
  }

  private show(m: Mounted | undefined, on: boolean): void {
    if (m && m.node.isEnabled() !== on) m.node.setEnabled(on);
  }

  /** (Re)mounts the weapon of a place when its look changed. */
  private place(s: State, place: Place, parent: TransformNode | null, look: WeaponLook | null): void {
    const current = s.mounted[place];
    if (current?.look === look && current.node.parent === parent) return;
    current?.node.dispose();
    delete s.mounted[place];
    if (!parent || !look) return;
    const holder = new TransformNode(`${s.name}-${place}-${look}`, this.scene);
    holder.parent = parent;
    if (place === "stowedMelee" && look === "blade") {
      const turn = Quaternion.RotationAxis(new Vector3(0, 0, 1), BLADE_ON_BACK.turn);
      // Up its own line (the handle is +Y of a hand mount), then off the back.
      holder.position.copyFrom(new Vector3(0, BLADE_ON_BACK.lift, 0).applyRotationQuaternion(turn));
      holder.position.z = BLADE_ON_BACK.z;
      // Turned on the back first, then laid flat about its own length.
      holder.rotationQuaternion = turn.multiply(Quaternion.RotationAxis(new Vector3(0, 1, 0), Math.PI / 2));
    }
    holder.setEnabled(false);
    const mounted: Mounted = { look, node: holder };
    s.mounted[place] = mounted;
    dressWeapon(holder, look, { scene: this.scene, materials: this.materials, mounts: this.mounts, onMeshes: this.onMeshes });
  }

  /**
   * Holsters and the sling hang on the rig body at the rig's proportions; a taller or shorter
   * model moves them by the same ratio as its head height, so the gun stays at its hip.
   */
  private fitStowage(s: State): void {
    const fit = s.model?.fit ?? 1;
    for (const { node, at } of s.stowage) node.position.copyFrom(at).scaleInPlace(fit);
  }

  /** Implants that show (ADR-0015 `implants`): optics glow beside the eyes, arms ring the right forearm. */
  private implant(rig: CharacterRig, s: State): void {
    for (const m of s.implants) m.dispose();
    s.implants = [];
    const shows = new Set(s.look.implants);
    const onModel = s.model;
    if (shows.has("optics")) {
      const head = onModel?.anchors.head ?? rig.head;
      const fit = onModel?.anchors.head ? onModel.fit : 1;
      // A glowing strip at the outer corner of each eye.
      const [x, y, z] = onModel?.anchors.head ? [0.064, 0.072, 0.078] : [0.062, 0.015, 0.045];
      for (const side of [-1, 1]) {
        const lens = MeshBuilder.CreateBox(`${s.name}-optics${side}`, { width: 0.014, height: 0.03, depth: 0.012 }, this.scene);
        lens.parent = head;
        lens.position.set(side * x * fit, y * fit, z * fit);
        lens.rotation.y = side * 0.5;
        lens.scaling.setAll(fit);
        lens.material = this.materials.get("heroineVisor");
        s.implants.push(lens);
      }
    }
    if (shows.has("arms")) {
      // Forearm frame: -Y runs from the elbow to the fingers. On a model the forearm holder sits at
      // the wrist and turns with the forearm, not the hand: the rings stay round the arm whatever
      // the grip (a long gun's turns the wrist, the user 18.11).
      const forearm = onModel?.forearm ?? rig.elbowR;
      const fit = onModel?.forearm ? onModel.fit : 1;
      const along = onModel?.forearm ? [0.05, 0.11] : [-0.12, -0.19];
      for (const [i, y] of along.entries()) {
        const ring = MeshBuilder.CreateTorus(`${s.name}-cyberarm${i}`, { diameter: 0.07, thickness: 0.014, tessellation: 14 }, this.scene);
        ring.parent = forearm;
        ring.position.set(0, y * fit, 0);
        ring.scaling.setAll(fit);
        ring.material = this.materials.get("cyberCopper");
        s.implants.push(ring);
      }
    }
    for (const m of s.implants) m.isPickable = false;
    this.onMeshes(s.implants);
  }

  /**
   * The procedural rig wears the tints too (ADR-0036), so a disguise reads on the cast without
   * imported models (phones, the reference frame): its cloth vertices take the garment colour.
   */
  private tintRig(rig: CharacterRig, s: State): void {
    for (const mesh of rig.meshes) recolorSkin(mesh, (preset) => rigTintOf(s.look, preset));
  }

  /** Recolours the model's cloth by the torso and legs tints; the rest keeps its own colours. */
  private tint(s: State): void {
    const m = s.model;
    if (!m) return;
    for (const mesh of m.model.meshes) {
      const src = toonSourceOf(mesh);
      const slot = src?.source.garment;
      // A skinned garment (ADR-0086) takes its slot's tint itself: the cloth under it keeps its colours.
      const garment = slot && TINTED.includes(slot) ? s.look.garments[slot] : undefined;
      const key = garment?.attachments?.some((a) => isSkinnedGarment(a.mesh)) ? undefined : garment?.tint;
      const color = key ? GARMENT_TINT[key] : null;
      const original = m.tinted.get(mesh);
      if (!src || !color || !src.source.texture) {
        if (original !== undefined) {
          mesh.material = original;
          m.tinted.delete(mesh);
        }
        continue;
      }
      if (original === undefined) m.tinted.set(mesh, mesh.material);
      mesh.material = this.materials.forImported(color, src.source.texture, src.preset, { ...src.source, tint: true });
    }
  }
}
