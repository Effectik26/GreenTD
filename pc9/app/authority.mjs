import {enableLab,labAction,labTick} from "./lab.mjs";
import { defaultMap } from "./public/playtest.mjs";
import {validMode} from "./public/curse-config.mjs";
import { merchantOpen } from "./merchant.mjs";
import { abyssPending, checkAbyssClock } from "./abyss.mjs";
import { detects } from "./public/auras.mjs";
import { invisible } from "./public/special.mjs";
import { validate } from "./public/checks.mjs";
import { encode, wireVersion } from "./public/protocol.mjs";
import { game, tick, command } from "./game.mjs";
import { levels } from "./public/data.mjs";
import {
  catalog as fields,
  available,
} from "./public/map-catalog.mjs";
import { addresses, pair, listen } from "./transport.mjs";
import { award, loadout, gauge, cap } from "./public/progression.mjs";
import { specialization } from "./public/talent-tree.mjs";
validate();
function levelOf(r, i) {
  const p = r.players[i],
    xp =
      p.profile.xp +
      (r.s && !r.lab && !r.training ? award(r.s.career[i], r.difficulty, r.s.talents[i], r.mode).xp : 0);
  return Math.max(p.profile.xp,Math.min(cap, xp));
}
function bank(r) {
  if (r.s && !r.lab && !r.training) r.players.forEach((p, i) => {
    const earned=levelOf(r,i);
    if(p.nextProfile){p.profile=p.nextProfile;delete p.nextProfile;}
    p.profile.xp=Math.max(p.profile.xp,earned);
  });
}

export async function authority(n,{steamTransport=null}={}) {
  if (![1, 2, 3, 4].includes(n)) throw Error("Некорректный размер отряда");
  const rooms = new Map(),
    clients = new Set();
  let listener,
    port = 0,
    stopped = false;
  function send(ws, x) {
    if (ws?.readyState === 1) ws.send(JSON.stringify(x));
  }
  // Bound unconfirmed frames per peer. Slow links keep only the newest pending frame.
  function flush(ws) {
    if (
      ws.readyState !== 1 ||
      !ws.pending ||
      ws.bufferedAmount > 16384 ||
      ws.inFlight.length >= 3
    )
      return;
    const { seq, text } = ws.pending;
    ws.pending = null;
    if (ws.tracked) ws.inFlight.push(seq);
    ws.send(text, (err) => {
      if (!err && ws.pending) flush(ws);
    });
  }
  // Lobby seats can be vacant. Compact before assigning simulation indices,
  // keeping each connected player's gate, token, profile and socket together.
  function compact(r) {
    r.players = r.players.filter(q => q.ws);
    r.players.forEach((q, j) => q.ws.assignIndex(j));
  }
  function startRound(r) {
    bank(r);
    r.id = crypto.randomUUID();
    r.step = 0;
    r.round++;
    r.s = game(r.players.length, {
      ...r,
      talents: r.training ? [0] : r.players.map((q) => q.profile.ranks!=null ? structuredClone(q.profile) : q.profile.learned),
      gates: r.players.map((q) => q.gate),
    });
    if(r.lab)enableLab(r.s);
    r.s.sync = true;
    for (const q of r.players) {
      q.ack = false;
      send(q.ws, { op: "matchStart", matchId: r.id });
    }
  }
  // A transaction contains only the touched rows. Do not block it behind
  // acknowledged simulation frames. If the base is stale a fresh snapshot wins.
  function purchase(r, m, i, started) {
    const s = r.s,
      fields = { gold: s.gold, serials: s.serials, totals: s.totals };
    const edits = {};
    if (m.op === "unlock")
      Object.assign(fields, {
        expanded: s.expanded,
        permits: s.permits,
        unlocked: s.unlocked,
      });
    else if (["build", "up", "sell", "ascend"].includes(m.op)) {
      edits[m.id] = s.built[m.id] ?? null;
      fields.nextTower = s.nextTower;
      if (m.op === "ascend") fields.crystals = s.crystals;
      if (m.op === "sell") fields.bags = s.bags;
    } else {
      Object.assign(fields, {
        bags: s.bags,
        items: s.items,
        transfers: s.transfers,
        transferNo: s.transferNo,
      });
      for (const [id, t] of Object.entries(s.built))
        if (t.i === i && t.slots) edits[id] = t;
    }
    const receipt = {
      op: "purchase",
      action: m.op,
      i,
      opId: m.opId,
      matchId: r.id,
      code: r.code,
      base: r.seq,
      seq: ++r.seq,
      fields,
      edits,
      ms: performance.now() - started,
    };
    const raw = JSON.stringify(receipt);
    for (const q of r.players)
      if (q.ws?.readyState === 1) {
        const peer = q.ws;
        if (peer.bufferedAmount > 16384 || peer.pending) {
          r.refresh = true;
          continue;
        }
        peer.send(raw);
        peer.latest = { seq: r.seq };
      }
  }
  function snapshot(r) {
    r.refresh = false;
    const msg = {
      op: "snapshot",
      seq: ++r.seq,
      round: r.round,
      code: r.code,
      n: r.s?.n ?? r.n,
      lan: n > 1,
      ...(steamTransport?{steam:true}:{}),
      map: r.map,
      difficulty: r.difficulty,
      mode:r.mode,
      ...(r.lab?{lab:true}:{}),
      ...(r.training?{training:true}:{}),
      matchId: r.id,
      step: r.step,
      players: r.players.map((p, i) => ({
        level: gauge(levelOf(r, i)).level,
        specialization: specialization(p.profile.ranks??{}),
        online: !!p.ws,
        id: p.id,
        name: p.name,
        gate: p.gate,
        ready: p.ready,
        ack: p.ack,
      })),
      s: r.s,
    };
    let packed;
    for (let p of r.players) {
      let ws = p.ws;
      if (!ws) continue;
      let text = (packed ??= encode(msg));
      ws.pending = { seq: r.seq, text };
      ws.latest = ws.pending;
      flush(ws);
    }
  }
  function validSettings(map, level, occupied = 1, lab=false) {
    return (
      typeof map === "string" &&
      available(map, occupied, lab) &&
      typeof level === "string" &&
      Object.hasOwn(levels, level)
    );
  }
  function accept(ws) {
    if (stopped) return ws.close(4003);
    clients.add(ws);
    ws.once("close", () => clients.delete(ws));
    let budget = 120,
      reset = performance.now();

    let r, p, i;
    ws.inFlight = [];
    ws.tracked = false;
    ws.on("error", () => ws.terminate());

    const error = (message) => send(ws, { op: "error", message });
    const seen = () => (ws.lastSeen = performance.now());
    seen();

    function acknowledge(seq) {
      if (
        ws.tracked &&
        Number.isSafeInteger(seq) &&
        ws.inFlight.includes(seq)
      ) {
        ws.inFlight = ws.inFlight.filter((n) => n > seq);
        flush(ws);
      }
    }
    ws.on("message", (raw) => {
      const now = performance.now();
      if (now - reset > 1000) {
        budget = 120;
        reset = now;
      }
      if (--budget < 0) return ws.terminate();
      let m;
      try {
        m = JSON.parse(raw);
      } catch {
        return;
      }
      if (typeof m?.op !== "string") return;
      seen();
      if (m.op === "ping" && Number.isSafeInteger(m.id)) {
        acknowledge(m.seq);
        send(ws, { op: "pong", id: m.id, seq: ws.latest?.seq });
        return;
      }
      if (!p) {
        if (!["join", "create"].includes(m.op)) return;
        if (m.wire !== wireVersion)
          return error("Используйте одну и ту же сборку клиента.");
        ws.tracked = m.wire === wireVersion;
        if (m.op === "create") {
          if (!ws.local || m.n !== n || rooms.size !== 0)
            return error("Комнату создаёт только ведущий");

          let code;
          do {
            code = crypto.randomUUID().slice(0, 5).toUpperCase();
          } while (rooms.has(code));
          const training=m.training===true;
          if(training&&n!==1)return error("Обучение доступно только одному игроку");
          const { map = defaultMap(n), difficulty = "normal", mode="classic" } = training?{map:"heart-solo",difficulty:"easy",mode:"classic"}:m;
          if (!validMode(mode)||!validSettings(map, difficulty,n))
            return error("Некорректные параметры матча");
          r = {
            code,
            round: 0,
            map,
            difficulty,
            mode,
            ...(training?{training:true}:{}),
            n: n,
            players: [],
            seq: 0,
            step: 0,
          };
          rooms.set(code, r);
        } else r = rooms.get(m.code);
        if (!r) return error("Комната не найдена");
        i = r.players.findIndex((q) => q.token === m.token);
        if (i === 0 && !ws.local) return error("Это место ведущего");
        if(steamTransport&&!ws.local&&i>=0&&r.players[i].steamPeer!==ws.peer)return error("Место принадлежит другому игроку Steam");
        if (i < 0) {
          if (m.token) return error("Место больше недоступно. Войдите заново");
          if (r.s) return error("Матч уже начался");
          const prior=steamTransport&&!ws.local?r.players.findIndex(q=>q.steamPeer===ws.peer):-1;
          if(prior>=0&&(r.players[prior].ws||Date.now()<r.players[prior].reservedUntil))return error("Место Steam уже зарезервировано. Переподключитесь.");
          i = prior>=0?prior:r.players.findIndex(
            (q, j) => j && !q.ws && Date.now() >= q.reservedUntil,
          );
          if (i < 0) i = r.players.length;
          if (i >= r.n) return error("Все места заняты");
          const gate =
            [...fields[r.map].paths.keys()].find(
              (g) => !r.players.some((q, j) => j !== i && q.gate === g),
            ) ?? -1;
          const name =
            typeof m.name === "string"
              ? m.name
                  .replace(/[^а-яёa-z0-9 _-]/gi, "")
                  .trim()
                  .slice(0, 16)
              : "";
          r.players[i] = {
            id: crypto.randomUUID(),
            profile: loadout(m.profile),
            gate,
            name: name || "Игрок " + (i + 1),
            token: crypto.randomUUID(),
            ...(steamTransport&&!ws.local?{steamPeer:ws.peer}:{}),
            ready: i === 0,
            ack: false,
          };
        }
        p = r.players[i];
        let old = p.ws;
        p.ws = ws;
        ws.assignIndex = (next) => {
          if (next === i) return;
          i = next;
          send(ws, {op: "welcome", code: r.code, i, token: p.token});
        };
        if (r.s) r.s.offline &= ~(1 << i);
        if (old && old !== ws) old.close(4001, "Session moved");
        if (!r.s && !i) p.ready = true;
        const local = ws.local && !i;
        send(ws, {
          op: "welcome",
          code: r.code,
          i,
          token: p.token,
          addresses: local ? addresses(port) : undefined,
        });
        if(r.training&&!r.s)startRound(r);
        snapshot(r);
        return;
      }
      if (p.ws !== ws) return;
      if (m.op === "leave") {
        ws.explicitLeave = true;
        ws.close(1000);
        return;
      }
      if (m.op === "received") return acknowledge(m.seq);
      if (m.op === "lab") {
        const reply=(ok,message)=>send(ws,{op:"labReply",ok,message,opId:m.opId,matchId:r.id});
        if(!ws.local||i!==0||p.ws!==ws||r.training)return reply(false,"Доступ только у ведущего вне обучения.");
        if((m.matchId??null)!==(r.id??null))return reply(false,"Матч сменился. Откройте панель заново.");
        if(m.action==="login"){
          if(m.pin!=="5291")return reply(false,"Неверный пароль");
          ws.admin=true;r.lab=true;
          if(r.s&&!r.s.lab)enableLab(r.s);
          snapshot(r);return reply(true,"Админка открыта");
        }
        if(!ws.admin||!r.lab)return reply(false,"Введите пароль");
        if(m.action==="lock"){ws.admin=false;return reply(true,"Панель заблокирована");}
        if(!r.s||r.s.sync)return reply(false,"Дождитесь старта матча");
        if(!Number.isSafeInteger(m.opId)||m.opId<=r.s.serials[0])return reply(false,"Устаревшее действие");
        if(m.action==="restart"){
          if(!r.players.every(q=>q.ws)||!validMode(m.mode))return reply(false,"Дождитесь подключения всех игроков.");
          r.mode=m.mode;startRound(r);
        }else{
          const result=labAction(r.s,m);
          if(result!==true)return reply(false,result||"Недоступно в текущем состоянии");
          r.s.serials[0]=m.opId;
        }
        snapshot(r);return reply(true,"Готово");
      }
      if (m.op === "profileLoadout") {
        const next=loadout(m.profile);
        if(r.s){
          if(!["lost","won"].includes(r.s.phase)||r.s.finale<5)return error("Таланты фиксированы до конца матча");
          // Next round only; original match receipt uses its frozen build.
          p.nextProfile=next;
        }else{
          p.profile=next;p.ready=!i && p.gate>=0;
        }
        return snapshot(r);
      }
      if (m.op === "gate" && !r.s) {
        if (
          !Number.isInteger(m.gate) ||
          m.gate < (fields[r.map].paths.length===1 ? 0 : -1) ||
          m.gate >= fields[r.map].paths.length
        )
          return error("На этой карте нет такой позиции");
        if (m.gate >= 0 && r.players.some((q) => q !== p && q.gate === m.gate))
          return error("Эти ворота уже заняты");
        p.gate = m.gate;
        p.ready = !i && p.gate >= 0;
        return snapshot(r);
      }
      if (m.op === "mode") {
        if(i!==0||r.s||r.training||!validMode(m.mode))return error("Режим выбирает ведущий в лобби");
        if(r.mode!==m.mode){r.mode=m.mode;for(const q of r.players.slice(1))q.ready=false;}
        return snapshot(r);
      }
      if (m.op === "settings") {
        if (i !== 0 || r.s || r.training)
          return error("Сменить настройки может хост в лобби");
        if (!validSettings(m.map, m.difficulty, n,r.lab))
          return error("Выберите карту для всего отряда и доступную сложность");
        if (r.map !== m.map || r.difficulty !== m.difficulty) {
          compact(r);
          r.map = m.map;
          r.n = n;
          const indices = [...fields[r.map].paths.keys()];
          for (const q of r.players)
            if (q.gate >= indices.length)
              q.gate =
                indices.find((g) => !r.players.some((p) => p.gate === g)) ?? -1;
          if (fields[r.map].paths.length===1) {
            r.players[0].gate = 0;
            r.players[0].ready = true;
          }
          r.difficulty = m.difficulty;
          for (const q of r.players.slice(1)) q.ready = false;
        }
        return snapshot(r);
      }
      if (m.op === "resync") {
        if (
          ws.latest &&
          (!ws.lastRetry || performance.now() - ws.lastRetry > 500)
        ) {
          ws.lastRetry = performance.now();
          ws.inFlight = [];
          snapshot(r);
        }
        return;
      }
      if (m.op === "clientReady" && !r.s && p.gate >= 0) {
        p.ready = true;
        send(ws, { op: "readyAck" });
      } else if (
        m.op === "start" &&
        !i &&
        !r.s &&
        r.players.filter(q => q.ws).every(
          (q) =>
            q.ws &&
            q.ready &&
            q.gate >= 0 &&
            q.gate < fields[r.map].paths.length,
        )
      ) {
        compact(r);
        startRound(r);
      } else if (m.op === "startAck" && r.id && r.id === m.matchId) {
        if (p.ack) return;
        p.ack = true;
        if (r.players.every((q) => q.ws && q.ack)) r.s.sync = false;
      } else if (!r.s || m.matchId !== r.id) return error("Матч уже изменился");
      else if (
        !i &&
        m.op === "lobby" &&
        (r.s.sync || ["lost", "won"].includes(r.s.phase))
      ) {
        r.round++;
        bank(r);
        r.s = null;
        r.id = null;
        r.step = 0;
        r.players.forEach((q, j) => {
          if (!q.ws) q.gate = -1;
          q.ready = j === 0;
          q.ack = false;
        });
      } else if (
        !i &&
        m.op === "again" &&
        ["lost", "won"].includes(r.s.phase) &&
        r.players.every((q) => q.ws)
      ) {
        startRound(r);
      } else {
        if (
          !Number.isSafeInteger(m.opId) ||
          m.opId <= r.s.serials[i] ||
          m.opId > r.s.serials[i] + 10000
        )
          return error("Операция повторена или устарела");
        if (
          ["gift", "giveItem"].includes(m.op) &&
          (!Number.isInteger(m.to) || r.players[m.to]?.ws?.readyState !== 1)
        )
          return error("Получатель вне сети");
        if (m.op === "pause" && now - (r.lastPause ?? -5000) < 700)
          return error("Повторите через мгновение");
        if (m.op === "chat" && now - (p.lastChat ?? -5000) < 350)
          return error("Сообщения отправляются слишком часто");
        const sightEdit =
          (invisible(r.s.w) || r.s.units.some(u=>u.bossSkill?.id==="veil")) &&
          ["build", "sell", "up"].includes(m.op) &&
          detects(m.op === "build" ? m : r.s.built[m.id]);
        if (!command(r.s, i, m, true))
          return error(
            r.s.paused
              ? "Матч на паузе"
              : "Действие недоступно. Проверьте цену и владельца.",
          );
        r.s.serials[i] = m.opId;
        // Publish the tower and affected enemies together, even before a pause.
        if (sightEdit || r.training) return snapshot(r);
        if (m.op === "pause") r.lastPause = now;
        if (m.op === "chat") p.lastChat = now;
        if (
          [
            "build",
            "up",
            "ascend",
            "unlock",
            "sell",
            "moveItem",
            "giveItem",
            "sellItem",
          ].includes(m.op)
        )
          return purchase(r, m, i, now);
      }
      snapshot(r);
    });
    ws.on("close", (code) => {
      if (code === 4002) ws.explicitLeave = true;
      if (p?.ws === ws) {
        p.ws = null;
        if (r.s) {
          r.s.offline |= 1 << i;
          checkAbyssClock(r.s);
        }
        p.reservedUntil = ws.explicitLeave ? 0 : Date.now() + 30000;
        p.ack = false;
        if (!r.s) {
          p.ready = false;
          if (i) p.gate = -1;
        }
        snapshot(r);
      }
    });
  }
  const merchantClock = s => merchantOpen(s) ? Math.ceil(s.merchant.until-s.elapsed-1e-6) : null;
  const abyssClock = s => abyssPending(s) ? Math.ceil(s.abyss.deadline-s.elapsed-1e-6) : null;
  const simulation = setInterval(() => {
    for (let [code, r] of rooms) {
      if (!r.players.some((p) => p.ws)) {
        if ((r.empty = (r.empty || 0) + 1) > 2400) rooms.delete(code);
        continue;
      }
      r.empty = 0;
      if (r.refresh) snapshot(r);
      if (r.s?.sync || r.s?.paused) continue;
      if(r.s?.lab&&["prep","fight"].includes(r.s.phase)){
        const steps=labTick(r.s,tick);
        r.step+=steps;
        if((r.flip=!r.flip)||r.s.phase==="won"||r.s.phase==="lost")snapshot(r);
        continue;
      }
      if (r.s?.phase === "prep") {
        const before = Math.ceil(r.s.countdown - 1e-6),
          sky = r.s.weather, abyssStatus = r.s.abyss?.status, clock = abyssClock(r.s),
          visitClock = merchantClock(r.s), buffs = r.s.merchantBuffs;
        tick(r.s);
        if (
          (r.mode==="curse"&&(r.flip=!r.flip)) ||
          sky !== r.s.weather ||
          abyssStatus !== r.s.abyss?.status || clock !== abyssClock(r.s) ||
          visitClock !== merchantClock(r.s) || buffs !== r.s.merchantBuffs ||
          before !== Math.ceil(r.s.countdown - 1e-6) ||
          r.s.phase !== "prep" ||
          r.s.pending.some(Boolean) ||
          r.s.history.some((h) => r.s.elapsed - h.at(-1)?.at < 5.6) ||
          r.s.effects.length ||
          Object.values(r.s.built).some((t) => t.disabledUntil)
        )
          snapshot(r);
      } else if (["won", "lost"].includes(r.s?.phase) && r.s.finale < 5) {
        tick(r.s);
        if ((r.flip = !r.flip) || r.s.finale === 5) snapshot(r);
      } else if (r.s?.phase == "fight") {
        tick(r.s);
        r.step++;
        if ((r.flip = !r.flip)) snapshot(r);
        else if (r.s.phase != "fight") snapshot(r);
      }
    }
  }, 50);
  const monitor = setInterval(() => {
    for (const peer of clients)
      if (!peer.local && performance.now() - peer.lastSeen > 16000)
        peer.terminate();
  }, 4000);
  if (n > 1) {
    try {
      const result = await (steamTransport?steamTransport.listen(accept):listen(accept));
      listener = result.server;
      port = result.port;
    } catch (error) {
      clearInterval(monitor);
      clearInterval(simulation);
      throw error;
    }
  }
  return {
    port,
    local() {
      if (stopped) throw Error("Матч завершён");
      const [client, host] = pair();
      accept(host);
      queueMicrotask(() => client.emit("open"));
      return client;
    },
    stop() {
      if (stopped) return;
      stopped = true;
      clearInterval(simulation);
      clearInterval(monitor);
      listener?.close();
      for (const peer of clients) peer.close(4003);
      rooms.clear();
    },
  };
}
