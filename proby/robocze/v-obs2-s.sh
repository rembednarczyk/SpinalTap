# arkusz: kolejne klatki co krok, dwa ujęcia
S=/tmp/claude-0/s/999399459739/scratchpad; o=$1; shift; i=(); n=0
for u in "$@"; do python3 -I $S/v-obs2-tnij2.py ark $S/v-obs2-img/_$u.jpg ${u%%:*} "${u#*:}" 133 12; i+=(-i $S/v-obs2-img/_$u.jpg); n=$((n+1)); done
ffmpeg -v error -y "${i[@]}" -filter_complex vstack=inputs=$n -q:v 4 $S/v-obs2-img/$o.jpg
