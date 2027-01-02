import sys
def sub(f,pairs):
    s=open(f).read()
    for a,b in pairs:
        assert s.count(a)==1,(s.count(a),a[:70]);s=s.replace(a,b)
    open(f,'w').write(s)
sub('sewing.py',[('''def ribbon(part, mid, wide''','''def along_edge(part, row, far, many=96):
    """The open edge `row` as evenly spaced places `far` metres into the cloth: for a line by the edge, or the seam of its binding."""
    own, at = welded(part.p)
    p, n = part.p[at][row], normals(part.p[at], own[part.t])[row]
    step = np.append(0, np.linalg.norm(np.roll(p, -1, 0) - p, axis=1).cumsum())
    even = lambda v: np.stack([np.interp(np.arange(many) * step[-1] / many, step, np.append(c, c[0])) for c in v.T], 1)
    p, n = even(p), gaussian_filter1d(even(n), 2, axis=0, mode='wrap')
    smooth = gaussian_filter1d(p, 1.5, axis=0, mode='wrap')
    into = np.cross(n, np.roll(smooth, -1, 0) - np.roll(smooth, 1, 0))  # an open edge runs with the cloth on its left
    return p + into / np.linalg.norm(into, axis=1, keepdims=True) * far


def ribbon(part, mid, wide''')])
sub('wardrobe.py',[
('[1.2620, 1.2628, 1.2660, 1.2730, 1.2860, 1.3020, 1.345, 1.40])','[1.2745, 1.2751, 1.2772, 1.2818, 1.2900, 1.3020, 1.345, 1.40])'),
('FOLDS = [','BINDING = .011                     # how wide the band round its neck is, from the edge to its seam\nFOLDS = ['),
('LOOSE = {','''LEAN = .006                        # how much narrower than its edge the boot's cuff may be at its foot, a side
GATHER = .048                      # over how much of its height the trousers' leg goes from its full width to the hem's
CREASES = [(.209, .0040, .4), (.194, .0035, 2.6), (.180, .0025, 4.6)]  # the folds over the hem: height, how far they stand out, where round the leg
LOOSE = {'''),
('import EDGE, SEAM, THICK, clipped,','import EDGE, SEAM, THICK, along_edge, clipped,'),
('''    net = wholebody.finer(net, lambda q: np.full(len(q), .034))''','''    net = wholebody.finer(net, lambda q: np.where((np.abs(edge(q)) < .016) & (np.abs(q[:, 0]) < .11), .014, .034))  # its neck is an arc, not a few straight cuts'''),
('lined(made, spot, .0016, .024)','lined(made, spot, THICK, .024)'),
('''    """The seams of the shirt's sleeves and hems, and a few folds over its waist."""''','''    """The seams of the shirt's sleeves and hems, the band round its neck, and a few folds over its waist."""'''),
('dark, fold = plain(made, c * .7), plain(made, c * .8)','edge, dark, fold = plain(made, c * .5), plain(made, c * .6), plain(made, c * .72)'),
('''    out += [ribbon(made, made.p[at][row], SEAM, dark) for row in loops(rims(own[made.t])) if len(row) > 7]  # and the line of each edge
''','''    rows = [row for row in loops(rims(own[made.t])) if len(row) > 7]
    out += [ribbon(made, along_edge(made, row, EDGE / 2), EDGE, edge) for row in rows]  # and the line of each edge
    neck = max(rows, key=lambda row: made.p[at][row][:, 1].mean())
    out.append(ribbon(made, along_edge(made, neck, BINDING), SEAM, dark))
'''),
])
