import {isHeartFamily} from "./heart-family-maps.mjs";
import { layouts, strideOf, owner, isOpen } from "./data.mjs";
import { batch, begin, end, lanes, bevel, joint, radial, box, drum, ring,
  iron, brass, gem, bar, shine, PI } from "./forge.mjs";

// The ground plane is flat at each slot (biome.mjs). Built model plinths
// stand directly on it; the large empty-slot pedestal is no longer below them.
export const builtTowerY = .014, builtTowerShadowY = .029;
function plotAngle(s, i) {
  const [a,b] = layouts[s.map].paths[Math.floor(i / strideOf(s.map))];
  return Math.atan2(b[0] - a[0], b[1] - a[1]) + PI / 2;
}
export function createPlotArt(parent) {
  // Kept separate from the immutable landscape and updated only when actual
  // occupied slots, gates, or the map change. No per-frame matrix writes.
  const art = batch(parent);
  let previousStamp = "", previousPlots;
  function update(s, plots, target=parent) {
    if(art.parent!==target){
      art.parent=target;
      for(const {mesh} of art.items.values())target.add(mesh);
      previousStamp="";
    }
    const stamp = s.map + ":" + s.gates.join(",") + ":" + Object.keys(s.built).join(",") + ":" + (isHeartFamily(s.map) ? Object.keys(s.unlocked).join(",") : "");
    if (plots === previousPlots && stamp === previousStamp) return false;
    previousStamp = stamp;
    previousPlots = plots;
    begin(art);
      for (const [i, p] of plots.entries()) {
        if (!p || s.built[i]) continue;
        const [x,z]=p;
    
        let c = lanes[owner(s, i)] ?? 0x926e40;
        if(isHeartFamily(s.map)){
          if(owner(s,i)>=0 && isOpen(s,i))ring(shine+c,x,.332,z,1.33,1.33,1.33,0,PI/2);
          continue;
        }
        const base = (x, z) => {
          bevel(0x23212a, x, 0.072, z, 1.849, 0.176, 1.849);
          bevel(0x4c4542, x, 0.158, z, 1.748, 0.139, 1.748);
        };
        if (s.map === "trio")
          joint(
            x,
            0,
            z,
            plotAngle(s, i),
            0,
            0,
            1,
            () => base(0, 0),
          );
        else base(x, z);
        joint(x, 0.042, z, 0, 0, 0, 1, () =>
          radial(10, 0.819, 0.094, (i) => {
            box(
              [0x6c6152, 0x49444c, 0x454049][(Math.floor(Math.abs(x)) + i) % 3],
              0,
              0,
              0,
              0.481,
              0.17,
              0.159,
            );
          }),
        );
        drum(0x27303b, x, 0.231, z, 1.435, 0.04, 1.435);
        ring(0xc5984b, x, 0.249, z, 1.478, 1.478, 1.478, 0, PI / 2);
        joint(x, 0.238, z, 0, 0, 0, 1, () =>
          radial(
            4,
            0.757,
            0,
            () => {
              box(iron, 0, 0, 0, 0.261, 0.142, 0.263, PI / 4);
              gem(shine + c, 0, 0.087, 0, 0.232, 0.083, 0.242);
            },
            PI / 4,
          ),
        );
        joint(x, 0.266, z, 0, 0, 0, 1, () => {
          for (let a of [-1, 1])
            for (let d of [-1, 1])
              bar(shine + c, [a * 0.22, 0, 0], [0, 0, d * 0.34], 0.044);
          gem(brass, 0, 0, 0, 0.218, 0.051, 0.37);
          radial(8, 0.56, 0, () => box(brass, 0, 0, 0, 0.061, 0.035, 0.122));
        });
      }
    end();
    return true;
  }
  return {update,show(visible){for(const {mesh,n} of art.items.values())mesh.visible=visible&&n>0}};
}
