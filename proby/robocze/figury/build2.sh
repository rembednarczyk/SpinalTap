set -e
cd /home/user/SpinalTap/.claude/worktrees/figury
S=/tmp/claude-0/s/999399459739/scratchpad/figury; F=packages/engine/src/renderer/model-bounds.ts
cp $F $S/moje2/model-bounds.ts
trap 'cp $S/moje2/model-bounds.ts $F; rm -rf packages/app/dist' EXIT
python3 - <<'P'
p='/home/user/SpinalTap/.claude/worktrees/figury/packages/engine/src/renderer/model-bounds.ts'
s=open(p).read()
s=s.replace('/** Widens the box','''const REG = new Map<AbstractMesh, keyof typeof ROOM>();
let ON = 1;
(globalThis as unknown as Record<string, unknown>).__ramy = (on: number): number => {
  for (const [m, of] of REG) {
    if (m.isDisposed()) { REG.delete(m); continue; }
    const { minimum, maximum } = m.getBoundingInfo();
    const d = ROOM[of].scale(on - ON);
    m.buildBoundingInfo(minimum.subtract(d), maximum.add(d), m.worldMatrixFromCache);
  }
  ON = on;
  return REG.size;
};
/** Widens the box''',1)
s=s.replace('  const { minimum, maximum } = mesh.getBoundingInfo();\n','  REG.set(mesh, of);\n  const { minimum, maximum } = mesh.getBoundingInfo();\n',1)
s=s.replace('    const { minimum, maximum } = from.getBoundingInfo();\n','    const k = REG.get(from); if (k) REG.set(this, k);\n    const { minimum, maximum } = from.getBoundingInfo();\n',1)
open(p,'w').write(s)
P
pnpm build > $S/build-ramy.log 2>&1; rm -rf $S/dist-ramy; cp -r packages/app/dist $S/dist-ramy
echo ok
