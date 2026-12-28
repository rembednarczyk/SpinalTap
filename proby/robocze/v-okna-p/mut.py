import subprocess,re
W='/tmp/claude-0/s/999399459739/scratchpad/v-okna-wt2/'
P='packages/persistence/src/indexed-db-store.ts';PT='packages/persistence/test/indexed-db-recovery.test.ts'
C='packages/ui/src/hud/contract-card.tsx';CT='packages/ui/test/wave1-hud.test.tsx'
F='packages/app/src/session-flow.ts';FT='packages/app/test/session-order.test.ts'
def run(ts):
    r=subprocess.run(['timeout','110','node_modules/.bin/vitest','run',*ts],cwd=W,capture_output=True,text=True)
    o=re.sub(r'\x1b\[[0-9;]*m','',r.stdout+r.stderr)
    return r.returncode,[l.strip()[:170] for l in o.splitlines() if re.match(r'\s*(FAIL|Tests |Error:)',l)][:6]
print('baza',run([PT,FT]),flush=True)
for n,f,a,b,t in [
 ('m1 zegar niegaszony po otwarciu w dalszym obrocie',P,'        timer = wait();','        wait();',PT),
 ('m2 bez zamkniecia spoznionego',P,'opening.then((db) => db.close()).catch(() => {});\n    };','opening.catch(() => {});\n    };',PT),
 ('m3 Enter pod oknem zamyka karte',C,'if (!shown || (covered && !modal)) return;','if (!shown) return;',CT),
 ('m4 15 s od nowa po oknie',C,'left.current -= performance.now() - since;','void since;',CT),
 ('m5 komunikaty czyszczone po tytule',F,'    patchUi(this.deps.session.ui, { toasts: [] });\n    this.deps.screen.set("title");','    this.deps.screen.set("title");\n    patchUi(this.deps.session.ui, { toasts: [] });',FT)]:
    if n[1] in '34': continue
    s=open(W+f).read();assert s.count(a)==1,(n,s.count(a))
    open(W+f,'w').write(s.replace(a,b))
    try: print(n,run([t]),flush=True)
    finally: open(W+f,'w').write(s)
