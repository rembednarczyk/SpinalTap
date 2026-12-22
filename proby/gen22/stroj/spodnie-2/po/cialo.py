from obwody import *
b=base();
for y in np.arange(.94,.19,-.03):
    a=obw(b['P'],b['T'],y);c=obw(b['P'],b['T'],y,1);print(f'{y:.2f} całość szer {a[1]:.1f} przód {a[2]:.1f} tył {a[3]:.1f} | noga obw {c[0]:.1f} szer {c[1]:.1f} p {c[2]:.1f} t {c[3]:.1f}')
