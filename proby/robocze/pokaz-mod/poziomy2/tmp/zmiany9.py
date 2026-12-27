D='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/poziomy/'
def ed(f,*p):
    s=open(D+f).read()
    for a,b in p:
        assert s.count(a)==1,(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(D+f,'w').write(s)
ed('parametry.py',("dod('oslona_ramienia',   None,          -.001,       .002,       -.004)","dod('oslona_ramienia',   None,          -.001,      -.001,       -.004)"),
("dod('oslona_przedr',     .009,          -.001,       .001,       -.004)","dod('oslona_przedr',     .009,          -.001,       .000,       -.004)"),
("dod('szczelina_lokcia',  .160,           .084,       .016,        0.)","dod('szczelina_lokcia',  .160,           .084,       .024,        0.)"))
ed('atlas.py',("; box('skora', (.990, 0), (1, 1), 0, 'copper')",""))
s=open(D+'proteza.py').read(); print(s.count("G + .034 * ci(a)"),s.count("lu - G - .034 * ci(a)")); s=s.replace("G + .034 * ci(a)","G + .039 * ci(a)").replace("lu - G - .034 * ci(a)","lu - G - .039 * ci(a)"); open(D+'proteza.py','w').write(s)
