R=/tmp/claude-0/s/999399459739/scratchpad/reka2; cd /home/user/SpinalTap/.claude/worktrees/reka2
for o in ${O:-0 1}; do PROBE_OFF=${o#0} PROBE_WAYS=$W PROBE_DEEP=1 PROBE_CAST=${C:-kurosawa,archivist} PROBE_OUT=$R/out2-${N:-}$o.json VITEST_MAX_WORKERS=1 timeout 300 pnpm exec vitest run packages/engine/test/reka2-out2.test.ts 2>&1 | grep -E "Tests|Error" ; done; echo K
