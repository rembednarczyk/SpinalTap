cd /tmp/claude-0/s/999399459739/scratchpad/p1d-r2
time /home/user/bin/seki-heavy timeout 900 node raw.mjs "$1" "$2" "$3" "$4" "$5" "${6:-high}"
echo KONIEC $?
