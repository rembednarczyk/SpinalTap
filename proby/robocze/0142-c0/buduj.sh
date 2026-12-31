set -e
cd /home/user/SpinalTap/.claude/worktrees/cien/packages/app
F=/home/user/SpinalTap/.claude/worktrees/cien/packages/engine/src/npr/toon-shader.ts
/home/user/bin/seki-heavy timeout 800 pnpm exec vite build --outDir /tmp/claude-0/s/999399459739/scratchpad/0142-c0/dist-po --emptyOutDir
trap 'git -C /home/user/SpinalTap/.claude/worktrees/cien checkout -q HEAD -- packages/engine/src/npr/toon-shader.ts' EXIT
git -C /home/user/SpinalTap/.claude/worktrees/cien show origin/main:packages/engine/src/npr/toon-shader.ts > $F
/home/user/bin/seki-heavy timeout 800 pnpm exec vite build --outDir /tmp/claude-0/s/999399459739/scratchpad/0142-c0/dist-przed --emptyOutDir
echo GOTOWE
