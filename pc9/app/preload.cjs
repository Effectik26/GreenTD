const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("vale", {
  listen: (fn) => {
    ipcRenderer.on("game:event", (_event, data) => fn(data));
  },
  profile: (op, arg) => ipcRenderer.invoke("game:profile", op, arg),
  send: (m) => ipcRenderer.send("game:send", m),
  copy: (s) => ipcRenderer.invoke("game:copy", s),
  window: (action) => ipcRenderer.send("game:window", action),
});
