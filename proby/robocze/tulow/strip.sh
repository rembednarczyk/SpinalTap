# strip.sh <out> <krok> <katalog...> : wiersz na katalog, co <krok> klatek
o=$1; n=$2; shift 2; i=0; r=(); for d in "$@"; do f=(); k=0; for j in $(ls $d/*.jpg); do [ $((k % n)) = 0 ] && f+=("$j"); k=$((k+1)); done; convert "${f[@]}" +append /dev/shm/tulow-r$i.png; r+=(/dev/shm/tulow-r$i.png); i=$((i+1)); done; convert "${r[@]}" -append $o; rm -f "${r[@]}"
