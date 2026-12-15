exec(open('../hooks19.py').read().split('change("game.mjs"')[0])
change("public/front.mjs",'const pageContent = (page, nick, n) =>', 'const pageContent = (page, nick, n,account) =>','Грум берёт 3 ♦','Грум берёт ${stake(account.learned)} ♦','pageContent(page, nick, n).replace("берёт 3 ♦","берёт "+stake(account.learned)+" ♦")','pageContent(page, nick, n,account)')
f=Path('public/front.mjs')
s=f.read_text();s=s[:s.index('    case "profile":')]+s[s.index('    case "coop":'):];f.write_text(s)
change('public/app.mjs','''const el =
    next === "rename"
      ? ui.querySelector("#heroName")
      : focus && ui.querySelector(focus);''','''const el = focus && ui.querySelector(focus);''')
change('public/gear-ui.mjs','s.expanded,','s.expanded,') if False else None
change('public/luck.mjs','let r = random() * 10000;', 'let r = random() * 10000;\n  if(!perks(n).items)r=Math.floor(r);')
change('public/talent-art.mjs','<svg width="0" height="0" style="position:absolute"', '<svg width="0" height="0" style="position:absolute;width:0;height:0"')
change("public/profile-ui.mjs",'const fmt=n=>+n.toFixed(3);','const fmt=n=>+n.toFixed(3);','<small>Профиль　 /　${ranks[g.rank][1]}</small>','<small title="ID · ${p.id}">Профиль　 /　${ranks[g.rank][1]}</small>')
change('treasury.mjs','built: 0,','built: 0, deployed:0,')
change('game.mjs','delete s.built[id];','delete s.built[id];s.totals[i].deployed--;','s.totals[i].built++;','s.totals[i].built++;s.totals[i].deployed++;')
change('career.mjs','if(!t.built&&!t.damage&&!c.spins)continue;','', 'if(s.phase==="fight"&&c.reach<s.w)','if(s.phase==="fight"&&t.deployed>0&&c.reach<s.w)','if(!online(s,i)||c.reach!==s.w)continue;', 'if(!online(s,i)||(c.reach!==s.w&&s.phase!=="lost"))continue;')
change('public/progression.mjs','if(!/^[a-f0-9-]{36}$/i.test(id)||','if(typeof id!=="string"||!/^[a-f0-9-]{36}$/i.test(id)||','c.waves>40||c.reach>40||c.wins+c.losses>1||c.wins&&c.waves<1','c.waves>c.reach||c.reach>40||c.wins+c.losses>1||c.wins&&(c.reach!==40||!c.waves)')
change('client-test.mjs','import net from "node:net";','import net from "node:net";\nimport {cap} from "./public/progression.mjs";','lead.act("create", { n });','lead.act("create", { n,profile:{xp:cap,learned:10} });','assert.deepEqual(c.m.s, lead.m.s);','''assert.deepEqual(c.m.s, lead.m.s);
      assert.equal(c.m.players[0].level,30);
      assert.equal(c.m.players[1].level,1);
      assert.deepEqual(c.m.s.talents,[10,...Array(n-1).fill(0)]);
      assert.equal(c.progress.receipt.id,lead.m.matchId);
      assert.equal(c.progress.receipt.c.reach,1);
      assert.equal(c.progress.receipt.n,c===lead?10:0);''','b.act("join", { ...join, port: proxy.address().port });','b.act("join", { ...join, profile:{xp:cap,learned:7}, port: proxy.address().port });','assert.equal(b.welcome.session.token, original);','assert.equal(b.welcome.session.token, original);assert.equal(b.m.s.talents[2],7);assert.equal(b.m.s.offline,0);')
change('package.json','"test": "node graphics','"test": "node progression-test.mjs && node graphics')
change('progression-test.mjs','import {count,kindAt}', 'import {count}','const z=game(3,','''const loss=game(1,{map:"solo"});
command(loss,0,{op:"wave"});loss.hp=0;tick(loss);
assert.equal(loss.career[0].losses,1);assert.equal(loss.career[0].waves,0);
const z=game(3,''')
