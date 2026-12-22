"""Zmiany w silniku: obrys (shader), ręce odwiedzione od bioder (retarget), ciepły cień spodni (tylko docelowe cieniowanie)."""
import re
def zm(f,L):
    s=open(f).read()
    for a,b in L: assert s.count(a)==1,(f,s.count(a),a[:80]);s=s.replace(a,b)
    open(f,'w').write(s)
SH=[("smoothstep(0.008, 0.018, edge));","smoothstep(0.012, 0.026, edge));\n  silhouette = mix(1.0, silhouette, step(0.01, fill)); // characters only: the city's surfaces keep the plain rim"),
    ("only the last centimetre counts","only the last two centimetres count"),
    ("  // It falls from above and behind: undersides get none, and in the shade (the body's own too) it is dim.\n","  // It falls from above and behind: undersides get none, and in the shade (the body's own too) it is dim.\n")]
RIG=[("""interface DrivenBone {
  readonly node: TransformNode;""","""interface DrivenBone {
  readonly node: TransformNode;
  /** Which arm it belongs to: 0 left, 1 right; undefined: neither. */
  readonly arm?: 0 | 1;"""),
("  private broad = false;\n","""  private broad = false;
  /** Radians each hanging arm is turned out from the body (left, right), this frame. */
  private readonly out: [number, number] = [0, 0];
"""),
("""    private readonly rig: CharacterRig,
  ) {}""","""    private readonly rig: CharacterRig,
    private readonly armsOut: number,
  ) {}"""),
("static create(rig: CharacterRig, root: TransformNode, prefix = \"\"): HumanoidRetarget | null {","static create(rig: CharacterRig, root: TransformNode, prefix = \"\", armsOut = 0): HumanoidRetarget | null {"),
("new HumanoidRetarget(root, rig)","new HumanoidRetarget(root, rig, (armsOut * Math.PI) / 180)"),
("self.bones.push({ node, joints: joints[key], rest });","self.bones.push({ node, joints: joints[key], rest, ...(key.includes(\"Arm\") ? { arm: key.endsWith(\"L\") ? (0 as const) : (1 as const) } : {}) });"),
("self.bones.push({ node: hand, joints: wrist, rest });","self.bones.push({ node: hand, joints: wrist, rest, arm: side === \"L\" ? 0 : 1 });"),
("""  /** Applies the rig's current joint rotations. Call after `animateRig`. */""","""  /**
   * The procedural walk and run tuck the arms 4 degrees in, the clips let them hang close: a model with fuller hips
   * has its hands in them. A hanging arm that leans out less than `armsOut` is turned out to it; an arm raised or
   * with a weapon drawn stays as posed.
   */
  private spread(): void {
    if (this.armsOut === 0) return;
    const free = (1 - (this.rig.aiming ? this.rig.drawn : 0)) * (1 - this.rig.guard) * (this.rig.grip || this.rig.handsBusy ? 0 : 1);
    [this.rig.armL, this.rig.armR].forEach((arm, i) => {
      const side = i === 0 ? -1 : 1;
      const along = Vector3.TransformNormal(DOWN, localRotation(arm, new Matrix()));
      const hangs = Math.min(1, Math.max(0, (-along.y - 0.5) / 0.3));
      const lean = Math.asin(Math.min(1, Math.max(-1, along.x * side)));
      this.out[i as 0 | 1] = side * Math.max(0, this.armsOut - lean) * hangs * free;
    });
  }

  /** Applies the rig's current joint rotations. Call after `animateRig`. */"""),
("const IDENTITY = Matrix.Identity();","const IDENTITY = Matrix.Identity();\nconst DOWN = new Vector3(0, -1, 0);"),
("""    const q = new Quaternion();
    for (const b of this.bones) {""","""    const q = new Quaternion();
    this.spread();
    for (const b of this.bones) {"""),
("""delta.multiplyToRef(localRotation(b.joints[i]!, joint), delta);
""","""delta.multiplyToRef(localRotation(b.joints[i]!, joint), delta);
      if (b.arm !== undefined && this.out[b.arm] !== 0) delta.multiplyToRef(Matrix.RotationZToRef(this.out[b.arm], joint), delta);
"""),
("""delta.multiplyToRef(localRotation(h.joints[i]!, joint), delta);
""","""delta.multiplyToRef(localRotation(h.joints[i]!, joint), delta);
      if (this.out[1] !== 0) delta.multiplyToRef(Matrix.RotationZToRef(this.out[1], joint), delta);
"""),
]
CM=[("  readonly donors: Donors;\n}\n\nconst NO_DONORS","  readonly donors: Donors;\n  readonly armsOut?: number;\n}\n\nconst NO_DONORS"),
("wearing, donors: ready });","wearing, donors: ready, armsOut: spec.armsOut });"),
("poolKey, who, name, wearing, donors });","poolKey, who, name, wearing, donors, armsOut: spec.armsOut });"),
("HumanoidRetarget.create(rig, model.root, model.prefix);","HumanoidRetarget.create(rig, model.root, model.prefix, at.armsOut);")]
ML=[("  readonly outline?: boolean;\n","  readonly outline?: boolean;\n  /** Degrees a hanging arm leans out from the body at least, for fuller hips than the rig's (the hands stay clear of them). */\n  readonly armsOut?: number;\n")]
if __name__=='__main__':
    for d in('repo/packages/engine/src','engine-d/src'):
        zm(d+'/npr/toon-shader.ts',SH);zm(d+'/renderer/model-rig.ts',RIG);zm(d+'/renderer/character-models.ts',CM);zm(d+'/renderer/model-library.ts',ML)
    zm('engine-d/src/npr/toon-material-factory.ts',[('  hair: ["#6d7390", "#4c5270"],','  hair: ["#6d7390", "#4c5270"],\n  canvas: ["#a4968c", "#6e6460"],')])
    zm('engine-d/src/renderer/model-library.ts',[('readonly tone: "skin" | "cloth" | "hair" | "eye";','readonly tone: "skin" | "cloth" | "hair" | "eye" | "canvas";'),('? "eye" : "cloth",','? "eye" : /bottoms/i.test(m?.name ?? "") ? "canvas" : "cloth",')])
