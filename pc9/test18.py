from pathlib import Path
exec(Path('../init18.py').read_text()[Path('../init18.py').read_text().index("def edit("):].split("edit('public/protocol'")[0])
edit('siege-test',('assert.equal(pads.length, 80);','const seats=f.paths.length;assert.equal(pads.length, seats*20);'),('n <= 4; n++)\n    for (let first = 0; first < 4;','n <= seats; n++)\n    for (let first = 0; first < seats;'),('(first + i) % 4','(first + i) % seats'),('3 maps, 48 squads','4 maps, 30 squads'),('n <= 4; n++) {\n    const gates = [3, 1, 2, 0].slice','n <= fields[map].paths.length; n++) {\n    const gates = [3, 1, 2, 0].filter(g=>g<fields[map].paths.length).slice'),('across three maps','across four maps'),('advance(empty, 2000);','advance(empty, Math.ceil(20*(30+Math.max(...fields[map].lengths)/0.5)));'))
edit('pressure-test',('map: "valley"','map: "pass"'))
edit('strategy-test',('const rows = [];','import {fields} from "./public/data.mjs";\nconst rows = [];'),('["pass", "valley", "gates"]','Object.keys(fields)'),('for (const n of [1, 2, 3, 4])','for (let n=1;n<=fields[map].paths.length;n++)'),('map: "valley"','map: "solo"'))
p=Path('run-match.mjs')
s=p.read_text()
s='import {fields} from "./public/data.mjs";\n'+s[:s.index(': map === "gates"')]+''': {solo:[7,2,5,8,6,4,3,9,1,0,10],duo:[6,1,4,9,3,5,7,2,0,8,10],trio:[7,0,3,1,4,5,2,6,8,9,10]}[map];\n'''+s[s.index('    const types ='):]
p.write_text(s.replace('% 4),','% fields[map].paths.length),').replace('{ map: "valley" },\n        { map: "gates" },','{map:"solo"}, {map:"duo",n:2},{map:"trio",n:3},'))
edit('client-test',('assert.deepEqual(solo.welcome.addresses, []);','assert.deepEqual(solo.welcome.addresses, []);assert.equal(solo.m.map,"solo");'),('    lead.act("start");','''    const map = n===2?"duo":"trio";
    assert(group.every(c=>c.m.map===map));
    const guest=group[1];
    guest.act("gate",{gate:n});
    await until(()=>guest.errors.length);
    lead.act("settings",{map:"solo",difficulty:"normal"});
    await until(()=>lead.errors.length);
    assert.equal(lead.m.map,map);
    lead.act("settings",{map:"pass",difficulty:"normal"});
    await until(()=>group.every(c=>c.m.map==="pass"&&!c.m.players[1].ready));
    guest.act("gate",{gate:3});
    await until(()=>group.every(c=>c.m.players[1].gate===3));
    lead.act("settings",{map,difficulty:"normal"});
    await until(()=>group.every(c=>c.m.map===map&&c.m.players[1].gate===1));
    for(const c of group.slice(1))c.act("clientReady");
    await until(()=>lead.m.players.every(p=>p.ready));
    lead.act("start");'''))
