import json,sys
d=json.load(open(sys.argv[1]))
for k,r in d.items():
    f=[b for b in r['biegi'] if b['flight']]
    print('==',k,'bands',len(r['biegi']),'flights',len(f),'any under',sum(b['u']>0 for b in f),'max',max(b['u'] for b in f),'deep',max(b['deep'] for b in f),'share',round(sum(b['u']*b['n'] for b in f)/sum(b['n'] for b in f),4),'over>.45',sum(b['over']>.45 for b in f),'ends>.08',r['endsOver'],'before',r['endsOverBefore'],'far',round(r['far'],3),len(r['farAt']),'cells',r['cells'])
    for b in sorted(f,key=lambda b:-b['deep'])[:int(sys.argv[2])]: print(b)
    print(r['ends'][:int(sys.argv[2])])
