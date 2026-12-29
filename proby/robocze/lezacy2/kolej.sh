cd /home/user/SpinalTap/.claude/worktrees/lezacy2
A=$(for f in $(git grep -ln "boots-cast" -- packages/engine/test/*.test.ts); do grep -l disposeModelScenes $f; done | tr '\n' ' ')
VITEST_MAX_WORKERS=1 /home/user/bin/seki-heavy timeout 400 node_modules/.bin/vitest run $A --maxWorkers=1 --no-file-parallelism 2>&1 | grep -E "✓ \||❯ \||FAIL|root node|Tests |Test Files" | cut -c1-170 | head -30
