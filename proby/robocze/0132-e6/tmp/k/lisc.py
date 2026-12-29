import sys,numpy as np,runpy,pickle
sys.path[:0]=['tools/blender/characters','tools/blender/garments']
import tailor
OUT=sys.argv[2]
def f(on,tri,row,out,t):
    pickle.dump((on,tri,row,out,t),open(OUT,'wb')); print('zapisane'); sys.exit()
tailor.smoothed_leaf=f
sys.argv=['x','--card','tools/blender/characters/chars/mori/karta.json','--ubrania','koszula,buty,spodnie,fartuch','--out','/tmp/x.vrm','--baza',sys.argv[1],'--cale']
runpy.run_path('tools/blender/garments/garmentbuild.py',run_name='__main__')
