set -e
cd /home/user/SpinalTap/.claude/worktrees/figury
S=/tmp/claude-0/s/999399459739/scratchpad/figury
R=packages/engine/src/renderer
F="babylon-renderer.ts vehicle-fleet.ts vehicle-views.ts"
mkdir -p $S/moje; for f in $F; do cp $R/$f $S/moje/$f; done
log() { python3 - <<'P'
p='/home/user/SpinalTap/.claude/worktrees/figury/packages/engine/src/renderer/vehicle-views.ts'
s=open(p).read()
s=s.replace('    this.driving.update(kit, eye, dt, (id) => {','    const t0 = performance.now();\n    this.driving.update(kit, eye, dt, (id) => {',1)
s=s.replace('    this.parked.update(kit, eye, dt);\n','    this.parked.update(kit, eye, dt);\n    if (performance.now() - t0 > 15) console.log(`[flota] ${Math.round(performance.now())}: ${Math.round(performance.now() - t0)} ms, ${this.size} aut, rekwizyty ${kit.loadedProps !== null}`);\n',1)
open(p,'w').write(s)
P
}
log; pnpm build > $S/build-po.log 2>&1; rm -rf $S/dist-po; cp -r packages/app/dist $S/dist-po
for f in $F; do git show HEAD:$R/$f > $R/$f; done
log; pnpm build > $S/build-przed.log 2>&1; rm -rf $S/dist-przed; cp -r packages/app/dist $S/dist-przed
for f in $F; do cp $S/moje/$f $R/$f; done
rm -rf /home/user/SpinalTap/.claude/worktrees/figury/packages/app/dist
echo ok
