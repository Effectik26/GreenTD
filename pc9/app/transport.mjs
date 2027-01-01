import net from "node:net";
import { EventEmitter } from "node:events";
import { networkInterfaces } from "node:os";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import { wireVersion } from "./public/protocol.mjs";

export const basePort = 3070;
const magic = Buffer.from("VTD" + wireVersion + "\n", "ascii");
const maxCmd = 3072,
  maxState = 1024 * 1024;
export function allowed(ip) {
  if (!net.isIPv4(ip)) return false;
  const [a, b] = ip.split(".").map(Number);
  return (
    a === 10 ||
    a === 25 ||
    a === 26 ||
    a === 127 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 169 && b === 254) ||
    (a === 100 && b >= 64 && b <= 127)
  );
}
export function addresses(port) {
  if (!port) return [];
  const list = [];
  let interfaces;
  try { interfaces=networkInterfaces(); } catch { interfaces={}; }
  for (const [name, adapters] of Object.entries(interfaces))
    for (const a of adapters || []) {
      if (a.internal || !allowed(a.address)) continue;
      const label = /radmin/i.test(name)
        ? "Radmin VPN"
        : /hamachi/i.test(name)
          ? "Hamachi"
          : name;
      list.push({
        label,
        url: a.address + ":" + port,
        rank: /radmin|hamachi/i.test(name)
          ? 0
          : /^2[56]\./.test(a.address)
            ? 1
            : 2,
      });
    }
  if (!list.length) list.push({ label: "Этот ПК", url: "127.0.0.1:" + port });
  return list.sort((a, b) => a.rank - b.rank);
}
class End extends EventEmitter {
  constructor() {
    super();
    this.readyState = 1;
    this.local = true;
    this.bufferedAmount = 0;
  }
  send(raw, cb) {
    if (this.readyState !== 1) return;
    setImmediate(() => {
      if (this.peer.readyState === 1) this.peer.emit("message", raw);
      cb?.();
    });
  }
  close(code = 1000) {
    if (this.readyState !== 1) return;
    this.readyState = this.peer.readyState = 3;
    queueMicrotask(() => {
      this.emit("close", code);
      this.peer.emit("close", code);
    });
  }
  terminate() {
    this.close();
  }
}
export function pair() {
  const a = new End(),
    b = new End();
  a.peer = b;
  b.peer = a;
  return [a, b];
}

// Binary length-prefixed messages. Only hosts can send compressed frames.
// Bound both wire lengths and decompressed snapshots, including fragmented TCP reads.
let lastText, lastPacked;
class Stream extends EventEmitter {
  constructor(tcp, host) {
    super();
    this.raw = tcp;
    this.host = host;
    this.readyState = 0;
    this.code = 1006;
    const limit = host ? maxCmd : maxState;
    let rest = Buffer.alloc(0),
      preface = false;
    tcp.setNoDelay(true);
    tcp.setKeepAlive(true, 4000);
    tcp.setTimeout(7500);
    this.connected = host;
    tcp.on("timeout", () => { this.failure = "ETIMEDOUT"; tcp.destroy(); });
    tcp.on("error", (e) => { this.failure = e.code; tcp.destroy(); });
    tcp.on("close", () => {
      this.readyState = 3;
      this.emit("close", this.code);
    });
    tcp.on("data", (chunk) => {
      rest = rest.length ? Buffer.concat([rest, chunk]) : chunk;
      if (!preface) {
        if (rest.length < magic.length) return;
        if (!rest.subarray(0, magic.length).equals(magic)) {
          this.code = 4010;
          const other = /^VTD(\d+)\n/.exec(rest.subarray(0,16).toString("ascii"));
          if (other) this.remoteVersion = other[1];
          // Reply in the existing preface format so even older clients can
          // distinguish an incompatible build from an unreachable machine.
          if (host && other) {
            this.readyState = 2;
            tcp.end(magic);
            setTimeout(() => tcp.destroy(), 800).unref();
          } else tcp.destroy();
          return;
        }
        rest = rest.subarray(magic.length);
        preface = true;
        this.readyState = 1;
        tcp.setTimeout(18000);
        if (host) tcp.write(magic);
        this.emit("open");
      }
      while (rest.length >= 5 && this.readyState === 1) {
        const n = rest.readUInt32BE(0),
          flag = rest[4];
        if (!n || n > limit || flag > 2 || (host && flag !== 0))
          return tcp.destroy();
        if (rest.length < n + 5) return;
        let body = rest.subarray(5, 5 + n);
        rest = rest.subarray(n + 5);
        if (flag === 2) {
          this.code = Number(body.toString()) || 1000;
          return tcp.destroy();
        }
        if (flag === 1) {
          try {
            body = inflateRawSync(body, { maxOutputLength: maxState });
          } catch {
            return tcp.destroy();
          }
        }
        this.emit("message", body.toString("utf8"));
      }
    });
    if (!host) tcp.once("connect", () => {
      this.connected = true;
      tcp.write(magic);
    });
  }
  get bufferedAmount() {
    return this.raw.writableLength;
  }
  send(text, done) {
    if (this.readyState !== 1) return;
    let data = Buffer.from(text);
    if (data.length > (this.host ? maxState : maxCmd)) return this.terminate();
    const zip = this.host && data.length >= 650;
    if (zip) {
      if (lastText !== text) {
        lastPacked = deflateRawSync(data, { level: 2 });
        lastText = text;
      }
      data = lastPacked;
    }
    const packet = Buffer.allocUnsafe(data.length + 5);
    packet.writeUInt32BE(data.length);
    packet[4] = zip ? 1 : 0;
    data.copy(packet, 5);
    this.raw.write(packet, done);
  }
  close(code = 1000) {
    if (this.readyState > 1) return;
    this.readyState = 2;
    this.code = code;
    if (this.host && this.raw.writable) {
      const payload = Buffer.from(String(code));
      const frame = Buffer.alloc(5 + payload.length);
      frame.writeUInt32BE(payload.length);
      frame[4] = 2;
      payload.copy(frame, 5);
      this.raw.end(frame);
    } else this.raw.end();
    setTimeout(() => this.raw.destroy(), 800).unref();
  }
  terminate() {
    this.raw.destroy();
  }
}
export function connectionError(ws, {ip,port}, opened) {
  const endpoint = ip + ":" + port;
  if (ws.remoteVersion) return "Разные версии VOIDWARD TD. Протокол хоста " + ws.remoteVersion +
    ", ваш " + wireVersion + ". Установите один и тот же клиент.";
  if (ws.failure === "ECONNREFUSED")
    return endpoint + " отклонил подключение. Проверьте, что комната открыта и порт совпадает с приглашением.";
  if (["ENETUNREACH","EHOSTUNREACH","EADDRNOTAVAIL"].includes(ws.failure))
    return "Нет маршрута до " + endpoint + ". Проверьте подключение к общей сети и адрес VPN.";
  if (["EACCES","EPERM"].includes(ws.failure))
    return "Система запретила соединение с " + endpoint + ". Проверьте разрешение для VOIDWARD-TD.exe в вашей сети.";
  if (!ws.connected) return "TCP-соединение с " + endpoint + " не установлено. Проверьте IP VPN, порт из лобби и правила входящих подключений хоста.";
  if (!opened) return "TCP " + endpoint + " доступен, но VOIDWARD TD не подтвердил протокол " + wireVersion + ". Сверьте версии игры и порт.";
  return "Связь с " + endpoint + " прервалась при входе. Проверьте, что комната ещё открыта.";
}
export function dial(ip, port) {
  if (!allowed(ip) || !Number.isInteger(port) || port < 1024 || port > 65535)
    throw Error(
      "Укажите IPv4 локальной сети, Radmin VPN или Hamachi и порт от 1024 до 65535.",
    );
  return new Stream(net.createConnection({ host: ip, port, family: 4 }), false);
}
export async function listen(accept) {
  const server = net.createServer((tcp) => {
    if (!allowed(tcp.remoteAddress)) return tcp.destroy();
    const peer = new Stream(tcp, true);
    peer.once("open", () => accept(peer));
  });
  server.maxConnections = 12;
  for (let port = basePort; port <= basePort + 20; port++) {
    try {
      await new Promise((resolve, reject) => {
        const ready = () => {
          server.off("error", fail);
          resolve();
        };
        const fail = (e) => {
          server.off("listening", ready);
          reject(e);
        };
        server.once("error", fail);
        server.once("listening", ready);
        server.listen({ host: "0.0.0.0", port, exclusive: true });
      });
      return { server, port };
    } catch (e) {
      if (!["EACCES", "EADDRINUSE"].includes(e.code)) throw e;
    }
  }
  throw Error("Нет свободного порта TCP в диапазоне 3070–3090.");
}
