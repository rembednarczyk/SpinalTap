import sys,pickle,numpy as np
SEKI='/home/user/SpinalTap/.claude/worktrees/rysunek/tools/blender/characters/seki';sys.path.insert(0,SEKI)
import model,raster,over
from model import Part
from PIL import Image
def stan():
    d,a=pickle.load(open('/tmp/claude-0/s/999399459739/scratchpad/e14a2/stan.pkl','rb'));f=object.__new__(model.Figure);f.__dict__=d;return f,a
