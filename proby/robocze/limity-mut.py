import json,subprocess
p='docs/mutacje/pliki-po-awarii.json'; raw=open(p).read(); d=json.loads(raw)
M={
'awaria serwera to brak pliku':('return comesBack(status) ? new Error(why) : new FileGone(why);','return new FileGone(why);'),
'brak pliku to awaria':('return comesBack(status) ? new Error(why) : new FileGone(why);','return new Error(why);'),
'spis: błąd serwera to brak spisu':('    if (err instanceof FileGone) return {};\n    throw err;\n','    if (err instanceof FileGone || /: \\d+$/.test(String(err))) return {};\n    throw err;\n'),
'spis: ucięta odpowiedź to brak spisu':('    if (err instanceof FileGone) return {};\n    throw err;\n','    return {};\n'),
'spis: zepsuty JSON to awaria':('  } catch {\n    return {};\n  }\n','  } catch (err: unknown) {\n    throw err;\n  }\n'),
'ubranie bez ponowienia':('        if (!template) return void this.wait(who, w, id, name);\n','        if (!template) return;\n'),
}
for m in d['mutacje']:
    if m['nazwa'] in M: m['tekst'],m['zamiana']=M[m['nazwa']]
new=json.dumps(d,ensure_ascii=False,indent=2)+'\n'
open(p,'w').write(new)
MF='packages/engine/src/renderer/model-fetch.ts'; FR='packages/engine/src/file-retry.ts'; PS='packages/engine/src/renderer/preview-stage.ts'; GW='packages/engine/src/renderer/garment-wear.ts'; MM='packages/app/src/model-manifest.ts'
L=[]
def a(n,f,t,z): L.append({'nazwa':n,'plik':f,'tekst':t,'zamiana':z,'oczekiwanie':'pada'})
for nm,v in(('START',180_000),('IDLE',30_000),('TIMEOUT',120_000)):
    s=f'MODEL_FETCH_{nm}_MS = {v//1000}_000;'
    a(f'{nm} ×0,5',MF,s,f'MODEL_FETCH_{nm}_MS = {v//2};'); a(f'{nm} ×3',MF,s,f'MODEL_FETCH_{nm}_MS = {v*3};')
a('połączenie nie zwolnione po limicie',MF,'      abort.abort(err);\n','')
a('pobranie bez sygnału przerwania',MF,'fetch(url, { signal: abort.signal })','fetch(url)')
a('strona błędu nie zwolniona',MF,'      r.body?.cancel().catch(() => undefined);\n','')
a('zegar zostaje po końcu',MF,'    finished = true;\n    clearTimeout(timer);\n','    finished = true;\n')
a('plik gry bez limitu',FR,'  fetchBytes(url, ({ status }) => {','  fetch(url).then((r) => r.ok ? r.arrayBuffer() : Promise.reject(comesBack(r.status) ? new Error(`${url}: ${r.status}`) : new FileGone(`${url}: ${r.status}`)));\nexport const unusedFetchFile = (url: string): Promise<ArrayBuffer> =>\n  fetchBytes(url, ({ status }) => {')
a('spis zawieszony to brak spisu',MM,'    if (err instanceof FileGone) return {};\n    throw err;\n','    return {};\n')
a('menu nie pyta ponownie',PS,'    this.dressAgain();\n','')
a('menu nie patrzy na zegar',PS,' || fileRetriesOf(this.engine).waits(spec.url)) return;',') return;')
a('zamknięte menu pyta',PS,'!this.downloadFailed || !this.rect || ','!this.downloadFailed || ')
a('zamknięta scena pyta',PS,'!this.rect || !this.scene || ','!this.rect || ')
a('menu nie pamięta, że plik padł',PS,'        this.downloadFailed = true;\n','')
a('zła postać próbowana co klatkę',PS,'${fileRetriesOf(this.engine).failed(spec.url)} s','${spec.url} s')
a('kurtka na model z chwili prośby',GW,'''    w.coming.add(id);
    void this.assets
''','''    w.coming.add(id);
    const asked = w.meshes;
    void this.assets
''')
L.pop()
a('kurtka przepada po zmianie modelu',GW,'''  private bring(who: object, w: Wearer, id: SkinnedGarmentId, name: string): void {
    w.coming.add(id);
    void this.assets
      .template(id)
      .then((template) => {
        w.coming.delete(id);
        // A character gone wants nothing (`drop`).
        if (''','''  private bring(who: object, w: Wearer, id: SkinnedGarmentId, name: string): void {
    w.coming.add(id);
    const asked = w.meshes;
    void this.assets
      .template(id)
      .then((template) => {
        w.coming.delete(id);
        // A character gone wants nothing (`drop`).
        if (w.meshes !== asked || ''')
a('kurtka zdjęta w trakcie i tak przychodzi',GW,'        if (!w.meshes || !w.wanted.has(id)) return;\n','        if (!w.meshes) return;\n')
a('kurtka w drodze nie schodzi z listy',GW,'''      .then((template) => {
        w.coming.delete(id);
''','''      .then((template) => {
''')
a('założona kurtka bez zapisu, że jest na postaci',GW,'        w.worn.set(id, worn);\n','')
T=['packages/engine/test/file-limit.test.ts','packages/engine/test/model-loader.test.ts','packages/app/test/model-manifest-retry.test.ts','packages/engine/test/preview-warm.test.ts','packages/engine/test/menu-and-garment-retry.test.ts']
json.dump({'opis':'Limit czasu pobrań wszystkich plików, Seki w otwartym menu i kurtka po zmianie modelu (G-2138, G-2140, G-2141).','testy':T,'mutacje':L},open('docs/mutacje/limit-pobran.json','w'),ensure_ascii=False,indent=2)
open('docs/mutacje/limit-pobran.json','a').write('\n')
for f in('docs/mutacje/limit-pobran.json',p):
    for m in json.load(open(f))['mutacje']:
        c=open(m['plik']).read().count(m['tekst'])
        if c!=1: print(c,f,m['nazwa'])
print(len(L))
