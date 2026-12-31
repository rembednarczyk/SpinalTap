# po 5fa36429d: build do dist-po, kadry po (r4c), brakujące przed (r4p), trójkąty telefonu, typy i testy
F=/tmp/claude-0/s/999399459739/scratchpad/pm/fokna; W=/home/user/SpinalTap/.claude/worktrees/fokna; H=/home/user/bin/seki-heavy
export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2
while kill -0 4721 2>/dev/null; do sleep 3; done
rm -f $F/build.stan; bash $F/zbuduj4.sh
cd $W; $H bash -c 'timeout 300 pnpm exec tsc --noEmit -p packages/engine; echo TSC $?; timeout 500 pnpm exec vitest run packages/engine/test/{clinic-pieces,clinic-portal-look,shop-fronts,facade2077,city-rooms,facade-glass-pin,koi-pond,neon-sources,superstructure-panes,tree-plan,tree-size,detail-tiles,street-props}.test.ts; echo VITEST $?' > $F/t9.log 2>&1
cd $F
S(){ $H timeout 900 node ../zdj.mjs "$@"; }
E="weather=rain&look=full,elewacje&quality="
S $F/dist-po $F/r4c/low "${E}low" 22 setka,siec,ramen,zdobienia,prog,koi r4-kadry.json
S $F/dist-po $F/r4c/high "${E}high" 22 prog,zdobienia,koi r4-kadry.json
S $F/dist-po $F/r4c/dzien "weather=clear&quality=high&look=full,elewacje" 13 siec,zdobienia r4-kadry.json
$H timeout 600 node trojkaty.mjs $F/dist-po "&look=full,elewacje"
echo KONIEC
