from pathlib import Path
p=Path('app/public/towers.mjs')
s=p.read_text()
a=s.index('  bevel(iron, 0, 0.115')
b=s.index('function archer',a)
s=s[:a]+'''  const arc=k===2||k===3||k===4||k===7
  const wall= [0x654032,0x483a3c,0x466584,0x413352,0x2b4848,0x72523e,0x5c3941,0x7b5543,0x543735][k]
  const trim=l>2?gold:brass, pane=arc?c:0xffb152
  const accent=[0x176f98,0x923128,0x0f799a,0x6b3080,0x1a794d,0x18446c,0xb63633,0xc87524,0x91522c][k]
  bevel(ink,0,.07,0,1.65,.14,1.65)
  drum(iron,0,.17,0,1.53,.137,1.53)
  drum(brass,0,.216,0,1.59,.047,1.59)
  taper(wall,0,.226+h/2,0,1.228,h+.05,1.228)
  const n=arc?5:6
  radial(n,.477,.22,()=>{
    const tall=.65*h, cap=tall*.68
    // Recessed lancet with a split bronze surround
    box(ink,0,tall*.51,.032,.212,tall,.107,0,-.19)
    box(shine+pane,0,tall*.497,.103,.085,tall*.72,.033,0,-.195)
    for(const d of [-1,1]){
      bar(iron,[d*.119,.018,.149],[d*.119,cap,.057],.051,.071)
      bar(trim,[d*.119,cap,.059],[0,tall,.019],.042,.067)
    }
    bar(brass,[-.123,tall*.37,.133],[.123,tall*.37,.133],.032)
  })
  radial(n,.58,.197,(j)=>{
    bar(iron,[0,0,.02],[0,h,-.121],.21,.168)
    bar(l<3?bronzeTone:trim,[0,.033,.12],[0,h+.04,-.039],.078,.07)
    bevel(iron,0,.094,.051,.258,.177,.255)
    bevel(brass,0,.18,.043,.248,.052,.24)
    if(l>=2){
      fang(arc?silver:brass,[0,.177,.128],[0,.13+h*.53,.15],.101)
      gem(shine+pane,0,.225,.183,.077,.12,.064)
    }
    if(l>=3){
      box(b===2?teal:accent,0,h*.829,.006,.231,h*.44,.093)
      gem(trim,0,h*.79,.059,.139,h*.289,.053)
    }
    if(l===5){
      bar(iron,[0,.132,.148],[0,h+.199,.229],.126,.143)
      fang(trim,[0,h,.239],[0,h+.55,.31],.171)
      gem(shine+pane,0,h+.084,.301,.077,.212,.062)
    }
  },PI/n)
  bevel(ink,0,h+.192,0,1.41,.168,1.41)
  drum(accent,0,h+.271,0,1.466,.077,1.466)
  drum(trim,0,h+.328,0,1.52,.051,1.52)
  radial(n*2,.694,h+.295,j=>{
    box(j%2?iron:wall,0,.01,0,.295,.149,.105)
    gem(j%2?trim:shine+pane,0,.016,.07,.065,.091,.037)
    if(l>=4&&j%2){
      bevel(brass,0,.139,0,.183,.193,.18)
      spike(trim,0,.302,0,.169,.194,.17)
    }
  })
}
const bronzeTone=0x986333
''' + s[b:]
s=s.replace('      tile(\n','''      radial(15,r*.434,j*.212+.101,(i)=>{
        box(i%2?c:roof,0,0,0,r*.171,.127,.06,0,-.74)
        bar(i%3?dark:brass,[0,-.08,.049],[0,.146,-.166],.016)
      },j*.197)
      tile(
''')
s=s.replace('  joint(0, h + 0.365','''  if(k<7 && kick>.02 && (o.yaw!=null||show)){
    const height=h+(k===0?1.136:k===5||k===1?.786:1.18)
    const m=k===1?0xff9242:k===5?0xffd890:c
    const dx=sin(aim),dz=cos(aim)
    glow(m,dx*.69,height,dz*.69,kick*1.29)
    for(let j=0;j<6;j++){
      const r=(1-kick)*.41,a=j*1.047+t
      gem(shine+m,.61*dx+r*sin(a),height+r*1.69,.61*dz+r*cos(a),.035,.14*kick,.045,a,j)
    }
  }
  joint(0, h + 0.365''')
p.write_text(s)
p=Path('app/public/forge.mjs')
s=p.read_text().replace('const hoop = new T.TorusGeometry(0.475, 0.025, 6, 40)','const hoop = new T.TorusGeometry(0.486, 0.014, 5, 32)')
p.write_text(s)

