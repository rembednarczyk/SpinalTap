import json,sys
for v in sys.argv[1:]:
  n=D=F=St=H=0;T=0;rows=[]
  for l in open(f"/tmp/claude-0/s/999399459739/scratchpad/dpost-r2/{v}.jsonl"):
    d=json.loads(l);n+=1;H+=d["hits"];T+=d["suma"]
    for o in d["dlugo"]:
      D+=o["dwell"]>20;F+=o["flips"]>3;St+=o["still"]>10
      rows.append((d["r"][:10]+d["r"][-4:],d["seed"],d["s"],d["mode"],o["id"],o["dwell"],o["still"],o["flips"],o["way"]))
  print(v,"biegi",n,"przy aucie >20s",D,"zawrotki>3",F,"stoi>10",St,"dotkniec",H,"suma s",round(T))
  if v==sys.argv[-1]:
    for r in sorted(rows,key=lambda r:-r[5])[:45]:print(*r)
