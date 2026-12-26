# sw.sh wersja "VAR=.. VAR2=..|..." klipy kto : przeglad parametrow
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/f4; v=$1; IFS='|' read -ra A <<< "$2"; F=${PLIK:-$S/e3f3/mori/n8.vrm}; N=""
for a in "${A[@]}"; do n="$v-${a// /_}"; n=${n//\"/}; n=${n//[\{\}:]/}; env $a bash run.sh $v "$n" ${4:-1} $F > /dev/null || exit 1; N="$N $n"; done
python3 -I miara.py ${4:-1} $F $N -k "${3:-stanie,chod,bieg,zwrot,zwrot w biegu,siad,kucanie}" $X | sort -k3,3 -s | cut -c1-240
