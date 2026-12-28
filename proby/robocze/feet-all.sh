export CASES=$(for w in man seki; do for s in ${SPD:-1.4 3 5}; do for h in front back head; do for f in ${FP:-60 120}; do echo -n "$s:$h:$f:24:$w,"; done; done; done; done | sed 's/,$//')
bash $SP/ft.sh "$@" | awk -F'|' '{split($1,a," ");printf "%s %s %s %s %s |",a[1],a[3],a[5],a[6],a[7]; for(i=3;i<=NF;i+=2){split($i,b," ");printf " %s %s %s |",b[3],b[5],b[7]} print ""}'
