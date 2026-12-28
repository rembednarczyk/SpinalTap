export VITEST_MAX_WORKERS=2
cd /tmp/claude-0/s/999399459739/scratchpad/v-koiw-wt
A=$(grep -rlE 'venueBoards|venue-plan' packages/engine/test --include=*.test.ts | tr '\n' ' ')
B=$(grep -rlE 'facadeRoom|toon-rooms|ROOMS_GLSL' packages/engine/test --include=*.test.ts | tr '\n' ' ')
C=$(grep -rlE 'koi-sign|NEON KOI|emissiveTexture|buildNeon|prop-views' packages/engine/test --include=*.test.ts | tr '\n' ' ')
run() { python3 - "$1" <<'P'
import json,sys
m=json.load(open('docs/mutacje/v-koiw.json'))['mutacje'][int(sys.argv[1])-1]
s=open(m['plik']).read();assert s.count(m['tekst'])==1
open(m['plik'],'w').write(s.replace(m['tekst'],m['zamiana']));print('##',sys.argv[1],m['nazwa'])
P
n=$1; shift; timeout 180 pnpm exec vitest run "$@" 2>&1 | grep -E "^ +(Tests|Test Files)|FAIL" | cut -c1-200 | sort -u | head -6; git checkout -q -- packages; }
run 18 $A; run 19 $A; run 1 $B; run 8 $B; run 13 $C; run 15 $C
