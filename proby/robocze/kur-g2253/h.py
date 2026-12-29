exec(open('/tmp/claude-0/s/999399459739/scratchpad/kur-g2253/a.py').read().split("if __name__")[0])
q,b=g['w181333376'];print(b['x'],b['z'],b.get('levels'),[(round(P[k].distance(q)),round(P[k].area),round(P[k].intersection(q).area)) for k in T.query(q.buffer(80))],tags['w181333376'])
xs=[p.bounds for p in P];print('zasięg obrysów',min(x[0] for x in xs),max(x[2] for x in xs),min(x[1] for x in xs),max(x[3] for x in xs))
gx=[q.bounds for q,_ in g.values()];print('zasięg mapy',min(x[0] for x in gx),max(x[2] for x in gx),min(x[1] for x in gx),max(x[3] for x in gx))
