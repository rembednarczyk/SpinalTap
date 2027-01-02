def sub(f,pairs):
    s=open(f).read()
    for a,b in pairs:
        assert s.count(a)==1,(s.count(a),a[:70]);s=s.replace(a,b)
    open(f,'w').write(s)
sub('/home/user/SpinalTap/.claude/worktrees/e14b/tools/blender/characters/seki/wardrobe.py',[
('.985, .0050), (.122, .965, .045, .950, .0060), (.110, .935, .070, .920, .0040)]','.985, .0068), (.122, .965, .045, .950, .0081), (.110, .935, .070, .920, .0054)]'),
('FOLDS = [','INK = np.array([86., 81., 85.])    # the lines on it: the sheet shading shows any lighter one of its picture paler than the cloth, or pink\nFOLDS = ['),
('edge, dark, fold = plain(made, c * .5), plain(made, c * .6), plain(made, c * .72)','dark, fold = plain(made, INK), plain(made, c * .8)'),
('EDGE / 2), EDGE, edge) for row','EDGE / 2), EDGE, dark) for row'),
])
