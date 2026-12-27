# r3-m.sh <wyjscie> <crop> <szer kol> <kat> : wszystkie klatki co 2
o=$1; c=$2; n=$3; shift 3; f=(); for d in "$@"; do f+=($d/*[02468].jpg); done; montage "${f[@]}" -crop $c +repage -tile ${n}x -geometry 200x+2+2 $o
