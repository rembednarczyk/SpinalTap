const o={minimumFractionDigits:1,maximumFractionDigits:1};
const t=(n,f)=>{f(1000);const a=process.hrtime.bigint();for(let i=0;i<n;i++)f(i);return Number(process.hrtime.bigint()-a)/n/1000};
const cache=new Map();
const fmt=(tag,n,op)=>{const k=op?tag+JSON.stringify(op):tag;let f=cache.get(k);if(!f)cache.set(k,f=new Intl.NumberFormat(tag,op));return f.format(n)};
console.log("toFixed us",t(20000,i=>(i/10).toFixed(1)));
console.log("toLocaleString opts us",t(20000,i=>(i/10).toLocaleString("pl-PL",o)));
console.log("toLocaleString no opts us",t(20000,i=>(i/10).toLocaleString("pl-PL")));
console.log("cached us",t(20000,i=>fmt("pl-PL",i/10,o)));
