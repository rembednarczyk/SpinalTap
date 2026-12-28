cd /tmp/claude-0/s/999399459739/scratchpad/0132-e4/dom/wt-main
for t in test_body_poses test_body_end_poses; do /home/user/bin/seki-heavy timeout 850 python3 -I tools/blender/characters/test/$t.py > /tmp/claude-0/s/999399459739/scratchpad/0132-e4/dom/m-$t.log 2>&1; done
echo KONIEC > /tmp/claude-0/s/999399459739/scratchpad/0132-e4/dom/main-ciala.koniec
