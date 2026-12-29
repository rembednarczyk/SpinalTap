p='/tmp/claude-0/s/999399459739/scratchpad/reka/film-wt/tools/character-preview/src/reka-film.ts'; s=open(p).read()
a=s.index('  const who = `cialo'); b=s.index('\n',a)
s=s[:a]+'const who = ({ hana: "cialo-1", ren: "cialo-2", fumiko: "cialo-3", kenta: "cialo-4", goro: "cialo-5", oyaji: "cialo-6", sachiko: "cialo-7", tetsu: "cialo-8" } as any)[name] ?? name;'+s[b:]
open(p,'w').write(s)
