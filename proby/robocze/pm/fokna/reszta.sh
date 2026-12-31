cd /home/user/SpinalTap/.claude/worktrees/fokna
/home/user/bin/seki-heavy timeout 900 pnpm --filter @seki/app build > /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/build.log 2>&1; echo build $?
rm -rf /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/dist-po; cp -r packages/app/dist /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/dist-po && git rev-parse HEAD > /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/dist-po/SHA.txt; rm -rf packages/app/dist
for i in $(seq 90); do pgrep -f "out /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/zdj1" >/dev/null || break; sleep 20; done
node /home/user/SpinalTap/.claude/worktrees/narzedzie/tools/zdjecia/src/cli.ts /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/lista-ci.json --ci --ref HEAD --przed origin/main --out /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/zdj2 > /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/zdj2.log 2>&1; echo zdjecia $?
python3 -I /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/ark.py /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/zdj2; python3 -I /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/miara.py /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/zdj2/przed /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/zdj2/po
echo KONIEC
