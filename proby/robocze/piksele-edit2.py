def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        assert s.count(a)==1,(path,a,s.count(a))
        s=s.replace(a,b)
    open(path,'w').write(s)
sub('packages/engine/src/renderer/stage.ts',[
('''  /** The player's render resolution. */
  private share = 1;
''',''),
('''    this.larger = options.pixels?.way === "upscale" ? new LargerCanvas(this.engine, () => renderScaling(options.quality, window.devicePixelRatio, this.share)) : null;
    if (options.pixels) this.setRenderResolution(1);
''','''    if (options.pixels) this.setRenderResolution(1);
    this.larger = options.pixels?.way === "upscale" ? new LargerCanvas(this.engine, 1 / Math.sqrt(options.pixels.share)) : null;
'''),
('    this.share = share;\n',''),
('if (!this.larger && Math.abs','if (Math.abs'),
])
sub('packages/engine/src/npr/fewer-pixels.ts',[
(', canvas: CanvasSize["canvas"], animated: boolean)',', canvas: CanvasSize["canvas"])'),
('animated ? grading.grain.intensity : 0','grading.grain.intensity'),
])
sub('packages/engine/src/npr/grading.ts',[('ownLast.canvas, !options.reference)','ownLast.canvas)')])
