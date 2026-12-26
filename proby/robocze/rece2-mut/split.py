import json,sys
src,size,pre=sys.argv[1],int(sys.argv[2]),sys.argv[3]
d=json.load(open(src));m=d['mutacje'];n=0
for i in range(0,len(m),size):
    n+=1;json.dump({**d,'mutacje':m[i:i+size]},open(f'{pre}{n}.json','w'),ensure_ascii=False,indent=1)
print(n)
