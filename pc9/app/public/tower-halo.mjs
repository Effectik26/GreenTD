import * as T from "./three.js";
import { lightState } from "./dusk.mjs";

// Anchor each glow to the original luminous mesh, not to the tower's centre.
const lamps = [
  [/Отблеск фонаря/,                     0xffbf68, .34, .44, .19],
  [/^Горячая сердцевина$/,                0xff893b, .42, .48, .22],
  [/^Северный кристалл · грань/,          0x85dbff, .64, .46, .31],
  [/^Грозовой аметист/,                  0xbd79ff, .62, .45, .31],
  [/^Зелье · травяной отблеск/,           0xa4ef61, .52, .40, .17],
  [/^Линза · золотая грань/,              0xffd184, .33, .48, .19],
  [/^(?:Небесный|Холодный) кристалл ·/,   0xd4a1ff, .40, .43, .22],
  [/^(?:Солнечная линза|Линза обнаружения)/,0xffcb61,.56,.47,.23],
  [/^Шахта · лампа$/,                    0xffbe65, .31, .43, .19],
];
// A billboard and a soft ground pool in one draw call per tower.
// Approved live-map plane: the former .269 tower anchor at .91 scale and
// local floor offset -.195. Keep the pool at ground level when only the
// tower pedestal/scale changes; static depth must still occlude it.
export const towerHaloFloorWorldY = .09155;
const quad = new T.BufferGeometry();
const patch=[-1,-1,0,1,-1,0,-1,1,0,1,1,0];
quad.setAttribute("position",new T.Float32BufferAttribute([...patch,...patch],3));
quad.setAttribute("floorPart",new T.Float32BufferAttribute([0,0,0,0,1,1,1,1],1));
quad.setIndex([0,1,2,2,1,3,4,5,6,6,5,7]);
const vertexShader = `
  attribute float floorPart;
  varying vec2 radiantUV;
  varying float radiantFloor;
  uniform float radiantRadius, radiantFront, radiantSpread, radiantFloorY;
  uniform vec3 radiantAnchor;
  void main(){
    radiantUV=position.xy;
    radiantFloor=floorPart;
    if(floorPart>.5){
      vec3 local=vec3(position.x*radiantSpread,0.,-position.y*radiantSpread)-radiantAnchor;
      vec4 field=modelMatrix*vec4(local,1.);
      field.y=radiantFloorY;
      gl_Position=projectionMatrix*viewMatrix*field;
    }else{
      vec4 centre=modelViewMatrix*vec4(0.,0.,0.,1.);
      float modelScale=length(modelMatrix[0].xyz);
      centre.xy+=position.xy*radiantRadius*modelScale;
      centre.z+=radiantFront*modelScale;
      gl_Position=projectionMatrix*centre;
    }
  }`;
const fragmentShader = `
  varying vec2 radiantUV;
  varying float radiantFloor;
  uniform vec3 radiantTint;
  uniform float radiantAmount,radiantGround;
  void main(){
    float r=length(radiantUV);
    if(r>=1.) discard;
    if(radiantFloor>.5){
      if(radiantGround<.001)discard;
      // Broad skirt, no hard border or range-indicator ring.
      float falloff=exp(-1.78*r*r)*(1.-smoothstep(.56,1.,r));
      gl_FragColor=vec4(radiantTint,falloff*radiantGround);
    }else{
      float wing=exp(-3.4*r*r)*smoothstep(0.,.50,1.-r);
      float pin=exp(-12.*r*r)*.24;
      vec3 hue=mix(radiantTint,vec3(1.),pin*.67);
      gl_FragColor=vec4(hue,clamp((wing*.81+pin)*radiantAmount,0.,.88));
    }
    #include <colorspace_fragment>
  }`;

export function attachTowerHalo(root,k,variant){
 const [re,baseColor,radius,strength,front]=lamps[k];
 const bounds=new T.Box3(), sample=new T.Box3(), inverse=new T.Matrix4(), m=new T.Matrix4();
 root.updateWorldMatrix(true,true);
 inverse.copy(root.matrixWorld).invert();
 root.traverse(mesh=>{
   if(!mesh.isMesh||!mesh.visible||Array.isArray(mesh.material)||!re.test(mesh.material?.name||""))return;
   const g=mesh.geometry;
   if(!g.boundingBox)g.computeBoundingBox();
   if(g.boundingBox?.isEmpty()!==false)return;
   sample.copy(g.boundingBox).applyMatrix4(m.multiplyMatrices(inverse,mesh.matrixWorld));
   bounds.union(sample);
 });
 if(bounds.isEmpty())return null;
 const u={
   radiantTint:{value:new T.Color(k===7&&variant>=8?0x70e5ff:baseColor)},
   radiantRadius:{value:radius*1.66},
   radiantSpread:{value:k===8?1.92:1.77},
   radiantFloorY:{value:towerHaloFloorWorldY},
   radiantGround:{value:0},
   radiantAnchor:{value:new T.Vector3()},
   radiantFront:{value:front},
   radiantAmount:{value:strength},
 };
 const material=new T.ShaderMaterial({
   uniforms:u,vertexShader,fragmentShader,transparent:true,depthTest:true,
   depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false,
 });
 const glow=new T.Mesh(quad,material);
 bounds.getCenter(glow.position);
 if(k===2 || k===3)glow.position.y+=.085;
 if(k===4)glow.position.y+=.045;
 u.radiantAnchor.value.copy(glow.position);
 glow.name="Tower jewel halo";
 glow.renderOrder=2;
 glow.frustumCulled=false;
 root.add(glow);
 return {glow,u,strength};
}
export function updateTowerHalo(h,t,seed,shot,detail,disabled,field=true){
 if(!h)return;
 const darkness=Math.max(lightState.value.y,lightState.value.z*.82);
 const alive=.91+.09*Math.sin(t*2.35+seed*.0068);
 h.u.radiantAmount.value=h.strength*(disabled?.18:alive*(1.72+darkness*.44)+(shot*.22))*(detail?1:.87);
 h.u.radiantGround.value=field ? (disabled?.035:(.32+darkness*.12)*alive+shot*.035) : 0;
}
export function disposeTowerHalo(h){if(h){h.glow.removeFromParent();h.glow.material.dispose();}}
