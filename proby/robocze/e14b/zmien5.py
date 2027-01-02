def sub(f,pairs):
    s=open(f).read()
    for a,b in pairs:
        assert s.count(a)==1,(s.count(a),a[:70]);s=s.replace(a,b)
    open(f,'w').write(s)
D='/home/user/SpinalTap/.claude/worktrees/e14b/tools/blender/characters/seki/'
sub(D+'sewing.py',[
('def ribbon(part, mid, wide, spot, closed=True):','def ribbon(part, mid, wide, spot, closed=True, lift=LIFT):'),
('np.tile(n, (2, 1)) * LIFT','np.tile(n, (2, 1)) * lift'),
])
sub(D+'wardrobe.py',[
('.985, .0068), (.122, .965, .045, .950, .0081), (.110, .935, .070, .920, .0054)]','.985, .0050), (.122, .965, .045, .950, .0060), (.110, .935, .070, .920, .0040)]'),
('INK = np.array([86., 81., 85.])    # the lines on it:','SEWN, CORE = .0020, .15            # the width of its seams, and how much of a fold is its dark middle\nINK = np.array([86., 81., 85.])    # the lines on it:'),
('round_at(made, HEM + .016), SEAM, dark)','round_at(made, HEM + .016), SEWN, dark)'),
('along_edge(made, neck, BINDING), SEAM, dark)','along_edge(made, neck, BINDING), SEWN, dark)'),
('lambda c: c[:, 0] > 1.1), SEAM, dark)','lambda c: c[:, 0] > 1.1), SEWN, dark)'),
('''                out.append(ribbon(made, q, wide * np.sin(np.pi * k) ** .7 + .0002, fold, False))
''','''                wide = wide * np.sin(np.pi * k) ** .7 + .0002
                out += [ribbon(made, q, wide, fold, False), ribbon(made, q, wide * CORE, dark, False, LIFT * 1.5)]
'''),
('import EDGE, SEAM, THICK,','import EDGE, LIFT, SEAM, THICK,'),
])
