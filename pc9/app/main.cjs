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
const title = "GreenTD · Проклятие Бездны (TEST)";
app.setName("ValeTD-CurseTest");
app.setAppUserModelId("ValeTD.CurseTest");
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
  webp: "image/webp",
  ogg: "audio/ogg",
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
    const message = [...warnings].join(" ");
    warnings.clear();
    return { profile, message };
  }
  if (inMatch) return profiles.view();
  const profile=profiles.change(op,arg);
  // Lobby changes are server-validated and revoke guest ready status.
  if(active&&op!=="name")worker?.postMessage({type:"profileLoadout",profile:require("./public/progression.mjs").loadout(profile)});
  return profile;
});
function boot() {
  const current = (worker = new Worker(path.join(__dirname, "client.mjs")));
  current.on("message", (m) => {
    if (current !== worker) return;
    if (m.type === "progress") {
      const fresh = profiles.credit(m.receipt);
      if (fresh) {
        const profile = profiles.view();
        // Talent progress can change without granting XP (builds, spins, buffs).
        emit({ type: "profile", profile, fresh });
      }
      return;
    }
    if(m.type==="matchStart")inMatch=true;
    if(m.type==="frame"){
      inMatch=!!m.frame.s;
      if(m.frame.s?.finale>=5){
        m.profile=profiles.view();
        if(finalProfileSent!==m.frame.matchId){
          finalProfileSent=m.frame.matchId;
          current.postMessage({type:"profileLoadout",profile:require("./public/progression.mjs").loadout(m.profile)});
        }
      }
    }
    if (m.type === "welcome") active = true;
    if (["expired", "left"].includes(m.type)) {
      profiles.flush();
      worker = null;
      active = false;inMatch=false;finalProfileSent=null;
      setTimeout(() => current.terminate(), 350);
    }
    emit(m);
  });
  current.on("error", (e) => {
    if (current !== worker) return;
    console.error(e.message);
    worker = null;
    active = false;inMatch=false;finalProfileSent=null;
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
  if (m.type === "action" && ["create", "join"].includes(m.action.op)) {
    const profile=profiles.init(m.action.name);
    m.action.profile=require("./public/progression.mjs").loadout(profile);
  }
  worker?.postMessage(m);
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
    const { openStore } = require("./profile-store.mjs");
    profiles = openStore(app.getPath("userData"), warn);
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
      backgroundColor: "#0b2026",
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
      worker?.terminate();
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
