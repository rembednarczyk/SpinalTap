S=/tmp/claude-0/s/999399459739/scratchpad
for dens in high low; do for d in head base; do
bash $S/objazd-run.sh $d r106$dens$d twoway LEAVES=1 DENS=$dens ROUTE=106 S0=120 LEN=300 RUNS="park:280:1:101-108"
bash $S/objazd-run.sh $d r70$dens$d twoway LEAVES=1 DENS=$dens ROUTE=70 S0=200 LEN=300 RUNS="park:400:1:101-108"
done; done
