# bark.sh <katalog> <wyjscie> <ujecia...>
S=/tmp/claude-0/s/999399459739/scratchpad/tulow; d=$1; o=$2; shift 2; r=(); for x in "$@"; do convert $d/$x/000{0,1,2,3,4,5,6,7,8,9}.jpg -crop 300x260+60+100 +repage -resize 50% +append /dev/shm/tulow-$x.png; r+=(/dev/shm/tulow-$x.png); done; convert "${r[@]}" -append $o; rm -f "${r[@]}"
