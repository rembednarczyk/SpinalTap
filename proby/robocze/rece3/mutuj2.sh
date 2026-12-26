R=/tmp/claude-0/s/999399459739/scratchpad/rece3
for k in 1 2 3 4 5 6 7 8; do VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 1500 python3 $R/mutuj2.py >> $R/mutuj2.log 2>&1; c=$?; echo "kod $c" >> $R/mutuj2.log; [ $c = 7 ] || break; done; echo KONIEC >> $R/mutuj2.log
