import { runnerImport } from "vite";
const root=process.argv[2];
await import(root+"/tools/osm-import/src/tiles-install.ts");
const {module}=await runnerImport(root+"/packages/sim/src/content/traffic-net.ts",{root,configFile:false,logLevel:"warn"});
const c=process.cpuUsage(),t=Date.now(); module.trafficLanes(); const c1=process.cpuUsage(c),t1=Date.now(); module.trafficRoutes(); const c2=process.cpuUsage(c);
console.log(root.slice(-16),"lanes cpu",(c1.user/1e6).toFixed(2),"wall",(t1-t)/1e3,"| routes total cpu",(c2.user/1e6).toFixed(2));
