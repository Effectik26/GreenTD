// Linear radiance. The scene's existing post pass resolves the half-float buffer and applies ACES.
export const endColor=`
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
export const noiseGL=`
 uniform sampler2D turbulence;
 float noise3(vec3 p){
   vec3 a=floor(p),b=fract(p); b=b*b*(3.-2.*b);
   vec2 xy=a.xy+b.xy+.5+vec2(37.,17.)*a.z;
   vec2 v=texture2D(turbulence,xy/256.).rg;
   return mix(v.x,v.y,b.z);
 }
 float fb(vec3 p){return .62*noise3(p)+.27*noise3(p*2.13+4.)+.11*noise3(p*4.35-8.);}
 float line(float d,float w){return 1.-smoothstep(w*.3,w,abs(d));}
 float sat(float x){return clamp(x,0.,1.);}
 mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
`;
export const planeVertex=`
 attribute vec4 params;
 varying vec4 fx;
 varying vec3 tint,local,eye;
 void main(){
   local=position;fx=params;tint=instanceColor;
   mat4 mv=modelViewMatrix*instanceMatrix;
   eye=normalize(vec3(mv[0].z/dot(mv[0].xyz,mv[0].xyz),mv[1].z/dot(mv[1].xyz,mv[1].xyz),mv[2].z/dot(mv[2].xyz,mv[2].xyz)));
   gl_Position=projectionMatrix*mv*vec4(position,1.);
 }`;
export const groundFragment=noiseGL+`
 varying vec3 local,tint;
 varying vec4 fx;
 void main(){
   vec2 p=local.xz;
   float t=fx.x,r=length(p),a=atan(p.y,p.x),mode=fx.y,f=fx.z,u=fx.w;
   if(r>1.)discard;
   float w=clamp(fwidth(r),.002,.026);
   vec2 pp=turn(.25*t)*p;
   float n=fb(vec3(pp*5.,t*.65)),q=fb(vec3(p*11.,t*.25));
   float rim=0.,body=0.,shade=0.;
   if(mode<.5){
     // Moving penumbra and hot contact under falling rocks, ice and levitating cores.
     shade=pow(1.-r*r,3.5)*.91;
     body=u*pow(1.-r,3.)*.52;
   }else if(mode<1.5){
     float m=r+.08*(q-.5);
     float b=abs(fract((a+.15*n+.042*q)*2.38732)-.5);
     float shard=line(b,.04+w*1.6)*smoothstep(.04,.27,r)*(1.-smoothstep(.56,.92,m+.32*q-.16));
     float front=line(m-u,.032+w)*(.32+1.7*q);
     body=pow(1.-r,2.)*(.27+.94*n)+shard*1.8;
     rim=front*1.09+line(m-u,.11)*.30;
     shade=smoothstep(.0,.35,r)*(1.-smoothstep(.56,1.,m))*.69;
   }else if(mode<2.5){
     float vortex=sin(4.*a+log(.06+r)*11.+t*3.+n*5.);
     body=(.35+.45*vortex+.65*n)*pow(1.-r,1.4)*1.10;
     rim=line(vortex-.91,.09)*smoothstep(.14,.44,r)*(1.-r)*1.42;
     shade=.9*(1.-smoothstep(.12,.91,r));
   }else if(mode>3.5){
     float b=abs(fract((a+.42*t)*1.27324)-.5);
     float teeth=abs(fract((a-.24*t)*7.6394)-.5);
     float arm=line(abs(r-.60)+.88*b-.31,.015+w);
     float star=line(r-.6-.25*cos(4.*a+1.68*t),.008+w);
     rim=(arm+.67*star+.64*line(r-.938,.007+w)+line(r-.82,.082)*line(teeth,.13))*(.27+.95*q);
     body=(.48+.39*sin(a*8.+t*3.3+q*2.3))*pow(1.-r,1.1)*.72;
     shade=.65*(1.-smoothstep(.18,.96,r));
   }else{
     // Engraved concentric tracks, inset diamonds and interrupted rotating marks.
     float tick=abs(fract((a-t*.26)*9.5493)-.5);
     float k=abs(fract((a+t*.14)*1.90986)-.5);
     float diamond=abs(r-.776)+k*.31;
     float g=line(r-.914,.008+w)+.38*line(r-.884,.004+w);
     g+=line(r-.847,.023)*line(tick,.10);
     g+=line(diamond-.059,.007+w)+.42*line(diamond,.04);
     g+=line(r-.648,.006+w)*smoothstep(.13,.3,k);
     g+=line(r-.615,.008+w)*(1.-smoothstep(.08,.18,k));
     float rad=.48*cos(.523599)/cos(mod(a-.21*t,1.047198)-.523599);
     g+=.52*(line(r-rad,.008+w)+line(r-.48*cos(.523599)/cos(mod(a-.21*t+.523599,1.047198)-.523599),.008+w));
     rim=g*(.58+.36*sin(3.*a-2.*t)+.3*n)+line(r-u,.019+w)*1.25;
     body=.21*line(r-.775,.17)+pow(1.-r,1.7)*(.31+.47*n);
     shade=.36*(1.-smoothstep(.75,1.,r));
   }
   float light=max(0.,body+rim*1.6);
   vec3 rgb=tint*light+vec3(.72,.84,1.)*pow(max(rim-.72,0.),2.)*.58;
   float alpha=max(shade,min(.84,light*.52))*f;
   gl_FragColor=vec4(rgb/max(.001,max(shade,light*.52))*(.83+.17*light),alpha);
`+endColor;
export const volumeFragment=noiseGL+`
 varying vec3 local,tint,eye;
 varying vec4 fx;
 uniform int slices;
 void main(){
   float t=fx.x,style=fx.y,fade=fx.z,p=fx.w;
   // Orthographic camera. Intersect the ray and the local ellipsoid analytically.
   vec3 d=normalize(eye),o=local-dot(local,d)*d;
   float lens=dot(o,o);
   if(lens>=1.)discard;
   float h=sqrt(1.-lens),rho=sqrt(lens);
   vec3 rgb=vec3(0.);float alpha=0.;
   vec3 face=o+h*d;
   if(style>2.5 && style<3.5){
     // Tilted, orbiting accretion disk. Bend the rear image above and below the shadow.
     vec3 right=normalize(cross(vec3(.02,1.,0.),d)),up=cross(d,right);
     vec2 uv=turn(.17)*vec2(dot(o,right),dot(o,up));
     float b=.278,w=max(.002,fwidth(rho));
     vec2 lensUV=uv*(1.-.102/(lens+.019));
     vec2 disk=vec2(uv.x,mix(lensUV.y,uv.y,smoothstep(-.12,.06,uv.y))*3.55);
     float dist=length(disk),a=atan(disk.y,disk.x);
     float spin=a+3.*log(.1+dist)-t*2.;
     float eddy=fb(vec3(sin(spin)*2.1,cos(spin)*2.1,dist*21.-t*.7));
     float strand=.5+.5*cos(dist*114.+eddy*7.+a*3.-t*4.);
     float path=(1.-smoothstep(.38,1.,dist))*smoothstep(.205,.38,dist);
     float m=path*(.19+eddy*eddy*3.2+strand*.58)*(.84+.5*uv.x);
     float ring=exp(-abs(rho-b)*22.)*1.3+line(rho-b,.009+w)*3.6;
     float arc=line(rho-b-.03-.014*sin(3.*a+t*2.),.014+w)*(.5+.5*cos(a+t));
     float halo=pow(1.-rho,2.)*.54;
     vec3 black=vec3(.005,.0004,.019);
     vec3 fire=mix(tint,vec3(1.,.40,.72),sat(1.6-2.7*dist));
     rgb=fire*(m*2.8+arc)+tint*(ring+halo)+vec3(1.,.65,.92)*pow(.66*ring,1.45);
     float visible=smoothstep(b-w,b+w,rho);
     rgb=mix(black,rgb,visible)+fire*path*.46;
     alpha=max(1.-visible,sat(halo+m*1.8+ring+arc));
     rgb/=max(.24,alpha);
   }else if(style>3.5 && style<4.5){
     // Faceted protective membrane with a polar scan and hexagonal cells.
     if(face.y<-.05)discard;
     vec2 v=vec2(atan(face.z,face.x)*.95493,asin(face.y)*.94)*2.;
     vec2 s=vec2(1.,1.73205);
     vec2 a=mod(v,s)-.5*s,b=mod(v-.5*s,s)-.5*s;
     vec2 q=abs(dot(a,a)<dot(b,b)?a:b);
     float edge=max(q.x,dot(q,vec2(.5,.866025)));
     float k=smoothstep(.456,.5,edge)*(.45+.55*pow(1.-h,2.));
     float scan=line(face.y-fract(t*.35),.079);
     float g=pow(1.-h,2.3)*2.9+.74*k+.32*scan+.07;
     alpha=sat(g*.57);
     rgb=tint*(1.15+g*1.2)+.34*scan;
   }else{
     // Bounded front-to-back volume integration. Optical thickness remains stable across quality tiers.
     float fire=1.-step(1.5,style),trail=1.-step(.5,style);
     float j=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
     float stepSize=2.*h/float(slices);
     for(int i=0;i<20;i++){
       if(i>=slices||alpha>.982)break;
       vec3 pos=o+d*(h-(float(i)+j)*stepSize);
       vec3 q=pos;
       q.xz=turn(t*.47+q.y*1.1)*q.xz;
       float n=fb(q*(3.8+p*2.1)+vec3(5.,-t*(1.3+fire*1.55),t*.32));
       float fall=1.-length(pos*vec3(1.,1.-.18*trail,1.));
       float heat=fall+(.55-n)*.94+.09-.16*p;
       float den=smoothstep(.035,.44,heat)*smoothstep(.0,.26,fall);
       if(den<.001)continue;
       float op=1.-exp(-den*stepSize*(fire>.5?4.2:1.65));
       vec3 hot;
       if(fire>.5){
         float power=sat((heat-.17-.38*p)*1.64);
         hot=mix(vec3(.058,.023,.042),vec3(2.45,.115,.012),smoothstep(.02,.38,power));
         hot+=vec3(3.2,1.28,.068)*smoothstep(.34,.79,power)+vec3(3.,4.,1.68)*pow(power,5.);
       }else{
         hot=tint*(.23+1.8*heat+1.8*n)+vec3(.36,.48,.65)*heat*heat;
       }
       rgb+=(1.-alpha)*op*hot;alpha+=(1.-alpha)*op;
     }
     rgb=rgb/max(.01,alpha);
     if(style>1.5)alpha*=.43;
   }
   gl_FragColor=vec4(rgb,alpha*fade);
`+endColor;
export const shardVertex=`
 attribute vec4 params;
 varying vec3 tint,worldNormal,viewDir;
 varying vec4 fx;
 varying float tip;
 void main(){
   fx=params;tint=instanceColor;
   vec4 pos=modelViewMatrix*instanceMatrix*vec4(position,1.);
   mat3 rot=mat3(instanceMatrix);
   vec3 n=rot*(normal/vec3(dot(rot[0],rot[0]),dot(rot[1],rot[1]),dot(rot[2],rot[2])));
   worldNormal=normalize(n);
   viewDir=vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z);
   tip=position.y;
   gl_Position=projectionMatrix*pos;
 }`;
export const shardFragment=noiseGL+`
 varying vec3 tint,worldNormal,viewDir;
 varying vec4 fx;varying float tip;
 void main(){
   vec3 n=normalize(worldNormal);
   vec3 l=normalize(vec3(-.65,1.,.33));
   float rim=pow(1.-abs(dot(n,viewDir)),3.);
   float spec=pow(max(0.,dot(n,normalize(viewDir+l))),16.);
   float sun=max(0.,dot(n,l)),val=.076+sun*.74+.064*n.z;
   float glow=fx.x;
   vec3 rgb=tint*(val+glow*(.066+max(.0,tip)*.39+rim*.65));
   rgb+=vec3(.65,.88,1.)*glow*(spec*1.75+rim*.37+smoothstep(.8,1.,tip)*.89);
   gl_FragColor=vec4(rgb,1.);
`+endColor;
export const rayVertex=`
 attribute vec4 params;
 varying float body; varying vec2 v;
 varying vec3 radiance;
 void main(){
   vec3 a=instanceMatrix[3].xyz,b=params.xyz;
   vec3 start=(modelViewMatrix*vec4(a,1.)).xyz,finish=(modelViewMatrix*vec4(b,1.)).xyz;
   vec2 tangent=finish.xy-start.xy;float len=length(tangent);
   tangent=len>.0001?tangent/len:vec2(1.,0.);
   vec2 right=vec2(-tangent.y,tangent.x);
   vec3 pt=mix(start,finish,uv.x);
   pt.xy+=params.w*(right*position.y+tangent*position.x);
   body=len/(2.*params.w);
   v=vec2(position.x*(1.+len/(2.*params.w)),position.y);
   radiance=instanceColor;
   gl_Position=projectionMatrix*vec4(pt,1.);
 }`;
// Reuse a line quad for sparks, coronae and directional filament segments.
export const rayFragment=`
 varying vec2 v;
 varying vec3 radiance;
 varying float body;
 void main(){
   float q=length(vec2(max(0.,abs(v.x)-body),v.y));
   if(q>=1.)discard;
   float power=.24*pow(1.-q,2.)+.76*exp(-q*q*65.);
   gl_FragColor=vec4(radiance*power,1.);
`+endColor;
