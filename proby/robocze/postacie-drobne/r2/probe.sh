cd /home/user/SpinalTap/.claude/worktrees/postacie-drobne
PD_OUT=$1 PD_WHO="$2" timeout 280 pnpm exec vitest run packages/engine/test/zz-pd-probe.test.ts < /dev/null 2>&1 | grep -v '^$' | cut -c1-600 | tail -60
