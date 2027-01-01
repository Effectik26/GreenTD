import {makeSteamTransport} from "./steam-transport.mjs";
import { parentPort } from "node:worker_threads";
import { authority } from "./authority.mjs";
import { dial, connectionError } from "./transport.mjs";
let steamRoute=null,steamTransport=null;
let server,
  opening,
  target,
  initial,
  latestWelcome,
  latestFrame,
  attempt = 0;
// The socket and RTT clock live outside the WebGL thread. Keep only the most
// recent full state while the UI is drawing or the window is minimized.
import { decode, wireVersion } from "./public/protocol.mjs";
let opId = 0,
  awaitingAck = false,
  drawMatch,
  applied = false;
let socket,
  session,
  seq = 0,
  matchId,
  ackAt = 0;
let lastRx = 0,
  behindSince = 0,
  highest = 0,
  reconnects = 0,
  resyncs = 0,
  recovering = false,
  timer,
  watchAt = 0,
  warned = false;
let openAt = 0,
  lastReply = 0,
  lastState = 0,
  lastRetry = 0,
  lastPing = 0,
  connectingAt = 0,
  retries = 0;
let generation = 0,
  serial = 0,
  waiting = false,
  pending,
  leaving = false,
  probes = new Map(),
  history = [];
function emit(type, data = {}) {
  parentPort.postMessage({ type, ...data });
}
function send(data) {
  if (socket?.readyState !== 1) return false;
  socket.send(JSON.stringify(data));
  return true;
}
function pump() {
  if (waiting || !pending) return;
  waiting = true;
  drawMatch = pending.matchId;
  emit("frame", { generation, frame: pending });
  pending = null;
}
function probe() {
  let t = performance.now(),
    id = ++serial;
  lastPing = t;
  probes.set(id, t);
  if (probes.size > 12) probes.delete(probes.keys().next().value);
  send({ op: "ping", id, seq });
}
function retryState() {
  const now = performance.now();
  if (now - lastRetry < 900) return;
  lastRetry = now;
  resyncs++;
  send({ op: "resync" });
}
let lastReceipt = "";
function incoming(data) {
  let m;
  try {
    m = JSON.parse(data);
  } catch {
    retryState();
    return;
  }
  const now = performance.now();
  if (m?.op === "purchase") {
    if (m.matchId !== matchId || m.code !== session?.code || m.seq <= seq)
      return;
    if (!latestFrame?.s || m.base !== seq || !m.edits || !m.fields) {
      retryState();
      return;
    }
    const built = { ...latestFrame.s.built };
    for (const [id, t] of Object.entries(m.edits)) {
      if (!/^\d{1,2}$/.test(id)) return retryState();
      if (t) built[id] = t;
      else delete built[id];
    }
    const s = { ...latestFrame.s, ...m.fields, built };
    seq = m.seq;
    lastRx = lastState = now;
    opId = Math.max(opId, s.serials[session.i]);
    if (m.i === session.i)
      emit("receipt", {
        opId: m.opId,
        action: m.action,
        ms: m.ms,
        bytes: data.length,
      });
    latestFrame = pending = { ...latestFrame, seq, s };
    pump();
    return;
  }
  if (m?.op === "pong") {
    const started = probes.get(m.id);
    if (started == null) return;
    probes.delete(m.id);
    const rtt = now - started;
    lastRx = lastReply = now;
    if (!session) retries = 0;
    history.push(rtt);
    if (history.length > 5) history.shift();
    const sorted = [...history].sort((a, b) => a - b);
    if (!recovering) {
      warned = false;
      emit("quality", { rtt, median: sorted[Math.floor(sorted.length / 2)] });
    }
    // Catch even a missing final snapshot when the wave has already ended.
    if (Number.isSafeInteger(m.seq) && m.seq > seq) {
      highest = Math.max(m.seq, highest);
      if (!behindSince) behindSince = now;
      if (now - lastState > 850) retryState();
    }
    return;
  }
  if (m.op === "matchStart") { emit("matchStart",{matchId:m.matchId}); return; }
  if (m.op === "welcome") {
    lastRx = now;
    session = { code: m.code, i: m.i, token: m.token };
    initial = null;
    opening = false;
    latestWelcome = {
      session,
      addresses: server ? m.addresses : [],
      host: steamRoute ? (steamRoute.role==="host"?"Вы ведущий · Steam":"Steam · соединение с ведущим") : server
        ? server.port
          ? "Вы ведущий · TCP " + server.port
          : "Одиночный матч · без сети"
        : target.ip + ":" + target.port,
    };
    emit("welcome", latestWelcome);
    probe();
    return;
  }
  if(m.op==="labReply"){emit("labReply",{message:m.message,ok:m.ok,opId:m.opId,matchId:m.matchId});return;}
  if (m.op === "error") {
    if (!session) return fail(m.message);
    if (session && !seq) {
      session = null;
      emit("expired", { message: m.message });
      return;
    }
    emit("notice", { message: m.message });
    return;
  }
  if (
    m.op !== "snapshot" ||
    m.code !== session?.code ||
    !Number.isSafeInteger(m.seq)
  )
    return;
  if (m.seq <= seq) {
    send({ op: "received", seq: m.seq });
    return;
  }

  try {
    m = decode(m);
  } catch {
    retryState();
    return;
  }
  seq = m.seq;
  lastRx = lastState = now;
  retries = 0;
  if (seq >= highest) behindSince = 0;
  if (recovering || warned || now - (lastReply || openAt) > 3200) {
    recovering = warned = false;
    emit("receiving");
  }
  if (matchId !== m.matchId) {
    opId = 0;
    ackAt = 0;
    applied = false;
  }
  matchId = m.matchId;
  opId = Math.max(opId, m.s?.serials[session.i] || 0);
  awaitingAck = !!m.s && !m.players[session.i].ack;
  send({ op: "received", seq });
  const c = m.s?.career?.[session.i];
  if (!m.lab && !m.s?.lab && !m.training && !m.s?.training && c?.seq && lastReceipt !== m.matchId + "." + c.seq) {
    lastReceipt = m.matchId + "." + c.seq;
    emit("progress", {
      receipt: {
        id: m.matchId,
        map: m.map,
        d: m.difficulty,
        n: m.s.talents[session.i],
        c, party:m.s.n,
        ...(m.s.mode==="curse"?{mode:"curse",curse:m.s.curseCareer?.[session.i]}:{}),
      },
    });
  }
  latestFrame = pending = m;
  pump();
}
function fail(message) {
  clearTimeout(timer);
  const old = socket;
  socket = null;
  old?.close();
  server?.stop();
  steamTransport?.stop();steamTransport=null;steamRoute=null;
  server = null;
  opening = false;
  initial = null;
  emit("failed", { message });
}
function disconnect(immediate = false) {
  if (!session)
    return fail("Ведущий не отвечает. Проверьте адрес, порт и сеть.");

  if (!socket || leaving) return;
  const old = socket;
  socket = null;
  pending = null;
  old.close();
  emit("offline");
  const delay = Math.min(3500, 450 * 2 ** Math.min(3, retries++));
  timer = setTimeout(connect, immediate ? 0 : delay);
}
function connect() {
  if (leaving) return;
  clearTimeout(timer);
  generation++;
  if (session) reconnects++;
  lastRx = behindSince = highest = 0;
  recovering = warned = false;
  probes.clear();
  history = [];
  waiting = false;
  seq = 0;
  matchId = null;
  applied = awaitingAck = false;
  opId = 0;
  ackAt = 0;
  openAt = lastReply = lastState = lastRetry = lastPing = 0;
  watchAt = connectingAt = performance.now();
  let ws;
  try {
    ws = socket = server ? server.local() : steamTransport ? steamTransport.dial() : dial(target.ip, target.port);
  } catch (error) {
    return fail(error.message);
  }
  ws.on("open", () => {
    if (ws !== socket) return;
    openAt = performance.now();
    if (session) send({ op: "join", ...session, wire: wireVersion });
    else send({ ...initial, wire: wireVersion });
    emit("open", { restoring: !!session });
    probe();
  });
  ws.on("message", (text) => {
    if (ws === socket) incoming(text);
  });
  ws.on("close", (code) => {
    if (ws !== socket || leaving) return;
    if (code === 4001 || code === 4003 || code === 4010) {
      const message =
        code === 4001
          ? "Место открыто в другом клиенте"
          : code === 4003
            ? "Ведущий закрыл комнату"
            : connectionError(ws, target, openAt);
      if (!session) return fail(message);
      leaving = true;
      emit("expired", { message });
      return;
    }
    if (!session)
      return fail(steamRoute?"Не удалось подключиться к Steam-лобби. Проверьте, что ведущий ещё в комнате.":connectionError(ws, target, openAt));
    disconnect();
  });
}
async function begin(a) {
  if (opening || session || leaving) return;
  opening = true;
  const id = ++attempt;
  const name = typeof a.name === "string" ? a.name.slice(0, 16) : "";
  try {
    if(a.steam){
      steamRoute=a.steam;steamTransport=makeSteamTransport((peer,bytes)=>emit("steamSend",{peer,bytes}),{role:steamRoute.role,owner:steamRoute.owner,lobby:steamRoute.lobby,maxPeers:Math.max(1,(steamRoute.n??2)-1)});
    }
    if (a.op === "create") {
      const next = await authority(a.n,steamTransport?{steamTransport}:{});
      if (id !== attempt || leaving) {
        next.stop();
        return;
      }
      server = next;
      initial = { op: "create", n: a.n, name, profile: a.profile, ...(a.mode?{mode:a.mode}:{}), ...(a.training===true?{training:true}:{}),...(steamRoute?{map:steamRoute.map,difficulty:steamRoute.difficulty,mode:steamRoute.mode}:{} ) };
    } else {
      if (!/^[A-F0-9]{5}$/.test(a.code))
        throw Error("Нужен пятизначный код комнаты.");
      target = steamRoute?{ip:"Steam",port:0}:{ ip: a.ip, port: a.port };
      initial = { op: "join", code: a.code, name, profile: a.profile };
    }
    connect();
  } catch (error) {
    fail(error.message);
  }
}
parentPort.on("message", (m) => {
  if(m.type==="steamPacket"){steamTransport?.receive(m.peer,m.bytes);return;}
  if(m.type==="steamLost"){steamTransport?.lost(m.peer,m.code);return;}
  if(m.type==="steamClosed"){leaving=true;socket?.close(4003);server?.stop();steamTransport?.stop();emit("expired",{message:m.message||"Steam-лобби закрыто."});return;}
  if (m.type === "init") {
    if (session && latestWelcome) {
      emit("welcome", latestWelcome);
      waiting = false;
      pending = latestFrame;
      pump();
    } else emit("idle");
  } else if (m.type === "cancel" && !session) {
    attempt++;
    fail("Подключение отменено");
  } else if (m.type === "drawn" && generation === m.generation) {
    waiting = false;
    if (drawMatch && drawMatch === matchId && m.applied !== false) {
      applied = true;
      tryAck();
    }
    pump();
  } else if (m.type === "recover" && session && !leaving) {
    if (socket) disconnect(true);
    else connect();
  } else if (m.type === "leave") {
    leaving = true;
    attempt++;
    clearTimeout(timer);
    send({ op: "leave" });
    socket?.close(4002);
    server?.stop();steamTransport?.stop();
    emit("left");
  } else if(m.type==="profileLoadout"){
    if(session && socket?.readyState===1 && (!latestFrame?.s||(["lost","won"].includes(latestFrame.s.phase)&&latestFrame.s.finale>=5)))
      send({op:"profileLoadout",profile:m.profile,wire:wireVersion,matchId});
  } else if (m.type === "action") {
    if(m.action.op==="lab"&&(!server||session?.i!==0))return;
    if (["create", "join"].includes(m.action.op)) return void begin(m.action);
    if (
      !socket ||
      socket.readyState !== 1 ||
      !seq ||
      m.action.matchId !== matchId ||
      warned ||
      recovering ||
      performance.now() - (lastRx || openAt) > 3200
    ) {
      emit("notice", {
        message: "Нет связи с ведущим. Действие не отправлено.",
      });
      return;
    }
    send({ ...m.action, opId: ++opId, wire: wireVersion });
  }
});
function tryAck() {
  if (awaitingAck && applied && (!ackAt || performance.now() - ackAt >= 1100)) {
    ackAt = performance.now();
    send({ op: "startAck", matchId });
  }
}
setInterval(() => {
  if (!socket || leaving) return;
  const now = performance.now();
  if (!session && now - connectingAt > 8000)
    return fail(steamRoute?"Не удалось подключиться через Steam.":server ? "Не удалось запустить локальную комнату." : connectionError(socket, target, openAt));
  if (!openAt) {
    if (now - connectingAt > 8000) disconnect();
    return;
  }
  tryAck();
  // A suspended PC can wake up with a backlog of valid messages.
  const slept = now - watchAt > 3500;
  watchAt = now;
  if (now - lastPing >= 960) {
    probe();
    emit("stats", {
      reconnects,
      resyncs,
      seq,
      age: lastState ? now - lastState : null,
      rx: now - (lastRx || openAt),
    });
  }
  if (slept) {
    watchAt = now;
    return;
  }
  const silence = now - (lastRx || openAt);
  const lag = behindSince
    ? now - Math.max(behindSince, lastState)
    : session && !seq
      ? now - openAt
      : 0;
  if (silence > 8000 || lag > 6500) return disconnect();
  if (lag > 1800) {
    if (!recovering) emit("recovering");
    recovering = true;
    retryState();
  } else if (silence > 3200 && !warned) {
    warned = true;
    emit("waiting");
  }
}, 250);
