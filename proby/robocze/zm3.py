D='/home/user/SpinalTap/.claude/worktrees/ubranie-do-ciala/tools/blender/characters/seki/'
def r(f,a,b):
    t=open(D+f).read();assert t.count(a)==1,(f,t.count(a),a[:60]);open(D+f,'w').write(t.replace(a,b))
r('wholebody.py','def pressed(p, figure, field):\n    """How much nearer than `LEAST` under the cloth, or over it, every place of the skin is, and its way in."""','def pressed(p, figure, field, most=MOST_IN):\n    """How much nearer than `LEAST` under the cloth, or over it, every place of the skin is, and its way in."""')
r('wholebody.py','much[much > MOST_IN] = 0','much[much > most] = 0')
r('closer.py','def eased(figure, field, carried):\n    """The cloth out again where it would press the body, with all that lies on it: a wide shallow rise."""','def eased(figure, field, carried, over):\n    """The cloth out again where it would press the body, with all that lies on it: a wide shallow rise. Where the body was `over` it before, it stays."""')
r('closer.py','k = np.flatnonzero(much > .0001)','k = np.flatnonzero((much > .0001) & ~over)')
r('closer.py',"way = way * np.stack([soft(np.abs(body[:, 0]), .005, .040), 0 * much + 1, 0 * much + 1], 1)  # the two legs' ways meet in the middle\n","") if "the two legs' ways" in open(D+'closer.py').read() else 0
r('closer.py',"    nearer = Nearer(","    over = pressed(figure.plain[0], figure, field, np.inf)[0] > OVER\n    nearer = Nearer(")
r('closer.py',"'Tops', 'Accessory_01')])","'Tops', 'Accessory_01')], over)")
r('closer.py',"WIDE, TIMES, RISE","OVER = .003          # a seam lies deeper than the plain body under it: so far over the cloth the body counts as standing beside it\nWIDE, TIMES, RISE")
