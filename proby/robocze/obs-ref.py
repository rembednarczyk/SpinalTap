import re,subprocess
R="packages/engine/src/renderer/"
def ed(f,pairs):
    t=open(f).read()
    for a,b in pairs:
        assert t.count(a)==1,(f,a,t.count(a)); t=t.replace(a,b)
    open(f,"w").write(t)
ed(R+"character-rig.ts",[("""  /** How much of them shows (0..1), eased as the figure comes nearer; all of it when absent. */
  fullShare?: number;
  /** Its head and its free arms keep out of the ground and off its thighs in those clips: other bodies than the heroine's, whose were looked over as they are. */
  fullClears?: boolean;
""","")])
ed(R+"model-rig.ts",[
('import { EXTRA, fullShown } from "./clips/full-pose";','import { fullShown } from "./clips/full-pose";'),
('import { normaliseBoneName } from "./bone-names";\n','import { type Straight, straightFore, straightHand, straightNow } from "./bent-elbow";\nimport { normaliseBoneName } from "./bone-names";\n'),
("""  /** The turn that hangs an arm bound with a bent elbow straight, and its side. */
  readonly straight?: Quaternion;
  readonly side?: 0 | 1;
""","""  /** What hangs an arm bound with a bent elbow straight. */
  readonly straight: Straight | null;
"""),
("""/** An elbow bent further than this as bound is straightened for the clips that have every bone (radians): Mori's file has 26 degrees, the others' about 3 (G-2254). */
const BENT = (10 * Math.PI) / 180;
/** The way from the wrist to the middle knuckle goes so far out from the forearm's in the files (radians). */
const HAND_OUT = (10 * Math.PI) / 180;
const MIDDLE_KNUCKLE = { L: "lmiddle1", R: "rmiddle1" } as const;
const COLLARS = EXTRA.indexOf("clavicleL");
const NONE = Quaternion.Identity();

""",""),
("""  /** Per arm, whether its elbow is bent as bound (`straighten`). */
  private readonly bent: [boolean, boolean] = [false, false];
""",""),
("""    const restOf = new Map<Driven, Matrix>();
""","""    const restOf = new Map<Driven, Matrix>();
    const straight = new Map<"L" | "R", Straight | null>();
"""),
("""      self.bones.push({ node, joints: joints[key], rest, ...(key.startsWith("lowerArm") ? self.straighten(key.endsWith("L") ? 0 : 1, hands[key.endsWith("L") ? "L" : "R"], rest, down) : {}) });
""","""      const side = key.endsWith("L") ? "L" : "R";
      if (key.startsWith("lowerArm")) straight.set(side, straightFore(side === "L" ? 0 : 1, hands[side], rest, down));
      self.bones.push({ node, joints: joints[key], rest, straight: key.startsWith("lowerArm") ? straight.get(side)! : null });
"""),
("rest, ...self.straightHand(side, hand, rest, prefix) });","rest, straight: straightHand(straight.get(side)!, hand, rest, self.toBody.transpose(), prefix) });"),
("""      const bare = b.straight && full ? full.straight * full.w[COLLARS + b.side!]! : 0;
      if (bare > 0) b.rest.multiplyToRef(Matrix.FromQuaternionToRef(Quaternion.SlerpToRef(NONE, b.straight!, bare, q), local), back)""","""      if (straightNow(b.straight, full, q)) b.rest.multiplyToRef(Matrix.FromQuaternionToRef(q, local), back)"""),
])
f=R+"model-rig.ts"; t=open(f).read()
i=t.index("  /** What takes the bend a file's elbow"); j=t.index("  /**\n   * Applies the rig's current joint rotations.")
open(f,"w").write(t[:i]+t[j:])
ed(R+"full-reach.ts",[
("""/** Those who may, and how far each has it: 1 wholly, 0 not at all, and down to `OFF` while its feet let go of the last of it. */
const levels = new WeakMap<CharacterRig, number>();
""",""),
("""  if (!heroine) rig.fullClears = true;
  levels.set(rig, 1);
""","""  if (!heroine) keepClear(rig);
  setFullLevel(rig, 1);
"""),
("""  levels.delete(rig);
  delete rig.full;
  delete rig.fullShare;
  delete rig.fullClears;
""","""  forgetFull(rig);
  delete rig.full;
"""),
("(levels.get(rig) ?? 0) > 0","(fullLevel(rig) ?? 0) > 0"),
("=> levels.has(rig) && off","=> fullLevel(rig) !== undefined && off"),
("const was = levels.get(rig);","const was = fullLevel(rig);"),
("""    levels.set(rig, now);
    rig.fullShare = Math.max(0, now);
""","""    setFullLevel(rig, now);
"""),
("const OFF = -1;","/** Its feet let go of the last of it as its level goes from none down to this. */\nconst OFF = -1;"),
('import { dropShown } from "./clips/full-pose";\n','import { dropShown } from "./clips/full-pose";\nimport { forgetFull, fullLevel, keepClear, setFullLevel } from "./clips/full-share";\n'),
])
for f,imp in [("arm-clear.ts","./clips/"),("clips/leg-pose.ts","./"),("clips/full-lean.ts","./"),("clips/full-hands.ts","./"),("clips/cut-blow.ts","./"),("clips/death-clips.ts","./"),("clips/full-feet.ts","./"),("clips/full-pose.ts","./"),("clips/upper-clips.ts","./"),("upper-fit.ts","./clips/")]:
    p=R+f; t=open(p).read()
    t=t.replace("rig.fullClears === true","fullClears(rig)").replace("rig.fullClears","fullClears(rig)")
    t=t.replace("(rig.fullShare ?? 1)","fullShare(rig)").replace("rig.fullShare ?? 1","fullShare(rig)").replace("rig.fullShare","fullShare(rig)")
    names=[n for n in("fullClears","fullShare") if n+"(rig)" in t]
    assert names,f
    # after the import of full-pose or the last import
    L=t.split("\n"); k=max(i for i,l in enumerate(L) if l.startswith("import ") or re.match(r'^} from ',l))
    q=[i for i,l in enumerate(L) if 'full-pose"' in l]
    k=q[0] if q else k
    L.insert(k+1,'import { %s } from "%sfull-share";'%(", ".join(names),imp))
    open(p,"w").write("\n".join(L))
