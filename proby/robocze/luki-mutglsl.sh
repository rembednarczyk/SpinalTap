# $1 plik $2 sed $3 nazwa
cd /home/user/SpinalTap/.claude/worktrees/luki; S=/tmp/claude-0/s/999399459739/scratchpad
sed -i "$2" $1; git diff --stat -- $1 | tail -1
/home/user/bin/seki-heavy timeout 600 pnpm build > $S/luki-build-$3.log 2>&1; tail -1 $S/luki-build-$3.log
E2E_PORT=4391 pnpm e2e --out $S/luki-e2e-$3 e2e/npr-perf.spec.ts -g superstructures --retries=0 --output=/dev/shm/luki-e2e-$3 > $S/luki-e2e-$3.out 2>&1
git checkout -q -- $1; echo koniec $3 >> $S/luki-mutglsl.txt
