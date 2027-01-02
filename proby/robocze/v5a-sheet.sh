# sheet.sh <dir> <od> <ile> <co> <out>
d=$1; n=$3; i=0; rm -rf /tmp/claude-0/s/999399459739/scratchpad/v5a-tmp; mkdir -p /tmp/claude-0/s/999399459739/scratchpad/v5a-tmp
for k in $(seq 0 $((n-1))); do f=$(printf "%04d" $(( $2 + k*$4 ))); cp $d/$f.jpg /tmp/claude-0/s/999399459739/scratchpad/v5a-tmp/$(printf "%03d" $k).jpg; done
ffmpeg -y -loglevel error -framerate 1 -i /tmp/claude-0/s/999399459739/scratchpad/v5a-tmp/%03d.jpg -vf "crop=iw*0.72:ih*0.8:iw*0.14:ih*0.15,scale=200:-1,drawtext=text='%{n}':x=4:y=4:fontsize=18:fontcolor=white:box=1:boxcolor=black@0.5,tile=8x$(( (n+7)/8 ))" -frames:v 1 $5
