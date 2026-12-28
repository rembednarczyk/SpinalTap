cd /tmp/claude-0/s/999399459739/scratchpad/tulow2; rm -rf seg6; mkdir -p seg6; F=$(fc-match -f '%{file}' 'DejaVu Sans:bold'); : > seg6.txt; n=0
dz(){ [ -d m5/dzis/$1 ] && echo m5/dzis/$1 || echo m1/dzis/$1; }
while IFS='|' read -r kx op petle; do n=$((n+1)); i=$(printf %02d $n); m=$(ls m6/po/$kx/*.jpg | wc -l); D=$(dz $kx)
ffmpeg -v error -y -framerate 30 -i $D/%04d.jpg -framerate 30 -i m6/po/$kx/%04d.jpg -filter_complex "[0:v]format=yuv420p[a];[1:v]format=yuv420p[b];[a][b]hstack=2:shortest=1,loop=loop=$petle:size=$m:start=0,pad=iw:ih+84:0:84:black,drawtext=fontfile=$F:text='$op':x=(w-tw)/2:y=10:fontsize=24:fontcolor=0xffd9a0,drawtext=fontfile=$F:text='dziś':x=210-tw/2:y=50:fontsize=22:fontcolor=white,drawtext=fontfile=$F:text='po zmianie':x=630-tw/2:y=50:fontsize=22:fontcolor=white" -r 30 -c:v libx264 -crf 20 -pix_fmt yuv420p seg6/$i.mp4 </dev/null && echo "file 'seg6/$i.mp4'" >> seg6.txt || echo ZLE $kx
done <<'L'
sachiko/chod-tyl|Sachiko, chód od tyłu|1
sachiko/chod-przod|Sachiko, chód z przodu|1
ume/bieg-bok|Ume, bieg z boku|1
ume/chod-tyl|Ume, chód od tyłu|1
ume/bieg-tyl|Ume, bieg od tyłu|1
setsuko/chod-tyl|Setsuko, chód od tyłu|1
kiku/bieg-tyl|Kiku, bieg od tyłu|1
kiku/sprint-bok|Kiku, sprint z boku|1
setsuko/chod-bok|Setsuko, chód z boku|0
setsuko/stoi-przod|Setsuko, stoi|0
sachiko/q-upadek|Sachiko, upadek|0
L
ffmpeg -v error -y -f concat -safe 0 -i seg6.txt -c copy -movflags +faststart film6.mp4 </dev/null; ffprobe -v error -show_entries format=duration,size -of csv film6.mp4
rz(){ local n=$1 kx=$2 op=$3 crop=$4 r=(); shift 4; for w in "$(dz $kx)" "m6/po/$kx"; do local f=(); for k in "$@"; do f+=("$w/00$k.jpg"); done; convert "${f[@]}" -crop $crop +repage -resize x300 +append seg6/w$n-${#r[@]}.png; r+=("seg6/w$n-${#r[@]}.png"); done
convert "${r[@]}" -bordercolor black -border 2x2 -append -background black -fill '#ffd9a0' -font $F -pointsize 22 -gravity northwest -splice 0x34 -annotate +8+4 "$op   (góra: dziś, dół: po zmianie)" seg6/t$n.png; }
C=170x250+125+250
rz 01 sachiko/chod-tyl "Sachiko, chód od tyłu" $C 02 12 22 32 42 52 60
rz 02 sachiko/chod-przod "Sachiko, chód z przodu" $C 02 12 22 32 42 52 60
rz 03 sachiko/sprint-bok "Sachiko, sprint z boku" $C 01 06 10 16 21 28 33
rz 04 ume/chod-tyl "Ume, chód od tyłu" $C 02 12 22 32 42 52 60
rz 05 ume/bieg-tyl "Ume, bieg od tyłu" $C 02 08 15 22 29 36 43
rz 06 ume/bieg-przod "Ume, bieg z przodu" $C 02 08 13 22 29 35 43
rz 07 kiku/bieg-tyl "Kiku, bieg od tyłu" $C 02 08 13 24 29 39 43
rz 08 kiku/chod-bok "Kiku, chód z boku" $C 02 12 22 32 42 52 60
rz 09 setsuko/chod-tyl "Setsuko, chód od tyłu" $C 02 12 22 32 42 52 60
rz 10 setsuko/bieg-bok "Setsuko, bieg z boku" $C 02 08 15 22 29 36 43
n=11; for k in sachiko ume kiku setsuko; do rz $n $k/q-upadek "${k^}, upadek" 240x340+90+200 01 06 12 18 25 32 40; n=$((n+1)); done
for w in dzis po; do o=(); for k in sachiko ume kiku setsuko; do for s in stoi-przod/0030 q-siad/0003 q-kuca/0003 q-kuca-tyl/0003 q-trafienie/0010 q-zachwianie/0010; do o+=("$( [ $w = po ] && echo m6/po || echo m5/dzis)/$k/$s.jpg"); done; done; convert "${o[@]}" -crop 210x380+95+150 +repage -resize x260 +append seg6/p-$w.png; done
convert seg6/p-dzis.png seg6/p-po.png -append -background black -fill '#ffd9a0' -font $F -pointsize 22 -gravity northwest -splice 0x34 -annotate +8+4 "Sachiko, Ume, Kiku, Setsuko: stoi, siad, kucanie z przodu i z tyłu, trafienie, zachwianie   (góra: dziś, dół: po zmianie)" seg6/t15.png
convert seg6/t??.png -background '#101018' -append ark6.png; identify ark6.png
