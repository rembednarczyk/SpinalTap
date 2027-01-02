cd /home/user/SpinalTap/.claude/worktrees/cien-resztki; P=/tmp/claude-0/s/999399459739/scratchpad/pm/cien-resztki
NODE_ENV=production timeout 600 /home/user/bin/seki-heavy timeout 500 pnpm --filter @seki/app exec vite build --logLevel error --outDir $P/dist-prz --emptyOutDir 2>&1 | tail -5; git rev-parse HEAD > $P/dist-prz.sha
