while kill -0 19940 2>/dev/null; do sleep 2; done
h=/home/user/bin/seki-heavy
$h bash -c "cd /tmp/claude-0/s/999399459739/scratchpad/oc-rece5/po && timeout 900 node tools/character-preview/src/ocena.ts /tmp/claude-0/s/999399459739/scratchpad/oc-rece5/kadry-po-sam inni" > /tmp/claude-0/s/999399459739/scratchpad/oc-rece5/z-posam.log 2>&1; echo "rc=$?" > /tmp/claude-0/s/999399459739/scratchpad/oc-rece5/t2.koniec
