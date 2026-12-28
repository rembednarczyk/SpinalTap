S=/tmp/claude-0/s/999399459739/scratchpad; export WT=$S/rad6-head
$S/rad6-run.sh m m-G tr
bash $S/rad6-hunt.sh G
for x in w d b c; do $S/rad6-run.sh $x $x-G; done
