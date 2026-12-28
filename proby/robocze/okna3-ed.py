import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad'); rep=__import__('importlib').import_module('okna3-lib').rep
rep('packages/app/test/import-over-ring.test.ts',[
('    return { s, ui: d.ui, stream, reads };\n','    return { s, ui: d.ui, stream, reads, render: d.render, registry: held.registry };\n'),
('''    s.intents.quitToTitle();
    expect(s.screen).toBe("title");
  });
});
''','''    s.intents.quitToTitle();
    expect(s.screen).toBe("title");
  });

  it("draws behind the title the city of the tiles there are, and the rest once its tile comes (G-2166)", async () => {
    const down = { tile: "9_0" };
    const { s, ui, reads, render, registry } = await overStart(diskPort(down));
    const slots = () => (s as unknown as { loop: { deps: { renderSync: { scenerySlots(): readonly string[] } } } }).loop.deps.renderSync.scenerySlots();
    const chunks = () => [...new Set(slots().map((k) => k.split("|")[0]!))];
    const onScreen = new Set<number>();
    const spawn = render.spawn.bind(render);
    render.spawn = (id, view, at) => (onScreen.add(id), spawn(id, view, at));
    render.clear = () => onScreen.clear();
    const frames = async (until: () => boolean) => {
      for (let i = 0; i < 400 && !until(); i++) {
        s.render(0);
        await new Promise((r) => setTimeout(r, 0));
      }
    };
    const p = s.sim.player()!;
    p.position = p.prevPosition = { x: QUAY.x, y: 0, z: QUAY.z };
    await frames(() => s.screen === "loading");
    expect(ui.getState().loading.failed).toEqual(["9_0"]);
    s.intents.quitToTitle();
    // The way to the title cleared the game's picture (G-2043).
    expect(onScreen.size).toBe(0);
    s.render(0);
    expect(onScreen.has(p.id)).toBe(true);
    const behind = chunks();
    expect(behind.length).toBeGreaterThan(5);
    expect(behind.filter((c) => !registry.holdsChunk(c))).toEqual([]);
    // Nothing more comes while the tile does not, and the frames read none of it.
    s.render(0);
    expect(chunks()).toEqual(behind);
    expect(reads).toEqual([]);
    // The tile in after all (the loading screen's ask): the city whole again behind the title.
    down.tile = "";
    await s.tiles!.bring(QUAY);
    await frames(() => chunks().some((c) => registry.tilesOfChunks([c]).includes("9_0")));
    expect(chunks().length).toBeGreaterThan(behind.length);
    expect(s.screen).toBe("title");
    expect(reads).toEqual([]);
  });
});
'''),
])
