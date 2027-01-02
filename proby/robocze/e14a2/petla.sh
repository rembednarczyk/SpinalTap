cd /tmp/claude-0/s/999399459739/scratchpad/e14a2; python3 szybki.py && python3 plik.py po && bash orto.sh pod-po && python3 zloz.py k-cale.png cale pod-po && python3 zloz.py k-gora.png gora pod-po && python3 zloz.py k-nogi.png nogi pod-po
python3 -c "
from PIL import Image
W='/root/wzor-seki/e14a2/';a=[Image.open(W+f'k-{k}.png') for k in('cale','gora','nogi')]
g=Image.new('RGB',(1600,sum(i.height for i in a)));y=0
for i in a: g.paste(i,(0,y));y+=i.height
g.save(W+'k.png')"
