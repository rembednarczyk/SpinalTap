#!/bin/bash
exec 9>/tmp/claude-0/s/999399459739/scratchpad/v-obs-moje.lock; flock 9; exec /home/user/bin/seki-heavy "$@"
