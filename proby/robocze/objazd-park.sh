S=/tmp/claude-0/s/999399459739/scratchpad
for d in head base; do
bash $S/objazd-run.sh $d p106$d twoway ROUTE=106 S0=120 LEN=300 RUNS="park:280:1:101-108"
bash $S/objazd-run.sh $d p70$d twoway ROUTE=70 S0=200 LEN=300 RUNS="park:400:1:101-108"
bash $S/objazd-run.sh $d p114$d twoway ROUTE=114 S0=100 LEN=300 RUNS="park:260:1:101-108"
done
