import * as T from "./three.js";
// Project the painted far bank onto a perspective set. Source coordinates are
// in pixels at the resting camera. Positive depth is measured away from the eye.
const W = 1672,
  H = 941,
  F = 1100;
const clamp = (x) => Math.min(1, Math.max(0, x));
const at = (x, y, d) =>
  new T.Vector3((x - W / 2) * d, (H / 2 - y) * d, F * (1 - d));
const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const rect = (x, y, a, b, w, h, r) =>
  smooth(0, r, Math.min(x - a, a + w - x, y - b, b + h - y));
const noise = `
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float fog(vec2 x){
 vec2 i=floor(x),u=fract(x);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),u.x),u.y);
}`;
import { casting } from "./forge.mjs";
import { wardenRunes } from "./eclipse.mjs";
// Perspective set with the light baked into the mountain cyclorama, gatehouse,
// buttresses and causeway. Sampling in projector space keeps mortar joints straight.
function gatehouse(scene, time, ready) {
  const land = new T.TextureLoader().load("/south.png", ready);
  const geom = new T.PlaneGeometry(W, H, 224, 132),
    p = geom.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + W / 2,
      y = H / 2 - p.getY(i);
    const gate = smooth(800, 920, x),
      horizon = 3.17 - 0.92 * smooth(208, 553, y);
    let d = horizon + (1.18 - horizon) * gate;
    for (const pillar of [916, 1020, 1400, 1511])
      d -=
        0.108 * (1 - smooth(5, 30, Math.abs(x - pillar))) * smooth(149, 329, y);
    d += 0.11 * rect(x, y, 1090, 433, 254, 297, 60);
    const parapet =
      smooth(817 - 0.12 * x, 833 - 0.12 * x, y) * (1 - smooth(1050, 1120, x));
    d += (0.32 + 0.71 * (x / 1100) ** 2 - d) * parapet;
    const ground = (0.97 * 94) / (Math.max(y, 720) - 626);
    d += (Math.min(d, ground) - d) * smooth(704, 744, y);
    d += (0.29 - d) * smooth(1510, 1700, x) * smooth(310, 570, y);
    d += (0.63 - d) * (1 - smooth(161, 333, x)) * smooth(53, 460, y);
    const v = at(x, y, d);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  const mat = new T.ShaderMaterial({
    uniforms: { land: { value: land }, time },
    vertexShader: `varying vec3 projector;
  void main(){projector=vec3(position.xy,1.-position.z/1100.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform sampler2D land;uniform float time;varying vec3 projector;
  ${noise}
  void main(){
    vec2 uv=projector.xy/projector.z/vec2(1672.,941.)+.5;
    vec2 p=vec2(uv.x,1.-uv.y)*vec2(1672.,941.);
    vec3 c=texture2D(land,uv).rgb;
    float sky=(1.-smoothstep(195.,368.,p.y))*(1.-smoothstep(768.,868.,p.x))*smoothstep(265.,465.,p.x);
    if(sky>.001){
      vec2 w=p*vec2(.004,.009)-vec2(time*.022,0.);
      float drift=fog(w)+.35*fog(w*2.87)-.62;
      c=mix(c,vec3(.21,.22,.27),sky*max(0.,drift)*.41);
      c+=drift*sky*.046;
    }
    if(p.y>450.){
      float shimmer=.5*sin(time*6.6)+.32*sin(time*12.1)+.16*cos(time*16.);
      vec2 d=vec2(min(abs(p.x-944.),abs(p.x-1466.)),p.y-633.);
      float light=max(0.,1.-length(d)*.0067);
      float road=smoothstep(713.,790.,p.y)*max(0.,c.r-c.b);
      c+=vec3(1.,.48,.19)*shimmer*(light*light*.14+road*.079);
    }
    gl_FragColor=vec4(c,1.);
  }`,
  });
  scene.add(new T.Mesh(geom, mat));
  return land;
}
// A forked pennant hangs from a fixed crossbar. The selvage, gold thread
// and cypress motif are shared by both flags.
function standards(scene, time) {
  const c = document.createElement("canvas");
  c.width = 192;
  c.height = 720;
  const g = c.getContext("2d");
  g.fillStyle = "#67141a";
  g.fillRect(0, 0, 192, 720);
  g.strokeStyle = "#d4944a";
  g.lineWidth = 4;
  for (let i of [7, 15]) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i, 545 - i);
    g.lineTo(37, 519 - i);
    g.lineTo(96, 706 - i * 2);
    g.lineTo(155, 519 - i);
    g.lineTo(192 - i, 545 - i);
    g.lineTo(192 - i, 0);
    g.stroke();
  }
  g.beginPath();
  g.moveTo(96, 477);
  g.lineTo(96, 161);
  for (let a of [-1, 1]) {
    for (let j = 0; j < 12; j++) {
      const y = 413 - j * 18,
        r = (12 - j) * 4.6 * a;
      g.moveTo(96, y);
      g.quadraticCurveTo(96 + r * 0.38, y - 36, 96 + r, y - 58);
      g.lineTo(96 + r * 1.05, y - 70);
      g.moveTo(96 + r * 0.67, y - 41);
      g.lineTo(96 + r * 0.66, y - 58);
    }
  }
  g.stroke();
  g.fillStyle = "#ffcb6e";
  g.beginPath();
  g.moveTo(96, 134);
  g.lineTo(105, 158);
  g.lineTo(96, 183);
  g.lineTo(87, 158);
  g.fill();
  const weave = new T.CanvasTexture(c);
  const geo = new T.PlaneGeometry(1, 1, 32, 38);
  const mat = new T.ShaderMaterial({
    uniforms: { time, weave: { value: weave } },
    side: T.DoubleSide,
    vertexShader: `varying vec2 v;varying float shade;uniform float time;
 void main(){v=uv;float u=uv.x,y=1.-uv.y;
 float tail=min(1.,min(u,1.-u)*5.);
 float fork=.76+.24*max(0.,1.-abs(u-.5)*3.)-.043*tail;
 float w=2.4*y+u*6.283+1.3*time+modelMatrix[3].x;
 float pleat=sin(17.*u+1.5*y+.48*sin(w));
 float sway=y*y*(sin(w*.75)+.59*sin(w*1.4));
 vec3 p=vec3(54.*(u-.5)+sway*6.8,-225.*y*fork,1.1*pleat+3.*sway+3.*y);
 shade=.56+.21*pleat+.15*sin(w)+.13*y;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec2 v;varying float shade;uniform sampler2D weave;
 void main(){gl_FragColor=vec4(texture2D(weave,v).rgb*shade,1.);}`,
  });
  for (const [x, y] of [
    [976, 359],
    [1452, 354],
  ]) {
    const flag = new T.Mesh(geo, mat);
    flag.position.copy(at(x, y, 1.025));
    flag.scale.setScalar(1.025);
    flag.frustumCulled = false;
    scene.add(flag);
  }
  return weave;
}
// Use the same bind-pose geometry and normal maps as the final boss.
// Never dispose shared GLB buffers when the title scene closes.
function sentinel(scene) {
  const base = new T.Group(),
    d = 0.53;
  base.position.copy(at(780, 698, d));
  base.scale.setScalar(36 * d);
  base.rotation.y = 0.46;
  scene.add(base);
  const ember = new T.MeshBasicMaterial({ color: 0x913419, toneMapped: false });
  const alloy = (color, metalness) =>
    new T.MeshStandardMaterial({
      color,
      metalness,
      roughness: 0.63,
      emissive: 0x1e1e25,
      side: T.DoubleSide,
    });
  const bronze = new Map();
  casting.source?.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const name = o.material.name;
    if (!bronze.has(name)) {
      const gold = /orichalcum|silver/.test(name);
      const m = /Witchfire|Soul glass|Fissures/.test(name)
        ? ember
        : alloy(gold ? 0xb79a71 : 0x626468, gold ? 0.45 : 0.29);
      if (m !== ember) {
        m.normalMap = o.material.normalMap || null;
        m.normalScale.setScalar(0.38);
      }
      bronze.set(name, m);
    }
    const piece = new T.Mesh(o.geometry, bronze.get(name));
    piece.userData.borrowed = true;
    base.add(piece);
  });
  const stone = alloy(0x423d37, 0.06);
  const edge = alloy(0x97704a, 0.49);
  for (const [y, w, h, m] of [
    [-0.38, 1.37, 0.18, stone],
    [-0.302, 1.39, 0.045, edge],
    [-0.21, 1.23, 0.18, stone],
    [-0.13, 1.29, 0.045, edge],
    [-0.06, 1.36, 0.12, stone],
  ]) {
    const step = new T.Mesh(new T.CylinderGeometry(w, w + 0.035, h, 8), m);
    step.position.y = y;
    base.add(step);
  }
  const contact = new T.Mesh(
    new T.CircleGeometry(1.34, 32),
    new T.ShaderMaterial({
      vertexShader: `varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;void main(){gl_FragColor=vec4(.035,.032,.04,.9*(1.-smoothstep(.27,.88,length(vec2(abs(v.x)-.74,v.y)))));}`,
      transparent: true,
      depthWrite: false,
    }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.012;
  base.add(contact);
  scene.add(new T.HemisphereLight(0xb2cfff, 0x716158, 1.64));
  const skyLight = new T.DirectionalLight(0x9cadd1, 1.28);
  skyLight.position.set(-2, 5, 3);
  scene.add(skyLight);
  const rim = new T.DirectionalLight(0xffc981, 4.1);
  rim.position.set(4, 5, -4);
  const torch = new T.DirectionalLight(0xffad68, 2.6);
  torch.position.set(4, -1, 1);
  scene.add(rim, torch);
  const rune = new T.Mesh(
    new T.PlaneGeometry(202, 202),
    new T.ShaderMaterial({
      uniforms: { sigil: { value: wardenRunes }, pulse: { value: 0 } },
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      vertexShader: `varying vec2 ring;void main(){ring=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 ring;uniform sampler2D sigil;uniform float pulse;
      void main(){
       float r=length(ring-.5);
       float lines=texture2D(sigil,ring).a;
       float halo=exp(-21.*abs(r-.376))*(1.-smoothstep(.45,.5,r));
       gl_FragColor=vec4(1.,.155,.067,pulse*min(.77,2.4*lines+.139*halo));
      }`,
    }),
  );
  rune.position.copy(at(1217, 595, 1.06));
  scene.add(rune);
  return (t) => {
    // A forty-second motif echoes the final wave.
    const pulse = Math.pow(0.5 + 0.5 * Math.cos(((t - 6) * Math.PI) / 20), 23);
    rune.rotation.z = 0.065 * t;
    rune.visible = pulse > 0.004;
    rune.material.uniforms.pulse.value = pulse;
    ember.color.setRGB(
      0.23 + pulse * 0.77,
      0.039 + pulse * 0.095,
      0.011 + pulse * 0.048,
    );
    torch.intensity =
      1.57 + 0.24 * Math.sin(8.1 * t) + 0.11 * Math.cos(13.4 * t);
  };
}
function mist(scene, time) {
  const fogMat = new T.ShaderMaterial({
    uniforms: { time },
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;uniform float time;${noise}
 void main(){
   vec2 p=v*vec2(4.,3.)-vec2(.052*time,.018*time);
   float a=.57*fog(p)+.3*fog(2.9*p+vec2(.14*time,0.))+.13*fog(p*6.);
   float edge=sin(v.x*3.14159)*sin(v.y*3.14159);
   gl_FragColor=vec4(mix(vec3(.45,.48,.54),vec3(.97,.66,.43),smoothstep(.16,.82,v.x)),max(0.,a-.23)*edge*edge*.35);
 }`,
  });
  for (const [x, y, w, h, d] of [
    [1093, 731, 1040, 115, 0.66],
    [522, 561, 846, 210, 1.34],
    [842, 863, 1580, 191, 0.22],
  ]) {
    const fog = new T.Mesh(new T.PlaneGeometry(w * d, h * d), fogMat);
    fog.position.copy(at(x, y, d));
    scene.add(fog);
  }
}
// A single particle buffer for embers, smoke, ash and moving light.
function lanterns(scene, time, unit) {
  const coords = [],
    params = [],
    color = [],
    tint = new T.Color();
  let seed = 73644;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function point(x, y, depth, r, c, strength, kind) {
    coords.push(...at(x, y, depth).toArray());
    params.push(r * depth, rand(), kind, strength);
    color.push(...tint.setHex(c, T.LinearSRGBColorSpace).toArray());
  }
  const lights = [
    [943, 637, 0.76, 1.72],
    [1467, 634, 0.71, 1.64],
    [1212, 665, 1.03, 0.45],
  ];
  for (let [x, y, d, h] of lights) {
    point(x, y - 4, d, 105 * h, 0xff8423, 0.73, 0);
    for (let j = 0; j < 18; j++) {
      point(x + (rand() - 0.5) * 18 * h, y, d, 11 * h, 0xff8925, 0.9, 1);
      point(
        x + (rand() - 0.5) * 18 * h,
        y,
        d,
        (rand() * 2.3 + 1.3) * h,
        0xffaa4c,
        0.95,
        2,
      );
      if (j < 7) point(x, y, d, 43 * h, 0xbac5dc, 0.097, 3);
    }
  }
  for (let j = 0; j < 55; j++)
    point(
      48 + rand() * 1520,
      411 + rand() * 569,
      0.25 + rand() * 0.32,
      1.8 + rand() * 3.2,
      0xffad48,
      0.69,
      7,
    );
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
  geo.setAttribute("params", new T.Float32BufferAttribute(params, 4));
  geo.setAttribute("tint", new T.Float32BufferAttribute(color, 3));
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { time, unit },
    vertexShader: `uniform float time,unit;attribute vec4 params;attribute vec3 tint;
 varying vec3 light;varying float k,seed;
 void main(){
  k=params.z;seed=params.y;
  float t=time, u=fract(seed+t*.43),strength=params.w,r=params.x,s=seed*144.;
  vec3 p=position;
  if(k==0.)strength*=.8+.14*sin(12.*t+s)+.13*sin(7.*t);
  else if(k==1.){u=fract(seed+t*1.47);p.y+=r*u*(1.45+seed*1.22);p.x+=.31*r*sin(9.*t+s)*u;r*=1.-u*.68;strength*=1.-u*u;}
  else if(k==2.){p.y+=u*55.*(.5+seed);p.x+=u*(sin(s+t)*14.+8.);strength*=sin(u*3.14);}
  else if(k==3.){u=fract(seed+.21*t);p.y+=u*78.+13.;p.x+=u*(sin(1.8*t+s)*14.+32.);strength*=sin(u*3.14);r*=.67+1.1*u;}
  else{u=fract(seed+t*.093);p.x+=22.*sin(t*.59+s);p.y+=u*216.;strength*=sin(u*3.14);}
  light=tint*strength;
  vec4 mv=modelViewMatrix*vec4(p,1.);
  gl_PointSize=max(1.,r*unit*(-1100./mv.z));
  gl_Position=projectionMatrix*mv;
 }`,
    fragmentShader: `uniform float time;varying vec3 light;varying float k,seed;
 ${noise}
 void main(){
 vec2 q=gl_PointCoord-.5;
 if(k==1.||k==2.)q.x*=1.63;
 float d=length(q)*2.;
 if(d>=1.)discard;
 float a=pow(1.-d,1.65);
 if(k==3.)a*=1.52*fog(q*6.+vec2(seed*7.,time*.7));
 gl_FragColor=vec4(light,a);
 }`,
  });
  const lightsFX = new T.Points(geo, mat);
  lightsFX.frustumCulled = false;
  scene.add(lightsFX);
}
export function titleStage(renderer, soft) {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(
      (2 * Math.atan(H / (2 * F)) * 180) / Math.PI,
      W / H,
      10,
      3900,
    );
  const time = { value: 1 },
    unit = { value: 1 };
  let preference = localStorage.valeBackdrop;
  let last = -1,
    w = 0,
    h = 0,
    aimX = 0,
    aimY = 0,
    dx = 0,
    dy = 0,
    loaded = false,
    dirty = true,
    previous = "";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = (e) => {
    aimX = e.clientX / innerWidth - 0.5;
    aimY = 0.5 - e.clientY / innerHeight;
  };
  const preferenceChange = (e) => {
    if (e.target.id === "menuFX") preference = e.target.value;
  };
  addEventListener("pointermove", pointer, { passive: true });
  addEventListener("input", preferenceChange);
  const environment = gatehouse(scene, time, () => {
    loaded = true;
    dirty = true;
  });
  const move = sentinel(scene),
    weave = standards(scene, time);
  mist(scene, time);
  lanterns(scene, time, unit);
  return {
    reset() {
      dirty = true;
      last = -1;
    },
    dispose() {
      removeEventListener("pointermove", pointer);
      removeEventListener("input", preferenceChange);
      const materials = new Set();
      scene.traverse((o) => {
        if (!o.userData.borrowed) o.geometry?.dispose();
        if (o.isInstancedMesh) o.dispose();
        if (o.material) materials.add(o.material);
      });
      for (const m of materials) m.dispose();
      environment.dispose();
      weave.dispose();
    },
    draw(ms, quality) {
      if (!loaded) {
        renderer.domElement.hidden = true;
        return;
      }
      const still =
        (preference ?? (reduced.matches ? "still" : "on")) === "still";
      const mode = quality + "-" + still;
      if (w !== innerWidth || h !== innerHeight || mode !== previous)
        dirty = true;
      if (
        !dirty &&
        (still ||
          ms - last <
            (soft ? 190 : [49.8, 33.25, 1000 / 60, 1000 / 60][quality]))
      )
        return;
      if (dirty) {
        previous = mode;
        dirty = false;
        w = innerWidth;
        h = innerHeight;
        const scale = Math.max(w / W, h / H) * 1.016,
          fw = w / scale,
          fh = h / scale;
        cam.setViewOffset(W, H, (W - fw) * 0.475, (H - fh) * 0.69, fw, fh);
        const ratio = Math.min(
          renderer.getPixelRatio(),
          [1280, 1672, 2048, 2560][quality] / w,
        );
        unit.value = scale * ratio;
        const pixelScale = ratio / renderer.getPixelRatio();
        renderer.setSize(
          Math.round(w * pixelScale),
          Math.round(h * pixelScale),
          false,
        );
        renderer.domElement.style.width = w + "px";
        renderer.domElement.style.height = h + "px";
      }
      const gap = last < 0 ? 0 : ms - last,
        dt = Math.min(0.27, gap * 0.001);
      last = ms;
      if (!still) time.value += Math.min(1, Math.max(0, gap / 1000));
      const t = time.value,
        blend = 1 - Math.exp(-dt * 3.5);
      dx += (aimX - dx) * blend;
      dy += (aimY - dy) * blend;
      cam.position.set(
        still ? 0 : dx * 9 + 4 * Math.sin(t * 0.21),
        still ? 0 : dy * 5 + 1.9 * Math.cos(t * 0.37),
        F,
      );
      cam.lookAt(0, 0, 0);
      move(t);
      renderer.autoClear = true;
      renderer.render(scene, cam);
    },
  };
}
