S=/tmp/claude-0/s/999399459739/scratchpad; H=/home/user/bin/seki-heavy
until grep -q KONIEC-B $S/v-rz-out/gotowe; do sleep 5; done
export V_LIFE=1 V_STEPS=13200
# odchodzi 30 m dalej (patrzy na wóz), gdy załoga wysiada; potem gdy załoga ma wracać
$H timeout 890 bash -c "
(V_GO=arrive V_WHERE=-190,200 V_ONLY='p177 240 2.2' $S/v-rz-run.sh h put 0/1 h-go-p177a; V_GO=remount V_WHERE=-190,200 V_ONLY='p177 240 2.2' $S/v-rz-run.sh h put 0/1 h-go-p177r; V_GO=remount V_WHERE=60,-60 V_ONLY='p177 240 2.2' $S/v-rz-run.sh h put 0/1 h-go-p177d) &
(V_GO=remount V_WHERE=-190,200 V_ONLY='stay 4 29 311 220;stay 8 82 311 40' $S/v-rz-run.sh h stay 0/1 h-go-stay; V_GO=arrive V_WHERE=120,320 V_ONLY='stay 4 29 311 220' $S/v-rz-run.sh h stay 0/1 h-go-stay4) & wait"
echo KONIEC-C >> $S/v-rz-out/gotowe
