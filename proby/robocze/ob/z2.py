from s import *
z=lambda n,idx,out,box,cols,w: strip(n,idx,out,box=box,cols=cols,w=w)
z('palka-stoi',[13,14,15,17,20,21],'y-palka.jpg',(40,200,240,440),3,520)
z('ganger-palka',list(range(11,26)),'y-gang.jpg',(0,90,600,500),5,320)
z('palka-bieg',list(range(11,26)),'y-palkab.jpg',(0,90,600,500),5,320)
z('palka-kuca',list(range(11,26)),'y-palkak.jpg',(0,200,600,610),5,320)
