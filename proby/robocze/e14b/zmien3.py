import sys
def sub(f,pairs):
    s=open(f).read()
    for a,b in pairs:
        assert s.count(a)==1,(s.count(a),a[:70]);s=s.replace(a,b)
    open(f,'w').write(s)
sub('sewing.py',[('row, far, many=96)','row, far, many=64)')])
sub('wardrobe.py',[
('.11), .014, .034))','.11), .018, .034))'),
('CREASES = [(.209, .0040, .4), (.194, .0035, 2.6), (.180, .0025, 4.6)]  # the folds over the hem: height, how far they stand out, where round the leg',
 'CREASES = [(.208, .0050, .5), (.193, .0045, 2.7), (.181, .0030, 4.7)]  # the folds over the hem: height, how far they stand out, where round the leg\nASLANT, REACH = .007, .9           # how much higher a fold is where it stands out most than at its sides, and how far its shade goes from there'),
('return sum(out * np.exp(-((y - at - .004 * np.cos(turns - where)) / .0055) ** 2)','return sum(out * np.exp(-((y - at - ASLANT * np.cos(turns - where)) / .0055) ** 2)'),
('turn = (where + 1.15 * k) * s','turn = (where + REACH * k) * s'),
('round_at(cloth, at - .006 + .004 * np.cos(1.15 * v), 1, 180, half)','round_at(cloth, at - .006 + ASLANT * np.cos(REACH * v), 1, 180, half)'),
('''    trousers = together([trousers, leg_ends(trousers, body, spot)])
''','''    trousers = together([trousers, leg_ends(trousers, body, spot)])
    trousers.n = np.where(trousers.p[:, 1:2] < OPEN_LEG + .012, normals(trousers.p, trousers.t), trousers.n)  # one cloth over the join
'''),
])
