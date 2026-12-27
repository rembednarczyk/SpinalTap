while [ ! -f /tmp/claude-0/s/999399459739/scratchpad/oc-rece5/t.koniec ]; do sleep 2; done
h=/home/user/bin/seki-heavy
for k in przed po; do $h bash -c "cd /tmp/claude-0/s/999399459739/scratchpad/oc-rece5/$k && timeout 900 node tools/character-preview/src/ocena.ts /tmp/claude-0/s/999399459739/scratchpad/oc-rece5/kadry-2-$k seki,inni" > /tmp/claude-0/s/999399459739/scratchpad/oc-rece5/z-2-$k.log 2>&1; echo "rc=$? $k" >> /tmp/claude-0/s/999399459739/scratchpad/oc-rece5/t3.koniec; done
