set -e
cd /home/user/SpinalTap/.claude/worktrees/figury
S=/tmp/claude-0/s/999399459739/scratchpad/figury-r2; D=packages/engine/src/renderer
cp $D/pose-room.ts $S/pose-room.keep; cp $D/figure-room.ts $S/figure-room.keep
trap 'cp $S/pose-room.keep $D/pose-room.ts; cp $S/figure-room.keep $D/figure-room.ts; rm -rf packages/app/dist' EXIT
cat >> $D/pose-room.ts <<'T'
const G = globalThis as unknown as Record<string, unknown>;
const ALL = new Set<Hung>();
G.__hung = (h: Hung) => ALL.add(h);
G.__zapas = (of: RoomOf, which: "easy" | "wide", x: number, y: number, z: number, behind = z): void => {
  const to = room(x, y, z, behind), was = ROOM[of][which];
  for (const h of ALL) if (h.easy === (which === "easy")) for (const [m, k] of h.meshes) if (k === of && !m.isDisposed()) widen(m, [to[0].subtract(was[0]), to[1].subtract(was[1])]);
  was[0].copyFrom(to[0]); was[1].copyFrom(to[1]);
};
G.__tyl = (z: number): void => { for (const h of ALL) if (h.easy) for (const [m, k] of h.meshes) if (k === "body" && !m.isDisposed()) { const { minimum, maximum } = m.getBoundingInfo(); m.buildBoundingInfo(minimum.clone(), maximum.subtract(new Vector3(0, 0, z)), m.worldMatrixFromCache); } };
G.__czynne = (): string[] => { const m = [...ALL].flatMap((h) => [...h.meshes.keys()]).find((x) => !x.isDisposed() && /^e/.test(x.name))!; const a = m.getScene().getActiveMeshes(); return a.data.slice(0, a.length).map((x) => x.name); };
T
sed -i 's|  hung.set(mesh.skeleton!, on);|  hung.set(mesh.skeleton!, on); (globalThis as unknown as { __hung?: (h: Hung) => void }).__hung?.(on);|' $D/pose-room.ts
cat >> $D/figure-room.ts <<'T'
const SEEN = new Map<string, unknown>();
(globalThis as unknown as Record<string, unknown>).__figury = () => [...SEEN];
T
sed -i 's|^  for (const own of s.own)|  SEEN.set(rig.root.name, { left: s.left, dead: !t, speed: t?.speed, doing: rig.doing, drawn: rig.drawn, hurt: rig.hurt, guard: rig.guard, crouch: t?.crouch, car: !!t?.car, busy: rig.handsBusy, land: rig.landing, grip: !!rig.grip, at: rig.root.position.asArray().map((v) => +v.toFixed(1)) });\n&|' $D/figure-room.ts
pnpm build > $S/build-ramy.log 2>&1; rm -rf $S/dist-ramy; cp -r packages/app/dist $S/dist-ramy
echo ok
