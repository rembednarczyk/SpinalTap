# z.sh <przed|po> <godzina> <katalog> <kadry> [parametry dodatkowe]
S=/tmp/claude-0/s/999399459739/scratchpad; P=$S/pm/p3a3w
W=clear; [ "$2" = 22 ] && W=clear
/home/user/bin/seki-heavy timeout 900 node $P/zdj.mjs $P/dist-$1 $P/$3 "weather=$W&look=full&models=off&crowd=off&traffic=off$5" $2 $4 $P/kadry.json 2>&1 | grep -v "GPU stall\|GL Driver" | grep -v willRead | grep -v Skeleton | cut -c1-400
