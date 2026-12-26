# p.sh <out> <who> <names>
cd /home/user/SpinalTap/.claude/worktrees/rece
rm -f $O/$1.jsonl
WHO=$2 NAMES="$3" OUT=$O/$1.jsonl VITEST_MAX_WORKERS=1 timeout 1500 pnpm exec vitest run packages/engine/test/zz-r3.test.ts > $O/$1.log 2>&1
