import { Matrix, Quaternion, type TransformNode, Vector3 } from "../babylon";
import { normaliseBoneName } from "./model-rig";
import type { VrmSprings } from "./vrm-meta";

/** Secondary-motion bones: VRoid hair (`HairJoint-*`) and cloth (`J_Sec_*`). */
const SECONDARY = /(^|-)(j_sec_|hairjoint)/i;

export interface SpringSettings {
  /** Pull back towards the bind direction: speed (m/s) gained in every 1/60 s where the swing is `steady`, else per second. */
  readonly stiffness: number;
  /** 0..1 share of velocity lost in every 1/60 s (`steady`), else in every step. */
  readonly drag: number;
  /** Pull along world down, as `stiffness`. */
  readonly gravity: number;
  /**
   * 0..1 share of the character's own movement the tails follow outright. Pure world-space
   * inertia (0) streams hair straight back at a run; 1 ignores movement entirely.
   */
  readonly follow: number;
  /** Largest swing away from the bind direction (radians). */
  readonly maxAngle: number;
}

export const DEFAULT_SPRING: SpringSettings = { stiffness: 1.4, drag: 0.45, gravity: 0.15, follow: 0.75, maxAngle: 1.1 };

/** A bone on the way from the model's root to a joint or a collider: what the frame worked out of it, kept so nothing is made anew. */
interface Link {
  readonly node: TransformNode;
  /** The bone it hangs on; null right under the root. */
  readonly up: Link | null;
  /** Its turn relative to the root; `turned` counts when it was worked out, 0 when it is not known. */
  readonly rotation: Quaternion;
  turned: number;
  /** From the bone it hangs on to it, in the root's frame, for that bone's turn of the count `stepOf`. */
  readonly step: Vector3;
  stepOf: number;
}

interface Joint {
  readonly node: TransformNode;
  readonly link: Link;
  /** Bind rotation of the joint, relative to its parent. */
  readonly bind: Quaternion;
  /** Unit direction to the child in the joint's bind frame, and its length (model units). */
  readonly axis: Vector3;
  readonly length: number;
  /** Tail position in world space, now and one step ago. */
  tail: Vector3;
  prevTail: Vector3;
  readonly settings: SpringSettings;
  /** Cloth (`J_Sec_*`: a skirt, a hood) rides the character's rise and fall whole (user notes of 18.11). */
  readonly cloth: boolean;
  /** Colliders this joint may hit (its group's, or all of them). */
  readonly candidates: readonly Sphere[];
  /** Radius of the tail sphere (VRM hitRadius). */
  readonly radius: number;
  /** Candidates the bind pose is clear of; one the bone starts inside would fling it. */
  hits: Sphere[];
}

export interface SpringOptions {
  /** Used for joints without authored colliders (no VRM data). */
  readonly colliders?: readonly SpringCollider[];
  /** Authored spring data from the VRM file; without it every secondary bone gets `settings`. */
  readonly vrm?: VrmSprings | null;
  /** Name prefix of the instance, to find the nodes the VRM data names. */
  readonly prefix?: string;
  readonly settings?: SpringSettings;
  /** Hair and cloth swing, the body does not: the file's body chains stay in their rest pose (G-2005). */
  readonly stillBody?: boolean;
  /**
   * The same swing at 30 and at 144 frames (ADR-0132 E8s): Seki's, whose whole hair stands on it. Everybody else's hair
   * and skirts keep the step of their own till the fixed one comes for all (E5).
   */
  readonly steady?: boolean;
}

/** VRoid's spring roots of the body itself, not of its hair or cloth; every female file has them. */
const BODY_CHAIN = /j_sec_[lrc]_bust/i;

/** Sphere in model space that hair and cloth tails are pushed out of. */
export interface SpringCollider {
  readonly node: TransformNode;
  readonly offset: Vector3;
  readonly radius: number;
}

/** Middle of a collider in model space, shared by every sphere on the same node and offset. */
interface Centre {
  readonly node: TransformNode;
  readonly link: Link;
  readonly offset: Vector3;
  /** On a spring bone or below one: it moves while the joints are solved, so it is never kept. */
  readonly swings: boolean;
  readonly at: Vector3;
  /** `at` is this frame's. */
  known: boolean;
}

interface Sphere {
  readonly centre: Centre;
  readonly radius: number;
}

/** The same number to the bit (0 and -0 differ), so a shared centre gives what each sphere's own would. */
const sameOffset = (a: Vector3, b: Vector3): boolean => Object.is(a.x, b.x) && Object.is(a.y, b.y) && Object.is(a.z, b.z);

const isWithin = (node: TransformNode, tops: ReadonlySet<TransformNode>): boolean => {
  for (let n: TransformNode | null = node; n; n = n.parent as TransformNode | null) if (tops.has(n)) return true;
  return false;
};

const rotationTo = (node: TransformNode, out: Quaternion): Quaternion =>
  node.rotationQuaternion ? out.copyFrom(node.rotationQuaternion) : Quaternion.FromEulerAnglesToRef(node.rotation.x, node.rotation.y, node.rotation.z, out);

/** The files' stiffness and drag are per frame, as the VRM's own example at 60 a second takes them; at other rates they are worked out from it. */
const RATE = 60;
/** A tail this far behind its joint (metres), or four of its lengths if that is more, was left by a teleport and not by a sprint. */
const LEFT_BEHIND = 0.3;

/**
 * The cloth of one lying (`Laid`): this much of its pull back to how it hangs on one standing is left, and as much as that was pulls it
 * down instead. A dead one's skirt stood off her like a bell, 30 cm over the thigh, and the half under her went 12 cm into the ground.
 */
const LAID = { keeps: 0.08, clear: 0.015 } as const;
/** How far down on the ground a figure is (0..1), and how high that is there (m, world). */
export interface Laid {
  readonly w: number;
  readonly ground: number;
}

const UPRIGHT = Quaternion.Identity();
const [own, inverse, turn] = [new Quaternion(), new Quaternion(), new Quaternion()];
const [head, rest, tail, prev, next, dir, axis, end, off, bindDir] = Array.from({ length: 10 }, () => new Vector3()) as [Vector3, Vector3, Vector3, Vector3, Vector3, Vector3, Vector3, Vector3, Vector3, Vector3];
/** `to` += `v` * `by`. */
const addScaled = (to: Vector3, v: Vector3, by: number): Vector3 => to.set(to.x + v.x * by, to.y + v.y * by, to.z + v.z * by);

/**
 * Spring bones after the VRM 0.x algorithm: every secondary joint chases its bind direction
 * with inertia, drag and a little gravity, keeps its length, and is turned to point at its
 * simulated tail. Works in the model's own (glTF) space, so the handedness mirror on the glTF
 * root needs no special care; tails live in world space so moving and turning the character
 * swings hair and skirts.
 */
export class SpringBones {
  private readonly joints: Joint[] = [];
  private readonly toModel = new Matrix();
  private readonly fromModel = new Matrix();
  private readonly links = new Map<TransformNode, Link>();
  /** The bones whose turns `forget` drops. */
  private readonly chain: Link[] = [];
  private turns = 0;
  private readonly centres: Centre[] = [];
  private readonly lastRoot = new Vector3();
  private primed = false;
  /** Length of the step before (seconds): the tails' last move was made in it. */
  private lastStep = 0;

  private constructor(
    private readonly root: TransformNode,
    private readonly steady: boolean,
  ) {}

  /** Null when the model has no secondary bones. */
  static create(root: TransformNode, options: SpringOptions = {}): SpringBones | null {
    const self = new SpringBones(root, options.steady ?? false);
    const base = options.settings ?? DEFAULT_SPRING;
    const nodes = root.getDescendants(false) as TransformNode[];
    const named = new Map(nodes.map((n) => [n.name, n]));
    const prefix = options.prefix ?? "";
    // Authored groups first: each root and everything below it shares the group's settings.
    const authored = new Map<TransformNode, { settings: SpringSettings; colliders: SpringCollider[]; radius: number }>();
    for (const g of options.vrm?.groups ?? []) {
      const colliders = g.colliderGroups.flatMap((i) => options.vrm?.colliderGroups[i] ?? []).flatMap((c): SpringCollider[] => {
        const node = named.get(prefix + c.node);
        return node ? [{ node, offset: new Vector3(...c.offset), radius: c.radius }] : [];
      });
      const settings = { ...base, stiffness: g.stiffness, drag: g.drag, gravity: g.gravity };
      for (const rootName of g.roots) {
        const top = named.get(prefix + rootName);
        if (!top) continue;
        for (const n of [top, ...(top.getDescendants(false) as TransformNode[])]) authored.set(n, { settings, colliders, radius: g.hitRadius });
      }
    }
    const useAuthored = authored.size > 0;
    // Parents before children, so a chain is solved from its root outwards.
    const solved = nodes.flatMap((node) => {
      if (!("rotation" in node)) return [];
      if (options.stillBody && BODY_CHAIN.test(node.name)) return [];
      const own = authored.get(node);
      if (useAuthored ? !own : !SECONDARY.test(node.name)) return [];
      const child = node.getChildren((n): n is TransformNode => "position" in n, true)[0];
      if (!child || child.position.length() < 1e-4) return [];
      return [{ node, child, own }];
    });
    const moving = new Set(solved.map((s) => s.node));
    const spheres = new Map<readonly SpringCollider[], Sphere[]>();
    for (const { node, child, own } of solved) {
      const colliders = own?.colliders ?? options.colliders ?? [];
      const candidates = spheres.get(colliders) ?? colliders.map((c) => ({ centre: self.centreOf(c, moving), radius: c.radius }));
      spheres.set(colliders, candidates);
      self.joints.push({
        node,
        link: self.linkOf(node)!,
        bind: rotationTo(node, new Quaternion()),
        axis: child.position.normalizeToNew(),
        length: child.position.length(),
        tail: Vector3.Zero(),
        prevTail: Vector3.Zero(),
        settings: own?.settings ?? base,
        cloth: /(^|-)j_sec_/i.test(node.name),
        candidates,
        radius: own?.radius ?? 0,
        hits: [],
      });
    }
    return self.joints.length > 0 ? self : null;
  }

  /** The centre a collider shares with the others on its node and offset. */
  private centreOf(c: SpringCollider, moving: ReadonlySet<TransformNode>): Centre {
    const known = this.centres.find((o) => o.node === c.node && sameOffset(o.offset, c.offset));
    if (known) return known;
    const link = this.linkOf(c.node);
    const centre: Centre = { node: c.node, link: link!, offset: c.offset, swings: isWithin(c.node, moving), at: new Vector3(), known: false };
    this.centres.push(centre);
    return centre;
  }

  get count(): number {
    return this.joints.length;
  }

  /** Call after the body pose is final for the frame (after the humanoid retarget); `laid`: of a figure on the ground. */
  update(dt: number, laid: Laid | null = null): void {
    const step = Math.min(dt, 1 / 30);
    this.root.computeWorldMatrix(true).invertToRef(this.toModel);
    this.fromModel.copyFrom(this.root.getWorldMatrix());
    this.forget();
    const gravity = Vector3.TransformNormal(new Vector3(0, -1, 0), this.toModel);
    const perMetre = gravity.length();
    gravity.normalize();
    if (!this.primed || step <= 0) {
      this.prime();
      return;
    }
    // Carry the tails along with most of the character's own movement.
    const rootPos = this.root.getAbsolutePosition();
    const moved = rootPos.subtract(this.lastRoot);
    this.lastRoot.copyFrom(rootPos);
    for (const j of this.joints) {
      // Cloth keeps the whole of a jump's rise and fall: left behind by a quarter of a 7 m/s drop
      // the skirt flew up round her hips on every landing (user notes of 18.11). Hair still trails it.
      const carried = j.cloth ? new Vector3(moved.x * j.settings.follow, moved.y, moved.z * j.settings.follow) : moved.scale(j.settings.follow);
      j.tail.addInPlace(carried);
      j.prevTail.addInPlace(carried);
    }
    // Steady: the last move is taken as a speed, and the shares lost and gained as those of the step's own length.
    const pace = this.steady && this.lastStep > 0 ? step / this.lastStep : 1;
    this.lastStep = step;
    for (const j of this.joints) {
      const parent = j.link.up ? this.rotationIn(j.link.up) : UPRIGHT;
      this.positionTo(j.link, head);
      // Bind direction of the bone in model space, given the parent's current pose.
      j.axis.applyRotationQuaternionToRef(parent.multiplyToRef(j.bind, own), rest);
      Vector3.TransformCoordinatesToRef(j.tail, this.toModel, tail);
      Vector3.TransformCoordinatesToRef(j.prevTail, this.toModel, prev);
      // A teleport (respawn, load) would fling the hair across the map: re-prime instead.
      if (Vector3.Distance(tail, head) > Math.max(j.length * 4, this.steady ? LEFT_BEHIND : 0)) {
        this.prime();
        return;
      }
      const k = j.settings;
      const kept = this.steady ? (1 - k.drag) ** (step * RATE) : 1 - k.drag;
      const gained = !this.steady ? step : k.drag > 0 ? ((1 - kept) / k.drag) * step : step * step * RATE;
      addScaled(next.copyFrom(tail), tail.subtractToRef(prev, off), kept * pace);
      const lies = laid && j.cloth ? laid.w : 0;
      const gives = k.stiffness * (1 - LAID.keeps) * lies;
      addScaled(next, rest, (k.stiffness - gives) * gained);
      addScaled(next, gravity, (k.gravity + gives) * gained);
      next.subtractToRef(head, dir).normalize();
      const swing = Math.acos(Math.min(1, Math.max(-1, Vector3.Dot(dir, rest))));
      if (swing > k.maxAngle) {
        // Pull back onto the cone around the rest direction.
        Vector3.CrossToRef(rest, dir, axis);
        if (axis.lengthSquared() > 1e-10) rest.applyRotationQuaternionToRef(Quaternion.RotationAxisToRef(axis.normalize(), k.maxAngle, turn), dir);
      }
      const touched = this.collide(j);
      dir.normalize();
      if (lies > 0) this.overGround(j, gravity, (laid!.ground + LAID.clear) * perMetre, perMetre, lies);
      addScaled(end.copyFrom(head), dir, j.length);
      const was = j.prevTail;
      j.prevTail = j.tail;
      j.tail = Vector3.TransformCoordinatesToRef(end, this.fromModel, was);
      // Hair that comes to lie on the neck or the back stays there; with the push for its speed it sprang off, the further the longer the step.
      if (touched && this.steady && !j.cloth) j.prevTail.copyFrom(j.tail);
      // Turn the joint from its bind direction to the solved one, in the parent's frame.
      dir.applyRotationQuaternionToRef(Quaternion.InverseToRef(parent, inverse), dir);
      j.axis.applyRotationQuaternionToRef(j.bind, bindDir);
      Quaternion.FromUnitVectorsToRef(bindDir, dir.normalize(), turn);
      j.node.rotationQuaternion ??= new Quaternion();
      turn.multiplyToRef(j.bind, j.node.rotationQuaternion);
      j.link.turned = 0;
    }
  }

  /** Lays `dir` along the ground, `w` of the way, where the joint's tail would be in it. */
  private overGround({ length }: Joint, down: Vector3, ground: number, perMetre: number, w: number): void {
    const high = Vector3.TransformCoordinatesToRef(head, this.fromModel, off).y * perMetre - ground;
    const at = Vector3.Dot(dir, down);
    const most = Math.min(1, Math.max(-0.9, high / length));
    if (at <= most) return;
    const to = at + (most - at) * w;
    addScaled(dir, down, -at);
    if (dir.lengthSquared() < 1e-6) addScaled(dir.copyFrom(rest), down, -Vector3.Dot(rest, down));
    dir.normalize().scaleInPlace(Math.sqrt(1 - to * to));
    addScaled(dir, down, to);
  }

  /** Drops what was worked out from the last pose. */
  private forget(): void {
    for (const l of this.chain) l.turned = 0;
    for (const c of this.centres) c.known = false;
  }

  private prime(): void {
    for (const j of this.joints) {
      if (j.node.rotationQuaternion) j.node.rotationQuaternion.copyFrom(j.bind);
      else j.node.rotationQuaternion = j.bind.clone();
    }
    this.forget();
    for (const j of this.joints) {
      const tip = this.positionTo(j.link, new Vector3()).add(j.axis.applyRotationQuaternion(this.rotationIn(j.link)).scale(j.length));
      j.tail = Vector3.TransformCoordinates(tip, this.fromModel);
      j.prevTail = j.tail.clone();
      j.hits = j.candidates.filter((c) => Vector3.Distance(tip, this.centreAt(c.centre)) >= c.radius + j.radius);
    }
    this.lastRoot.copyFrom(this.root.getAbsolutePosition());
    this.lastStep = 0;
    this.primed = true;
  }

  /** Read only: the vector is shared within the frame. */
  private centreAt(c: Centre): Vector3 {
    if (c.known) return c.at;
    this.positionTo(c.link, c.at).addInPlace(c.offset.applyRotationQuaternionToRef(this.rotationIn(c.link), off));
    c.known = !c.swings;
    return c.at;
  }

  /** Turns `dir` so that the joint's tail comes out of what it may hit; true when it hit something. */
  private collide({ hits, length, radius }: Joint): boolean {
    let moved = true;
    let touched = false;
    for (const c of hits) {
      const centre = this.centreAt(c.centre);
      if (moved) {
        dir.normalizeToRef(end).scaleInPlace(length);
        head.addToRef(end, end);
        moved = false;
      }
      // Three numbers, not an array of them: some thousands of pairs a frame, and it was the most the game made in one (G-2042).
      const x = end.x - centre.x;
      const y = end.y - centre.y;
      const z = end.z - centre.z;
      const d = Math.sqrt(x * x + y * y + z * z);
      const reach = c.radius + radius;
      if (d >= reach || d < 1e-6) continue;
      const by = reach / d;
      dir.set(centre.x + x * by - head.x, centre.y + y * by - head.y, centre.z + z * by - head.z);
      moved = true;
      touched = true;
    }
    return touched;
  }

  /** The bone's way to the root, for its joints and colliders to share; null for the root. */
  private linkOf(node: TransformNode | null): Link | null {
    if (!node || node === this.root) return null;
    const known = this.links.get(node);
    if (known) return known;
    const link: Link = { node, up: this.linkOf(node.parent as TransformNode | null), rotation: new Quaternion(), turned: 0, step: new Vector3(), stepOf: 0 };
    this.links.set(node, link);
    this.chain.push(link);
    return link;
  }

  /** Rotation of a bone relative to the model root. */
  private rotationIn(link: Link): Quaternion {
    if (link.turned > 0) return link.rotation;
    rotationTo(link.node, link.rotation);
    if (link.up) this.rotationIn(link.up).multiplyToRef(link.rotation, link.rotation);
    link.turned = ++this.turns;
    return link.rotation;
  }

  /** Position of a bone relative to the model root (glTF units, no root scale). */
  private positionTo(link: Link, out: Vector3): Vector3 {
    out.set(0, 0, 0);
    for (let l: Link | null = link; l; l = l.up) {
      if (!l.up) out.addInPlace(l.node.position);
      else {
        const by = this.rotationIn(l.up);
        if (l.stepOf !== l.up.turned) {
          l.node.position.applyRotationQuaternionToRef(by, l.step);
          l.stepOf = l.up.turned;
        }
        out.addInPlace(l.step);
      }
    }
    return out;
  }
}

/** Head, chest and thigh spheres for a humanoid, so hair stays out of the face and skirts out of the legs. */
export const humanoidColliders = (root: TransformNode, prefix = ""): SpringCollider[] => {
  const nodes = root.getDescendants(false) as TransformNode[];
  const byName = (names: readonly string[]): TransformNode | undefined =>
    nodes.find((n) => names.includes(normaliseBoneName(n.name, prefix)));
  const out: SpringCollider[] = [];
  const head = byName(["head", "chead"]);
  if (head) out.push({ node: head, offset: new Vector3(0, 0.07, 0), radius: 0.095 });
  const chest = byName(["cupperchest", "upperchest", "spine2", "cchest", "chest"]);
  if (chest) out.push({ node: chest, offset: new Vector3(0, 0.02, 0), radius: 0.1 });
  for (const side of ["l", "r"] as const) {
    const names = side === "l" ? ["lupperleg", "leftupleg", "thighl"] : ["rupperleg", "rightupleg", "thighr"];
    const thigh = byName(names);
    const knee = thigh?.getChildren((n): n is TransformNode => "position" in n, true)[0];
    if (thigh && knee) out.push({ node: thigh, offset: knee.position.scale(0.45), radius: 0.075 });
  }
  return out;
};
