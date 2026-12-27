# film.sh: trzy kolumny dzis | klip | ugin, ujęcia po kolei
S=/tmp/claude-0/s/999399459739/scratchpad/tulow; cd $S; rm -f seg-*.mp4 seg.txt; F=$(fc-match -f '%{file}' 'DejaVu Sans:bold')
n=0
for k in seki hana kurosawa; do for x in chod-przod chod-bok chod-przod-blisko chod-bok-blisko bieg-przod bieg-bok bieg-tyl bieg-bok-blisko sprint-bok rusza-bok; do
n=$((n+1)); o=seg-$(printf %02d $n).mp4
ffmpeg -v error -y -framerate 30 -i klatki/dzis/$k/$x/%04d.jpg -framerate 30 -i klatki/klip/$k/$x/%04d.jpg -framerate 30 -i klatki/ugin/$k/$x/%04d.jpg -filter_complex "[0][1][2]hstack=3,pad=iw:ih+40:0:40:black,drawtext=fontfile=$F:text='dziś':x=12:y=10:fontsize=20:fontcolor=white,drawtext=fontfile=$F:text='ręce i tułów z klipu':x=432:y=10:fontsize=20:fontcolor=white,drawtext=fontfile=$F:text='to samo, ubranie ustępuje':x=852:y=10:fontsize=20:fontcolor=white,drawtext=fontfile=$F:text='$k, $x':x=12:y=h-28:fontsize=16:fontcolor=white:box=1:boxcolor=black@0.5" -c:v libx264 -crf 23 -pix_fmt yuv420p $o </dev/null || echo ZLE $k $x
echo "file '$o'" >> seg.txt
done; done
ffmpeg -v error -y -f concat -safe 0 -i seg.txt -c copy film1.mp4 </dev/null; ffprobe -v error -show_entries format=duration,size -of csv film1.mp4
