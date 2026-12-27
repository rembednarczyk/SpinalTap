cd /home/user/SpinalTap/.claude/worktrees/klatki
sed -i 's/MOST_IN_FLIGHT = 3;/MOST_IN_FLIGHT = 2;/' packages/engine/src/renderer/gpu-pacer.ts
(cd packages/app && pnpm exec vite build --outDir /tmp/claude-0/s/999399459739/scratchpad/c1-dist/dwie --emptyOutDir)
sed -i 's/MOST_IN_FLIGHT = 2;/MOST_IN_FLIGHT = 3;/' packages/engine/src/renderer/gpu-pacer.ts
