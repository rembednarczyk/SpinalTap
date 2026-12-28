S=/tmp/claude-0/s/999399459739/scratchpad; export WT=$S/rad6-head
for x in a m w d b c; do $S/rad6-run.sh $x $x-K $([ $x = m ] && echo tr); done
