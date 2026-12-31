S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-gp-wt; export VITEST_MAX_WORKERS=2
run(){ timeout 200 pnpm exec vitest run "$@" 2>&1 | grep -E "FAIL|Tests |Test Files|Error:" | sort -u | cut -c1-200 | head -12; }
E1="packages/engine/test/graffiti-uv.test.ts packages/engine/test/wall-graffiti.test.ts"
T1="tools/osm-import/test/props-decals-rules.test.ts tools/osm-import/test/graffiti-map.test.ts tools/osm-import/test/church-land.test.ts tools/osm-import/test/graffiti-view.test.ts tools/osm-import/test/graffiti-plan.test.ts tools/osm-import/test/graffiti-hand.test.ts tools/osm-import/test/decal-walls.test.ts"
echo "== BAZA"; run $E1 $T1 packages/engine/test/decal-models.test.ts packages/core/test/decals.test.ts tools/map-przelicz tools/test-related tools/code-health tools/glitch-scan/test/decal-pieces.test.ts packages/app/test/asset-licenses.test.ts
m(){ local n=$1 f=$2 a=$3 b=$4; shift 4; echo "== $n"; python3 - "$f" "$a" "$b" <<'P'
import sys
f,a,b=sys.argv[1:];s=open(f).read()
i=s.rfind(a) if a.startswith('  if (vUV.x') else s.find(a)
assert i>=0,'brak tekstu';open(f,'w').write(s[:i]+b+s[i+len(a):])
P
run "$@"; git checkout -- $f; }
W=packages/engine/src/npr/wall-graffiti.ts; P=tools/osm-import/src/props-decals.ts
m "M1 stary próg 0.5" $W 'GRAFFITI_ATLAS.left / 2' '0.5' $E1
m "M2 stary próg tylko w AIR" $W '  if (vUV.x > ${f(PAINT_FROM)}) {' '  if (vUV.x > 0.5) {' $E1
m "M3 church pominięte" $P ' || ctx.church?.has(list[0]!.osm)' '' $T1
m "M4 OUT bez 0.1" $P 'const OUT = [0.03, 0.1];' 'const OUT = [0.03];' $T1
m "M5 LOOK_STEP 2" $P 'const LOOK_STEP = 0.2;' 'const LOOK_STEP = 2;' $T1
m "M6 mur od ziemi, bez lift" $P 'p.bottom - ctx.groundY(pointOn(w, p.u))) ? "masonry"' '0) ? "masonry"' $T1
echo KONIEC; git status --short
