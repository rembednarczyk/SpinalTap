cd /home/user/SpinalTap/.claude/worktrees/pauza
python3 -I - <<'E'
p='packages/sim/src/systems/traffic-spawn.ts'
s=open(p).read()
s=s.replace("  const t = reactionOf(v.vehicle);\n","  const t = reactionOf(v.vehicle);\n  if ((globalThis as any).DBG === id) (globalThis as any).LOG('DBGL', s, 'late', tooLateFor(live, v), 'free', freeFor(live, v, pose, v.vehicle.v, false), 'wreck', wreckBefore(live, v, pose, WRECK_RULES), clearOfBodies(ctx, pose, v.vehicle.half, v.vehicle.v, t), clearOfCars(ctx, v.position.y, pose, v.vehicle.half, v.vehicle.v, BRAKE, STOP_GAP, SIDE_MARGIN, t));\n",1)
s=s.replace("  if (crowded(live, plan.route, s, lane)) return;","  if ((globalThis as any).DBG === id) (globalThis as any).LOG('DBGC', s, crowded(live, plan.route, s, lane));\n  if (crowded(live, plan.route, s, lane)) return;",1)
open(p,'w').write(s)
E
sed 's/    teleportPlayer(sim, ground(her.x, her.z)/    (globalThis as any).LOG = (...a: unknown[]) => appendFileSync("\/tmp\/claude-0\/s\/999399459739\/scratchpad\/pauza\/dbg.log", a.join(" ") + "\\n"); (globalThis as any).DBG = vehicleId(mine, i); (globalThis as any).LOG("DBGS", i, due(i), ahead, apart, s, aside, off(s, aside).fwd, off(s,aside).side, wreck.vehicle.half.w);\n&/; 1i import { appendFileSync } from "node:fs";' packages/sim/test/traffic-appear-stop-way.test.ts > packages/sim/test/zz-pauza.test.ts
rm -f /tmp/claude-0/s/999399459739/scratchpad/pauza/dbg.log
VITEST_MAX_WORKERS=1 timeout 110 pnpm exec vitest run packages/sim/test/zz-pauza.test.ts 2>&1 | tail -30 | grep -E "Tests|Error"; rm packages/sim/test/zz-pauza.test.ts; git checkout -q packages/sim/src/systems/traffic-spawn.ts; cat /tmp/claude-0/s/999399459739/scratchpad/pauza/dbg.log
