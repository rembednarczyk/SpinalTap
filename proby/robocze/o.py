import sys,glob
from PIL import Image
P='/tmp/claude-0/s/999399459739/scratchpad/pm/piksele/'
O=sys.argv[1]
# twarz x4, 0.7 zwykle/skala/ostro
exec(open(O+'/w.py').read().split('O=sys')[0])
V2=['1,zwykle','0.7,zwykle','0.7,ostro','0.7,skala']
s([('deptak',300,560),('twarz',1560,130),('deptak',1380,330)],O+'/g.png',V=V2)
