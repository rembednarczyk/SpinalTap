# filmy.sh <katalog> <numer>
cd /tmp/claude-0/s/999399459739/scratchpad/pm/koi2
ffmpeg -v error -y -framerate 10 -i $1/%03d.png -c:v libx264 -pix_fmt yuv420p -vf "crop=trunc(iw/2)*2:trunc(ih/2)*2" -crf 18 film$2.mp4
ffmpeg -v error -y -i $1/%03d.png -vf "select='not(mod(n-6\,11))',scale=400:-1,tile=4x4" -frames:v 1 film-pasek$2.png
