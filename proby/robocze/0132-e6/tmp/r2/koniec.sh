S6=/tmp/claude-0/s/999399459739/scratchpad/0132-e6; R=/tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/r2
rm -f $R/*.koniec-all; bash $R/seria2.sh; bash $R/fin.sh
ffmpeg -y -v error -framerate 30 -i $S6/tmp/klatki/02-0/%04d.jpg -framerate 30 -i $S6/tmp/klatki/02-1/%04d.jpg -filter_complex hstack -pix_fmt yuv420p -crf 23 $R/f2.mp4
ffmpeg -y -v error -framerate 30 -i $S6/tmp/klatki/03-0/%04d.jpg -framerate 30 -i $S6/tmp/klatki/03-1/%04d.jpg -filter_complex hstack -pix_fmt yuv420p -crf 23 $R/f3.mp4
printf "file $R/f2.mp4\nfile $R/f3.mp4\n" > $R/f.txt; ffmpeg -y -v error -f concat -safe 0 -i $R/f.txt -c copy $S6/chod.mp4
python3 -I $R/ark2-gen.py /usr/share/fonts/truetype/dejavu/DejaVuSans.ttf > $R/ark2.log 2>&1
cd /home/user/SpinalTap/.claude/worktrees/mori-atlas; /home/user/bin/seki-heavy timeout 900 pnpm --filter @seki/app exec vite build --outDir $S6/dist-po --emptyOutDir > $R/build.log 2>&1 && git rev-parse HEAD > $S6/dist-po.sha; echo k > $R/wszystko.koniec
