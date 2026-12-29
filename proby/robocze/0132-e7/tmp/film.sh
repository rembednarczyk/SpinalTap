W=/tmp/claude-0/s/999399459739/scratchpad/0132-e7; cd $W/film-ci
ffmpeg -y -loglevel error -framerate 10 -start_number 5 -i f%03d.jpg -c:v libx264 -crf 20 -pix_fmt yuv420p -movflags +faststart $W/film-uz.mp4
ffprobe -v error -show_entries stream=width,height,nb_frames,duration -of csv=p=0 $W/film-uz.mp4
