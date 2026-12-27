S=/tmp/claude-0/s/999399459739/scratchpad/tulow; cd $S; mkdir -p seg2; rm -f seg2/*; F=$(fc-match -f '%{file}' 'DejaVu Sans:bold'); n=0; r=()
for kx in kurosawa/bieg-bok kurosawa/bieg-ukos135 kurosawa/bieg-ukos225 kurosawa/sprint-bok kurosawa/sprint-ukos135 kurosawa/bieg-tyl kurosawa/chod-bok kurosawa/rusza-bok hana/chod-przod-blisko hana/chod-bok-blisko hana/chod-przod hana/chod-tyl hana/bieg-bok hana/bieg-przod hana/sprint-bok hana/rusza-bok seki/chod-przod-blisko seki/chod-tyl seki/chod-przod seki/bieg-bok seki/bieg-przod seki/sprint-bok seki/rusza-bok; do
n=$((n+1)); i=$(printf %02d $n); m=$(ls final2/ugin/$kx/*.jpg | wc -l)
if [ -d klatki/ugin/$kx ]; then P="-framerate 30 -i klatki/ugin/$kx/%04d.jpg"; pt="poprzednia próba"; else P="-f lavfi -i color=c=black:s=420x560:r=30"; pt="poprzednia (bez nagrania)"; fi
ffmpeg -v error -y -framerate 30 -i klatki/dzis/$kx/%04d.jpg $P -framerate 30 -i final2/ugin/$kx/%04d.jpg -filter_complex "[0:v]format=yuv420p[a];[1:v]format=yuv420p[b];[2:v]format=yuv420p[c];[a][b][c]hstack=3,pad=iw:ih+40:0:40:black,drawtext=fontfile=$F:text='dziś':x=12:y=10:fontsize=20:fontcolor=white,drawtext=fontfile=$F:text='$pt':x=432:y=10:fontsize=20:fontcolor=white,drawtext=fontfile=$F:text='po poprawkach':x=852:y=10:fontsize=20:fontcolor=white,drawtext=fontfile=$F:text='$kx':x=12:y=h-28:fontsize=16:fontcolor=white:box=1:boxcolor=black@0.5" -frames:v $m -r 30 -c:v libx264 -crf 23 -pix_fmt yuv420p seg2/$i.mp4 </dev/null || echo ZLE $kx
echo "file 'seg2/$i.mp4'" >> seg2.txt.n
done; mv seg2.txt.n seg2.txt
ffmpeg -v error -y -f concat -safe 0 -i seg2.txt -c copy film2.mp4 </dev/null; ffprobe -v error -show_entries format=duration,size -of csv film2.mp4
# pasek: ujecie, dwa wiersze (przed, po), 8 klatek
w() { # etykieta katalog wycinek klatki...
 l=$1; d=$2; c=$3; shift 3; f=(); for k in "$@"; do f+=("$d/00$k.jpg"); done; convert "${f[@]}" -crop $c +repage -resize 210x +append -gravity NorthWest -fill white -undercolor '#000a' -font "$F" -pointsize 14 -annotate +6+6 " $l " /dev/shm/tulow-w$((++j)).png; }
j=0; rm -f /dev/shm/tulow-w*.png
K="02 04 05 06 07 08 10 12"
w "Kurosawa bieg bok: przed" klatki/ugin/kurosawa/bieg-bok 210x210+130+90 $K; w "po" final2/ugin/kurosawa/bieg-bok 210x210+130+90 $K
w "Kurosawa sprint bok: przed" klatki/ugin/kurosawa/sprint-bok 210x210+130+90 00 01 02 04 21 22 23 24; w "po" final2/ugin/kurosawa/sprint-bok 210x210+130+90 00 01 02 04 21 22 23 24
w "Kurosawa bieg, ukos z tylu 135: po (przed bez nagrania)" final2/ugin/kurosawa/bieg-ukos135 260x260+90+80 $K; w "Kurosawa sprint, ukos z tylu 135: po" final2/ugin/kurosawa/sprint-ukos135 260x260+90+80 00 02 04 06 08 10 12 14
w "Seki bieg bok: przed" klatki/ugin/seki/bieg-bok 300x420+60+60 00 03 06 09 12 15 18 20; w "po" final2/ugin/seki/bieg-bok 300x420+60+60 00 03 06 09 12 15 18 20
w "Hana bieg bok: przed" klatki/ugin/hana/bieg-bok 300x420+60+60 00 03 06 09 12 15 18 20; w "po" final2/ugin/hana/bieg-bok 300x420+60+60 00 03 06 09 12 15 18 20
w "Hana chod, spodnica: przed" klatki/ugin/hana/chod-przod-blisko 420x260+0+260 05 06 07 08 09 10 28 29; w "po" final2/ugin/hana/chod-przod-blisko 420x260+0+260 05 06 07 08 09 10 28 29
w "Seki chod, spodnica: przed" klatki/ugin/seki/chod-przod-blisko 420x260+0+230 05 06 07 08 09 10 28 29; w "po" final2/ugin/seki/chod-przod-blisko 420x260+0+230 05 06 07 08 09 10 28 29
convert $(for q in $(seq $j); do echo /dev/shm/tulow-w$q.png; done) -append ark2.png; identify ark2.png; rm -f /dev/shm/tulow-*
