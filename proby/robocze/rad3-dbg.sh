S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/radiowoz2; P=packages/sim/src/systems/police-stages.ts; cp $P $S/rad3-p.cur
python3 -I - <<'X'
f='packages/sim/src/systems/police-stages.ts'; s=open(f).read()
a='  if (place < u.path.length && place - u.along <= ARRIVED.gap &&'; assert s.count(a)==1
s=s.replace(a,'''  if (Math.abs(forwardSpeed(car)) < 0.2) { const G = globalThis as any; G.N = (G.N ?? 0) + 1; if (G.N % 120 === 1) process.stderr.write("DBG " + JSON.stringify({ al: +u.along.toFixed(1), gap: +gap.toFixed(2), most, beside, line, thr: u.input.throttle, p: poseOn(u.path, u.along), pos: car.pos, by: near.map((o) => [o, gapRound(u, car, u.path, u.along, [o], BRAKE_LAG)] as const).filter((x) => x[1] < 30).map(([o, g]) => ({ g: +g.toFixed(2), dx: +(o.x - car.pos.x).toFixed(1), dz: +(o.z - car.pos.z).toFixed(1), yaw: o.yaw, v: Math.hypot(o.vx, o.vz) })) }) + "\\n"); }
'''+a)
open(f,'w').write(s)
X
cp $S/rad2-scene.ts packages/sim/test/zz-rad2-scene.ts; cp $S/rad2-run.test.ts packages/sim/test/zz-rad2-run.test.ts; tail -1 $S/rad3-w.in | sed 's/130/45/' > $S/rad3-x.in; IN=$S/rad3-x.in OUT=/dev/null pnpm exec vitest run packages/sim/test/zz-rad2-run.test.ts > $S/rad3-dbg.log 2>&1; rm packages/sim/test/zz-rad2*; cp $S/rad3-p.cur $P
