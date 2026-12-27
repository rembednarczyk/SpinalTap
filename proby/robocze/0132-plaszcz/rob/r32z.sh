# r32z.sh OUT clip frame NAME.. : zooms of the belt, a row a file
o=$1;c=$2;i=$3;shift 3;n=0; for f in "$@"; do python3 -I zoom.py $f $c $i zz-$n.png & n=$((n+1)); done; wait
python3 -c "
from PIL import Image
a=[Image.open(f'zz-{k}.png') for k in range($n)]; o=Image.new('RGB',(a[0].width,a[0].height*$n)); [o.paste(x,(0,i*a[0].height)) for i,x in enumerate(a)]; o.save('$o')"
