// Two equal-length serpentine roads cut through distinct carved emerald
// bastions. A pair of south-facing bridges crosses the abyss to one throne.
// All metrics are in world X/Z; the route and the visible road are identical.
const a=2.4, r=8.8;
const controls=[
  [-17,-14],[-19,-9],[-17.3,-5],[-13.6,-2],[-14.8,3.5],
  [-16.8,8],[-13.4,12],[-10.35,9.48],[r*Math.cos(a),r*Math.sin(a)]
];
function smoothPath(){
 const p=[];
 const mirror=(a,b)=>a.map((v,i)=>2*v-b[i]);
 // Smooth cubic segments outside the chasm. The final straight radial
 // segment exactly follows the geometry of the bridge and inner platform.
 for(let n=0;n<controls.length-1;n++){
  const p1=controls[n],p2=controls[n+1],
   p0=n===0?mirror(p1,p2):controls[n-1],
   p3=n+2===controls.length?mirror(p2,p1):controls[n+2];
  for(let j=0;j<50;j++){
   const t=j/50,tt=t*t,ttt=tt*t;
   p.push(p1.map((v,i)=>+(.5*((2*v)+(-p0[i]+p2[i])*t+(2*p0[i]-5*v+4*p2[i]-p3[i])*tt+(-p0[i]+3*v-3*p2[i]+p3[i])*ttt)).toFixed(6)));
  }
 }
 const end=controls.at(-1);
 for(let j=0;j<60;j++) p.push(end.map(x=>+(x*(1-j/59)).toFixed(6)));
 return p;
}
const west=smoothPath(),east=west.map(([x,z])=>[-x,z]);
// First eight cover the entire western approach. Paid sockets occupy
// distinct strategic pockets on both sides of the route; east is mirrored.
const wp=[
 [-16.82,-8.81],[-15.52,-6.28],[-16.01,-1.34],[-16.72,2.38],
 [-18.87,6.70],[-12.62,8.74],[-9.36,11.59],[-9.47,5.73],
 [-14.37,7.22],[-21.14,-9.54],[-5.95,8.41],[-15.99,12.95],
 [-18.32,-2.94],[-12.49,3.48],[-11.42,-2.25],[-11.21,13.52],
 // Eight additional, mirrored terrain-checked original sockets.
 [-11.5,6.75],[-22.5,-5.5],[-12.5,-4.75],[-8.75,1.5],[-7.0,11.0],[-14.25,-10.25],[-15.25,15.25],[-10.0,-4.25]
];
const ep=wp.map(([x,z])=>[-x,z]);
const paths=[west,east];
const heartDuo={
 id:"heart-duo",
 name:"Изумрудные бастионы",
 nameEn:"Emerald Bastions",
 description:"Две равные извилистые дороги сквозь горные бастионы, два моста над Бездной, 48 площадок, из них 24 открыты. Торговец и казино в северной роще.",
 descriptionEn:"Two balanced serpentine roads through mountain bastions, two bridges over the Abyss and 48 build sites, 24 initially open. Merchant and casino in the northern grove.",
 paths,roads:paths,widths:[1,1],pads:[wp,ep],starter:12,bakedPads:16,core:[0,0],
 walls:[],homes:[],props:[],
 sectors:["Западный изумрудный бастион","Восточный изумрудный бастион"],
 merchant:[-4.5,-15],ogre:[4.5,-15],
 views:[[-15.0,-2.5],[15.0,-2.5]],
 camera:[0,-1.302,1,.777,25,20],bounds:[25,20],
 theme:"emerald",seed:54131,bridgeAngles:[a,Math.PI-a],
 landmarks:[
  {type:"grove",pos:[-10,-10],scale:1.25},
  {type:"grove",pos:[10,-10],scale:1.25},
  {type:"grove",pos:[-22.3,.5],scale:1.3},
  {type:"grove",pos:[22.3,.5],scale:1.3},
  {type:"crystals",pos:[0,-10],scale:.92},
  {type:"crystals",pos:[-20,15.5],scale:1.02},
  {type:"crystals",pos:[20,15.5],scale:1.02},
  {type:"ruin",pos:[0,15.5],scale:1.45},
  {type:"ruin",pos:[-11.8,17.3],scale:.82},
  {type:"ruin",pos:[11.8,17.3],scale:.82}
 ]
};
export default heartDuo;
export {heartDuo};
