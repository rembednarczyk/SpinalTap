S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-0145-5a-film
export VITEST_MAX_WORKERS=2
V_OUT=$S/v-0145-start-nowe.json V_OUT2=$S/v-0145-skan.json /home/user/bin/seki-heavy timeout 900 pnpm exec vitest run packages/engine/test/v-0145-start.test.ts packages/engine/test/v-0145-skan.test.ts
python3 -I $S/v-0145-film.py
K=$S/v-0145-klatki
F="node tools/animations/src/porownaj/film/film.ts /root/mixamo $K --kucanie"
/home/user/bin/seki-heavy timeout 900 $F --kolumna nowe
for f in $(git diff --name-only 1cb23fbc9 ed3ea2cfa -- packages/engine/src); do git cat-file -e 1cb23fbc9:$f 2>/dev/null && git show 1cb23fbc9:$f > $f; done
/home/user/bin/seki-heavy timeout 900 $F --kolumna dzis
git checkout -q -- packages/engine/src
timeout 600 $F --out $S/pm/kucanie/film-koniec.mp4
echo KONIEC
