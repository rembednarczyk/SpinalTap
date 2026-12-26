import sys,os,json
G='/home/user/SpinalTap/.claude/worktrees/gen-fartuch/tools/blender/garments'
sys.path[:0]=[G,G+'/../characters']
import numpy as np
import garmentcheck as gc, raster, ruch, apron, chains
D='/tmp/claude-0/s/999399459739/scratchpad/e3f3'
np.set_printoptions(precision=3,suppress=True,linewidth=170)
def poses(pk,who,name,clip): return next(iter(json.load(open(f'{D}/pozy/{pk}/{who}/{name}.json')).values()))[clip]
def spec(path): return gc.Ubrany(path).glb.json['extras']['sheets'][0]
