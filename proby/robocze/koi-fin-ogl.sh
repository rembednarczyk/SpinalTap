S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/pm/koi1
python3 $S/koi-fin-miara.py fin/k40-karp-22:po:k40 fin/k40-karp-13:po:k40 fin/s10-22:po:s10
python3 $S/koi-fin-b2.py 2>/dev/null | sed -n '1p;4p'
python3 -I - <<'P'
from PIL import Image
K='/tmp/claude-0/s/999399459739/scratchpad/pm/koi1/fin/'
o=Image.new('RGB',(1600,1385))
o.paste(Image.open(K+'s10-22.png').convert('RGB').crop((300,240,1000,400)).resize((1600,366)),(0,0))
for i,h in enumerate((22,13)): o.paste(Image.open(K+f'k40-karp-{h}.png').convert('RGB').crop((590,410,710,480)).resize((800,467),0),(i*800,366))
o.paste(Image.open(K+'k40-karp-22.png').convert('RGB').crop((440,300,940,645)).resize((800,552)),(0,833));o.paste(Image.open(K+'bruk-22.png').convert('RGB').resize((800,450)),(800,833))
o.save('/tmp/claude-0/s/999399459739/scratchpad/koi-fin-1.png')
P
