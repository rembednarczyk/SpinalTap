cd /tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob
until grep -q KONIEC film6.log; do sleep 3; done
python3 film3b.py 24; python3 ark3.py; ls -la ../film3.mp4 ../ark3.png; ffprobe -v error -show_entries format=duration -of csv=p=0 ../film3.mp4; echo MONTAZ
bash dist3.sh
cd /home/user/SpinalTap/.claude/worktrees/plaszcz; /home/user/bin/seki-heavy timeout 2400 python3 -I tools/blender/garments/test/test_garments.py > /tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob/test-garments.log 2>&1; echo "garments rc $?"
