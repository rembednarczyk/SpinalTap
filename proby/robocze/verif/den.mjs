// ile trwa zejscie do denormali dla stanu f64/f32
for(const [T60] of [[0.1],[0.5],[1]]) for(const [n,min] of [['f64',2.2e-308],['f32',1.2e-38]]){console.log(n,'T60',T60,'s ->',(T60*(-20*Math.log10(min))/60).toFixed(1),'s od amplitudy 1')}
