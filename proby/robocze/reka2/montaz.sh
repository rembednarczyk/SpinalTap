cd /tmp/claude-0/s/999399459739/scratchpad/reka2
L(){ echo "drawtext=text='$1':x=12:y=10:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=6"; }
for k in 0 1; do I=""; F=""; j=0; [ $k = 0 ] && T="zabity w chwycie" || T="zabity po obudzeniu"
for n in goro sabu ume; do N=${n^}; for w in main po; do [ $w = main ] && W=przed || W=po; I="$I -framerate 30 -i kl-$w/$n-$k/%04d.jpg"; F="$F[$j:v]$(L "$N, $T, $W")[p$j];"; j=$((j+1)); done; done
ffmpeg -y -loglevel error $I -filter_complex "${F}[p0][p1]hstack[a];[p2][p3]hstack[b];[p4][p5]hstack[c];[a][b][c]vstack=inputs=3[o]" -map "[o]" -c:v libx264 -pix_fmt yuv420p -crf 20 cz$k.mp4; done
printf "file cz0.mp4\nfile cz1.mp4\n" > cz.txt; ffmpeg -y -loglevel error -f concat -safe 0 -i cz.txt -c copy -movflags +faststart film-uz.mp4; ffprobe -v error -show_entries format=duration:stream=nb_frames,width,height -of csv=p=0 film-uz.mp4
