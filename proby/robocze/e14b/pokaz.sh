W=/root/wzor-seki/e14b/po-poprawkach; python3 -I lat.py $W/cz-bluzka.vrm $W/cz-lat.vrm && bash orto3.sh cz-lat; python3 -I - <<'P'
from PIL import Image
W='/root/wzor-seki/e14b/po-poprawkach/';a=Image.open(W+'orto-cz-lat/orto.png').convert('RGB');g=Image.new('RGB',(1200,720))
g.paste(a.crop((220,490,420,580)).resize((1200,540),0).crop((0,0,1200,360)),(0,0));g.paste(a.crop((1920+220,490,1920+420,580)).resize((1200,540),0).crop((0,100,1200,460)),(0,360));g.save(W+'z.png')
P
