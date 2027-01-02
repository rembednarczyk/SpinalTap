import numpy as np
from scipy.interpolate import PchipInterpolator
class Curve:
    def __init__(s,table):
        s.x=np.array(list(table),float);s.f=PchipInterpolator(s.x,list(table.values()))
    def __call__(s,y): return s.f(np.clip(y,s.x[0],s.x[-1]))
