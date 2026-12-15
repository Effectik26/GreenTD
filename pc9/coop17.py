from pathlib import Path
p=Path("client-test.mjs")
s=p.read_text()
s=s.replace('  const h = await player("Ведущий"),','''  for(const n of [2,3]){
   const names=["Рунный волк","Лист","Эльф"].slice(0,n),group=[]
   for(const name of names) group.push(await player(name))
   const lead=group[0]
   lead.act("create",{n});await until(()=>lead.m)
   const join={ip:host,port:+lead.welcome.addresses[0].url.split(":")[1],code:lead.m.code}
   for(const c of group.slice(1)){
    c.act("join",join);await until(()=>c.m)
    c.act("clientReady")
   }
   await until(()=>lead.m.players.length===n&&lead.m.players.every(p=>p.ready))
   lead.act("start")
   await until(()=>group.every(c=>c.m.s&&!c.m.s.sync))
   group[1].act("gift",{to:0,amount:23,order:1})
   group.forEach((c,i)=>c.act("build",{id:i*20,k:0}))
   await until(()=>group.every(c=>c.m.s.payments[1]===1&&Object.keys(c.m.s.built).length===n))
   lead.act("wave")
   await until(()=>group.every(c=>c.m.s.units.length>=n))
   lead.act("pause")
   await until(()=>group.every(c=>c.m.s.paused))
   for(const c of group){
    assert.deepEqual(c.m.players.map(p=>p.name),names)
    assert.deepEqual(c.m.s,lead.m.s)
    assert.equal(c.m.s.gold[0],203)
    assert.equal(c.m.s.gold[1],157)
    assert.equal(c.m.s.built[20].i,1)
   }
   lead.msg({type:"leave"})
   await until(()=>group.slice(1).every(c=>c.expired))
   console.log(n,"clients: names, gifts, builds, simulation clock, weather and full fight snapshot agree")
  }
  const h = await player("Ведущий"),''')
p.write_text(s)
