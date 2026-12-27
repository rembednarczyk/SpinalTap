def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        assert s.count(a)==1,(path,s.count(a),a[:80])
        s=s.replace(a,b)
    open(path,'w').write(s)
