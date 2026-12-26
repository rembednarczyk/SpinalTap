from scene import *
import time
t=time.time();g=ganger(raw=True);m=ganger()+glasses_game();print('load',time.time()-t)
t=time.time();ims=[render(p,y,size=480) for p in(g,m) for y in(0,35,90)];print('render6',time.time()-t)
sheet(ims,3,D+'baza.png',['ganger.vrm surowy przod','3/4','bok','Mori dzis przod','3/4','bok'])
print([(p.name,len(p.T)) for p in g], J['nodes'][8]['name'] )
