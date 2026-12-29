cd /tmp/claude-0/s/999399459739/scratchpad
for i in 1 2 3; do rm -rf v-lzejsza-z$i; mkdir v-lzejsza-z$i; git -C v-lzejsza-wt archive HEAD packages/engine/src | tar x -C v-lzejsza-z$i; done
sed -i 's/reach = reachHere(texel);/reach = reachHere(texel * 2.0);/' v-lzejsza-z1/packages/engine/src/npr/line-art.ts
sed -i 's/normalAt(vUV), d, reach.x)/normalAt(vUV), d, 9.0)/' v-lzejsza-z2/packages/engine/src/npr/line-art.ts
sed -i 's/inkWeight(d, 1.0) \*/inkWeight(d, 0.5) */' v-lzejsza-z3/packages/engine/src/npr/painted-ink.ts
for i in 1 2 3; do echo "== mutacja $i"; BSRC=/tmp/claude-0/s/999399459739/scratchpad/v-lzejsza-z$i/packages/engine/src timeout 200 node v-lzejsza-gl.mjs rynek,wejhd/rynek '[{"krok":1},{"krok":1.5}]'; done
