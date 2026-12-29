S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v2-p3a3w; T=packages/engine/test
timeout 200 pnpm dowod $T/town-walls-city.test.ts $T/wall-mural.test.ts --files packages/engine/src/npr/worn-mark.ts --base 3742cf6b7 --out $S/v2-p3a3w-d1
timeout 200 pnpm dowod $T/town-walls-city.test.ts $T/town-walls.test.ts --files packages/engine/src/renderer/mapcity/town-walls.ts --base 3742cf6b7 --out $S/v2-p3a3w-d2
