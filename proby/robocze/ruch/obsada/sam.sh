#!/bin/bash
# jedno moje miejsce w kolejce naraz
exec 9>/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada/moje.lock; flock 9; exec /home/user/bin/seki-heavy "$@" 
