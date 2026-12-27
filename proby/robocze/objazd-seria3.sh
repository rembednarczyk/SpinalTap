S=/tmp/claude-0/s/999399459739/scratchpad
until grep -q q70base $S/objazd-park2.log; do sleep 5; done
bash $S/objazd-run.sh head tr1 traf RUNS="wreck:290:2:101-108;sedan:290:1:101-108"
bash $S/objazd-run.sh head tr2 traf RUNS="free:0:1:101-116;wreck:192:2:101-106;sedan:192:1:101-106"
bash $S/objazd-run.sh head e1 edge PART=1
bash $S/objazd-run.sh head e2 edge PART=2
bash $S/objazd-run.sh head sw2 sweep KINDS=none,wreck SW="90,103,295,8;94,140,430,40;95,170,430,60;57,100,850,120;50,100,640,120;70,850,1550,140;78,100,650,110"
bash $S/objazd-run.sh head sw3 sweep KINDS=sedan SW="90,103,295,8"
