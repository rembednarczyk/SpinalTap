# r33o.sh "names" "frames" : r33z.png, a row a name and frame: front, side, normals, ink
python3 - "$1" "$2" <<'P'
import sys,subprocess as s; from PIL import Image
L=[(f,k) for f in sys.argv[1].split() for k in sys.argv[2].split()]; o=Image.new('RGB',(1920,480*len(L)))
for i,(f,k) in enumerate(L):
    s.run(['python3','r33tusz.py','zz-a.png','kucanie:'+k,f],check=True,stdout=s.DEVNULL); s.run(['python3','-I','zoom.py',f,'kucanie',k,'zz-b.png'],check=True)
    a,b=Image.open('zz-a.png').resize((960,480)),Image.open('zz-b.png'); o.paste(b.crop((0,0,480,480)),(0,480*i)); o.paste(b.crop((960,0,1440,480)),(480,480*i)); o.paste(a,(960,480*i))
o.resize((1440,360*len(L))).save('r33z.png')
P
