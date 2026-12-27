# out step d...
o=$1; st=$2; n=$3; g=$4; shift 4; r=()
for d in "$@"; do f=($(ls $d/*.jpg)); l=(); for((i=0;i<n;i++)); do k=$((i*st)); [ $k -lt ${#f[@]} ] && l+=("${f[$k]}"); done; convert "${l[@]}" -crop $g +repage -resize 250x +append $o.$RANDOM.r.png; done
convert $(ls -tr $o.*.r.png) -append $o; rm $o.*.r.png
