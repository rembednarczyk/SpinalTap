from see import *
from PIL import Image
P=bare();v=[view(g,P,x,size=(620,1000)) for x in(0,180,45)]
b[:]=pickle.load(open('cialo-r2.pkl','rb'));Q=bare();w=[view(g,Q,x,size=(620,1000)) for x in(0,180,45)]
Image.fromarray(np.hstack([x[:,130:490] for a in zip(w,v) for x in a])).save('/root/wzor-seki/e14a/_p.png')
