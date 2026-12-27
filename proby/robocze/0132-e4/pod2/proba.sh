# proba.sh <nazwa>: buduje, mierzy stopy
K=/tmp/claude-0/s/999399459739/scratchpad/0132-e4; bash $K/buduj-po.sh $K/pod2/$1.vrm && bash $K/pod2/e4.sh $K/pod2/$1.vrm $K/pod2/$1-pozy.json 4 && python3 $K/pod2/stopy.py $K/pod2/$1.vrm $K/pod2/$1-pozy.json
