cd /tmp/claude-0/s/999399459739/scratchpad/tulow2; mkdir -p seg2; F=$(fc-match -f '%{file}' 'DejaVu Sans:bold'); : > seg2.txt; n=0; rzad=()
while IFS='|' read -r kx op petle kl; do n=$((n+1)); i=$(printf %02d $n); m=$(ls k5/po/$kx/*.jpg | wc -l)
ffmpeg -v error -y -framerate 30 -i klatki/dzis/$kx/%04d.jpg -framerate 30 -i k5/po/$kx/%04d.jpg -filter_complex "[0:v]format=yuv420p[a];[1:v]format=yuv420p[b];[a][b]hstack=2:shortest=1,loop=loop=$petle:size=$m:start=0,pad=iw:ih+84:0:84:black,drawtext=fontfile=$F:text='$op':x=(w-tw)/2:y=10:fontsize=24:fontcolor=0xffd9a0,drawtext=fontfile=$F:text='dziś':x=210-tw/2:y=50:fontsize=22:fontcolor=white,drawtext=fontfile=$F:text='po zmianie':x=630-tw/2:y=50:fontsize=22:fontcolor=white" -r 30 -c:v libx264 -crf 21 -pix_fmt yuv420p seg2/$i.mp4 </dev/null && echo "file 'seg2/$i.mp4'" >> seg2.txt || echo ZLE $kx
[ -n "$kl" ] || continue; d=(); p=(); for k in $kl; do d+=("klatki/dzis/$kx/00$k.jpg"); p+=("k5/po/$kx/00$k.jpg"); done
convert \( "${d[@]}" -resize 240x +append \) \( "${p[@]}" -resize 240x +append \) -bordercolor black -border 2x2 -append -background black -fill '#ffd9a0' -font $F -pointsize 22 -gravity northwest -splice 0x34 -annotate +8+4 "$op   (góra: dziś, dół: po zmianie)" seg2/a$i.png; rzad+=("seg2/a$i.png")
done <<'L'
ume/chod-przod|Ume, długa spódnica i laska, chód|0|04 14 26 38
ume/chod-bok|Ume, chód z boku|0|04 14 26 38
sachiko/chod-przod|Sachiko, długa spódnica, chód|0|
sachiko/bieg-bok|Sachiko, bieg|1|04 10 16 22
hina/chod-przod|Hina, dziecko, chód|0|
hina/bieg-bok|Hina, plecak w biegu|1|
hina/rusza-bok|Hina, rusza, biegnie, staje|0|
barman/chod-przod|Barman, fartuch, chód|0|04 14 26 38
salaryman/rusza-bok|Urzędnik, kamizelka, rusza, biegnie, staje|0|24 60 79 86
salaryman/bieg-przod|Urzędnik, bieg z przodu|1|
gull-guard/sprint-bok|Strażnik, sprint|1|04 10 16 22
tomo/bieg-tyl|Tomo, bieg z tyłu|1|04 10 16 22
bandyta/bieg-przod|Bandyta, bieg z przodu|1|04 10 16 22
bandyta/chod-bok|Bandyta, chód|0|
ulica-k/chod-tyl|Przechodzień z puli (kobieta), chód z tyłu|0|04 14 26 38
ulica-k/bieg-bok|Przechodzień z puli (kobieta), bieg|1|
ulica-m/bieg-bok|Przechodzień z puli (mężczyzna), bieg|1|04 10 16 22
kurosawa/sprint-bok|Kurosawa, luźna bluza, sprint, jasny bark|1|00 04 21 24
hana/chod-przod-blisko|Hana, chód, rąbek spódnicy|1|
seki/chod-przod-blisko|Seki, chód z bliska|0|04 12 20 30
L
ffmpeg -v error -y -f concat -safe 0 -i seg2.txt -c copy -movflags +faststart film2.mp4 </dev/null; ffprobe -v error -show_entries format=duration,size -of csv film2.mp4
trzy(){ local n=$1 kx=$2 op=$3 crop=$4 r=() w; shift 4; for w in klatki/dzis klatki/po k5/po; do local f=(); for k in "$@"; do f+=("$w/$kx/00$k.jpg"); done; convert "${f[@]}" -crop $crop +repage -resize x250 +append seg2/w.png; convert seg2/w.png "seg2/w$n-${#r[@]}.png"; r+=("seg2/w$n-${#r[@]}.png"); done
convert "${r[@]}" -bordercolor black -border 2x2 -append -background black -fill '#ffd9a0' -font $F -pointsize 22 -gravity northwest -splice 0x34 -annotate +8+4 "$op   (góra: dziś, środek: poprzednia runda, dół: teraz)" seg2/t$n.png; }
trzy 1 hana/chod-przod-blisko "Hana, rąbek" 190x200+230+290 07 08 09 10 11 41 42 43
trzy 2 hina/bieg-bok "Hina, plecak w biegu" 200x250+110+90 10 11 12 14 16 18 20 22
trzy 3 hina/rusza-bok "Hina, rusza i staje" 200x250+110+90 24 45 57 63 70 77 83 95
convert r2-gra-nao0.png r2-gra-nao1.png r2-gra-hana0.png r2-gra-hana1.png -crop 700x720+290+0 +repage -resize x500 +append -background black -fill '#ffd9a0' -font $F -pointsize 22 -gravity northwest -splice 0x34 -annotate +8+4 "W grze: Nao biegnie 3,4 m/s, Hana idzie 1,4 m/s" seg2/t4.png
convert seg2/t1.png seg2/t2.png seg2/t3.png seg2/t4.png -background '#101018' -append seg2/gora.png
montage "${rzad[@]}" -tile 3x -geometry +6+6 -background '#101018' seg2/dol.png; convert seg2/gora.png seg2/dol.png -background '#101018' -append ark2.png; identify ark2.png
