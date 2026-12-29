cd /tmp/claude-0/s/999399459739/scratchpad/v-alchemia-wt; T=$(ls packages/engine/test/alchemia*.test.ts | grep -v v-alch)
sed -i 's/\.\.\.own(venueSigns)/...own()/' packages/engine/src/renderer/alchemia/alchemia-geometry.ts; echo "## bez venueSigns"; pnpm exec vitest run $T 2>&1 | grep -E "FAIL|Tests |AssertionError" | sort -u | head; git checkout -q -- packages/engine/src/renderer/alchemia/alchemia-geometry.ts
sed -i 's/p2Outside, roofPaving)/p2Outside)/' packages/engine/src/renderer/alchemia/alchemia-geometry.ts; echo "## bez roofPaving"; pnpm exec vitest run $T 2>&1 | grep -E "FAIL|Tests |AssertionError" | sort -u | head; git checkout -q -- packages/engine/src/renderer/alchemia/alchemia-geometry.ts
python3 - <<'P'
p='packages/engine/test/alchemia-build.test.ts'; s=open(p).read()
a='''    // The metro and a teleport: all of it, the inside too, though it is not drawn there yet.\n'''
assert a in s
s=s.replace(a,a+"    count();\n").replace('''the inside over the next frames.\n    count();\n''','''the inside over the next frames.\n'''); open(p,'w').write(s)
P
echo "## test z count() przed skokiem"; pnpm exec vitest run packages/engine/test/alchemia-build.test.ts 2>&1 | grep -E "FAIL|Tests |AssertionError" | sort -u
sed -i 's/EYE_JUMP = 30;/EYE_JUMP = 90;/' packages/engine/src/renderer/alchemia/alchemia-view.ts; echo "## i EYE_JUMP 90"; pnpm exec vitest run packages/engine/test/alchemia-build.test.ts 2>&1 | grep -E "FAIL|Tests |AssertionError" | sort -u; git checkout -q -- packages/engine/src/renderer/alchemia/alchemia-view.ts packages/engine/test/alchemia-build.test.ts; echo GOTOWE
