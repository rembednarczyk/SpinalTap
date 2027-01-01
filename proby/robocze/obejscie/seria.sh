S=/tmp/claude-0/s/999399459739/scratchpad; O=$S/obejscie
n=$1; export V_MODE=szpara
( export V_SEEDS=23,31,47,59 V_N=2,3,4,5,6,8; unset V_ONLY V_TR; bash $O/obe.sh $n-192 )
( export V_A=1 V_SEEDS=3,17 V_N=1,2,3,4,5,6,7,8 V_TR=120 V_ONLY='[[91,5,17]]'; bash $O/obe.sh $n-91 )
echo KONIEC > $O/$n.koniec
