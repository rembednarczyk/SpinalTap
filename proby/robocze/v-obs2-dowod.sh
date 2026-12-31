S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-obsada2-t; export VITEST_MAX_WORKERS=2
while ! grep -q KONIEC4 $S/v-obs2-dump2.log; do sleep 5; done
git checkout -q -- . ; mkdir -p $S/v-obs2-zz; mv packages/engine/test/zz-* tools/animations/src/porownaj/zz-* $S/v-obs2-zz/; git status --short
T=""; for t in motion-others full-reach skirt-legs cast-moves skin-under sheet-worn; do T="$T packages/engine/test/$t.test.ts"; done
/home/user/bin/seki-heavy timeout 880 pnpm dowod $T --files $(git diff --name-only 3ac20e700..HEAD -- packages/engine/src) --base origin/main --out $S/v-obs2-dowod
echo "KOD $?"; git status --short | head; echo KONIEC5
