i=0; fs=
for v in "$@"; do f=$SP/ft$i; rm -f $f; fs="$fs $f"; env $v OUT=$f CASES=$CASES timeout 280 pnpm exec vitest run packages/engine/test/zz-ciala-feet.test.ts >$f.log 2>&1 & i=$((i+1)); done; wait
paste -d'|' $fs
