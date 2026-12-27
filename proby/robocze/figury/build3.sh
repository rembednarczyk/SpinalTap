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
(globalThis as unknown as Record<string, unknown>).__zapas = (of: keyof typeof ROOM, x: number, y: number, z: number): void => {
  const was = ON;
  (globalThis as unknown as { __ramy: (n: number) => number }).__ramy(0);
  ROOM[of].set(x, y, z);
  (globalThis as unknown as { __ramy: (n: number) => number }).__ramy(was);
};
(globalThis as unknown as Record<string, unknown>).__spis = (): string[] => {
  const alive = [...REG.keys()].filter((m) => !m.isDisposed());
  const scene = alive[alive.length - 1]!.getScene();
  console.log(`[spis] ${REG.size} ${alive.length} ${scene.cameras.map((c) => c.name).join()} ${new Set(alive.map((m) => m.getScene())).size}`);
  const out: string[] = [];
  for (const cam of scene.cameras.filter((c) => c.name === "main-camera" || c.name === "moon-camera")) {
    const vp = cam.getViewMatrix().multiply(cam.getProjectionMatrix()).m;
    const at = (k: number, s: number) => [0, 1, 2, 3].map((i) => vp[i * 4 + 3]! + s * vp[i * 4 + k]!);
    const planes = [at(0, 1), at(0, -1), at(1, 1), at(1, -1), at(2, -1)].map(([x, y, z, d]) => { const l = Math.hypot(x!, y!, z!); return { normal: { x: x! / l, y: y! / l, z: z! / l }, d: d! / l }; });
    for (const m of REG.keys()) {
      if (m.isDisposed() || !m.isEnabled() || !m.isVisible) continue;
      const box = m.getBoundingInfo().boundingBox, sph = m.getBoundingInfo().boundingSphere;
      const dot = (p: (typeof planes)[number], v: { x: number; y: number; z: number }) => p.normal.x * v.x + p.normal.y * v.y + p.normal.z * v.z + p.d;
      if (planes.some((p) => dot(p, sph.centerWorld) <= -sph.radiusWorld) || planes.some((p) => box.vectorsWorld.every((v) => dot(p, v) < 0))) continue;
      const c = sph.centerWorld;
      out.push(`${cam.name === "main-camera" ? "" : "cień:"}${m.name}@${Math.hypot(c.x - cam.globalPosition.x, c.z - cam.globalPosition.z).toFixed(1)}m`);
    }
  }
  return out;
};
/** Widens the box''',1)
s=s.replace('  const { minimum, maximum } = mesh.getBoundingInfo();\n','  REG.set(mesh, of);\n  const { minimum, maximum } = mesh.getBoundingInfo();\n',1)
s=s.replace('    const { minimum, maximum } = from.getBoundingInfo();\n','    const k = REG.get(from); if (k) REG.set(this, k);\n    const { minimum, maximum } = from.getBoundingInfo();\n',1)
open(p,'w').write(s)
P
pnpm build > $S/build-ramy.log 2>&1; rm -rf $S/dist-ramy; cp -r packages/app/dist $S/dist-ramy
echo ok
