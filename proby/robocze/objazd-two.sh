S=/tmp/claude-0/s/999399459739/scratchpad
for d in head base; do
bash $S/objazd-run.sh $d t106$d twoway ROUTE=106 S0=20 LEN=300 RUNS="wreck:130:2:101-104;sedan:130:1:101-104"
bash $S/objazd-run.sh $d t70$d twoway ROUTE=70 S0=200 LEN=300 RUNS="wreck:400:2:101-104;sedan:400:1:101-104"
done
