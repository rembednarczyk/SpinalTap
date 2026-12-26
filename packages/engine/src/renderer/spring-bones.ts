import { Matrix, Quaternion, type TransformNode, Vector3 } from "../babylon";
import { normaliseBoneName } from "./model-rig";
import type { VrmSprings } from "./vrm-meta";

/** Secondary-motion bones: VRoid hair (`HairJoint-*`) and cloth (`J_Sec_*`). */
const SECONDARY = /(^|-)(j_sec_|hairjoint)/i;

export interface SpringSettings {
  /** Pull back towards the bind direction, per second. */
  readonly stiffness: number;
  /** 0..1 share of velocity lost per step. */
  readonly drag: number;
  /** Pull along world down, per second. */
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

interface Joint {
  readonly node: TransformNode;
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
  readonly offset: Vector3;
  /** On a spring bone or below one: it moves while the joints are solved, so it is never kept. */
  readonly swings: boolean;
  /** Worked out this frame, or null. */
  at: Vector3 | null;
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

const rotationOf = (node: TransformNode): Quaternion =>
  node.rotationQuaternion?.clone() ?? Quaternion.FromEulerAngles(node.rotation.x, node.rotation.y, node.rotation.z);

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
  private readonly memo = new Map<TransformNode, Quaternion>();
  private readonly centres: Centre[] = [];
  private readonly lastRoot = new Vector3();
  private primed = false;

  private constructor(private readonly root: TransformNode) {}

  /** Null when the model has no secondary bones. */
  static create(root: TransformNode, options: SpringOptions = {}): SpringBones | null {
    const self = new SpringBones(root);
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
        bind: rotationOf(node),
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
    const centre: Centre = { node: c.node, offset: c.offset, swings: isWithin(c.node, moving), at: null };
    this.centres.push(centre);
    return centre;
  }

  get count(): number {
    return this.joints.length;
  }

  /** Call after the body pose is final for the frame (after the humanoid retarget). */
  update(dt: number): void {
    const step = Math.min(dt, 1 / 30);
    this.root.computeWorldMatrix(true).invertToRef(this.toModel);
    this.fromModel.copyFrom(this.root.getWorldMatrix());
    this.forget();
    const gravity = Vector3.TransformNormal(new Vector3(0, -1, 0), this.toModel).normalize();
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
    for (const j of this.joints) {
      const parent = this.modelRotation(j.node.parent as TransformNode);
      const head = this.modelPosition(j.node);
      // Bind direction of the bone in model space, given the parent's current pose.
      const rest = j.axis.applyRotationQuaternion(parent.multiply(j.bind));
      const tail = Vector3.TransformCoordinates(j.tail, this.toModel);
      const prev = Vector3.TransformCoordinates(j.prevTail, this.toModel);
      // A teleport (respawn, load) would fling the hair across the map: re-prime instead.
      if (Vector3.Distance(tail, head) > j.length * 4) {
        this.prime();
        return;
      }
      const k = j.settings;
      const next = tail
        .add(tail.subtract(prev).scale(1 - k.drag))
        .add(rest.scale(k.stiffness * step))
        .add(gravity.scale(k.gravity * step));
      let dir = next.subtract(head).normalize();
      const swing = Math.acos(Math.min(1, Math.max(-1, Vector3.Dot(dir, rest))));
      if (swing > k.maxAngle) {
        // Pull back onto the cone around the rest direction.
        const axis = Vector3.Cross(rest, dir);
        if (axis.lengthSquared() > 1e-10) dir = rest.applyRotationQuaternion(Quaternion.RotationAxis(axis.normalize(), k.maxAngle));
      }
      for (const c of j.hits) dir = this.collide(c, head, dir, j.length, j.radius);
      dir.normalize();
      const solved = head.add(dir.scale(j.length));
      j.prevTail = j.tail;
      j.tail = Vector3.TransformCoordinates(solved, this.fromModel);
      // Turn the joint from its bind direction to the solved one, in the parent's frame.
      const local = dir.applyRotationQuaternion(Quaternion.Inverse(parent));
      const bindDir = j.axis.applyRotationQuaternion(j.bind);
      const turn = new Quaternion();
      Quaternion.FromUnitVectorsToRef(bindDir, local.normalize(), turn);
      const q = turn.multiply(j.bind);
      if (j.node.rotationQuaternion) j.node.rotationQuaternion.copyFrom(q);
      else j.node.rotationQuaternion = q;
      this.memo.delete(j.node);
    }
  }

  /** Drops what was worked out from the last pose. */
  private forget(): void {
    this.memo.clear();
    for (const c of this.centres) c.at = null;
  }

  private prime(): void {
    for (const j of this.joints) {
      if (j.node.rotationQuaternion) j.node.rotationQuaternion.copyFrom(j.bind);
      else j.node.rotationQuaternion = j.bind.clone();
    }
    this.forget();
    for (const j of this.joints) {
      const head = this.modelPosition(j.node);
      const tail = head.add(j.axis.applyRotationQuaternion(this.modelRotation(j.node)).scale(j.length));
      j.tail = Vector3.TransformCoordinates(tail, this.fromModel);
      j.prevTail = j.tail.clone();
      j.hits = j.candidates.filter((c) => Vector3.Distance(tail, this.centreAt(c.centre)) >= c.radius + j.radius);
    }
    this.lastRoot.copyFrom(this.root.getAbsolutePosition());
    this.primed = true;
  }

  /** Read only: the vector is shared within the frame. */
  private centreAt(c: Centre): Vector3 {
    if (c.at) return c.at;
    const at = this.modelPosition(c.node).add(c.offset.applyRotationQuaternion(this.modelRotation(c.node)));
    if (!c.swings) c.at = at;
    return at;
  }

  private collide(c: Sphere, head: Vector3, dir: Vector3, length: number, radius: number): Vector3 {
    const centre = this.centreAt(c.centre);
    const tail = head.add(dir.normalizeToNew().scale(length));
    const away = tail.subtract(centre);
    const d = away.length();
    const reach = c.radius + radius;
    if (d >= reach || d < 1e-6) return dir;
    return centre.add(away.scale(reach / d)).subtract(head);
  }

  /** Rotation of a node relative to the model root. */
  private modelRotation(node: TransformNode | null): Quaternion {
    if (!node || node === this.root) return Quaternion.Identity();
    const cached = this.memo.get(node);
    if (cached) return cached;
    const out = this.modelRotation(node.parent as TransformNode | null).multiply(rotationOf(node));
    this.memo.set(node, out);
    return out;
  }

  /** Position of a node relative to the model root (glTF units, no root scale). */
  private modelPosition(node: TransformNode): Vector3 {
    let p = Vector3.Zero();
    for (let n: TransformNode | null = node; n && n !== this.root; n = n.parent as TransformNode | null) {
      p = p.add(n.position.applyRotationQuaternion(this.modelRotation(n.parent as TransformNode | null)));
    }
    return p;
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
