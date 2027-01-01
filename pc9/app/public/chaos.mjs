// A terminal evolution of Lightning. The host owns all prices and charges.
export const heart = Object.freeze({
  name: "Сердце Хаоса", power: 2100, range: 9, delay: 1.05, radius: 1.3,
  novaRadius: 2.5, magic: .6, pierce: .4, cycle: 3, height: 3.06,
  portrait: "/chaos.webp",
});
const normal = Object.freeze({rank:5, cleared:12, gold:1250, shards:5});
const curse = Object.freeze({rank:3, cleared:7, gold:800, shards:6});
export const recipe = s => s.mode==="curse" ? curse : normal;
export const cleared = s => Math.max(0,s.w - Number(s.phase==="fight" && s.abyss?.status!=="active"));
export function ownsHeart(s,i){
  return Object.values(s.built).some(t=>t.chaos && t.i===i);
}
export function canAscend(s,t,i){
  const r=recipe(s);
  return !s.training && t?.i===i && t.k===3 && !t.chaos && t.l>=r.rank &&
    (s.lab?.gallery===true||cleared(s)>=r.cleared) && !ownsHeart(s,i) && s.gold[i]>=r.gold && s.crystals[i]>=r.shards;
}
export const heartStats=()=>({cost:0, power:heart.power, range:heart.range, delay:heart.delay, boost:0, income:0});
