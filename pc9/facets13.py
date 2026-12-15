from pathlib import Path
p=Path('veyron.mjs');s=p.read_text()
s=s.replace("shield(m,k.map(p=>[p[0],p[1],p[2]+.035]),w*.73,null,0,false)", """shield(m,k.map(p=>[p[0],p[1],p[2]+.035]),w*.73,null,0,false)
 const tip=[x,y,z+w*.73+.036]
 if(w>.08)for(let i=0;i<4;i++){
 let p=k[i],q=k[(i+1)%4]
 const rim=(p,r=.085)=>add(mix(p,tip,r),[0,0,.041])
 tube(i===0||i===2?crack:edge,[rim(p),rim(p,.493),add(tip,[0,0,.005])],.005,4)
 tube(black,[rim(p),rim(q)],.007,4)
 if(w>.12)for(let j=0;j<4;j++){
 let r=(j+1)*.21
 let a=rim(mix(p,q,r),.124),b=rim(mix(p,q,r+.09),.163),c=rim(mix(p,q,r-.043),.212)
 tube(gold,[a,b,c],.005,4)
 }
 }""")
s=s.replace('gem(s*.351,4.49', '''// Temple filigree and bone sutures
 tube(bronze,[[.113*s,4.513,.795,.014],[.232*s,4.577,.733,.018],[.283*s,4.741,.611,.009],[.294*s,4.828,.572,.002]])
 tube(gold,[[.099*s,4.529,.795,.007],[.18*s,4.608,.735,.012],[.229*s,4.771,.621,.004]])
 tube(horn,[[s*.253,4.237,.741],[s*.19,4.206,.768],[s*.172,4.174,.765]],.005,4)
 for(let j=0;j<3;j++)rivet([s*(.086+j*.068),4.363+j*.028,.84-j*.026],.011)
 gem(s*.351,4.49''')
s=s.replace("gem(s*1.289,3.898", """for(let i=0;i<2;i++){
 let z=.756+i*.013
 tube(i?gold:bronze,[F(1.383,4.118,z-.105,.004),F(1.518,4.04,z-.06,.015),F(1.637,3.949,z-.122,.013),F(1.532,3.84,z-.01,.003)])
 tube(gold,[F(1.17,3.617,.782,.005),F(1.17,3.763,.82,.017),F(1.067,3.875,.783,.006)])
 }
 gem(s*1.289,3.898""")
s=s.replace("for(let t of [0,.153,.307])","""// Veins in the blade, with a branching enamel inlay
 for(let t of [.275,.48,.72]){
 const fissure=Array.from({length:7},(_,i)=>{
 let k=curve(t+i*.024,.18,.109)
 return mix(k,ax(.16*s,1.62,.129),.18+i*.086+(i%2)*.091)
 })
 tube(crack,fissure.map((p,i)=>p.concat(.009-.0011*i)),0,5,10)
 tube(jade,[fissure[2],add(fissure[2],[s*.066,-.061,.003]),add(fissure[2],[s*.04,-.13,.003])],.007,4)
 }
 for(let t of [0,.153,.307])""")
# flare the hem behind the knees during the stride
s=s.replace("-.26*move*(.6+.4*cos(v*2))","-.33*move*(.65-.35*cos(v*2))")
p.write_text(s)
