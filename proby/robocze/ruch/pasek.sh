#!/bin/bash
# pasek.sh <katalog klatek> <ujęcie> <wyj.jpg> <kolumny "oryginal dzis nowe"> <klatki...>: wiersz na kolumnę
K=$1; n=$2; o=$3; cols=$4; shift 4; w=$((1560/$#)); a=(); f=""; i=0; l=""; r=0
for c in $cols; do x=0; for k in "$@"; do a+=(-i $(printf "%s/%s-%s/%04d.jpg" $K $n $c $k)); f+="[$i:v]crop=iw:iw*1.1:0:(ih-iw*1.1)*${CY:-0.65},scale=$w:-2,crop=$w:$((w*11/10-2)),drawtext=text='$c $k':fontsize=14:fontcolor=white:box=1:boxcolor=black@0.5:x=3:y=3[c$i];"; l+="$((x*w))_$((r*(w*11/10-2)))|"; x=$((x+1)); i=$((i+1)); done; r=$((r+1)); done
for ((j=0;j<i;j++)); do f+="[c$j]"; done
ffmpeg -y -loglevel error "${a[@]}" -filter_complex "${f}xstack=inputs=$i:layout=${l%|}[o]" -map "[o]" -frames:v 1 -update 1 $o
