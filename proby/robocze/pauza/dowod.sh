cd /home/user/SpinalTap/.claude/worktrees/pauza
export VITEST_MAX_WORKERS=2
d() { n=$1; shift; echo "== $n"; timeout 800 pnpm dowod "$@" --base origin/main --out /tmp/claude-0/s/999399459739/scratchpad/pauza-dowod-$n 2>&1 | tail -14; }
d petla packages/sim/test/loop-and-render.test.ts --files packages/sim/src/loop/fixed-step-loop.ts
d obraz packages/engine/test/renderer-stands.test.ts --files packages/engine/src/renderer/babylon-renderer.ts packages/engine/src/renderer/screen-fx.ts
d dzwiek packages/engine/test/world-sounds-stand.test.ts --files packages/engine/src/audio/ambience.ts packages/engine/src/audio/w3-scape.ts packages/engine/src/audio/room-scape.ts
d dron packages/engine/test/drone-in-view.test.ts --files packages/engine/src/renderer/drones/drone-views.ts
d sesja packages/app/test/pause-still-session.test.ts --files packages/sim/src/loop/fixed-step-loop.ts packages/engine/src/renderer/babylon-renderer.ts
d wybor tools/test-related/test/select.test.ts --files tools/test-related/src/select.ts
