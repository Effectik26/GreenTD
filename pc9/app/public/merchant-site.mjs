const sites = Object.freeze({
  moonfall:Object.freeze([15,5]), solo:Object.freeze([18,-7.5]), duo:Object.freeze([4,-9.5]), trio:Object.freeze([4,11]),
  pass:Object.freeze([4,-18]), demo:Object.freeze([14.5,-8]), "south-study":Object.freeze([4.5,-14.25]),
});
export function merchantSite(map) { return sites[map] ?? null; }
