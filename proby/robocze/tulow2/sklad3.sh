cd /tmp/claude-0/s/999399459739/scratchpad/tulow2; mkdir -p seg3; F=$(fc-match -f '%{file}' 'DejaVu Sans:bold'); : > seg3.txt; n=0; rzad=()
while IFS='|' read -r kx op petle kl; do n=$((n+1)); i=$(printf %02d $n); m=$(ls k8/po/$kx/*.jpg | wc -l)
ffmpeg -v error -y -framerate 30 -i klatki/dzis/$kx/%04d.jpg -framerate 30 -i k8/po/$kx/%04d.jpg -filter_complex "[0:v]format=yuv420p[a];[1:v]format=yuv420p[b];[a][b]hstack=2:shortest=1,loop=loop=$petle:size=$m:start=0,pad=iw:ih+84:0:84:black,drawtext=fontfile=$F:text='$op':x=(w-tw)/2:y=10:fontsize=24:fontcolor=0xffd9a0,drawtext=fontfile=$F:text='dziś':x=210-tw/2:y=50:fontsize=22:fontcolor=white,drawtext=fontfile=$F:text='po zmianie':x=630-tw/2:y=50:fontsize=22:fontcolor=white" -r 30 -c:v libx264 -crf 21 -pix_fmt yuv420p seg3/$i.mp4 </dev/null && echo "file 'seg3/$i.mp4'" >> seg3.txt || echo ZLE $kx
[ -n "$kl" ] || continue; d=(); p=(); for k in $kl; do d+=("klatki/dzis/$kx/00$k.jpg"); p+=("k8/po/$kx/00$k.jpg"); done
convert \( "${d[@]}" -resize 240x +append \) \( "${p[@]}" -resize 240x +append \) -bordercolor black -border 2x2 -append -background black -fill '#ffd9a0' -font $F -pointsize 22 -gravity northwest -splice 0x34 -annotate +8+4 "$op   (góra: dziś, dół: po zmianie)" seg3/a$i.png; rzad+=("seg3/a$i.png")
done <<'L'
hina/chod-przod|Hina, dziecko, chód|0|04 12 21 54
hina/bieg-przod|Hina, bieg z przodu|1|04 12 16 34
jasna/chod-przod|Przechodząca w jasnej kamizelce, chód|0|04 12 21 54
jasna/bieg-przod|Przechodząca w jasnej kamizelce, bieg|1|04 12 16 34
nao/bieg-przod|Nao, bieg z przodu|0|
hina/rusza-bok|Hina, rusza, biegnie, staje|0|24 60 79 86
ume/chod-przod|Ume, długa spódnica i laska, chód|0|04 14 26 38
sachiko/bieg-bok|Sachiko, bieg|0|04 10 16 22
barman/chod-przod|Barman, fartuch, chód|0|04 14 26 38
salaryman/rusza-bok|Urzędnik, rusza, biegnie, staje|0|24 60 79 86
salaryman/bieg-przod|Urzędnik, bieg z przodu|0|04 10 16 22
bandyta/bieg-przod|Bandyta, bieg z przodu|0|04 10 16 22
gull-guard/sprint-bok|Strażnik, sprint|0|04 10 16 22
tomo/bieg-tyl|Tomo, bieg z tyłu|0|04 10 16 22
ulica-k/bieg-bok|Przechodzień z puli (kobieta), bieg|0|04 10 16 22
ulica-m/bieg-bok|Przechodzień z puli (mężczyzna), bieg|0|04 10 16 22
kurosawa/sprint-bok|Kurosawa, luźna bluza, sprint|0|00 04 21 24
hana/chod-przod-blisko|Hana, chód, rąbek spódnicy|0|
L
ffmpeg -v error -y -f concat -safe 0 -i seg3.txt -c copy -movflags +faststart film3.mp4 </dev/null; ffprobe -v error -show_entries format=duration,size -of csv film3.mp4
rz(){ local n=$1 kx=$2 op=$3 crop=$4 w r=(); shift 4; local wer=(); while [ "$1" != -- ]; do wer+=("$1"); shift; done; shift
for w in "${wer[@]}"; do local f=(); for k in "$@"; do f+=("$w/$kx/00$k.jpg"); done; convert "${f[@]}" -crop $crop +repage -resize x300 +append seg3/w$n-${#r[@]}.png; r+=("seg3/w$n-${#r[@]}.png"); done
convert "${r[@]}" -bordercolor black -border 2x2 -append -background black -fill '#ffd9a0' -font $F -pointsize 22 -gravity northwest -splice 0x34 -annotate +8+4 "$op" seg3/t$n.png; }
rz 1 hina/chod-przod "Hina, chód   (góra: dziś, środek: poprzednia runda, dół: teraz)" 150x170+135+225 klatki/dzis k5/po k8/po -- 12 20 21 22 43 48 54 55
rz 2 hina/bieg-przod "Hina, bieg   (góra: dziś, środek: poprzednia runda, dół: teraz)" 150x170+135+225 klatki/dzis k5/po k8/po -- 04 12 13 14 16 31 33 35
rz 3 jasna/chod-przod "Dorosła, jasna kamizelka #c9c2b0, chód   (góra: dziś, dół: teraz)" 170x190+125+150 klatki/dzis k8/po -- 08 10 12 20 22 43 46 54
rz 4 jasna/bieg-przod "Dorosła, jasna kamizelka #c9c2b0, bieg   (góra: dziś, dół: teraz)" 170x190+125+150 klatki/dzis k8/po -- 04 12 13 14 16 31 33 35
rz 5 hana/chod-przod-blisko "Hana, rąbek, bez zmian w tej rundzie   (góra: dziś, dół: teraz)" 190x200+230+290 klatki/dzis k8/po -- 07 08 09 10 11 41 42 43
convert r3-gra-nao-1.4-0.png r3-gra-nao-1.4-1.png r3-gra-nao-3.4-0.png r3-gra-nao-3.4-1.png -crop 420x640+440+20 +repage -resize x560 +append -background black -fill '#ffd9a0' -font $F -pointsize 22 -gravity northwest -splice 0x34 -annotate +8+4 "W grze, po zmianie: Nao idzie 1,4 m/s i biegnie 3,4 m/s" seg3/t6.png
convert seg3/t1.png seg3/t2.png seg3/t3.png seg3/t4.png seg3/t5.png seg3/t6.png -background '#101018' -append seg3/gora.png
montage "${rzad[@]}" -tile 3x -geometry +6+6 -background '#101018' seg3/dol.png; convert seg3/gora.png seg3/dol.png -background '#101018' -append ark3.png; identify ark3.png
