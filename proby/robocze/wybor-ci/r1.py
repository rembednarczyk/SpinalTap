from sim2 import *
for key in ('time','cls'):
  for B in (150,200,250,300,350,400): run(B,key=key)
run(250,fill=1,fillB=60); run(250,fill=.5,fillB=60); run(250,fill=.3,fillB=30); run(250,fill=.1,fillB=30); run(250,fill=0,fillB=0)
