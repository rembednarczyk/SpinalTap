cd /tmp/claude-0/s/999399459739/scratchpad/pm/koi2
for n in 6 7 8; do [ -f f$n/171.png ] && { ffmpeg -v error -y -framerate 10 -i f$n/%03d.png -c:v libx264 -pix_fmt yuv420p -crf 18 film$n.mp4; ffmpeg -v error -y -i f$n/%03d.png -vf "select='not(mod(n-6\,11))',scale=400:-1,tile=4x4" -frames:v 1 film-pasek$n.png; }; done
