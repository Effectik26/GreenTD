import * as T from "./three.js";
import { prepareDemo } from "./demo-landscape.mjs";
import { tile } from "./biome.mjs";
import { lamps, illuminate, wind, lightState } from "./dusk.mjs";
import { point, channel, coast, segmentDistance } from "./data.mjs";
import {
  joint,
  forged,
  shine,
  bevel,
  bar,
  box,
  drum,
  gem,
  jewel,
  fang,
  glow,
  beam,
  ring,
  leaf,
  taper,
  lathe,
} from "./forge.mjs";
const { sin, cos, PI, abs, max, min, hypot } = Math,
  tau = 2 * PI;
const clamp = (x) => min(1, max(0, x));
function ramp(a, b, t) {
  const u = clamp((t - a) / (b - a));
  return u * u * (3 - 2 * u);
}
const river = (x) => channel("moonfall", x);
const bank = (x, z) =>
  abs(z - river(x)) - (1.85 + 0.46 * cos(x * 0.57) + 0.14 * sin(x * 3.2));
const edge = (x, z) =>
  (coast("moonfall", Math.atan2(z / 24.6, x / 30)) - hypot(x / 30, z / 24.6)) *
  26;
const gold = 0xdca759,
  trim = 0x895533,
  deep = 0x172f41,
  ivory = 0xcac4a1,
  jade = 0x277679,
  dusk = 0x495c6e,
  light = shine + 0x58edff;
const flames = [];
const elm = lathe(
  [
    [0, -0.5],
    [0.45, -0.5],
    [0.49, -0.47],
    [0.5, -0.34],
    [0.47, -0.29],
    [0.43, -0.25],
    [0.35, 0.27],
    [0.45, 0.28],
    [0.46, 0.39],
    [0.5, 0.43],
    [0.5, 0.5],
    [0, 0.5],
  ],
  8,
);
function temple(x, z, k) {
  joint(x, 0, z, 0, 0, 0, k, () => {
    for (let i = 0; i < 4; i++)
      bevel(
        i === 2 ? gold : deep,
        0,
        0.11 + i * 0.175,
        0,
        2 - i * 0.21,
        0.19,
        2 - i * 0.21,
        0.39,
      );
    elm(dusk, 0, 1.96, 0, 1.32, 2.62, 1.32, 0.39);
    for (const y of [0.74, 1, 2.72, 3.12])
      bevel(trim, 0, y, 0, 1.28, 0.12, 1.28, 0.39);
    for (let i = 0; i < 4; i++)
      joint(0, 0, 0, (i * PI) / 2, 0, 0, 1, () => {
        box(deep, 0, 1.94, 0.55, 0.51, 1.63, 0.09);
        gem(gold, 0, 2.15, 0.63, 0.42, 1, 0.16);
        gem(light, 0, 2.15, 0.69, 0.19, 0.61, 0.1);
        for (const s of [-1, 1])
          bar(gold, [0, 1.16, 0.61], [0.2 * s, 1.56, 0.61], 0.04);
        fang(gold, [0, 3.14, 0.43], [0, 4, 0.81], 0.27);
      });
    jewel(jade, 0, 3.6, 0, 0.74, 1.56, 0.74);
    jewel(light, 0, 3.93, 0, 0.31, 1.2, 0.31);
  });
}
function architecture(f) {
  const lights = [
    [0, -1.6, 5, "#28ceff"],
    [0, -8, 5, "#23cfff"],
    [15, -7, 3, "#af4be7"],
    [-17, -7, 3, "#35eaff"],
  ];
  flames.length = 0;
  for (const x of f.bridges) {
    const z = river(x);
    box(deep, x, -0.34, z, 2.86, 0.52, 5.54);
    for (let i = -7; i <= 7; i++) {
      const a = z + i * 0.36;
      box(i % 3 === 0 ? 0x665f54 : 0x797065, x, -0.052, a, 2.61, 0.123, 0.346);
      for (const d of [-1, 1]) {
        box(deep, x + 1.37 * d, 0.086, a, 0.31, 0.28, 0.349);
        box(
          i % 3 === 0 ? gold : dusk,
          x + 1.37 * d,
          0.251,
          a,
          0.35,
          0.071,
          0.337,
        );
        box(trim, x + 1.08 * d, 0.015, a, 0.048, 0.026, 0.36);
      }
    }
    for (let j = -2; j <= 2; j++) {
      for (const d of [-1, 1]) {
        const u = x + d * 0.87;
        box(gold, u, 0.033, z + j * 0.92, 0.193, 0.024, 0.193, 0.785);
        box(deep, u, 0.054, z + j * 0.92, 0.106, 0.024, 0.106, 0.785);
        bar(
          trim,
          [u, 0.026, z + j * 0.92 - 0.31],
          [u, 0.026, z + j * 0.92 + 0.31],
          0.035,
        );
      }
    }
    for (const y of [-2.16, 0, 2.16]) {
      for (const d of [-1, 1]) {
        const u = x + 1.39 * d,
          v = z + y;
        bevel(deep, u, 0.28, v, 0.64, 0.76, 0.64, 0.39);
        for (const h of [0.16, 0.6, 0.78])
          drum(h === 0.6 ? gold : trim, u, h, v, 0.66, 0.09, 0.66);
        taper(deep, u, 0.87, v, 0.67, 0.32, 0.67, 0, PI);
        flames.push([u, v]);
        lights.push([u, v, 2.16, "#f7802f"]);
      }
    }
    for (const d of [-1, 1]) {
      ring(gold, x, 0.028, z + d * 1.43, 0.86, 0.86, 0.86, 0, PI / 2);
      gem(deep, x, 0.04, z + d * 1.43, 0.44, 0.036, 0.69);
      gem(light, x, 0.065, z + d * 1.43, 0.19, 0.022, 0.37);
    }
  }
  // Fan of bronze quills around an open crescent above the spillway.
  for (const d of [-1, 1]) {
    temple(2.44 * d, -1.79, 0.96);
    temple(3.71 * d, -2.36, 0.62);
    for (let j = 0; j < 4; j++) {
      const a = [d * (1 + j * 0.18), 1.6, -2.5],
        b = [d * (1.92 + j * 0.52), 4.35 - j * 0.51, -2.5];
      fang(jade, a, b, 0.51);
      fang(gold, [a[0], 1.57, -2.31], [b[0], b[1], -2.33], 0.23);
    }
    for (let j = 0; j < 13; j++) {
      const c = (t) => [
        d * 1.39 * sin(t * 0.186),
        3.85 - 1.39 * cos(t * 0.186),
        -2.4,
      ];
      const p = c(j),
        q = c(j + 1);
      beam(gold, p, q, 0.35 * (1 - (j / 13) ** 2));
      beam(trim, [p[0], p[1], -2.27], [q[0], q[1], -2.27], 0.19 * (1 - j / 13));
    }
    for (let i = 0; i < 3; i++)
      temple(d * (13 + i * 1.52), -14 + 0.75 * i, 1.48 - i * 0.22);
    temple(d * 14.4, 1.94, 0.84);
    temple(d * 12.92, 2.77, 0.52);
  }
  // Sheltered shallows hold clusters of lily pads and luminous lotus buds.
  for (const u of [-12.5, -4.6, 4.7, 11.8]) {
    for (let i = 0; i < 17; i++) {
      const x = u + sin(4 * i) * 0.076 * i,
        z = river(x) + Math.sign(u) * (0.92 + 0.4 * cos(i * 7));
      const size = 0.18 + 0.13 * (1 + sin(i * 14));
      drum(
        i % 3 === 0 ? 0x699041 : 0x337252,
        x,
        -0.493 + 0.004 * (i % 4),
        z,
        size,
        0.02,
        size * 0.86,
        i,
      );
      if (i % 6 === 0) {
        for (let j = 0; j < 7; j++)
          leaf(
            0xf589b1,
            x + 0.06 * cos(j * 0.89),
            -0.437,
            z + 0.06 * sin(j * 0.89),
            0.088,
            0.191,
            0.084,
            -j * 0.89,
            0,
            -0.95,
          );
        gem(shine + 0xffbd4c, x, -0.388, z, 0.084, 0.09, 0.084);
      }
    }
  }
  for (const [x, z, k] of [
    [-19, 3, 1.36],
    [18, 9, 1.23],
    [-15, 8, 0.86],
    [15, -11, 1.1],
  ])
    temple(x, z, k);
  for (let i = 0; i < 3; i++)
    box(
      i === 2 ? trim : dusk,
      0,
      1.86 + i * 0.18,
      -1.58,
      4.3 - i * 0.21,
      0.17,
      1.63 - i * 0.09,
    );
  // Inset kerbstones follow the same arc lengths as the units.
  for (let a = 0.5; a < f.lengths[0] - 1.7; a += 0.54) {
    let [x, z] = point(0, a, "moonfall"),
      [u, v] = point(0, a + 0.1, "moonfall");
    if (bank(x, z) < 0.66) continue;
    let h = Math.atan2(u - x, v - z);
    for (let d of [-1, 1]) {
      if (sin(a * 54 + d) > 0.71) continue;
      box(
        sin(a * 77) > 0 ? 0x827561 : 0x8c8971,
        x + d * cos(h) * 1.02,
        0.012,
        z - d * sin(h) * 1.02,
        0.18,
        0.077,
        0.43,
        h + 0.05 * sin(a * 47),
      );
    }
  }
  lamps(lights);
}
export function moonLight(t) {
  for (const [x, z] of flames) {
    const k = sin(t * 9 + x + z) * 0.065 + 0.41;
    jewel(shine + 0xff7516, x, 1.11, z, 0.23, k * 1.7, 0.26, t, 0.21);
    jewel(shine + 0xffdd80, x, 1.13, z + 0.065, 0.15, k, 0.182);
    glow(0xff8015, x, 1.21, z, 0.83 + 1.7 * k);
  }
  const y = 3.89 + 0.12 * sin(t * 1.55);
  jewel(light, 0, y, -2.36, 0.72, 1.55, 0.72, t * 0.79);
  glow(0x14dbff, 0, y, -2.36, 3.5);
  for (let i = 0; i < 34; i++) {
    let a = i * 13.416 + t * 0.5;
    const f = (t * 0.24 + i * 0.433) % 1;
    glow(
      0x48eaff,
      cos(a) * (1.88 - f),
      1.9 + f * 2.3,
      -2 + sin(a),
      0.27 * sin(f * PI),
    );
  }
}
// One splat texture for the worn road, verge, moss and static contact shadows.
function floorMesh(layer, f, shade, quality, height) {
  const c = document.createElement("canvas");
  c.width = c.height = quality > 0 ? 2048 : 1024;
  const g = c.getContext("2d");
  g.translate(c.width / 2, c.width / 2);
  g.scale(c.width / 64, c.width / 64);
  g.fillStyle = "#0000ff";
  g.fillRect(-32, -32, 64, 64);
  g.lineJoin = g.lineCap = "round";
  g.beginPath();
  for (const p of f.paths[0]) g.lineTo(...p);
  for (let i = 0; i <= 18; i++) {
    g.strokeStyle =
      "rgb(" +
      Math.round(255 * clamp((i - 8) / 10)) +
      "," +
      Math.round((255 * i) / 18) +
      ",255)";
    g.lineWidth = 3.62 - i * 0.112;
    g.stroke();
  }
  for (const [x, z, r] of shade) {
    const a = g.createRadialGradient(x, z, 0, x, z, r);
    a.addColorStop(0, "#000000e5");
    a.addColorStop(0.54, "#00000074");
    a.addColorStop(1, "#00000000");
    g.fillStyle = a;
    g.fillRect(x - r, z - r, r * 2, r * 2);
  }
  const mask = new T.CanvasTexture(c);
  const mat = new T.MeshStandardMaterial({ map: mask, roughness: 0.91 });
  const maps = {
    meadow: tile(0),
    paving: tile(1),
    loam: tile(2),
    lichen: tile(3),
    slabN: tile(1, "nor_gl"),
    sodN: tile(0, "nor_gl"),
    cavity: tile(1, "arm"),
  };
  mat.onBeforeCompile = (s) => {
    for (const [key, value] of Object.entries(maps))
      s.uniforms[key] = { value };
    s.fragmentShader =
      Object.keys(maps)
        .map((k) => "uniform sampler2D " + k + ";")
        .join("\n") +
      "\n" +
      s.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
    vec2 p=vMapUv*64.-32.;
    vec3 soil=texture2D(loam,p*.24).rgb;
    vec3 m=texture2D(meadow,p*.16).rgb;
    vec3 rock=texture2D(lichen,p*.131).rgb;
    vec3 mask=texture2D(map,vMapUv+(m.rb-.2)*.003).rgb;
    float path=smoothstep(.09,.77,mask.r);
    vec3 stone=texture2D(paving,p*.252).rgb;
    float occlusion=texture2D(cavity,p*.252).r;
    float variation=.45+.27*cos(p.y*1.23+p.x*.63)+.21*sin(p.x*1.59-p.y*.56)+.17*sin(3.7*p.y);
    vec3 grass=(m+.042)*mix(vec3(.26,1.11,.96),vec3(.92,1.54,.52),clamp(variation,0.,1.));
    grass=mix(grass,rock*vec3(.49,.66,.55),.42*smoothstep(.23,.72,rock.r+soil.g));
    vec3 dirt=mix(grass,soil*vec3(1.28,1.05,.68),smoothstep(.07,.64,mask.g));
    diffuseColor=vec4(mix(dirt,stone*vec3(1.16,1.05,.91)*(.25+.75*occlusion),path)*(.17+.83*mask.b),1.);
  `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
    vec3 norm=mix(texture2D(sodN,p*.16).xyz,texture2D(slabN,p*.252).xyz,path)*2.-1.;
    normal=normalize(normal+mat3(viewMatrix)*vec3(norm.x,0.,-norm.y)*.74);
  `,
        );
    illuminate(s);
  };
  const n = [158, 232, 310, 380][quality],
    geo = new T.PlaneGeometry(64, 64, n, n),
    p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, height(p.getX(i), -p.getY(i)));
  geo.computeVertexNormals();
  const mesh = new T.Mesh(geo, mat);
  mesh.rotation.x = -PI / 2;
  mesh.receiveShadow = true;
  layer.add(mesh);
  mat.addEventListener("dispose", () => mask.dispose());
}
// Animated foam follows the same signed shore distance as the cliff meshes.
function water(layer) {
  const geo = new T.PlaneGeometry(120, 120, 300, 300);
  geo.rotateX(-PI / 2);
  const p = geo.attributes.position,
    v = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i);
    v.push(min(-bank(x, z), edge(x, z)), min(abs(abs(x) - 8), 8));
  }
  geo.setAttribute("shore", new T.Float32BufferAttribute(v, 2));
  const mat = new T.MeshStandardMaterial({ roughness: 0.29, metalness: 0.22 });
  mat.onBeforeCompile = (s) => {
    s.uniforms.ripples = { value: tile(1, "nor_gl") };
    s.vertexShader =
      "attribute vec2 shore;varying vec2 bankUV;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nbankUV=shore;",
      );
    s.fragmentShader =
      "varying vec2 bankUV;uniform sampler2D ripples;\n" +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
    vec2 p=keepPos.xz; float t=wind*.27;
    vec2 uv=p*vec2(.38,1.28);
    uv.y+=sin(uv.x*3.9+t*2.)*.18+.12*sin(uv.x*7.-uv.y);
    vec2 wave=texture2D(ripples,p*vec2(.035,.12)-vec2(t*.17,.03*t)).rg+
      texture2D(ripples,p*vec2(.075,.28)-vec2(.25*t,.07*t)).gr-1.;
    float noise=sin(uv.y*6.+uv.x+sin(uv.x*3.-t*4.)+sin(uv.y*3.1+t*2.)+.48*cos(uv.x*8.+t*4.));
    float glint=sin(uv.y*13.+uv.x*2.+t*5.+noise*3.5+wave.r*2.);
    wave+=vec2(noise,glint)*.086;
    float depth=bankUV.x+wave.x*.5+.12*sin(p.x*5.+p.y*3.+t*8.);
    float stream=1.-smoothstep(3.,6.,abs(p.y));
    float shoal=1.-smoothstep(.0,1.4,abs(depth));
    float churning=length((p-vec2(.18,-.08)+wave*.65)*vec2(.74,1.34));
    float foam=(1.-smoothstep(.06,.44,abs(depth-.25)))+1.-smoothstep(.56,1.54,churning);
    foam*=.55+.24*noise+wave.g;
    foam+=.5*(1.-smoothstep(.0,.17,abs(churning-1.3-.12*sin(t*6.))));
    float light=smoothstep(.76,1.36,glint+wave.r*2.)*smoothstep(.1,.97,noise);
    diffuseColor.rgb=mix(vec3(.005,.024,.074),vec3(.006,.32,.37),stream*.4+shoal*.77);
    diffuseColor.rgb+=(.04+.027*noise+.44*light+foam)*vec3(.48,.97,1.16);
    diffuseColor.rgb*=mix(.41,1.,smoothstep(1.12,2.22,bankUV.y)*stream+1.-stream);
    totalEmissiveRadiance+=vec3(.01,.09,.11)*(foam+.4*stream);
   `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          "normal=normalize(normal+mat3(viewMatrix)*vec3(wave.x,0.,wave.y)*.71);",
        );
    illuminate(s);
  };
  const pool = new T.Mesh(geo, mat);
  pool.position.y = -0.51;
  pool.receiveShadow = true;
  layer.add(pool);
  const sheet = new T.PlaneGeometry(2.88, 1, 48, 28);
  const a = sheet.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const t = 0.5 - a.getY(i),
      x = a.getX(i);
    a.setXYZ(
      i,
      x * (1 + t * 0.14),
      2.31 - 2.91 * t * t,
      -1.45 + t * 1.63 + 0.066 * sin(x * 16),
    );
  }
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: {
      time: wind,
      noise: { value: tile(0, "nor_gl") },
      cycle: lightState,
    },
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;uniform float time;uniform sampler2D noise;uniform vec3 cycle;
 void main(){
  vec2 q=v*vec2(.84,.075)+vec2(0.,time*.12);
  float n=texture2D(noise,q).r+texture2D(noise,q*vec2(.32,1.5)).g;
  float k=smoothstep(.86,1.41,n+.24*smoothstep(.7,1.,v.y)+.3*(1.-smoothstep(.03,.28,v.y)));
  gl_FragColor=vec4(mix(vec3(.014,.28,.35),vec3(.78,1.48,1.74),k)*(1.-.33*cycle.y),smoothstep(0.,.085,min(v.x,1.-v.x))*(.55+.45*k));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`,
  });
  layer.add(new T.Mesh(sheet, m));
}
// Each bough is a spray of individually shaded leaves. Reuse one atlas and
// one shadow-casting crown mesh across autumn maples and evergreen laurels.
function crowns(layer, trees, rnd, q) {
  const c = document.createElement("canvas");
  c.width = c.height = 384;
  const g = c.getContext("2d");
  for (let i = 0; i < 470; i++) {
    const angle = rnd() * tau,
      r = 148 * (1 - (i / 470) ** 1.26) * (0.61 + rnd() * 0.49);
    g.save();
    g.translate(192 + cos(angle) * r, 192 + sin(angle) * r);
    g.rotate(angle + 0.98 * (rnd() - 0.5));
    g.scale(0.58 + rnd() * 0.66, 0.6 + rnd() * 0.64);
    const v = 97 + 0.18 * (190 - r) + rnd() * 94;
    {
      g.fillStyle = "rgb(" + [v, v, v].join(",") + ")";
      g.beginPath();
      g.moveTo(-28, 0);
      g.quadraticCurveTo(1, 26, 32, 0);
      g.fill();
      g.scale(1, -1);
      g.fillStyle = "rgb(" + [v * 0.78, v * 0.78, v * 0.78].join(",") + ")";
      g.beginPath();
      g.moveTo(-28, 0);
      g.quadraticCurveTo(1, 23, 32, 0);
      g.fill();
    }
    g.restore();
  }
  const map = new T.CanvasTexture(c);
  const geo = new T.BufferGeometry(),
    v = [],
    uv = [],
    colors = [],
    ii = [];
  // Curved, outward sloping tiers leave an irregular perimeter from above.
  for (let j = 0; j < (q ? 46 : 26); j++) {
    const t = j / (q ? 46 : 26),
      a = j * 2.4,
      r = 0.33 * (1 - t) ** 0.51 * (0.93 + 0.22 * sin(a * 3)),
      h = 0.5 + t * 0.51 + 0.122 * rnd() + 0.09 * sin(3 * a),
      w = 0.15 + rnd() * 0.12;
    let off = v.length / 3;
    for (let b = -1; b <= 1; b++)
      for (let d = -1; d <= 1; d++) {
        const k = r + b * w;
        v.push(
          sin(a) * k + cos(a) * w * d,
          h - 0.086 * (b * b + d * d) - 0.107 * b * (1 - t),
          cos(a) * k - sin(a) * w * d,
        );
        const lum = (0.48 + t * 0.98) * (1 + 0.17 * b) * (0.91 + rnd() * 0.24);
        colors.push(lum * (1 + t * 0.28), lum, lum * (1.21 - 0.51 * t));
        uv.push(0.5 + 0.5 * d, 0.5 + b * 0.5);
        const i = off + (b + 1) * 3 + d + 1;
        if (b < 1 && d < 1) ii.push(i, i + 3, i + 1, i + 1, i + 3, i + 4);
      }
  }
  for (const [key, data, size] of [
    ["position", v, 3],
    ["uv", uv, 2],
    ["color", colors, 3],
  ])
    geo.setAttribute(key, new T.Float32BufferAttribute(data, size));
  geo.setIndex(ii);
  geo.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({
    map,
    alphaTest: 0.42,
    side: T.DoubleSide,
    vertexColors: true,
    roughness: 0.86,
  });
  mat.onBeforeCompile = (s) => illuminate(s, true);
  mat.addEventListener("dispose", () => map.dispose());
  const firs = trees.filter((t) => t[5]);
  trees = trees.filter((t) => !t[5]);
  const firGeo = geo.clone(),
    pt = firGeo.attributes.position;
  for (let j = 0; j < pt.count; j++) {
    const n = Math.floor(j / 9),
      t = n / (q ? 46 : 26),
      angle = n * 2.4,
      side = (j % 3) - 1,
      a = Math.floor((j % 9) / 3) - 1;
    const r = (1 - t) * (0.26 + a * 0.22),
      b = side * (0.153 - 0.116 * t) * (1 - 0.41 * a);
    pt.setXYZ(
      j,
      sin(angle) * r + b * cos(angle),
      0.31 + t * 0.82 - a * (0.09 - 0.07 * t) - side * side * 0.044,
      cos(angle) * r - b * sin(angle),
    );
  }
  firGeo.computeVertexNormals();
  const pines = new T.InstancedMesh(firGeo, mat, firs.length),
    obj = new T.Object3D();
  firs.forEach(([x, y, z, h], i) => {
    obj.position.set(x, y, z);
    obj.scale.set(h * 0.7, h * 1.18, h * 0.64);
    obj.rotation.y = rnd() * tau;
    obj.updateMatrix();
    pines.setMatrixAt(i, obj.matrix);
    pines.setColorAt(i, new T.Color(i % 3 === 0 ? 0x418478 : 0x376c58));
    beam(0x372831, [x, y - 0.17, z], [x, y + 1.23 * h, z], h * 0.089);
  });
  pines.castShadow = q > 0;
  pines.receiveShadow = true;
  layer.add(pines);
  const batch = new T.InstancedMesh(geo, mat, trees.length),
    o = new T.Object3D();
  trees.forEach(([x, y, z, h, c], j) => {
    o.position.set(x, y, z);
    o.scale.set(h * (0.64 + rnd() * 0.26), h, h * (0.67 + rnd() * 0.28));
    o.rotation.y = rnd() * tau;
    o.updateMatrix();
    batch.setMatrixAt(j, o.matrix);
    batch.setColorAt(j, new T.Color(c).multiplyScalar(0.73 + 0.6 * rnd()));
    beam(
      0x442f26,
      [x, y - 0.15, z],
      [x + 0.04 * h, y + 0.72 * h, z],
      0.126 * h,
    );
    for (let k = 0; k < 4; k++) {
      const a = k * 1.57 + j;
      fang(
        0x533628,
        [x, y + 0.44 * h, z],
        [x + 0.26 * h * sin(a), y + 0.69 * h, z + 0.26 * h * cos(a)],
        0.099 * h,
      );
    }
  });
  batch.castShadow = q > 0;
  batch.receiveShadow = true;
  layer.add(batch);
}
export function garden(group, f, q, refresh) {
  const layer = new T.Group();
  group.add(layer);
  const owned = new Set();
  layer.userData.retireGarden = () => {
    layer.traverse((n) => {
      if (n.isInstancedMesh) n.dispose();
    });
    for (const resource of owned) resource.dispose();
    owned.clear();
  };
  let seed = f.seed;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const path = f.paths[0],
    pads = f.pads[0],
    blocked = [
      ...pads.map(([x, z]) => [x, z, 1.24]),
      [...f.core, 3.51],
      [...path[0], 2.1],
      [...f.ogre, 2.91],
      [15, 5, 2.54],
      [0, -2.1, 3.94],
    ];
  // Restrict polyline tests spatially instead of scanning every bend per sample.
  const cells = new Map();
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i];
    for (let x = Math.floor(min(a[0], b[0]) - 6); x <= max(a[0], b[0]) + 6; x++)
      for (
        let z = Math.floor(min(a[1], b[1]) - 6);
        z <= max(a[1], b[1]) + 6;
        z++
      ) {
        const id = x * 100 + z;
        if (!cells.has(id)) cells.set(id, []);
        cells.get(id).push([a, b]);
      }
  }
  function clearance(x, z) {
    let v = 6;
    const lines = cells.get(Math.floor(x) * 100 + Math.floor(z));
    if (lines)
      for (const [a, b] of lines)
        v = min(v, segmentDistance(x, z, a, b) - 1.14);
    for (const [u, w, r] of blocked)
      if (abs(x - u) < v + r && abs(z - w) < v + r)
        v = min(v, hypot(x - u, z - w) - r);
    return v;
  }
  function height(x, z) {
    const run = min(edge(x, z), bank(x, z)),
      t = ramp(0.04, 2.6, clearance(x, z));
    const hills =
      0.22 +
      0.23 * sin(0.95 * x + z * 0.31) +
      0.12 * cos(1.83 * z - x * 0.47) +
      0.125 * sin(x * 2 + z * 3) +
      0.045 * sin(x * 7 + z * 5);
    return (
      -0.019 +
      t * ramp(-.15, 1.18, run) * (hills + 1.26 * ramp(13, 21, hypot(x, z))) -
      1.58 * (1 - ramp(-0.92, 0.16, run))
    );
  }
  const shade = blocked.map(([x, z, r]) => [x, z, r * 1.35]),
    trees = [],
    sets = new Map(),
    o = new T.Object3D();
  function scatter(key, x, y, z, w, h = w, d = w, a = rnd() * tau) {
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.y = a;
    o.updateMatrix();
    if (!sets.has(key)) sets.set(key, []);
    sets.get(key).push(o.matrix.clone());
  }
  function rock(x, y, z, w, h, d, large) {
    scatter(
      large ? "Slate" + (rnd() > 0.5 ? 1 : 2) : "Slate0",
      x,
      y,
      z,
      w,
      h,
      d,
    );
    if (w > 0.56) shade.push([x, z, w * 0.8]);
  }
  for (let j = 0; j < 455; j++) {
    const a = (j * tau) / 455,
      x = cos(a) * 30 * coast("moonfall", a),
      z = sin(a) * 24.6 * coast("moonfall", a);
    rock(x, -0.53, z, 1.9, 1.14 + rnd() * 1.7, 1.83, true);
  }
  for (let x = -29; x <= 29; x += 0.28)
    for (const d of [-1, 1]) {
      if (abs(abs(x) - 8) < 1.51) continue;
      let z = river(x) + d * (-bank(x, river(x)) + rnd() * 0.46 - 0.32);
      rock(
        x,
        -0.44,
        z,
        0.38 + 0.52 * rnd(),
        0.49 + 0.83 * rnd(),
        0.72,
        rnd() > 0.62,
      );
    }
  for (let i = 0; i < 26; i++) {
    const x = (rnd() - 0.5) * 7.4;
    rock(x, -0.16, -2.1 + rnd() * 0.5, 1.84, 1.76 + rnd() * 0.35, 1.65, true);
  }
  for (const [x, z] of [
    [-17, -2.8],
    [17, -2],
    [-18, 4],
    [13, 10],
    [-4, -14],
    [7, 15.6],
    [-18, -12],
    [20, 6],
    [0, 16.5],
    [-13, 10],
    [12, -15],
  ]) {
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4,
        u = x + cos(a) * Math.sqrt(i) * 0.72,
        v = z + sin(a) * Math.sqrt(i) * 0.76;
      if (
        clearance(u, v) > 1.43 &&
        clearance(u, v - 2.55) > 1.36 &&
        bank(u, v) > 0.52
      ) {
        rock(
          u,
          height(u, v) - 0.42,
          v,
          1.7 + rnd() * 1.4,
          1.07 + 4.79 * (1 - i / 16),
          2,
          true,
        );
      }
    }
  }

  for (let i = 0; i < 1850; i++) {
    const x = rnd() * 54 - 27,
      z = rnd() * 43 - 21.5,
      h = 1.56 + 2.81 * rnd();
    if (
      edge(x, z) < 1 ||
      bank(x, z) < 0.85 ||
      clearance(x, z) < 0.44 * h ||
      clearance(x, z - h * 0.56) < 0.36 * h ||
      trees.some(
        ([a, , b, r]) => (a - x) ** 2 + (b - z) ** 2 < (0.317 * (h + r)) ** 2,
      )
    )
      continue;
    const hue = sin(x * 0.47 + z * 0.4) + sin(z * 0.89) + 0.68 * rnd();
    const color =
      hue > 1.42
        ? rnd() > 0.67
          ? 0xf0972d
          : 0xcb4429
        : hue < -0.38
          ? 0x287979
          : rnd() > 0.62
            ? 0x97b739
            : 0x478456;
    trees.push([
      x,
      height(x, z) - 0.22,
      z,
      h,
      color,
      hue < 0.93 && cos(x * 7) > -0.27,
    ]);
    shade.push([x, z, h * 0.78]);
  }
  for (let i = 0; i < [1950, 4000, 6600, 8400][q]; i++) {
    const x = rnd() * 47 - 23.5,
      z = rnd() * 32 - 16,
      y = height(x, z);
    if (clearance(x, z) < 0.08 || y < -0.31 || edge(x, z) < 0.26) continue;
    const w = 0.62 + 0.96 * rnd(),
      r = rnd();
    if (r < 0.11) rock(x, y - 0.09, z, w * 0.49, w * 0.37, 0.51, false);
    else
      scatter(
        bank(x, z) < 0.35
          ? "Reed"
          : r < 0.32
            ? "Fern"
            : r < 0.59
              ? "Sorrel"
              : r < 0.72
                ? "Aster"
                : r < 0.85
                  ? "Leaves"
                  : "Reed",
        x,
        y - 0.028,
        z,
        w,
      );
  }
  crowns(layer, trees, rnd, q);
  floorMesh(layer, f, shade, q, height);
  water(layer);
  forged(() => architecture(f));
  for (const m of layer.children) {
    owned.add(m.geometry);
    owned.add(m.material);
  }
  prepareDemo().then((a) => {
    if (!a || !layer.parent) return;
    for (const [name, ms] of sets) {
      const slate = name.startsWith("Slate"),
        m = new T.InstancedMesh(
          a.shapes.get(name),
          slate ? a.stone : a.plant,
          ms.length,
        );
      ms.forEach((matrix, i) => m.setMatrixAt(i, matrix));
      m.receiveShadow = true;
      m.castShadow = q > 0 && slate;
      m.name = name;
      layer.add(m);
    }
    refresh();
  });
}
