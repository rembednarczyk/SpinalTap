S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-pamiec
T=packages/engine/test/map-ground-golden.test.ts; D=packages/engine/src/renderer/dressing.ts; K=packages/engine/src/renderer/mapcity/skyline.ts
echo "### zmiana"; DUMP=$S/v-pamiec-po.json pnpm exec vitest run packages/engine/test/v-dump.test.ts $T 2>&1 | grep -E "hash|Tests|FAIL|Error" 
echo "### main (całe src engine)"; git checkout -q a4bc5d801 -- packages/engine/src
DUMP=$S/v-pamiec-przed.json pnpm exec vitest run packages/engine/test/v-dump.test.ts $T 2>&1 | grep -E "hash|Tests|FAIL|Error"
echo "### main + fround w teście"; sed -i 's/hash.add(m.getVerticesData(kind) ?? \[\]);/hash.add(Array.from(m.getVerticesData(kind) ?? [], Math.fround));/;s/8af61db2/31374391/' $T; git diff --stat -- $T
pnpm exec vitest run $T 2>&1 | grep -E "hash|Tests|FAIL|Error"
git checkout -q 5fe6755b5 -- packages/engine; git status --short
