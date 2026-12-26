S=/tmp/claude-0/s/999399459739/scratchpad/rece3
for a in $1; do VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 1500 python3 $S/mutuj.py $a $((a+25)) >> $S/mutuj.log 2>&1; done; echo KONIEC >> $S/mutuj.log
