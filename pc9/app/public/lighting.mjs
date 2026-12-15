import { visual } from "./tuning.mjs";
import * as T from "./three.js";
// HDR resolve for high settings. Orthographic depth is linear, measured in scene units.
export function composition(r, s, c) {
  const size = new T.Vector2(),
    layer = new T.Scene(),
    lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  let target, level;
  const mat = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      hdr: { value: null },
      depthTex: { value: null },
      pixels: { value: new T.Vector2() },
      radius: { value: 0.01 },
    },
    vertexShader: `varying vec2 coord;
 void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 coord;uniform sampler2D hdr,depthTex;uniform vec2 pixels;uniform float radius;
 void main(){
 vec4 col=textureLod(hdr,coord,0.);
 float d=texture2D(depthTex,coord).x;
 float occlusion=0.;
 vec2 dir=vec2(.97,.243);
 for(int i=0;i<10;i++){
   vec2 uv=coord+dir*pixels*(1.7+radius*float(i));
   float dz=(d-texture2D(depthTex,uv).x)*159.9;
   occlusion+=smoothstep(.055,.21,dz)*(1.-smoothstep(.25,.86,dz));
   dir=mat2(-.737,.676,-.676,-.737)*dir;
 }
 vec3 bloom=vec3(0.);
 for(int i=2;i<6;i++){
  vec3 a=textureLod(hdr,coord,float(i)).rgb;
  bloom+=max(a-${visual.bloomThreshold.toFixed(4)},0.)*${visual.bloom.toFixed(4)};
 }
 vec3 lit=col.rgb*(1.-.044*occlusion)+bloom;
 gl_FragColor=vec4(lit,col.a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  });
  layer.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat));
  return (q) => {
    r.getDrawingBufferSize(size);
    if (!target || level !== q) {
      target?.dispose();
      level = q;
      target = new T.WebGLRenderTarget(size.x, size.y, {
        type: T.HalfFloatType,
        samples: q === 3 ? 4 : 2,
        depthTexture: new T.DepthTexture(size.x, size.y),
        minFilter: T.LinearMipmapLinearFilter,
        generateMipmaps: true,
      });
      mat.uniforms.hdr.value = target.texture;
      mat.uniforms.depthTex.value = target.depthTexture;
    }
    target.setSize(size.x, size.y);
    mat.uniforms.pixels.value.set(1 / size.x, 1 / size.y);
    mat.uniforms.radius.value = Math.min(3.2, (0.018 * size.y) / c.top);
    r.setRenderTarget(target);
    r.render(s, c);
    r.setRenderTarget(null);
    r.render(layer, lens);
  };
}
