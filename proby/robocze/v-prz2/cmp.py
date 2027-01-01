S='/tmp/claude-0/s/999399459739/scratchpad/v-prz2/'
def rd(f):
    return {tuple(l.split('|')[:4]):[float(x) for x in l.split('|')[4:]] for l in open(S+f)}
a,b=rd('land-przed.txt'),rd('land-po.txt')
for k in b:
    if k not in a: continue
    x,y=a[k],b[k]
    f=' <<<' if y[0]>x[0]+.03 or y[2]<x[2]-.03 or y[4]>x[4]+.03 else ''
    if f or y[0]>.35: print(f"{'|'.join(k):48} skok {x[0]:.3f}@{x[1]:.2f} -> {y[0]:.3f}@{y[1]:.2f} | dol {x[2]:.3f} -> {y[2]:.3f}@{y[3]:.2f} | w gore {x[4]:.3f} -> {y[4]:.3f}{f}")
print(len(a),len(b))
