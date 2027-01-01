import { Matrix, Quaternion, type TransformNode, Vector3 } from "../src/babylon";
import { DEFAULT_SPRING, type SpringCollider, type SpringOptions, type SpringSettings } from "../src/renderer/spring-bones";

/**
 * The spring bones as they were before the colliders shared their centres (ADR-0079 E3b), kept word
 * for word: every sphere works its centre out anew each time it is asked for. The game's own must
 * give the same turns to the bit (`spring-bones-same.test.ts`). Do not improve it.
 */
const SECONDARY = /(^|-)(j_sec_|hairjoint)/i;

interface Joint {
  readonly node: TransformNode;
  readonly bind: Quaternion;
  readonly axis: Vector3;
  readonly length: number;
  tail: Vector3;
  prevTail: Vector3;
  readonly settings: SpringSettings;
  readonly cloth: boolean;
  readonly candidates: readonly SpringCollider[];
  readonly radius: number;
  hits: SpringCollider[];
}

const BODY_CHAIN = /j_sec_[lrc]_bust/i;

const rotationOf = (node: TransformNode): Quaternion =>
  node.rotationQuaternion?.clone() ?? Quaternion.FromEulerAngles(node.rotation.x, node.rotation.y, node.rotation.z);

export class OldSpringBones {
  private readonly joints: Joint[] = [];
  private readonly toModel = new Matrix();
  private readonly fromModel = new Matrix();
  private readonly memo = new Map<TransformNode, Quaternion>();
  private readonly lastRoot = new Vector3();
  private primed = false;

  private constructor(private readonly root: TransformNode) {}

  static create(root: TransformNode, options: SpringOptions = {}): OldSpringBones | null {
    const self = new OldSpringBones(root);
    const base = options.settings ?? DEFAULT_SPRING;
    const nodes = root.getDescendants(false) as TransformNode[];
    const named = new Map(nodes.map((n) => [n.name, n]));
    const prefix = options.prefix ?? "";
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
    for (const node of nodes) {
      if (!("rotation" in node)) continue;
      if (options.stillBody && BODY_CHAIN.test(node.name)) continue;
      const own = authored.get(node);
      if (useAuthored ? !own : !SECONDARY.test(node.name)) continue;
      const child = node.getChildren((n): n is TransformNode => "position" in n, true)[0];
      if (!child || child.position.length() < 1e-4) continue;
      self.joints.push({
        node,
        bind: rotationOf(node),
        axis: child.position.normalizeToNew(),
        length: child.position.length(),
        tail: Vector3.Zero(),
        prevTail: Vector3.Zero(),
        settings: own?.settings ?? base,
        cloth: /(^|-)j_sec_/i.test(node.name),
        candidates: own?.colliders ?? options.colliders ?? [],
        radius: own?.radius ?? 0,
        hits: [],
      });
    }
    return self.joints.length > 0 ? self : null;
  }

  get count(): number {
    return this.joints.length;
  }

  update(dt: number): void {
    const step = Math.min(dt, 1 / 30);
    this.root.computeWorldMatrix(true).invertToRef(this.toModel);
    this.fromModel.copyFrom(this.root.getWorldMatrix());
    this.memo.clear();
    const gravity = Vector3.TransformNormal(new Vector3(0, -1, 0), this.toModel).normalize();
    if (!this.primed || step <= 0) {
      this.prime();
      return;
    }
    const rootPos = this.root.getAbsolutePosition();
    const moved = rootPos.subtract(this.lastRoot);
    this.lastRoot.copyFrom(rootPos);
    for (const j of this.joints) {
      const carried = j.cloth ? new Vector3(moved.x * j.settings.follow, moved.y, moved.z * j.settings.follow) : moved.scale(j.settings.follow);
      j.tail.addInPlace(carried);
      j.prevTail.addInPlace(carried);
    }
    for (const j of this.joints) {
      const parent = this.modelRotation(j.node.parent as TransformNode);
      const head = this.modelPosition(j.node);
      const rest = j.axis.applyRotationQuaternion(parent.multiply(j.bind));
      const tail = Vector3.TransformCoordinates(j.tail, this.toModel);
      const prev = Vector3.TransformCoordinates(j.prevTail, this.toModel);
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
        const axis = Vector3.Cross(rest, dir);
        if (axis.lengthSquared() > 1e-10) dir = rest.applyRotationQuaternion(Quaternion.RotationAxis(axis.normalize(), k.maxAngle));
      }
      for (const c of j.hits) dir = this.collide(c, head, dir, j.length, j.radius);
      dir.normalize();
      const solved = head.add(dir.scale(j.length));
      j.prevTail = j.tail;
      j.tail = Vector3.TransformCoordinates(solved, this.fromModel);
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

  private prime(): void {
    for (const j of this.joints) {
      if (j.node.rotationQuaternion) j.node.rotationQuaternion.copyFrom(j.bind);
      else j.node.rotationQuaternion = j.bind.clone();
    }
    this.memo.clear();
    for (const j of this.joints) {
      const head = this.modelPosition(j.node);
      const tail = head.add(j.axis.applyRotationQuaternion(this.modelRotation(j.node)).scale(j.length));
      j.tail = Vector3.TransformCoordinates(tail, this.fromModel);
      j.prevTail = j.tail.clone();
      j.hits = j.candidates.filter((c) => Vector3.Distance(tail, this.colliderCentre(c)) >= c.radius + j.radius);
    }
    this.lastRoot.copyFrom(this.root.getAbsolutePosition());
    this.primed = true;
  }

  private colliderCentre(c: SpringCollider): Vector3 {
    return this.modelPosition(c.node).add(c.offset.applyRotationQuaternion(this.modelRotation(c.node)));
  }

  private collide(c: SpringCollider, head: Vector3, dir: Vector3, length: number, radius: number): Vector3 {
    const centre = this.colliderCentre(c);
    const tail = head.add(dir.normalizeToNew().scale(length));
    const away = tail.subtract(centre);
    const d = away.length();
    const reach = c.radius + radius;
    if (d >= reach || d < 1e-6) return dir;
    return centre.add(away.scale(reach / d)).subtract(head);
  }

  private modelRotation(node: TransformNode | null): Quaternion {
    if (!node || node === this.root) return Quaternion.Identity();
    const cached = this.memo.get(node);
    if (cached) return cached;
    const out = this.modelRotation(node.parent as TransformNode | null).multiply(rotationOf(node));
    this.memo.set(node, out);
    return out;
  }

  private modelPosition(node: TransformNode): Vector3 {
    let p = Vector3.Zero();
    for (let n: TransformNode | null = node; n && n !== this.root; n = n.parent as TransformNode | null) {
      p = p.add(n.position.applyRotationQuaternion(this.modelRotation(n.parent as TransformNode | null)));
    }
    return p;
  }
}
