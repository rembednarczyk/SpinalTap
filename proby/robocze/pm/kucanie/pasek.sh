#!/bin/bash
# pasek.sh <out> <ile> <katalog...>: wiersz na katalog
K=/tmp/claude-0/s/999399459739/scratchpad/pm/kucanie; out=$1; n=$2; shift 2; rows=()
for d in "$@"; do N=$(ls $K/klatki/$d/*.jpg | wc -l); a=(); for i in $(seq 0 $((n-1))); do a+=($(printf "$K/klatki/$d/%04d.jpg" $(( (2*i+1)*(N-1)/(2*n) )))); done; convert "${a[@]}" -resize $((1600/n))x +append /tmp/row-$d.png; rows+=(/tmp/row-$d.png); done
convert "${rows[@]}" -append $out; rm "${rows[@]}"
