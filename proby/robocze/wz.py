# obwodki: przestrzelenie ponad lokalne maksimum wzoru, kierunek jasny i ciemny; kadry twarz/komputer
import sys,numpy as np
from scipy.ndimage import maximum_filter,minimum_filter,gaussian_filter
exec(open(sys.argv[1]+'/w.py').read().split('O=sys')[0].replace('import glob,os,sys',"import glob,os"))
for n in('twarz','rynek','poludnie','deptak'):
  R=np.asarray(Image.open(F[f'telefon-high-{n}-1,zwykle.png']).convert('L'),float)
  mx=maximum_filter(R,9);mn=minimum_filter(R,9)
  for v in('0.7,zwykle','0.85,skala','0.7,skala','0.6,skala'):
    A=np.asarray(Image.open(F[f'telefon-high-{n}-{v}.png']).convert('L'),float)
    g=lambda I:np.hypot(*np.gradient(I))
    e=g(R)>12
    print(n,v,'jasne>12: %.2f%%'%((A>mx+12).mean()*100),'ciemne>12: %.2f%%'%((A<mn-12).mean()*100),'ostrosc krawedzi %.2f'%(np.sort(g(A).ravel())[-A.size//20:].mean()/np.sort(g(R).ravel())[-A.size//20:].mean()))
