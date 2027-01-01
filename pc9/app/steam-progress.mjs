// Only trusted Electron main-process code calls these helpers. Steam account
// identity comes from the initialized native SDK, never from renderer data.
import { join } from "node:path";
import { achievementDefinitions } from "./public/achievements.mjs";

const steamId = value => {
  const id = String(value?.steamId64 ?? value ?? "");
  if(!/^\d{17}$/.test(id)) return null;
  const value64=BigInt(id);
  return value64>=76561197960265728n && value64<=76561202255233023n ? id : null;
};
export const achievementApiName = id => "VTD_" + id.toUpperCase().replace(/[^A-Z0-9]/g, "_");
// Local profile only. No Steam stats in this playtest.
export const steamAchievementDefinitions = Object.freeze([]);

export function steamAccountDirectory(base, appId, authenticatedId) {
  const id = steamId(authenticatedId);
  if (!Number.isSafeInteger(appId) || appId <= 0 || appId > 0xffffffff || appId === 480 || !id) return null;
  return join(base, "steam-profiles", id);
}

// An explicit AppID and enabled switch are required. Steamworks must already
// have the selected names configured. The wrapper's activate() submits a
// request, not backend confirmation; only an unlocked read is cached.
export function createSteamAchievementSync({api, appId, authenticatedId, enabled=false, now=Date.now, retryMs=60000, batch=4}) {
  const account = steamId(authenticatedId);
  const driver = api?.achievement;
  if (!enabled || !steamAccountDirectory(".",appId,account) ||
      typeof driver?.names !== "function" || typeof driver.getInfo !== "function" ||
      typeof driver.activate !== "function") return null;
  const desired=new Set(),confirmed=new Set(),attempts=new Map();
  function sameAccount(){
    try { return steamId(api.localplayer.getSteamId())===account; } catch { return false; }
  }
  return {
    observe(profile) {
      if (!sameAccount()) return;
      const earned = new Set(Array.isArray(profile?.achievements?.earned)?profile.achievements.earned:[]);
      for (const d of steamAchievementDefinitions) if(earned.has(d.id))desired.add(d.apiName);
    },
    tick(){
      if(!sameAccount()||!desired.size) return {submitted:0,confirmed:confirmed.size,pending:desired.size-confirmed.size};
      let known;
      try { known=new Set(driver.names()); } catch { return {submitted:0,confirmed:confirmed.size,pending:desired.size-confirmed.size}; }
      let submitted=0,processed=0;
      for(const name of desired){
        if(confirmed.has(name)||!known.has(name))continue;
        try{
          const info=driver.getInfo(name);
          if(info?.unlocked===true){confirmed.add(name);attempts.delete(name);continue;}
          // Steam still loading stats, configuration absent, or previous request in flight.
          if(info?.unlocked!==false || processed>=batch || (attempts.has(name)&&now()-attempts.get(name)<retryMs))continue;
          attempts.set(name,now());processed++;
          if(driver.activate(name)===true)submitted++;
        }catch{attempts.set(name,now());}
      }
      return {submitted,confirmed:confirmed.size,pending:desired.size-confirmed.size};
    }
  };
}
