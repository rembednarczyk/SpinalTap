O=/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob; cd /home/user/SpinalTap/.claude/worktrees/plaszcz
while kill -0 $(cat $O/film.pid) 2>/dev/null; do sleep 2; done
D=/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/dist-po
/home/user/bin/seki-heavy timeout 840 pnpm --filter @seki/app exec vite build --outDir $D --emptyOutDir 2>&1 | tail -4; git rev-parse HEAD > $D/sha.txt; echo BUILD
bash $O/testy.sh
