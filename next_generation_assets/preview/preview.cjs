const { app, BrowserWindow, Menu, session } = require("electron");
const path = require("node:path");
const testing = process.argv.includes("--check-preview");
app.setName("GreenTD Atelier");
for (const flag of ["disable-background-networking", "disable-component-update", "disable-sync"])
  app.commandLine.appendSwitch(flag);
if (testing) {
  app.commandLine.appendSwitch("use-angle", "swiftshader");
  app.commandLine.appendSwitch("enable-unsafe-swiftshader");
  setTimeout(() => app.exit(3), 120000).unref();
}
let win;
app.whenReady().then(async () => {
  Menu.setApplicationMenu(null);
  session.defaultSession.setPermissionRequestHandler((_, __, cb) => cb(false));
  session.defaultSession.webRequest.onBeforeRequest({ urls: ["http://*/*","https://*/*"] },
    (_, cb) => cb({ cancel: true }));
  win = new BrowserWindow({width: 1380, height: 860, minWidth: 820, minHeight: 580,
    backgroundColor: "#0d121b", webPreferences: {nodeIntegration: false, sandbox: true, contextIsolation: true}});
  win.webContents.setWindowOpenHandler(() => ({action:"deny"}));
  win.webContents.on("will-navigate", e => e.preventDefault());
  win.webContents.on("render-process-gone", () => app.exit(2));
  await win.loadFile(path.join(__dirname,"index.html"));
  if (!testing) return;
  const result = await win.webContents.executeJavaScript(`(async () => {
    const el=id=>document.getElementById(id);
    const wait=async()=>{while(el("status").textContent==="Загрузка…")await new Promise(r=>setTimeout(r,60));
      if(el("status").textContent||!el("tech").textContent||!el("action").options.length)throw Error("Model load failed")};
    if(window.registry.length!==79)throw Error("Incomplete catalog");
    await wait();
    for(const cat of ["towers","enemies","bosses","characters"]){
      el("kind").value=cat;el("kind").onchange();await wait();
      if(cat==="towers"){el("tiers").firstChild.click();await wait()}
      if(cat==="enemies"){el("lod").click();await wait()}
      el("compare").click();await wait();el("compare").click();await wait();
      el("camera").click();el("action").selectedIndex=0;el("action").onchange()
    }
    return document.querySelector("footer").textContent;
  })()`);
  app.exit(result === "House" ? 0 : 4);
}).catch(e=>{console.error(e); app.exit(1)});
app.on("window-all-closed",()=>app.quit());
