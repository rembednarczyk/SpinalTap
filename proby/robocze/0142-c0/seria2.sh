while ! grep -q WSZYSTKO /tmp/claude-0/s/999399459739/scratchpad/0142-c0/seria.log; do sleep 3; done
for r in po2 przed3 po3; do
  d=${r%[23]}; echo "== targ $r"; /home/user/bin/seki-heavy timeout 900 node /tmp/claude-0/s/999399459739/scratchpad/0142-c0/staly2.mjs /tmp/claude-0/s/999399459739/scratchpad/0142-c0/dist-$d /tmp/claude-0/s/999399459739/scratchpad/0142-c0/st-$r targ 2>&1 | grep -v "^ *at "
done; echo WSZYSTKO
