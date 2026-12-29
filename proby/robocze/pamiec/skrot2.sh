cd /home/user/SpinalTap/.claude/worktrees/pamiec
T=packages/engine/test/map-ground-golden.test.ts
sed -i 's/hash.add(m.getVerticesData(kind) ?? \[\]);/hash.add(Array.from(m.getVerticesData(kind) ?? [], Math.fround));/' $T
git show origin/main:packages/engine/src/renderer/dressing.ts > packages/engine/src/renderer/dressing.ts
git show origin/main:packages/engine/src/renderer/mapcity/skyline.ts > packages/engine/src/renderer/mapcity/skyline.ts
timeout 100 pnpm exec vitest run $T
git checkout -- $T packages/engine/src/renderer/dressing.ts packages/engine/src/renderer/mapcity/skyline.ts; git status --short
