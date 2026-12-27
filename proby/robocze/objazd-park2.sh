S=/tmp/claude-0/s/999399459739/scratchpad
for d in head base; do
bash $S/objazd-run.sh $d q106$d twoway DENS=low ROUTE=106 S0=120 LEN=300 RUNS="park:280:1:101-108"
bash $S/objazd-run.sh $d q70$d twoway DENS=low ROUTE=70 S0=200 LEN=300 RUNS="park:400:1:101-108"
done
