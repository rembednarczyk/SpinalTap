cd /tmp/claude-0/s/999399459739/scratchpad/tulow-dom3; F=$(fc-match -f '%{file}' 'DejaVu Sans:bold'); mkdir -p seg; : > seg.txt; n=0
while IFS='|' read -r kx op; do n=$((n+1)); echo "file 'seg/$n.mp4'" >> seg.txt
ffmpeg -v error -y -framerate 30 -i klatki/dzis/$kx/%04d.jpg -framerate 30 -i klatki/po/$kx/%04d.jpg -filter_complex "[0:v]format=yuv420p[a];[1:v]format=yuv420p[b];[a][b]hstack=2,pad=iw:ih+80:0:80:black,drawbox=x=479:y=80:w=2:h=640:color=black:t=fill,drawtext=fontfile=$F:text='$op':x=(w-tw)/2:y=10:fontsize=24:fontcolor=0xffd9a0,drawtext=fontfile=$F:text='dziś':x=240-tw/2:y=46:fontsize=24:fontcolor=white,drawtext=fontfile=$F:text='po zmianie':x=720-tw/2:y=46:fontsize=24:fontcolor=white" -r 30 -c:v libx264 -crf 23 -preset slow -pix_fmt yuv420p seg/$n.mp4 </dev/null || echo ZLE $kx
done <<'L'
seki/chod-skos|Seki w kurtce, chód
seki/chod-przod|Seki w kurtce, chód z przodu
seki/bieg-skos|Seki w kurtce, bieg
seki/bieg-przod|Seki w kurtce, bieg z przodu
hebi/chod-skos|Gangster Hebi, chód
hebi/chod-przod|Gangster Hebi, chód z przodu
hebi/bieg-skos|Gangster Hebi, bieg
hebi/bieg-przod|Gangster Hebi, bieg z przodu
L
O=/tmp/claude-0/s/999399459739/scratchpad/tulow-dom2/kurtka-porownanie.mp4
ffmpeg -v error -y -f concat -safe 0 -i seg.txt -c copy -movflags +faststart $O </dev/null; ffprobe -v error -select_streams v -show_entries stream=codec_name,pix_fmt,width,height,nb_frames:format=duration,size -of default=nw=1 $O
