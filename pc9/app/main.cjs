const {
  app,
  BrowserWindow,
  protocol,
  ipcMain,
  session,
  Menu,
  dialog,
  clipboard,
} = require("electron");
const fs = require("node:fs/promises");
const path = require("node:path");
const { Worker } = require("node:worker_threads");

const origin = "vale://game";
const entry = origin + "/index.html";
const title = "VOIDWARD TD Playtest · HEART QA";
// Steam partner builds contain the explicitly reviewed, pinned native addon
// in this fixed directory. A standalone LAN build never loads an addon or
// silently uses Spacewar 480. No API keys or login credentials are needed.
let steamModule=null,steam=null,steamStarting=false,connectionOpening=false,steamReason="Steam Playtest offline · LAN / VPN",launchInvite=null;
let steamAppId=null,steamAchievementsEnabled=false,steamProgress=null,steamProgressTimer=null;
try{
 const config=JSON.parse(require("node:fs").readFileSync(path.join(__dirname,"steam-app.json"),"utf8"));
 const id=Number(config.appId),env=process.env.SteamAppId?Number(process.env.SteamAppId):id;
 if(Number.isSafeInteger(id)&&id>0&&id<=0xffffffff&&env===id&&id!==480){
   steamAppId=id;
   steamAchievementsEnabled=false;
   try{steamModule=require(path.join(__dirname,"steam-native"));steamModule.electronEnableSteamOverlay?.(true);}
   catch(e){steamReason="Steamworks-компонент не установлен в этой сборке.";steamModule=null;}
 }else if(config.appId)steamReason="AppID Steam не совпадает с конфигурацией игры.";
}catch{}
const arg=process.argv.findIndex(x=>x==="+connect_lobby");
if(arg>=0&&/^[1-9]\d{15,19}$/.test(process.argv[arg+1]??""))launchInvite=process.argv[arg+1];

app.setName("VOIDWARD TD Heart QA");
const ptPath=path.join(app.getPath("appData"),"VOIDWARD-TD-Heart-QA");
require("node:fs").mkdirSync(ptPath,{recursive:true});
app.setPath("userData",ptPath);
app.setPath("sessionData",ptPath);
app.setAppUserModelId("VOIDWARD.TD.Heart.QA");
app.commandLine.appendSwitch("disable-background-networking");
app.commandLine.appendSwitch("disable-component-update");
app.commandLine.appendSwitch("disable-sync");
protocol.registerSchemesAsPrivileged([
  {
    scheme: "vale",
    privileges: { standard: true, secure: true, supportFetchAPI: true },
  },
]);
const mime = {
  html: "text/html; charset=utf-8",
  mjs: "text/javascript; charset=utf-8",
  js: "text/javascript",
  css: "text/css",
  png: "image/png",
  glb: "model/gltf-binary",
  hdr: "application/octet-stream",
  jpg: "image/jpeg",
  bin:"application/octet-stream",webp: "image/webp",
  json: "application/json; charset=utf-8",
  ogg: "audio/ogg",
  flac: "audio/flac",
  svg: "image/svg+xml",
  woff2: "font/woff2",
};
let win,
  worker,
  active = false,
  inMatch = false,
  finalProfileSent = null,
  quitting = false;
function trusted(event) {
  return (
    win &&
    !win.isDestroyed() &&
    event.sender === win.webContents &&
    event.senderFrame === win.webContents.mainFrame &&
    event.senderFrame.url === entry
  );
}
function emit(data) {
  if (win && !win.isDestroyed() && !win.webContents.isDestroyed())
    win.webContents.send("game:event", data);
}
let profiles;
const warnings = new Set();
function warn(message) {
  warnings.add(message);
  emit({ type: "profileWarning", message });
}
ipcMain.handle("game:profile", (event, op, arg) => {
  if (!trusted(event)) return;
  if (op === "init") {
    const profile = profiles.init(arg);
    steamProgress?.observe(profile);
    const message = [...warnings].join(" ");
    warnings.clear();
    return { profile, message };
  }
  if (inMatch) return profiles.view();
  const profile=profiles.change(op,arg);
  steamProgress?.observe(profile);
  // Lobby changes are server-validated and revoke guest ready status.
  if(active&&op!=="name")worker?.postMessage({type:"profileLoadout",profile:require("./public/progression.mjs").loadout(profile)});
  return profile;
});
function boot() {
  const current = (worker = new Worker(path.join(__dirname, "client.mjs")));
  current.on("message", (m) => {
    if (current !== worker) return;
    if(m.type==="steamSend"){steam?.send(m.peer,m.bytes);return;}
    if(m.type==="failed"&&steam?.route)steam.leave();
    if (m.type === "progress") {
      const fresh = profiles.credit(m.receipt);
      if (fresh) {
        const profile = profiles.view();
        steamProgress?.observe(profile);
        // Talent progress can change without granting XP (builds, spins, buffs).
        emit({ type: "profile", profile, fresh });
      }
      return;
    }
    if(m.type==="matchStart")inMatch=true;
    if(m.type==="frame"){
      steam?.syncFrame(m.frame);
      inMatch=!!m.frame.s;
      if(m.frame.s?.finale>=5){
        m.profile=profiles.view();
        if(finalProfileSent!==m.frame.matchId){
          finalProfileSent=m.frame.matchId;
          current.postMessage({type:"profileLoadout",profile:require("./public/progression.mjs").loadout(m.profile)});
        }
      }
    }
    if (m.type === "welcome"){active=true;connectionOpening=false;}
    if(m.type==="failed")connectionOpening=false;
    if (["expired", "left"].includes(m.type)) {
      steam?.leave();
      profiles.flush();
      worker = null;
      active = false;inMatch=false;connectionOpening=false;finalProfileSent=null;
      setTimeout(() => current.terminate(), 350);
    }
    emit(m);
  });
  current.on("error", (e) => {
    if (current !== worker) return;
    console.error(e.message);
    steam?.leave();
    worker = null;
    active = false;inMatch=false;connectionOpening=false;finalProfileSent=null;
    emit({
      type: "expired",
      message: "Расчёт игры остановлен. Перезапустите матч.",
    });
  });
}
ipcMain.on("game:send", (event, m) => {
  if (
    !trusted(event) ||
    !m ||
    !["init", "action", "drawn", "recover", "cancel", "leave"].includes(m.type)
  )
    return;
  if (m.type === "action" && (!m.action || typeof m.action.op !== "string" || m.action.op==="profileLoadout"))
    return;
  if (m.type === "init" && !worker) boot();
  if(m.type==="init"&&steam&&launchInvite&&!active)emit({type:"steamInvite",id:launchInvite});
  if (m.type === "action" && ["create", "join"].includes(m.action.op)) {
    if(connectionOpening||steamStarting||steam?.route)return;
    connectionOpening=true;
    // Only game:steam may author a Steam route. Never trust renderer flags.
    delete m.action.steam;
    const profile=profiles.init(m.action.name);
    steamProgress?.observe(profile);
    m.action.profile=require("./public/progression.mjs").loadout(profile);
  }
  worker?.postMessage(m);
});
// Operations are allowlisted; renderer cannot pass raw packets or SDK methods.
ipcMain.handle("game:steam",async(event,op,arg={})=>{
 if(!trusted(event)||!["status","search","create","join","quick","invite","dismissInvite"].includes(op))return {ok:false,message:"Steam недоступен."};
 if(op==="status")return steam?{ok:true,...steam.status(),invite:steam.pendingInvite??launchInvite}:{ok:true,available:false,reason:steamReason};
 if(!steam)return {ok:false,message:steamReason};
 if(op==="dismissInvite"){steam.pendingInvite=null;launchInvite=null;return{ok:true};}
 try{
  if(op==="search"){if(steamStarting||active)return {ok:false,message:"Сначала выйдите из комнаты."};return {ok:true,lobbies:await steam.search(arg)};}
  if(op==="invite"){if(inMatch)return{ok:false,message:"Приглашения доступны до начала матча."};steam.invite();return{ok:true};}
  if(active||inMatch||connectionOpening||steamStarting||steam.route)return {ok:false,message:"Сначала выйдите из комнаты."};
  steamStarting=true;
  try{
   // AppID 480 is a shared developer sandbox, never public matchmaking.
   if(steamAppId===480&&op!=="join")arg={...arg,visibility:"private"};
   if(steamAppId===480&&op==="quick")return{ok:false,message:"Быстрая игра доступна только со своим AppID."};
   const route=op==="create"?await steam.create(arg):op==="quick"?await steam.quick(arg):await steam.join(arg.id);
   if(steamAppId===480&&route.role==="host"&&arg.visibility!=="private"){steam.leave();throw Error("Тестовый AppID: только приватные приглашения.");}
   if(!worker)boot();
   const profile=profiles.init(arg.nick);
    steamProgress?.observe(profile);
   const action=route.role==="host"?{op:"create",n:route.n,name:profile.name,profile:require("./public/progression.mjs").loadout(profile),steam:route}:{op:"join",code:route.code,name:profile.name,profile:require("./public/progression.mjs").loadout(profile),steam:route};
   launchInvite=null;connectionOpening=true;worker.postMessage({type:"action",action});return{ok:true,connecting:true};
  }finally{steamStarting=false;}
 }catch(e){if(["create","join","quick"].includes(op)){steam?.leave();connectionOpening=false;}return{ok:false,message:String(e.message??"Не удалось подключиться к Steam.")};}
});
ipcMain.handle("game:copy", (event, text) => {
  if (
    !trusted(event) ||
    typeof text !== "string" ||
    !/^\d{1,3}(?:\.\d{1,3}){3}:\d{4,5}#[0-9A-F]{5}$/.test(text)
  )
    return false;
  clipboard.writeText(text);
  return true;
});
ipcMain.on("game:window", (event, action) => {
  if (!trusted(event)) return;
  if (action === "fullscreen") win.setFullScreen(!win.isFullScreen());
  if (action === "quit") win.close();
});
app
  .whenReady()
  .then(() => {
    let profileDirectory=app.getPath("userData");
    if(steamModule&&steamAppId){
      try{
       const api=steamModule.init(steamAppId);
       if(api.utils?.getAppId?.()!==steamAppId)throw Error("Steam Playtest AppID mismatch");
       if(!api.apps?.isSubscribed?.())throw Error("Текущий аккаунт Steam не имеет доступа к приложению.");
       const {SteamService}=require("./steam-service.mjs");
       steam=new SteamService({api,SteamCallback:steamModule.SteamCallback,shutdown:steamModule.shutdown},{
         onPacket:(peer,bytes)=>worker?.postMessage({type:"steamPacket",peer,bytes}),
         onLost:(peer,code)=>worker?.postMessage({type:"steamLost",peer,code}),
         onInvite:id=>emit({type:"steamInvite",id}),
         onClosed:message=>worker?.postMessage({type:"steamClosed",message})
       });
       const {steamAccountDirectory,createSteamAchievementSync}=require("./steam-progress.mjs");
        const scoped=steamAccountDirectory(profileDirectory,steamAppId,steam.self);
        if(scoped){
          profileDirectory=scoped;
          steamProgress=createSteamAchievementSync({api,appId:steamAppId,authenticatedId:steam.self,enabled:steamAchievementsEnabled});
          if(steamProgress){steamProgressTimer=setInterval(()=>steamProgress.tick(),10000);steamProgressTimer.unref?.();}
        }
        app.on("before-quit",()=>{if(steamProgressTimer)clearInterval(steamProgressTimer);steam?.close();});
      }catch(e){steamReason="Steamworks не подключён: "+String(e.message??e).slice(0,160);try{steamModule.shutdown?.();}catch{}steam=null;}
    }
    const { openStore } = require("./profile-store.mjs");
    profiles = openStore(profileDirectory, warn);
    if(steamAppId && steamAppId!==480 && !steam)
      warn("Steam не подключён: используется отдельный локальный профиль. Для профиля Steam перезапустите игру через Steam.");

    app.on("before-quit", () => profiles.flush());
    Menu.setApplicationMenu(null);
    session.defaultSession.setPermissionRequestHandler(
      (_web, _perm, callback) => callback(false),
    );
    session.defaultSession.setPermissionCheckHandler(() => false);
    session.defaultSession.webRequest.onBeforeRequest(
      {
        urls: [
          "http://*/*",
          "https://*/*",
          "ws://*/*",
          "wss://*/*",
          "file://*/*",
        ],
      },
      (_details, cb) => cb({ cancel: true }),
    );
    protocol.handle("vale", async (request) => {
      const url = new URL(request.url),
        name = url.pathname.slice(1),
        type = mime[path.extname(name).slice(1)];
      if (
        request.method !== "GET" ||
        url.host !== "game" ||
        !type ||
        // Only the bundled Heart mesh manifest may be read as JSON.
        (type.startsWith("application/json") && name !== "heart-repair.json") ||
        !(/^[\w-]+\.[a-z0-9]+$/.test(name) ||
          /^boss-models\/boss-[0-7]\.glb$/.test(name) ||
          /^abyss-models\/(?:possessed(?:-low)?|brute|lord)\.glb$/.test(name) ||
          // Only one level of named, bundled UI WebP files. Do not relax the
          // origin check or permit arbitrary paths, other formats or traversal.
          /^(?:talent-icons|talent-backdrops|achievement-icons|talent-ui-art|talent-ui-clean)\/[\w-]+\.webp$/.test(name))
      )
        return new Response(null, { status: 404 });
      try {
        const content = await fs.readFile(path.join(__dirname, "public", name));
        return new Response(content, {
          headers: {
            "Content-Type": type,
            "X-Content-Type-Options": "nosniff",
            "Content-Security-Policy":
              "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' blob:; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'",
          },
        });
      } catch {
        return new Response(null, { status: 404 });
      }
    });
    win = new BrowserWindow({
      width: 1360,
      height: 830,
      minWidth: 1000,
      minHeight: 680,
      show: false,
      backgroundColor: "#070811",
      title,
      autoHideMenuBar: true,
      icon: path.join(__dirname, "crest.png"),
      webPreferences: {
        preload: path.join(__dirname, "preload.cjs"),
        sandbox: true,
        nodeIntegration: false,
        contextIsolation: true,
        webSecurity: true,
        backgroundThrottling: false,
        // Local bundled soundtrack should start at the title screen, without
        // requiring a click; all volume/mute/visibility rules live in the mixer.
        autoplayPolicy: "no-user-gesture-required",
        spellcheck: false,
        devTools: !app.isPackaged,
      },
    });
    win.webContents.on("will-navigate", (event, url) => {
      if (url !== entry) event.preventDefault();
    });
    win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    win.webContents.on("before-input-event", (e, input) => {
      if (
        input.type === "keyDown" &&
        !input.isAutoRepeat &&
        (input.key === "F11" || (input.alt && input.key === "Enter"))
      ) {
        e.preventDefault();
        win.setFullScreen(!win.isFullScreen());
      }
    });
    win.on("close", (e) => {
      if (!quitting && active) {
        const choice = dialog.showMessageBoxSync(win, {
          type: "question",
          title,
          buttons: ["Остаться", "Выйти"],
          defaultId: 0,
          cancelId: 0,
          message: "Выйти из игры?",
          detail: "Если вы ведущий, текущий матч завершится для всего отряда.",
        });
        e.preventDefault();
        if (choice === 1) {
          quitting = true;
          worker?.postMessage({ type: "leave" });
          setTimeout(() => win.close(), 300);
        }
      }
    });
    win.on("closed", () => {
      worker?.terminate();steam?.close();steam=null;
      app.quit();
    });
    win.once("ready-to-show", () => win.show());
    win.webContents.on("render-process-gone", () => {
      if (!quitting && !win.isDestroyed()) win.loadURL(entry);
    });
    return win.loadURL(entry);
  })
  .catch((e) => {
    console.error(e.stack);
    dialog.showErrorBox(title, e.message);
    app.exit(1);
  });
app.on("window-all-closed", () => app.quit());
