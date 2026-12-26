import sys
p='tools/blender/garments/chains.py'; s=open(p).read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r("SEAT = drape.STEPS[12]","FLAT = %s  # of its thickness the hem turned in keeps in the row the sheet folds up from\nSEAT = drape.STEPS[12]"%sys.argv[1])
r("def belly(who):",'''def flat(sheet):
    """The sheet with the hem turned in laid close behind it in the row of the belt's points: the cloth folds there over a raised thigh, and a hem that stands off
    behind the upper side of the fold came out before the lower one."""
    p, face = sheet.p, apron.face()
    near = cKDTree(p[:face]).query(p[face:])[1]
    own = near // apron.BIB[1] == ROWS[HELD - 1]
    p[face:][own] = p[near[own]] + FLAT * (p[face:][own] - p[near[own]])


def belly(who):''')
r("    pins = pinned(sheet)\n","    flat(sheet)\n    pins = pinned(sheet)\n")
open(p,'w').write(s)
