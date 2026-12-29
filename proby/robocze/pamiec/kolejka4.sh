cd /tmp/claude-0/s/999399459739/scratchpad/pamiec
while kill -0 11984 2>/dev/null; do sleep 3; done
/home/user/bin/seki-heavy timeout 900 node proba.mjs dist-po2 w/proba-po full,elewacje > w/proba-po.log 2>&1; echo "proba-po $?"
/home/user/bin/seki-heavy timeout 900 node proba.mjs dist-przed w/proba-przed full,elewacje > w/proba-przed.log 2>&1; echo "proba-przed $?"
