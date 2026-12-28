import re,sys
def rd(f):
    d={}
    for l in open(f):
        m=re.match(r'(\S+)/(\S+)-(\S+) (\d+) (.*)',l)
        if m: d[(m[1],m[2],m[3])]=(int(m[4]),m[5])
    return d
print(len(rd(sys.argv[1])))
