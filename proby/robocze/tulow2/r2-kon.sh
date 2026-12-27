cd /tmp/claude-0/s/999399459739/scratchpad/tulow2
while ! grep -q DODANE r2-dod.log; do sleep 2; done
bash buduj1.sh; echo "build $?"; cat dist-po/sha.txt
/home/user/bin/seki-heavy timeout 900 node r2-gra.mjs > r2-gra.log 2>&1; echo GRA
