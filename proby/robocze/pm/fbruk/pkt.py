import sys
from PIL import Image
import numpy as np
P=[(932,600),(900,590),(1040,625),(960,650),(980,600)]
for n in sys.argv[1:]:
  i=np.asarray(Image.open(n).convert('RGB')).astype(int)
  print(n,[tuple(int(v) for v in i[y-4:y+4,x-3:x+3].mean((0,1))) for x,y in P])
