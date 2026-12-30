# r9.sh <n> <kadry> [parametry] [godzina] [bez-bud]
O=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3c; cd $O
[ -n "$5" ] || bash bud.sh dist-r9
/home/user/bin/seki-heavy timeout 900 node zdj.mjs dist-r9 r9/$1 "${3:-weather=rain}&crowd=off&traffic=off&look=full,elewacje" ${4:-22} $2 kadry5.json
echo KONIEC-R9-$1
