import re,json,math,sys
for l in open(sys.argv[1]):
  m=re.match(r"\s*(walkUpper|runUpper|walkMUpper|runMUpper): .*?\"chest\":\[([^\]]*)\]",l)
  if m:
    q=list(map(float,m[2].split(',')));P=[];Y=[]
    for i in range(0,len(q),4):
      x,y,z,w=q[i:i+4]
      # os y klatki
      ux=2*(x*y-z*w);uy=1-2*(x*x+z*z);uz=2*(y*z+x*w);fx=2*(x*z+y*w);fz=1-2*(x*x+y*y)
      P.append(math.degrees(math.atan2(uz,uy)));Y.append(math.degrees(math.atan2(fx,fz)))
    print(m[1],"pochylenie klatki %.0f..%.0f skret %.0f..%.0f"%(min(P),max(P),min(Y),max(Y)))
