#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada; cd /home/user/SpinalTap/.claude/worktrees/obsada
node tools/animations/src/porownaj/film/film.ts /root/mixamo $S/klatki2 --obsada --ujecia 7,9,28,26,27,30,29,23,24,25 --out $S/_f3a.mp4 --ark $S/ark3.png || exit 1
python3 $S/montaz3.py || exit 1
ffmpeg -y -loglevel error -framerate 15 -i $S/ulica3/m/%04d.jpg -framerate 15 -i $S/ulica3/z/%04d.jpg -filter_complex "[0:v]fps=30,format=yuv420p,setsar=1[a];[1:v]fps=30,format=yuv420p,setsar=1[b];[a][b]concat=n=2:v=1[o]" -map "[o]" -c:v libx264 -crf 22 -movflags +faststart $S/_f3b.mp4 || exit 1
ffmpeg -y -loglevel error -i $S/_f3a.mp4 -i $S/_f3b.mp4 -filter_complex "[0:v]setsar=1,fps=30[a];[1:v]setsar=1,fps=30[b];[a][b]concat=n=2:v=1[o]" -map "[o]" -c:v libx264 -pix_fmt yuv420p -crf 22 -movflags +faststart $S/film3.mp4 && rm $S/_f3a.mp4 $S/_f3b.mp4
ffprobe -v error -show_entries stream=width,height,duration -of csv=p=0 $S/film3.mp4
