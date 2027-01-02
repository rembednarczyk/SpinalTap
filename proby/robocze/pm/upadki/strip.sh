#!/bin/bash
# strip.sh <katalog-klatek> <out.png> <n klatek od> <krok> <ile> [szer]
d=$1; o=$2; a=$3; s=$4; n=$5; w=${6:-400}; c=${7:-4}
L=(); for i in $(seq 0 $((n-1))); do L+=(-i $(printf "$d/%04d.jpg" $((a+i*s)))); done
f=""; l=""; h=$((w*720/640)); for i in $(seq 0 $((n-1))); do f+="[$i:v]scale=$w:$h[c$i];"; l+="[c$i]"; done
lay=$(for i in $(seq 0 $((n-1))); do echo -n "$(((i%c)*w))_$(((i/c)*h))|"; done); 
ffmpeg -y -loglevel error "${L[@]}" -filter_complex "$f${l}xstack=inputs=$n:layout=${lay%|}[o]" -map "[o]" -frames:v 1 $o
