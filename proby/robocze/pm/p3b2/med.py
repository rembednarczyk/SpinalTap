import sys
from PIL import Image
import statistics as st
d=sys.argv[1]
B={'gora-22':{'koi mur nad lukami':(395,890-720,540,985-720),'kapsuly scianka':(105,955-720,150,1000-720),'kapsuly bok bebna':(5,1000-720,60,1040-720),'beben Koi bok':(590,930-720,620,970-720)},
'polnoc-dach-22':{'warsztat rama nad oknami':(385,1090-720,530,1098-720),'warsztat slup':(452,1105-720,461,1160-720),'golebnik mur':(205,1055-720,340,1072-720),'klinika mur':(700,1062-720,900,1066-720),'jarzmo':(1070,1060-720,1240,1095-720),'nawis lewy':(0,960-720,100,1060-720)}}
for f,bs in B.items():
    im=Image.open(f'{d}/{f}.png').convert('RGB')
    for n,b in bs.items():
        p=[.2126*r+.7152*g+.0722*c for r,g,c in im.crop(b).getdata()]
        q=sorted(p);print(f,n,'med %.1f p25 %.1f p75 %.1f'%(st.median(p),q[len(q)//4],q[3*len(q)//4]))
