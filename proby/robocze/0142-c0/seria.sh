while ! grep -q WSZYSTKO /tmp/claude-0/s/999399459739/scratchpad/0142-c0/staly2.log; do sleep 3; done
for g in ref noc targ post; do for r in przed przed2 po; do
  echo "== $g $r"; /home/user/bin/seki-heavy timeout 900 node /tmp/claude-0/s/999399459739/scratchpad/0142-c0/staly2.mjs /tmp/claude-0/s/999399459739/scratchpad/0142-c0/dist-${r%2} /tmp/claude-0/s/999399459739/scratchpad/0142-c0/st-$r $g 2>&1 | grep -v "^ *at "
done; done; echo WSZYSTKO
