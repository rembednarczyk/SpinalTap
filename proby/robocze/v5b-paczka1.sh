S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
one() { cd $S/$1; r() { rm -f $S/v5b/$1-$W.txt; V_OUT=$S/v5b/$1-$W.txt OUT=$S/v5b/$1-$W.txt timeout 400 pnpm exec vitest run packages/sim/test/zz-v5-$2.test.ts > $S/v5b/$1-$W.log 2>&1; echo "$1 $W rc $? $(date +%T)" >> $S/v5b/done.txt; }
W=$1
V_SEEDS=4409 V_P='[["Karmelicka",30,20,-25],["Browarna",69,20,-25],["Krotka",117,20,-25],["Kosciuszki",5,-6,-30],["Kapucynska",9,20,-25],["Szewska",105,20,-25],["Slowikowskiego",82,20,-25]]' V_MODES=idzie,obok,bez V_PH=0.5,2 V_KATY=45,135,225,315 r turn turn
V_AT='[9,20,-25,164,-211.1]' V_SEED=4409 V_KATY=0,45,90,135,180,225,270,315 V_ODL=1.8,2.2,2.6,3.2 V_R=14,2 r putkap put
r save save
V_TRAFFIC=low V_CROWD=low V_SEEDS=4409,5113 V_CASES='[[5,-6,-30,8],[9,20,-15,8],[82,20,-15,8],[105,20,-15,8],[60,20,-15,8],[30,40,-15,8],[27,40,-20,8],[126,30,-15,8]]' r dyn dyn
}
one v-rad5b & one v-rad5b-base & wait; echo koniec1 >> $S/v5b/done.txt
