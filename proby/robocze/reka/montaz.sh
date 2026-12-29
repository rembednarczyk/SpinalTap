R=/tmp/claude-0/s/999399459739/scratchpad/reka
L(){ echo "drawtext=text='$1':x=12:y=10:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=6"; }
I=""; F=""; k=0; V=""
for n in goro ume genzo; do case $n in goro) N=Goro;; ume) N=Ume;; genzo) N=Genzo;; esac
 for w in przed po; do I="$I -framerate 30 -i $R/kl-$w/$n/%04d.jpg"; F="$F[$k:v]$(L "$N, $w")[p$k];"; k=$((k+1)); done; done
ffmpeg -y -loglevel error $I -filter_complex "${F}[p0][p1]hstack[a];[p2][p3]hstack[b];[p4][p5]hstack[c];[a][b][c]vstack=inputs=3[o]" -map "[o]" -c:v libx264 -pix_fmt yuv420p -crf 20 -movflags +faststart $R/film-uz.mp4
ffmpeg -y -loglevel error -i $R/film-uz.mp4 -vf "select='eq(n,20)+eq(n,34)+eq(n,42)+eq(n,90)+eq(n,121)+eq(n,126)+eq(n,133)+eq(n,145)',scale=760:-1,tile=2x4" -frames:v 1 -vsync 0 $R/ark.png
