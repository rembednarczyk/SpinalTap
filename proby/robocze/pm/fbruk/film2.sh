#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/pm/fbruk; rm -rf kl; mkdir kl; cp zdj2/skrypty/f-przed-*/*.png zdj6/skrypty/f-po-*/*.png kl/
F=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf
ffmpeg -v error -y -framerate 10 -i kl/przed-%03d.png -framerate 10 -i kl/po-%03d.png -filter_complex "[0]drawtext=fontfile=$F:text=przed:x=10:y=10:fontsize=20:fontcolor=white:box=1:boxcolor=black@0.5[a];[1]drawtext=fontfile=$F:text=po:x=10:y=10:fontsize=20:fontcolor=white:box=1:boxcolor=black@0.5[b];[a][b]hstack,format=yuv420p" -c:v libx264 -crf 17 film-marsz2.mp4
ffprobe -v error -show_entries format=duration,size -of csv film-marsz2.mp4
