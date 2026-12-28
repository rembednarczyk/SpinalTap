cd /tmp/claude-0/s/999399459739/scratchpad/tulow2; rm -rf seg4; mkdir -p seg4; F=$(fc-match -f '%{file}' 'DejaVu Sans:bold'); : > seg4.txt; n=0
while IFS='|' read -r kx op petle; do n=$((n+1)); i=$(printf %02d $n); m=$(ls k12/po/$kx/*.jpg | wc -l)
ffmpeg -v error -y -framerate 30 -i k12/dzis/$kx/%04d.jpg -framerate 30 -i k12/po/$kx/%04d.jpg -filter_complex "[0:v]format=yuv420p[a];[1:v]format=yuv420p[b];[a][b]hstack=2:shortest=1,loop=loop=$petle:size=$m:start=0,pad=iw:ih+84:0:84:black,drawtext=fontfile=$F:text='$op':x=(w-tw)/2:y=10:fontsize=24:fontcolor=0xffd9a0,drawtext=fontfile=$F:text='dziś':x=210-tw/2:y=50:fontsize=22:fontcolor=white,drawtext=fontfile=$F:text='po zmianie':x=630-tw/2:y=50:fontsize=22:fontcolor=white" -r 30 -c:v libx264 -crf 20 -pix_fmt yuv420p seg4/$i.mp4 </dev/null && echo "file 'seg4/$i.mp4'" >> seg4.txt || echo ZLE $kx
done <<'L'
kurosawa/bieg-przod|Kurosawa, bieg z przodu|2
ulica-k/chod-tyl|Przechodząca, chód od tyłu|1
seki/chod-tyl|Seki, chód od tyłu|1
seki/bieg-tyl|Seki, bieg od tyłu|1
hana/chod-przod|Hana, chód z przodu|1
hina/chod-przod|Hina, chód|0
hina/bieg-przod|Hina, bieg|1
jasna/chod-przod|Przechodząca w jasnej kamizelce, chód|0
jasna/bieg-przod|Przechodząca w jasnej kamizelce, bieg|1
L
ffmpeg -v error -y -f concat -safe 0 -i seg4.txt -c copy -movflags +faststart film4.mp4 </dev/null; ffprobe -v error -show_entries format=duration,size -of csv film4.mp4
# rz <nr> <ujecie> <opis> <wycinek> wersje.. -- klatki..
rz(){ local n=$1 kx=$2 op=$3 crop=$4 r=(); shift 4; local wer=(); while [ "$1" != -- ]; do wer+=("$1"); shift; done; shift
for w in "${wer[@]}"; do local f=(); for k in "$@"; do f+=("$w/$kx/00$k.jpg"); done; convert "${f[@]}" -crop $crop +repage -filter point -resize x300 +append seg4/w$n-${#r[@]}.png; r+=("seg4/w$n-${#r[@]}.png"); done
convert "${r[@]}" -bordercolor black -border 2x2 -append -background black -fill '#ffd9a0' -font $F -pointsize 22 -gravity northwest -splice 0x34 -annotate +8+4 "$op" seg4/t$n.png; }
G="(góra: dziś, środek: poprzednia runda, dół: teraz)"; H="(góra: dziś, dół: teraz)"
rz 1 kurosawa/bieg-przod "Kurosawa, bieg z przodu   $G" 120x110+95+220 k12/dzis k8/po k12/po -- 02 03 04 15 27 28
rz 2 ulica-k/chod-tyl "Przechodząca, chód od tyłu   $G" 120x110+150+260 k12/dzis k8/po k12/po -- 07 09 25 42 57 60
rz 3 hana/chod-przod "Hana, chód z przodu, klin przy obojczyku   $G" 80x73+165+120 k12/dzis m1-stara/po k12/po -- 02 16 21 29 45 55
rz 4 seki/chod-tyl "Seki, chód od tyłu   $H" 170x156+125+240 k12/dzis k12/po -- 04 12 21 32 43 54
rz 5 seki/bieg-tyl "Seki, bieg od tyłu   $H" 170x156+125+240 k12/dzis k12/po -- 04 10 16 24 31 38
rz 6 hina/chod-przod "Hina, chód   $H" 150x138+135+240 k12/dzis k12/po -- 12 20 21 43 48 54
rz 7 hina/bieg-przod "Hina, bieg   $H" 150x138+135+240 k12/dzis k12/po -- 04 12 14 16 31 35
rz 8 jasna/chod-przod "Przechodząca w jasnej kamizelce, chód   $H" 170x156+125+190 k12/dzis k12/po -- 08 12 20 22 43 54
rz 9 jasna/bieg-przod "Przechodząca w jasnej kamizelce, bieg   $H" 170x156+125+190 k12/dzis k12/po -- 04 12 14 16 31 35
convert seg4/t[1-9].png -background '#101018' -append ark4.png; identify ark4.png
