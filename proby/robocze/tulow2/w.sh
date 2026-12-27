# w.sh wyjscie kto/ujecie wycinek klatki... : dwa wiersze, dzis i po
cd /tmp/claude-0/s/999399459739/scratchpad/tulow2; o=$1; d=$2; c=$3; shift 3
for v in dzis po; do f=(); for k in "$@"; do f+=("klatki/$v/$d/00$k.jpg"); done; [ -f "${f[0]}" ] && convert "${f[@]}" -crop $c +repage -resize 300x +append /dev/shm/tulow2-$v.jpg; done
convert /dev/shm/tulow2-dzis.jpg /dev/shm/tulow2-po.jpg -append $o; rm -f /dev/shm/tulow2-*.jpg
