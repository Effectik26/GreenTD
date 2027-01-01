import {
  readFileSync,
  writeFileSync,
  renameSync,
  mkdirSync,
  existsSync,
  copyFileSync, constants,
} from "node:fs";
import { join } from "node:path";
import { randomUUID, createHash } from "node:crypto";
import {
  createProfile, migrateV1, migrateV2, PROFILE_VERSION,
  applyReceipt, ensureCurseTalentStats,
  edit, gauge,
  loadout,
  talents,
} from "./public/progression.mjs";
import { layouts as fields } from "./public/data.mjs";
import { readCurseProfile } from "./public/curse-career.mjs";
import { readTree } from "./public/talent-tree.mjs";
import { migrateAchievements } from "./public/achievements.mjs";

const checksum = (payload) =>
  createHash("sha256").update(payload).digest("hex");
function valid(p) {
  const fresh = createProfile();
  return (
    p.version === fresh.version &&
    /^[a-f0-9-]{36}$/i.test(p.id) &&
    typeof p.name === "string" &&
    /^[а-яёa-z0-9 _-]{1,16}$/i.test(p.name) &&
    p.xp === loadout(p).xp &&
    p.learned===0 &&
    Number.isSafeInteger(p.gems) &&
    p.gems >= 0 &&
    p.done.length === talents.length &&
    p.done.every((v) => typeof v === "boolean") &&
    Object.keys(fresh.stats).every(
      (k) => Number.isSafeInteger(p.stats[k]) && p.stats[k] >= 0,
    ) &&
    p.receipts &&
    p.records
  );
}
export function openStore(dir, warning = console.warn) {
  mkdirSync(dir, { recursive: true });
  const files = ["profile.json", "profile.backup.json"].map((f) =>
    join(dir, f),
  );
  let p,
    dirty = false,
    timeout,
    protectedFormat = false;
  for (const f of files) {
    if (!existsSync(f)) continue;
    try {
      const { payload, sha256 } = JSON.parse(readFileSync(f, "utf8"));
      if (checksum(payload) !== sha256) throw Error();
      const row = JSON.parse(payload);
      if (row.version > PROFILE_VERSION) {
        protectedFormat = true;
        warning("Профиль создан более новой версией игры. Запись отключена.");
        break;
      }
      const next = row.version === 1 ? migrateV1(row) : row.version===2 ? migrateV2(row) : row;
      if (!valid(next)) throw Error();
      if (next !== row) {
        try {
          copyFileSync(f,join(dir,"profile.v"+row.version+"-"+sha256.slice(0,16)+".json"),constants.COPYFILE_EXCL);
        } catch (err) {
          if (err.code !== "EEXIST") {
            protectedFormat = true;
            warning("Не удалось сохранить копию профиля. Запись отключена.");
          }
        }
        warning("Новая система талантов · сохранены опыт и прогресс. Очков для распределения — "
          +gauge(next.xp).points+", возвращено кристаллов уникальности — "
          +((row.version===1?(next.migration?.returned??0):0)+(next.migrationTree?.returned??0))+".");
      }
      // The optional Curse sidecar is additive, safely preserving v2 profiles.
      if (next.curse != null) next.curse=readCurseProfile(next);
      // Keep the original checksummed profile before the one-time talent migration.
      if(next.curseTalentStats==null&&(next.curse||next.last?.mode==="curse")){
        try {copyFileSync(f,join(dir,"profile.pre-curse-talents-"+sha256.slice(0,16)+".json"),constants.COPYFILE_EXCL);}
        catch(err){if(err.code!=="EEXIST"){protectedFormat=true;warning("Не удалось сохранить копию профиля перед обновлением талантов. Запись отключена.");}}
      }
      ensureCurseTalentStats(next);
      // The original profile remains backed up. Normalize optional additive
      // state without erasing the valid core xp, statistics or currency.
      next.talentTree=readTree(next,gauge(next.xp).points);
      migrateAchievements(next,0);
      p = next;
      break;
    } catch {
      try {
        copyFileSync(f, f + ".damaged-" + Date.now());
      } catch {}
      warning("Повреждён файл профиля. Проверяю резервную копию.");
    }
  }
  function flush() {
    clearTimeout(timeout);
    timeout = null;
    if (!dirty || !p || protectedFormat) return;
    try {
      const payload = JSON.stringify(p),
        data = JSON.stringify({ sha256: checksum(payload), payload });
      for (const f of files) {
        writeFileSync(f + ".tmp", data, { flush: true });
        renameSync(f + ".tmp", f);
      }
      dirty = false;
    } catch {
      warning(
        "Не удалось записать профиль. Проверьте свободное место и доступ к папке игры.",
      );
    }
  }
  function save(now) {
    dirty = true;
    if (now) flush();
    else timeout ??= setTimeout(flush, 1500);
  }
  function view() {
    const { receipts, ...publicView } = p;
    return publicView;
  }
  if (p) save(true);
  return {
    flush,
    view,
    init(name) {
      if (!p) {
        p = createProfile(randomUUID(), "Странник");
        edit(p, "name", name);
        save(true);
      }
      return view();
    },
    change(op, arg) {
      if (!protectedFormat && edit(p, op, arg)) save(true);
      return view();
    },
    credit(receipt) {
      if (!p || !Object.hasOwn(fields, receipt.map) || protectedFormat) return;
      const fresh = applyReceipt(p, receipt);
      if (fresh) save(p.last.end || fresh.length > 0);
      return fresh;
    },
  };
}
