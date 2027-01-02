import json,sys
J=json.load(open('J.json'))
k=sys.argv[1];a,b,st=map(int,sys.argv[2:5]);F=J[k];print(k)
f=lambda p:' '.join(f'{v:+.2f}' for v in p)
for i in range(a,b,st):print(i,f'{(i-9)/30:.2f}','bio',f(F[i][0]),'glo',f(F[i][5]),'| L kol',f(F[i][55]),'pal',f(F[i][57]),'| P kol',f(F[i][60]),'pal',f(F[i][62]))
