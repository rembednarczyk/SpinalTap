S="/tmp/claude-0/s/999399459739/scratchpad"
for n in ("s","s2"):
    f=f"{S}/v-kop5-{n}.test.ts"; s=open(f).read()
    s=s.replace('''    if (k === "playEffect")''','''    if (k === "setAppearance") return (i: number, look: any) => { if (i === me || me < 0) { worn = look; if (ready) stage.views.setAppearance(id as never, look); } };
    if (k === "playEffect")''',1) if "worn = look" not in s else s
    s=s.replace("let me = -1; let told","let worn: any = null, ready = false; let me = -1; let told",1) if "let worn" not in s else s
    s=s.replace("  setWeaponDrawn(rig, false, true);\n","  ready = true; if (worn) stage.views.setAppearance(id as never, worn); setWeaponDrawn(rig, false, true);\n",1) if "ready = true" not in s else s
    s=s.replace("sw ${rig.swing ?","mel ${rig.melee} fi ${rig.fists} aim ${rig.aiming} sw ${rig.swing ?",1) if "mel ${" not in s else s
    s=s.replace("landed + 0.3)","landed + 0.7)")
    open(f,"w").write(s)
    for w in ("HEAD","54de6d","origin"): open(f"{S}/v-kop5-{w}/packages/engine/test/v-kop5-sa.test.ts" if n=="s" else f"{S}/v-kop5-{w}/packages/engine/test/v-kop5-{n}.test.ts","w").write(s)
