# składa film dla użytkownika: dziś | klip | klip + ubranie ustępuje
cd /tmp/claude-0/s/999399459739/scratchpad/tulow; mkdir -p segu; F=$(fc-match -f '%{file}' 'DejaVu Sans:bold'); : > segu.txt; n=0
while IFS='|' read -r kx op petle; do n=$((n+1)); i=$(printf %02d $n); m=$(ls final2/ugin/$kx/*.jpg | wc -l); echo "file 'segu/$i.mp4'" >> segu.txt; [ $n = 6 ] || continue
ffmpeg -v error -y -framerate 30 -i klatki/dzis/$kx/%04d.jpg -framerate 30 -i final2/klip/$kx/%04d.jpg -framerate 30 -i final2/ugin/$kx/%04d.jpg -filter_complex "[0:v]format=yuv420p[a];[1:v]format=yuv420p[b];[2:v]format=yuv420p[c];[a][b][c]hstack=3,loop=loop=$petle:size=$m:start=0,pad=iw:ih+84:0:84:black,drawtext=fontfile=$F:text='$op':x=(w-tw)/2:y=10:fontsize=24:fontcolor=0xffd9a0,drawtext=fontfile=$F:text='dziś':x=210-tw/2:y=50:fontsize=22:fontcolor=white,drawtext=fontfile=$F:text='ruch z klipu':x=630-tw/2:y=50:fontsize=22:fontcolor=white,drawtext=fontfile=$F:text='klip + ubranie ustępuje':x=1050-tw/2:y=50:fontsize=22:fontcolor=white" -r 30 -c:v libx264 -crf 21 -pix_fmt yuv420p segu/$i.mp4 </dev/null || echo ZLE $kx
done <<'L'
seki/chod-przod|Seki, chód|1
seki/bieg-bok|Seki, bieg|1
seki/bieg-przod|Seki, bieg z przodu|1
seki/rusza-bok|Seki, od chodu do biegu i stop|0
hana/chod-przod|Hana, chód|1
hana/chod-przod-blisko|Hana, chód z bliska|2
hana/bieg-bok|Hana, bieg|1
hana/rusza-bok|Hana, od chodu do biegu i stop|0
kurosawa/chod-przod|Kurosawa, chód|1
kurosawa/bieg-bok|Kurosawa, bieg|1
kurosawa/sprint-bok|Kurosawa, sprint|1
kurosawa/rusza-bok|Kurosawa, od chodu do biegu i stop|0
L
ffmpeg -v error -y -f concat -safe 0 -i segu.txt -c copy -movflags +faststart film-dla-uzytkownika.mp4 </dev/null; ffprobe -v error -show_entries format=duration,size -of csv film-dla-uzytkownika.mp4
