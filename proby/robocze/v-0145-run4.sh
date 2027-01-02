S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
cd $S/v-0145-5a-film
F="node tools/animations/src/porownaj/film/film.ts /root/mixamo $S/v-0145-klatki --kucanie --ujecia 7,8"
/home/user/bin/seki-heavy timeout 900 $F --kolumna nowe
cd $S/v-0145-5a-wt
git checkout -q 5498762c2 -- packages/engine/src
for f in $(git diff --name-only --diff-filter=A 5498762c2 ed3ea2cfa -- packages/engine/src); do rm -f $f; done
V_OUT=$S/v-0145-slad-main.json /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/v-0145-slad.test.ts
git reset -q; git checkout -q ed3ea2cfa -- packages/engine/src; git reset -q
echo MAIN-OK
# przyczyna: bez kroków obrotu
sed -i 's/stepRound(rig, dt, kneelShown(rig) \* left);/stepRound(rig, dt, 0);/' packages/engine/src/renderer/clips/body-pose.ts
V_OUT=$S/v-0145-slad-bezobrotu.json /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/v-0145-slad.test.ts
git checkout -q -- packages/engine/src
echo KONIEC
