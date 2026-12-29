cd /tmp/claude-0/s/999399459739/scratchpad/pm/koi2
cp -n ../../karp-film2/skrypty/*/*.png fk/
for n in deptak dach low; do
  echo "$n: $(ls fk/$n-*.png | wc -l) klatek"
  ffmpeg -v error -y -framerate 10 -i fk/$n-%03d.png -c:v libx264 -pix_fmt yuv420p -crf 18 film-koniec-$n.mp4
  ffmpeg -v error -y -i fk/$n-%03d.png -vf "select='not(mod(n-6\,11))',scale=400:-1,tile=4x4" -frames:v 1 film-pasek-koniec-$n.png
done
