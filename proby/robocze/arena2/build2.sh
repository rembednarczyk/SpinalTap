set -e
cd /home/user/SpinalTap/.claude/worktrees/arena2
S=/tmp/claude-0/s/999399459739/scratchpad/arena2
cp packages/app/src/boot.ts $S/boot.new.ts
trap 'cp $S/boot.new.ts packages/app/src/boot.ts' EXIT
git show HEAD:packages/app/src/boot.ts > packages/app/src/boot.ts
pnpm --filter @seki/app exec vite build --logLevel error --outDir $S/dist-przed --emptyOutDir
cp $S/boot.new.ts packages/app/src/boot.ts
pnpm --filter @seki/app exec vite build --logLevel error --outDir $S/dist-po --emptyOutDir
