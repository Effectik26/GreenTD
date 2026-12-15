// Fixed seed estimates per lane, not an in-game source of rewards.
// Assume every enemy is killed. Rush spending whenever cooldown permits.
import {initRng} from './random-test.mjs'
import {draw,drops,prizes,price,cooldown} from './public/luck.mjs'
import {count,kindAt} from './public/waves.mjs'
import {durations} from './public/economy.mjs'
const samples=20000
for(const n of [1,2,3,4]){
 const random=initRng(111+n)
 const wave=[], intervals=[3.55,3.2,2.9,2.65]
 let ordinary=0, bosses=0
 for(let w=1;w<=40;w++){
  const enemies=[]
  for(let i=count(w,n);i>0;i--){
   const boss=kindAt(w,i,n)===9
   boss?bosses++:ordinary++
   enemies.push({drop:drops[Number(boss)],interval:intervals[w-37]??.80})
  }
  wave.push(enemies)
 }
 let spins=0,pays=0,gotItem=0,gotPermit=0,items=0,permits=0,crystals=0,late=0
 for(let j=0;j<samples;j++){
   let time=0,available=0,wallet=0,item=false,permit=false
   function tryDraw(){
    if(wallet<price||time<available)return
    const p=prizes[draw(random).pid];spins++;wallet-=price;available=time+cooldown
    if(p.type==='refund')wallet+=p.value
    if(p.type==='item'){items++;item=true}
    if(p.type==='permit'){permits++;permit=true}
   }
   for(const [w,enemies] of wave.entries()){
    for(const [index,{drop,interval}] of enemies.entries()){
     time+=interval
     if(random()<drop.chance){wallet+=drop.amount;crystals+=drop.amount;if(w>=36)late+=drop.amount}
     if(w!==39||index<enemies.length-1)tryDraw()
    }
    if(w!==39)for(let t=0;t<durations.between;t++){time+=1;tryDraw()}
   }
   pays+=wallet;gotItem+=+item;gotPermit+=+permit
 }
 const mean=x=>+(x/samples).toFixed(3)
 console.log(JSON.stringify({n,samples,ordinary,bosses,expected:ordinary*.03+bosses*.90,crystals:mean(crystals),late:mean(late),spins:mean(spins),items:mean(items),permits:mean(permits),chanceItem:mean(100*gotItem),chancePermit:mean(100*gotPermit),unused:mean(pays)}))
}
