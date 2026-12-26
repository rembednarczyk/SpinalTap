while [ ! -f /tmp/claude-0/s/999399459739/scratchpad/oc-rece3/zdj.koniec ]; do sleep 2; done
/home/user/bin/seki-heavy bash -c "cd /tmp/claude-0/s/999399459739/scratchpad/oc-rece3/po && timeout 900 node tools/character-preview/src/ocena.ts /tmp/claude-0/s/999399459739/scratchpad/oc-rece3/kadry-po kurtki" >> /tmp/claude-0/s/999399459739/scratchpad/oc-rece3/zdj-po.log 2>&1
exec bash /tmp/claude-0/s/999399459739/scratchpad/oc-rece3/pom.sh
