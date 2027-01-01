// Amber Hollow: authored 1-player arena with a long, hooked western approach.
// The route is sampled with cubic Hermite splines, then crosses the chasm on an
// exactly radial causeway. World x/z coordinates are shared by gameplay and art.
const theta = 1.15;
const radial = r => [r * Math.cos(theta), r * Math.sin(theta)];
const controls = [
  [-15.8,-8.8], [-17.1,-5.3], [-16.8,-1.6], [-15.25,2],
  [-14.4,5.8], [-14.8,8.3], [-11.8,11.7], [-7.8,13.3],
  [-2.8,13.5], [1.8,12.8], radial(11.77), radial(8.8)
];
const route = [];
for (let i = 0; i < controls.length - 1; i++) {
  const a = controls[i], b = controls[i+1];
  const prev = controls[Math.max(0, i-1)], next = controls[Math.min(controls.length-1, i+2)];
  const m = b.map((v,k) => (v-prev[k])*.45);
  const n = a.map((v,k) => (next[k]-v)*.45);
  if (i+1 === controls.length-1)
    for (let k=0;k<2;k++) n[k] = (b[k]-a[k])*.9;
  for (let j=0;j<16;j++) {
    const t=j/16, t2=t*t, t3=t2*t;
    route.push(a.map((v,k) => Number((
      (2*t3-3*t2+1)*v+(t3-2*t2+t)*m[k]+
      (-2*t3+3*t2)*b[k]+(t3-t2)*n[k]
    ).toFixed(6))));
  }
}
for(let j=0;j<=50;j++) route.push(radial(8.8*(1-j/50)));
route[route.length-1] = [0,0];

export default {
  id: "heart-solo",
  name: "Янтарная лощина",
  nameEn: "Amber Hollow",
  description: "Длинная извилистая западная дорога огибает янтарный бор и ведёт к единственному мосту над Бездной. 24 площадки, из них 12 открыты.",
  descriptionEn: "A winding western approach skirts an amber woodland before crossing a single bridge over the Abyss. 24 sites, 12 initially open.",
  paths: [route], roads: [route], widths: [1],
  pads: [[
    // Eight initial positions spread from the outer bend to the bridge.
    [-14.70,-3.50],[-17.99,1.71],[-12.19,4.29],[-16.62,9.97],
    [-10.32,9.80],[-8.23,15.66],[0.05,10.78],[5.79,7.08],
    // Optional purchases occupy alternating spaces along the same route.
    [-19.47,-2.92],[-11.51,-1.43],[-19.28,5.59],[-10.56,6.08],
    [-12.87,13.87],[-3.75,11.13],[0.99,15.48],[6.08,13.00],
    // Eight additional, terrain-checked original sockets.
    [-4.25,15.5],[-12.75,8.0],[-12.75,1.5],[-7.5,11.0],[2.75,10.25],[-19.0,-0.5],[4.0,15.0],[-17.25,4.0]
  ]],
  bakedPads: 16,
  core: [0,0], walls: [], homes: [], props: [],
  starter: 12, sectors: ["Янтарные врата"],
  merchant: [7.8,-11.4], ogre: [14,.2],
  views: [[-10,5]],
  camera: [0,-1.302,1,.777,22,18],
  bounds: [22,18],
  theme: "amber", seed: 41031,
  bridgeAngles: [theta],
  landmarks: [
    {type:"grove",pos:[-7.2,-13.5],scale:1.2},
    {type:"ruin",pos:[0,-13.8],scale:1.0},
    {type:"grove",pos:[16,-11],scale:1.15},
    {type:"crystals",pos:[17,8.5],scale:1.05},
    {type:"crystals",pos:[9.5,13.6],scale:.75},
    {type:"ruin",pos:[9.7,-4.8],scale:.8}
  ]
};
