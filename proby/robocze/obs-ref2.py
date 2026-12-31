R="packages/engine/src/renderer/"
def ed(f,pairs):
    t=open(f).read()
    for a,b in pairs:
        assert t.count(a)>=1,(f,a,t.count(a)); t=t.replace(a,b)
    open(f,"w").write(t)
f=R+"character-views.ts"; t=open(f).read()
i=t.index("  /** How far off each figure but the followed one is"); j=t.index("  /** Hides the player's body in first person. */")
open(f,"w").write(t[:i]+t[j:])
ed(f,[('import { type AbstractMesh, type BaseTexture, type Scene, Vector3 } from "../babylon";','import type { AbstractMesh, BaseTexture, Scene, Vector3 } from "../babylon";'),
('import { type CameraRig, lookScaleFor } from "../camera/camera-rig";','import type { CameraRig } from "../camera/camera-rig";'),
('import { type Near, reachFull } from "./full-reach";\n',''),
("hangBag, keepOffBody } from \"./characters\"","hangBag, keepOffBody, reachOthers } from \"./characters\""),
("    reachFull(this.nearby(followed, eye), clock);","    reachOthers(this.views, followed, eye, this.deps.scene.activeCamera, clock);")])
ed(R+"characters.ts",[('export { plantFull } from "./clips/full-lean";\n','export { plantFull } from "./clips/full-lean";\nexport { reachOthers } from "./full-reach";\n')])
f=R+"full-reach.ts"; t=open(f).read().rstrip("\n")
t+="""

/** The same for a scene's figures but the followed one, as the view of `camera` from the hip has them. */
export const reachOthers = (views: ReadonlyMap<EntityId, { readonly rig: CharacterRig; readonly transform: { readonly speed: number } }>, followed: EntityId | null, eye: Vector3, camera: Camera | null, dt: number): void => {
  const scale = camera ? lookScaleFor(camera.fov) : 1;
  const all: Near[] = [];
  for (const [id, { rig, transform }] of views) if (id !== followed) all.push({ rig, off: Vector3.Distance(rig.root.position, eye) * scale, speed: transform.speed });
  reachFull(all, dt);
};
"""
t='import type { EntityId } from "@seki/core";\nimport { type Camera, Vector3 } from "../babylon";\nimport { lookScaleFor } from "../camera/camera-rig";\n'+t
open(f,"w").write(t)
f="packages/engine/test/full-reach.test.ts"; t=open(f).read()
t=t.replace("rig.fullShare!","fullShare(rig)").replace("hers.fullClears","fullClears(hers)").replace("grown().fullClears","fullClears(grown())").replace("last.rig.fullShare","fullShare(last.rig)").replace("out.rig.fullShare","fullShare(out.rig)").replace("rig.fullShare","fullShare(rig)").replace("rig.fullClears","fullClears(rig)")
t=t.replace("[true, undefined]);\n","[true, 1]);\n").replace("[undefined, undefined, undefined]","[undefined, 1, false]").replace("[true, undefined, true]","[true, false, true]")
t=t.replace('import { MOST,','import { fullClears, fullShare } from "../src/renderer/clips/full-share";\nimport { MOST,')
open(f,"w").write(t)
for f in ["docs/mutacje/pelny-ruch-obsady.json"]:
    t=open(f).read()
    t=t.replace("rig.fullClears === true","fullClears(rig)").replace("rig.fullClears","fullClears(rig)")
    open(f,"w").write(t)
f="docs/adr/0145-pelny-ruch-kosci-z-klipow.md"; t=open(f).read(); t=t.replace("(`CharacterRig.fullClears`)","(`fullClears` w `clips/full-share.ts`)"); open(f,"w").write(t)
