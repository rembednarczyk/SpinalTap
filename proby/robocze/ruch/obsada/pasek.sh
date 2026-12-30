#!/bin/bash
# pasek.sh out.jpg ujęcie:klatka,klatka... : wiersze dziś i nowe, po 200 px
out=$1; shift; a=()
for k in dzis nowe; do for s in "$@"; do n=${s%%:*}; for f in $(echo ${s##*:}|tr , ' '); do a+=(-i klatki/$n-$k/$(printf %04d $f).jpg); done; done; done
c=$(( ${#a[@]}/4 )); f=""; l=""
for ((i=0;i<2*c;i++)); do f+="[$i:v]crop=424:560:0:110,scale=${W:-170}:-1[c$i];"; l+="[c$i]"; done
f1=$(for ((i=0;i<c;i++)); do echo -n "[c$i]"; done); f2=$(for ((i=c;i<2*c;i++)); do echo -n "[c$i]"; done)
ffmpeg -y -loglevel error "${a[@]}" -filter_complex "${f}${f1}hstack=inputs=$c[a];${f2}hstack=inputs=$c[b];[a][b]vstack[o]" -map "[o]" -frames:v 1 $out
