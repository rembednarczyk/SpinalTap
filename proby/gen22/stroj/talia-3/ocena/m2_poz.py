import numpy as np
def R(ax,d):
    a=np.radians(d);c,s=np.cos(a),np.sin(a);return np.array({'x':[[1,0,0],[0,c,-s],[0,s,c]],'y':[[c,0,s],[0,1,0],[-s,0,c]],'z':[[c,-s,0],[s,c,0],[0,0,1]]}[ax])
def B(n): return 'J_Bip_'+n
rece=lambda k:{B('L_UpperArm'):R('z',k),B('R_UpperArm'):R('z',-k)}
P={'stanie':rece(78),'stanie2':rece(-78),'sklon30':{**rece(70),B('C_Spine'):R('x',15),B('C_Chest'):R('x',15)},'sklon-':{**rece(70),B('C_Spine'):R('x',-15),B('C_Chest'):R('x',-15)},'skret40':{**rece(70),B('C_Spine'):R('y',20),B('C_Chest'):R('y',20)},'bok20':{**rece(70),B('C_Spine'):R('z',12),B('C_Chest'):R('z',12)},'rece gora':rece(60),'rece przod':{B('L_UpperArm'):R('y',80)@R('z',0),B('R_UpperArm'):R('y',-80)}}
