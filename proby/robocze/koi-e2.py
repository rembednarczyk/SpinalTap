def ed(p,L):
    s=open(p).read()
    for a,b in L:
        assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
    open(p,'w').write(s)
ed('carp-flight.ts',[('''  start: 2.6,
  /** By day only every third one. */
  day: 3,
''','''  start: 2.6,
'''),
('or null between two; `day`: only the rare ones of the day. */','or null between two and by day: against a grey sky it was a pale outline. */'),
('''  const minute = Math.floor(seconds / FLIGHT.every);
  if (day && minute % FLIGHT.day !== 1) return null;
''','''  if (day) return null;
  const minute = Math.floor(seconds / FLIGHT.every);
''')])
ed('koi-carp.ts',[('/** How strong the hologram is by night and by day, and its light on the street and the walls. */\nexport const HOLO_POWER = { night: 1, day: 0.45, glow: 1 } as const;',
'/** How strong the hologram is by night, its light on the street and the walls, and the daylight from which it fades to nothing at `DAY`. */\nexport const HOLO_POWER = { night: 1, glow: 1, dusk: 0.25 } as const;'),
('HOLO_POWER.night + (HOLO_POWER.day - HOLO_POWER.night) * this.daylight;','HOLO_POWER.night * Math.min(1, Math.max(0, (DAY - this.daylight) / (DAY - HOLO_POWER.dusk)));'),
('power: HOLO_POWER.glow * left','power: HOLO_POWER.glow * power * left')])
