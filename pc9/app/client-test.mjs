import { Worker } from "node:worker_threads";
import { setTimeout as sleep } from "node:timers/promises";
import assert from "node:assert/strict";
import net from "node:net";
import { legacyCap as cap } from "./public/progression.mjs";
import { basePort } from "./transport.mjs";
const live = [];
const host = "127.0.0.1";
async function until(fn, timeout = 5200) {
  const end = performance.now() + timeout;
  while (!fn()) {
    if (performance.now() > end) throw Error("timeout " + fn);
    await sleep(15);
  }
}
function listen(server, port, address = host) {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen({ port, host: address, exclusive: true }, resolve);
  });
}
async function player(name) {
  const worker = new Worker(new URL("./client.mjs", import.meta.url));
  const c = {
    msg: (m) => worker.postMessage(m),
    act: (op, x = {}) =>
      c.msg({
        type: "action",
        action: { op, name, matchId: c.m?.matchId, ...x },
      }),
    errors: [],
    rtt: [],
  };
  live.push(worker);
  worker.on("message", (m) => {
    if (m.type === "frame") {
      c.m = m.frame;
      c.msg({ type: "drawn", generation: m.generation, applied: !c.hold });
    } else if (m.type === "quality") c.rtt.push(m.rtt);
    else if (m.type === "notice") c.errors.push(m.message);
    else c[m.type] = m;
  });
  worker.postMessage({ type: "init" });
  await until(() => c.idle);
  return c;
}
const busy = net.createServer((c) => c.end());
let proxy, front;
try {
  const solo = await player("Один");
  solo.act("create", { n: 1 });
  await until(() => solo.m);
  assert.deepEqual(solo.welcome.addresses, []);
  assert.equal(solo.m.map, "solo");
  solo.act("settings", { map: "trio", difficulty: "normal" });
  await until(() => solo.m.map === "trio");
  solo.act("gate", { gate: -1 });
  await until(() => solo.m.players[0].gate === -1);
  solo.act("settings", { map: "solo", difficulty: "normal" });
  await until(
    () =>
      solo.m.map === "solo" &&
      solo.m.players[0].gate === 0 &&
      solo.m.players[0].ready,
  );
  {
  // Test the actual invitation IP through TCP before occupying the default port.
  const leadLAN = await player("Ведущий"), peerLAN = await player("Гость");
  leadLAN.act("create",{n:4});
  await until(()=>leadLAN.m);
  const [ip, rawPort] = leadLAN.welcome.addresses[0].url.split(":");
  const port = Number(rawPort);
  const {wireVersion} = await import("./public/protocol.mjs");
  const ack = await new Promise((resolve,reject)=>{
    const socket=net.connect(port,ip,()=>socket.write("VTD14\n"));
    socket.on("error",reject);
    let data="";
    socket.on("data",b=>data+=b);
    socket.setTimeout(3000,()=>socket.destroy(Error("handshake timeout")));
    socket.on("close",()=>resolve(data));
  });
  assert.equal(ack,"VTD"+wireVersion+"\n");
  peerLAN.act("join",{ip,port,code:leadLAN.m.code});
  await until(()=>peerLAN.m);
  peerLAN.act("gate",{gate:3});
  await until(()=>leadLAN.m.players[1]?.gate===3);
  peerLAN.act("clientReady");
  await until(()=>leadLAN.m.players[1].ready);
  leadLAN.act("start");
  await until(()=>peerLAN.m.s&&!peerLAN.m.s.sync);
  peerLAN.act("build",{id:60,k:0});
  await until(()=>leadLAN.m.s.built[60]);
  leadLAN.act("wave");
  await until(()=>peerLAN.m.s.units.length>=2);
  leadLAN.act("pause");
  await until(()=>leadLAN.m.s.paused && peerLAN.m.s.paused);
  assert.deepEqual(peerLAN.m.s,leadLAN.m.s);
  assert.deepEqual(peerLAN.m.s.gates,[0,3]);
  assert.equal(peerLAN.m.s.w,1);
  console.log("LAN TCP",port,ip==="127.0.0.1"?"loopback":"interface", "partial match and protocol OK");
  peerLAN.msg({type:"leave"});
  await until(()=>peerLAN.left);
  leadLAN.msg({type:"leave"});
  await until(()=>leadLAN.left);
  }
  // Occupy the same address the game binds. On Windows a loopback-only
  // listener can coexist with a wildcard listener and intercept a test guest.
  await listen(busy, basePort, "0.0.0.0");
  solo.act("start");
  await until(() => solo.m.s && !solo.m.s.sync);
  solo.act("build", { id: 0, k: 3 });
  solo.act("wave");
  await until(() => solo.m.s.units.length > 0);
  solo.msg({ type: "leave" });
  await until(() => solo.left);
  console.log("Solo, no listening port, build + combat OK");
  for (const n of [1,2,3,4]) {
    const lead = await player("Хост"), group=[lead];
    lead.act("create",{n: n===1 ? 1 : 4});
    await until(()=>lead.m);
    lead.act("settings",{map:"demo",difficulty:"normal"});
    await until(()=>lead.m.map==="demo");
    lead.act("gate",{gate:3});
    await until(()=>lead.m.players[0].gate===3);
    for(let j=1; j<(n===2 ? 3 : n); j++) {
      const guest=await player("Гость"+j);
      group.push(guest);
      const port = +lead.welcome.addresses[0].url.split(":")[1];
      assert(port > basePort, "wildcard port reservation must force the host to choose another port");
      guest.act("join",{ip:host,port,code:lead.m.code});
      await until(()=>guest.m);
      guest.act("clientReady");
    }
    if(n===2) {
      const [gone]=group.splice(1,1);
      gone.msg({type:"leave"});
      await until(()=>gone.left && !lead.m.players[1].online);
    }
    await until(()=>lead.m.players.filter(p=>p.online && p.ready).length===n);
    lead.act("start");
    await until(()=>group.every(c=>c.m.s && !c.m.s.sync));
    lead.act("wave");
    await until(()=>group.every(c=>c.m.s.units.length>=n));
    lead.act("pause");
    await until(()=>group.every(c=>c.m.s.paused));
    const gates = n===2 ? [3,1] : [3,0,1,2].slice(0,n);
    for (const [i,c] of group.entries()) {
      assert.equal(c.welcome.session.i,i);
      assert.deepEqual(c.m.s.gates,gates);
      assert.equal(c.m.s.gold.length,n);
      assert.deepEqual(c.m.s,lead.m.s);
      assert.deepEqual(c.m.s.units.slice(0,n).map(u=>u.originGate),gates);
    }
    for(const c of group.reverse()) c.msg({type:"leave"});
    await until(()=>group.every(c=>c.left));
    console.log("Demo active seats and sync OK",n);
  }
  for (const n of [2, 3]) {
    const names = ["Рунный волк", "Лист", "Эльф"].slice(0, n),
      group = [];
    for (const name of names) group.push(await player(name));
    const lead = group[0];
    lead.act("create", { n, profile: { xp: cap, learned: 20 } });
    await until(() => lead.m);
    const join = {
      ip: host,
      port: +lead.welcome.addresses[0].url.split(":")[1],
      code: lead.m.code,
    };
    for (const c of group.slice(1)) {
      c.act("join", join);
      await until(() => c.m);
      c.act("clientReady");
    }
    await until(
      () => lead.m.players.length === n && lead.m.players.every((p) => p.ready),
    );
    const map = n === 2 ? "duo" : "trio";
    assert(group.every((c) => c.m.map === map));
    const guest = group[1];
    guest.act("gate", { gate: n });
    await until(() => guest.errors.length);
    lead.act("settings", { map: "solo", difficulty: "normal" });
    await until(() => lead.errors.length);
    assert.equal(lead.m.map, map);
    lead.act("settings", { map: "pass", difficulty: "normal" });
    await until(() =>
      group.every((c) => c.m.map === "pass" && !c.m.players[1].ready),
    );
    guest.act("gate", { gate: 3 });
    await until(() => group.every((c) => c.m.players[1].gate === 3));
    lead.act("settings", { map, difficulty: "normal" });
    await until(() =>
      group.every((c) => c.m.map === map && c.m.players[1].gate === 1),
    );
    for (const c of group.slice(1)) c.act("clientReady");
    await until(() => lead.m.players.every((p) => p.ready));
    lead.act("start");
    await until(() => group.every((c) => c.m.s && !c.m.s.sync));
    group[1].act("gift", { to: 0, amount: 23, order: 1 });
    group.forEach((c, i) => c.act("build", { id: i * 20, k: 0 }));
    await until(() =>
      group.every(
        (c) => c.m.s.payments[1] === 1 && Object.keys(c.m.s.built).length === n,
      ),
    );
    lead.act("wave");
    await until(() => group.every((c) => c.m.s.units.length >= n));
    lead.act("pause");
    await until(() => group.every((c) => c.m.s.paused));
    for (const c of group) {
      assert.deepEqual(
        c.m.players.map((p) => p.name),
        names,
      );
      assert.deepEqual(c.m.s, lead.m.s);
      assert.equal(c.m.players[0].level, 50);
      assert.equal(c.m.players[1].level, 1);
      assert.deepEqual(c.m.s.talents, [20, ...Array(n - 1).fill(0)]);
      assert.equal(c.progress.receipt.id, lead.m.matchId);
      assert.equal(c.progress.receipt.c.reach, 1);
      assert.equal(c.progress.receipt.n, c === lead ? 20 : 0);
      assert.equal(c.m.s.gold[0], 236);
      assert.equal(c.m.s.gold[1], 157);
      assert.equal(c.m.s.built[20].i, 1);
    }
    lead.msg({ type: "leave" });
    await until(() => group.slice(1).every((c) => c.expired));
    console.log(
      n,
      "clients: names, gifts, builds, simulation clock, weather and full fight snapshot agree",
    );
  }
  const h = await player("Ведущий"),
    a = await player("Запад"),
    b = await player("Север"),
    d = await player("Юг");
  h.act("create", { n: 4 });
  await until(() => h.m);
  const port = +h.welcome.addresses[0].url.split(":")[1];
  assert(port > basePort);
  const join = { ip: host, port, code: h.m.code };
  a.act("join", { ...join, code: join.code === "FFFFF" ? "00000" : "FFFFF" });
  await until(() => a.failed);
  a.act("join", join);
  await until(() => a.m);
  a.act("gate", { gate: 3 });
  await until(() => h.m.players[1].gate === 3 && a.m.players[1].gate === 3);
  a.act("gate", { gate: 1 });
  await until(() => h.m.players[1].gate === 1 && a.m.players[1].gate === 1);
  proxy = net.createServer((c) => {
    const upstream = net.createConnection({ host, port });
    front = c;
    for (const [one, two] of [
      [c, upstream],
      [upstream, c],
    ]) {
      one.on("error", () => two.destroy());
      one.on("close", () => setTimeout(() => two.destroy(), 90));
      one.on("data", (chunk) =>
        setTimeout(() => {
          if (!two.destroyed) two.write(chunk);
        }, 54),
      );
    }
  });
  await listen(proxy, 0);
  b.act("join", {
    ...join,
    profile: { xp: cap, learned: 7 },
    port: proxy.address().port,
  });
  await until(() => b.m);
  assert.equal(b.welcome.session.i, 2);
  a.act("gate", { gate: 2 });
  await until(() => a.errors.length);
  d.act("join", join);
  await until(() => d.m);
  d.act("clientReady");
  b.hold = true;
  a.act("clientReady");
  b.act("clientReady");
  await until(() => h.m.players.every((p) => p.ready));
  h.act("start");
  const trio = [h, a, b, d];
  await until(() => trio.every((c) => c.m.s?.sync));
  await sleep(1300);
  assert.equal(h.m.s.countdown, 30);
  b.hold = false;
  b.msg({ type: "drawn", generation: 1, applied: true });
  await until(() => trio.every((c) => !c.m.s.sync));
  h.act("build", { id: 0, k: 0 });
  a.act("build", { id: 20, k: 7, aura: 1 });
  b.act("build", { id: 40, k: 2 });
  b.act("gift", { to: 0, amount: 20, order: 1 });
  await until(() =>
    trio.every((c) => c.m.s.built[40] && c.m.s.payments[2] === 1),
  );
  const timed = async (op, opts) => {
    const t = performance.now();
    b.receipt = null;
    b.act(op, opts);
    await until(() => b.receipt);
    const cost = performance.now() - t;
    assert.equal(b.receipt.action, op);
    console.log(
      op,
      Math.round(cost),
      "ms incl. 108 ms proxy, host",
      b.receipt.ms.toFixed(3),
      "ms, message chars",
      b.receipt.bytes,
    );
    assert(cost < 1200);
  };
  await timed("up", { id: 40 });
  await timed("sell", { id: 40 });
  await timed("unlock", { id: 50, method: "gold", cost: 80 });
  await timed("build", { id: 50, k: 0 });
  await until(() => trio.every((c) => c.m.s.built[50] && !c.m.s.built[40]));
  // Builder paid 76 + 80, recovered floor(156 * .7), then paid 80 + 57.
  assert.equal(b.m.s.gold[2], 36);
  h.act("wave");
  await until(() => trio.every((c) => c.m.s.units.length >= 3));
  d.act("pause");
  await until(() => trio.every((c) => c.m.s.paused));
  assert.deepEqual(a.m.s, b.m.s);
  assert.deepEqual(b.m.s.gold, [200, 140, 36, 240]);
  assert.equal(h.m.s.pausedBy, 3);
  a.act("pause");
  await sleep(270);
  assert(h.m.s.paused);
  a.act("chat", { text: "Проверка на паузе" });
  await until(() => b.m.s.chat.length);
  assert.equal(b.m.s.chat[0].text, "Проверка на паузе");
  await sleep(500);
  const original = b.welcome.session.token;
  front.destroy();
  await until(() => !h.m.players[2].online);
  await until(
    () =>
      h.m.players[2].online &&
      h.m.players[2].ack &&
      b.m.players[2].ack &&
      b.offline,
  );
  assert.equal(b.welcome.session.token, original);
  assert.equal(b.m.s.talents[2], 7);
  assert.equal(b.m.s.offline, 0);
  assert.equal(b.m.s.payments[2], 1);
  assert(b.rtt.some((v) => v >= 100));
  console.log(
    "4 clients, occupied port, wrong code retry, sync, pause, gifts, recovery and ping OK",
    trio.map((c) => c.rtt.map((n) => Math.round(n))),
  );
  a.act("pause");
  await until(() => !b.m.s.paused && b.m.s.units.length > 4);
  h.msg({ type: "leave" });
  await until(() => a.expired && b.expired && d.expired);
  console.log("Room closed, three guests informed OK");
} finally {
  busy.close();
  front?.destroy();
  proxy?.close();
  await Promise.all(live.map((w) => w.terminate()));
}
