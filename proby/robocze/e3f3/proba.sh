# proba.sh <pozy> <klip> <klatki> pliki...  -> obraz proba.png
D=/tmp/claude-0/s/999399459739/scratchpad/e3f3; pk=$1; kl=$2; fr=$3; shift 3; a=""
for f in "$@"; do a="$a $f=$pk:$D/mori/$f.vrm"; done
python3 -I $D/obraz.py $D/proba-$kl.png "$kl" $fr 1 0,55 $a $EXTRA
