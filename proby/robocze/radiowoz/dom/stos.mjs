const r = await (await fetch("http://127.0.0.1:9229/json")).json();
const ws = new WebSocket(r[0].webSocketDebuggerUrl); let id = 0;
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === "Debugger.paused") { console.log(d.params.callFrames.slice(0, 14).map((f) => f.functionName + " " + f.url.split("/").pop() + ":" + f.location.lineNumber).join("\n")); ws.send(JSON.stringify({ id: ++id, method: "Debugger.resume" })); setTimeout(() => process.exit(), 200); } };
ws.onopen = () => { for (const method of ["Debugger.enable", "Debugger.pause"]) ws.send(JSON.stringify({ id: ++id, method })); };
setTimeout(() => process.exit(1), 8000);
