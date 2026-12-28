# r5-ark.sh <wynik> <wycinek> <katalog/kto> klatki...  (jpg, a, b)
sz=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad; out=$1; crop=$2; D=$3; shift 3; o=()
for k in "$@"; do n=$sz/x-$(echo $D/$k|tr / -).png; convert $D/$k.jpg $D/$k.a.png $D/$k.b.png -crop $crop +repage -append $n; o+=($n); done; convert "${o[@]}" +append $out
