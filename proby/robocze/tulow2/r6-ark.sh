# r6-ark.sh <wynik.png> <wycinek> <skala%> <kto/ujecie> klatki.. : wiersze dzis, przed (m5), teraz (m6), teraz plaskie
cd /tmp/claude-0/s/999399459739/scratchpad/tulow2; out=$1; C=$2; S=$3; u=$4; shift 4; D=m1/dzis/$u; [ -d m5/dzis/$u ] && D=m5/dzis/$u
r=(); for w in $D:.jpg m5/po/$u:.jpg m6/po/$u:.jpg m6/po/$u:.a.png; do f=(); for k in "$@"; do f+=("${w%%:*}/00$k${w##*:}"); done; t=$out.${#r[@]}.png; convert "${f[@]}" -crop $C +repage -scale $S% +append $t; r+=($t); done; convert "${r[@]}" -append $out; rm "${r[@]}"
