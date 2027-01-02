from see import *
P=bare()
Image.fromarray(np.hstack([view(g,P,x,size=(1000,1500)) for x in(0,180)])).save('/root/wzor-seki/e14a/_p.png')
