// Display only. Authoritative state and the match clock continue independently.
import { getLanguage, t } from "./i18n.mjs";
import { playCrystal } from "./sound.mjs";

const host = document.createElement("div");
host.id = "crystal-loading";
host.hidden = true;
host.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:#070811;overflow:hidden";
const root = host.attachShadow({mode:"open"});
const $ = selector => root.querySelector(selector);
const $$ = selector => Array.from(root.querySelectorAll(selector));
const label = (ru,en) => getLanguage()==="ru" ? ru : en;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const scenes = () => $$(".layer");
const stage = () => $("#stage");
document.body.append(host);
root.innerHTML=`<style>
*{box-sizing:border-box}
:host{margin:0;background:#05050b;color:#f4ebd7;font:16px man,sans-serif;display:grid;height:100vh;height:100dvh;grid-template-rows:1fr;overflow:hidden;user-select:none}
main{min-height:0;position:relative;overflow:hidden;display:grid;place-items:center}
#stage{width:1600px;height:900px;transform-origin:center;position:absolute;overflow:hidden;isolation:isolate;background:#070811}
.layer,.all,canvas{position:absolute;inset:0;width:100%;height:100%}
#launch{background:#0a0716;--glow:#bd7cff;--lit:#f9e6ff;--bar:#9a37ff}
#land{background:#051324;--glow:#69e3f9;--lit:#d7feff;--bar:#129dc7}
#atlas{background:#0a0616;--glow:#d49aff;--bar:#942deb;--lit:#f5dbff}
#mount{position:absolute;inset:0;overflow:hidden}
#launch .painting{background:url(/voidward-menu.webp) 50% 50%/cover}
#launch .veil{background:linear-gradient(180deg,#06041388,transparent 40%,#09031611 49%,#0b0315d8 86%,#05020bf7),radial-gradient(ellipse 55% 48% at 50% 46%,#08020f9c,transparent),radial-gradient(ellipse at center,transparent 50%,#03020ac9)}
#launch .brand{position:absolute;width:930px;left:335px;top:185px;filter:drop-shadow(0 8px 16px #05010c) drop-shadow(0 4px 24px #3a0756)}
#launch .brand img{display:block;width:100%}
.brand .gleam{background:linear-gradient(112deg,transparent 27%,#fff9 33%,transparent 40%);background-size:380% 100%;mask:url(/voidward-logo.webp) center/contain no-repeat;mix-blend-mode:screen}
#introStar{position:absolute;left:50%;top:244px}
#land{background:radial-gradient(ellipse at 13% 47%,#132138,#060f1d 46%,#02070f)}
#land .painting{position:absolute;top:-83px;right:-15px;width:930px;height:1395px;background:url(/lunar-knight.webp) top/100% no-repeat;mask:linear-gradient(90deg,transparent,#000 26%)}
#land .veil{background:linear-gradient(90deg,#04091460 0,#070b1990 36%,transparent 65%),linear-gradient(0deg,#02060ff9,transparent 33%),radial-gradient(ellipse at 69% 40%,transparent 23%,#00071844 53%,#01051092)}
#atlas .painting{background:url(/talent-ui-art/sanctuary.webp) center/cover;opacity:.5}
#atlas .veil{background:linear-gradient(90deg,#080611ae 0%,#0b0615f6 41%,#100820aa 86%),linear-gradient(#04010b40,transparent 18%,#11092377 65%,#04030dfa)}
#routes{position:absolute;left:804px;top:90px;width:731px;height:657px;overflow:visible;filter:drop-shadow(0 0 50px #4529786e)}
#routes .isle{filter:saturate(.86) brightness(.89) contrast(1.08)}
#routes .path{stroke-linejoin:round;stroke-linecap:round;fill:none}
#routes text{font:16px man;letter-spacing:2px}
.maplegend{display:flex;align-items:center;gap:25px;font-size:18px;margin-top:32px;color:#ddd7ee}
.key{display:flex;align-items:center;gap:10px}
.key i{width:11px;height:11px;transform:rotate(45deg);background:var(--dot);outline:1px solid var(--dot);outline-offset:3px;box-shadow:0 0 14px var(--dot)}
.copy{position:absolute;top:174px;left:116px;width:785px;z-index:4}
#atlas .copy{width:682px;top:164px}
.meta{display:flex;align-items:center;gap:13px;color:var(--glow);font:19px man;letter-spacing:5px;text-transform:uppercase}
.meta svg{width:34px;height:34px}
.meta:after{content:"";display:block;width:108px;height:1px;background:linear-gradient(90deg,currentColor,transparent);opacity:.64}
h1{font:87px/.99 legend,Georgia,serif;letter-spacing:-2.8px;color:#fff1cf;margin:23px 0 21px;text-shadow:0 3px 20px #070310,0 1px 3px #050107}
#atlas h1{font-size:94px}
.stats{display:flex;align-items:center;gap:19px;letter-spacing:1px;font-size:20px;color:#e0d8ce}
.stats b{font-weight:400;display:flex;gap:9px;align-items:center}
.stats svg{color:#d8ac72;width:23px;height:23px}
.stats i{display:block;width:5px;height:5px;transform:rotate(45deg);background:#c4995c}
.advice{position:absolute;top:487px;left:116px;width:687px;z-index:5}
#atlas .advice{top:503px;width:649px}
.advlbl{display:flex;align-items:center;color:#dac093;font-size:16px;letter-spacing:4.3px;text-transform:uppercase;gap:13px}
.advlbl:before{content:'';background:#d6ad78;width:7px;height:7px;transform:rotate(45deg)}
.advlbl:after{content:'';height:1px;background:linear-gradient(90deg,#a37f53c7,transparent);flex:1}
.hint{display:flex;margin-top:19px;gap:24px;align-items:flex-start}
.badge{flex:none;position:relative;width:84px;height:84px;display:grid;place-items:center;background:linear-gradient(128deg,#85603f,#f9dcab 30%,#6a4022 49%,#c9965c 73%,#734b25);clip-path:polygon(14% 0,86% 0,100% 14%,100% 86%,86% 100%,14% 100%,0 86%,0 14%)}
.badge img{width:80px;height:80px;clip-path:inherit;background:#090914;object-fit:cover}
.advice h2{margin:-5px 0 6px;font:39px/1.09 legend,Georgia,serif;color:var(--lit);text-shadow:0 2px 6px #000}
.advice p{margin:0;font-size:23px;line-height:1.45;color:#ebeafa;text-shadow:0 2px 5px #030109;text-wrap:pretty}
.tipnav{display:flex;align-items:center;gap:13px;margin-top:19px}
.tipnav i{width:7px;height:7px;transform:rotate(45deg);background:#665f73;outline:1px solid #746d80}
.tipnav .active{background:var(--glow);outline-color:var(--lit);box-shadow:0 0 12px var(--bar)}
.tipnav button{display:flex;align-items:center;gap:9px;color:#c9c3d9;font-size:17px;background:none;border:none;padding:4px 12px}
.tipnav svg{width:23px;height:18px}
.tipnav button:hover{color:white}
.foot{position:absolute;bottom:65px;left:115px;right:115px;z-index:6}
#launch .foot{left:315px;right:315px;bottom:91px}
#launch .loadhead{justify-content:center;margin-bottom:18px;font-size:19px;letter-spacing:5px}
.loadhead{display:flex;align-items:center;justify-content:space-between;font:18px man;letter-spacing:3px;text-transform:uppercase;color:#d8c3a7;margin-bottom:19px}
.loadhead aside{color:var(--lit);display:flex;align-items:center;gap:16px;font-size:18px;letter-spacing:2px}
.track{position:relative;background:#090812;height:10px;border:1px solid #ad8856;border-left:0;border-right:0;box-shadow:0 0 0 3px #03051286,0 -3px 16px #030210}
.track:before,.track:after{position:absolute;content:'';width:14px;height:14px;transform:rotate(45deg);top:-5px;border:2px solid #d2ad77;box-shadow:0 0 0 3px #090511,inset 0 0 1px 3px #1c1228;background:#b29165;z-index:3}
.track:before{left:-9px}.track:after{right:-9px}
.bar{position:absolute;inset:2px 0;background:linear-gradient(90deg,var(--bar),var(--glow) 85%,#fff);box-shadow:0 0 16px var(--bar),0 0 7px var(--bar);transform-origin:left}
.pin{position:absolute;width:18px;height:18px;top:-5px;transform:translateX(-50%) rotate(45deg);border:2px solid #fff4d2;background:var(--glow);box-shadow:0 0 8px #fff,0 0 21px 6px var(--bar),0 0 42px 9px var(--bar);z-index:4}
.pin:after{content:'';position:absolute;inset:-30px;background:radial-gradient(ellipse at 50%,#fff,transparent 67%);transform:rotate(-45deg) scale(2,.09)}
#launch .crest{position:absolute;left:704px;bottom:166px;width:192px}
#ambient{pointer-events:none;z-index:2}
#frame{z-index:8;pointer-events:none;opacity:.84}
#veil{z-index:10;background:#04040d;pointer-events:none}
#tiny{position:absolute;z-index:6;top:46px;left:115px;width:231px;filter:drop-shadow(0 1px 6px #000)}
#modeLabel{position:absolute;z-index:6;right:110px;top:58px;font-size:16px;letter-spacing:4.2px;color:#edd6b2;text-transform:uppercase;text-shadow:0 2px 4px black}
[hidden]{display:none!important}
svg{fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
button{font:inherit;color:inherit;cursor:pointer}
button:focus-visible{outline:2px solid #def;outline-offset:2px}

:host([hidden]){display:none!important}
main{width:100vw;height:100vh;direction:ltr}
h1{max-height:184px;text-wrap:balance}
.maplegend{display:grid;grid-template-columns:1fr 1fr;gap:12px 15px;margin-top:22px;font-size:17px}
.key{white-space:nowrap;padding-left:4px}
.stats{white-space:nowrap}
#skip{position:absolute;bottom:31px;right:52px;z-index:9;border:0;background:transparent;color:#cfbedf;padding:9px;font-size:15px;letter-spacing:1.5px}
#skip:hover{color:white}
#ambient{opacity:.95}
.advice p{min-height:67px}
.tipnav{margin-top:13px}
</style>
<main id="view"><div id="stage">
<section class="layer" id="launch">
<div id="mount"><div class="all painting"></div></div><div class="all veil"></div>
<div class="brand"><img alt="VOIDWARD TD" src="/voidward-logo.webp"><div class="all gleam"></div></div>
<img class="crest" src="/talent-ui-art/divider.webp" alt="">
</section>
<section class="layer" id="land" hidden>
<div class="painting"></div><div class="all veil"></div>
<div class="copy"><div class="meta"><svg viewBox="0 0 32 32"><path d="M26 24A13 13 0 0 1 10 4a13 13 0 0 0 16 20Z"/><path d="M20 6l1.4 5L26 13l-4.6 1.4L20 20l-1.7-5.6L14 13l4.3-2z"/></svg><span></span></div><h1></h1>
<div class="stats"><b data-icon="solo"> </b><i></i><b data-icon="swords"> </b><i></i><b data-icon="waves"> </b></div></div></section>
<section class="layer" id="atlas" hidden>
<div class="all painting"></div><div class="all veil"></div>
<div class="copy"><div class="meta"><svg viewBox="0 0 32 32"><path d="M5 4h5v5h4V4h4v5h4V4h5v11L16 29 5 15z M16 11v11 M12 15h8"/></svg><span></span></div>
<h1></h1>
<div class="stats"><b data-icon="coop"> </b><i></i><b data-icon="swords"> </b><i></i><b data-icon="waves"> </b></div>
<div class="maplegend"></div></div>
<svg id="routes" viewBox="0 0 768 690">
<defs>
<radialGradient id="maskfade"><stop offset=".78" stop-color="#fff"/><stop offset="1" stop-color="#151220"/></radialGradient>
<mask id="edge"><circle cx="384" cy="345" r="317" stroke="none" fill="url(#maskfade)"/></mask>
<linearGradient id="brass" x1="0" x2=".42" y1="0" y2="1"><stop stop-color="#9f7753"/><stop offset=".55" stop-color="#ffeab8"/><stop offset="1" stop-color="#8a6035"/></linearGradient>
<filter id="lit" x="-60%" y="-100%" width="220%" height="300%"><feGaussianBlur stdDeviation="4"/></filter>
<g id="gem"><path d="M0 -16L10 0 0 16 -10 0Z" fill="#190c2b" stroke="url(#brass)" stroke-width="2"/><path d="M0 -10L5 0 0 10 -5 0Z" fill="#dba4ff" stroke="none"/></g>
</defs>
<image class="isle"  x="0" y="21" width="768" height="648" mask="url(#edge)" />
<g fill="none" stroke="url(#brass)"><circle cx="384" cy="345" r="317" stroke-width="2.6"/><circle cx="384" cy="345" r="322" stroke-width="1"/><circle cx="384" cy="345" r="333" stroke-width="1" opacity=".4"/><circle cx="384" cy="345" r="329" stroke-dasharray="1 6.18" stroke-width="5"/></g>
<g id="compass"></g><g id="lane"></g>
<g id="throne"><circle r="32" fill="#54ffff" stroke="none" opacity=".19" filter="url(#lit)"/><circle r="30" stroke="#e4c999" stroke-width="1.8" stroke-dasharray="41 6"/><path d="M-11 -39H11L0 -31Z" stroke="#ffdf91" fill="#fff1c5"/>
<rect x="-47" y="42" width="94" height="32" rx="4" fill="#080f1af5" stroke="#ad895d"/><text x="0" y="64" text-anchor="middle" fill="#f8deb1" stroke="none">ТРОН</text></g>
</svg></section>
<img id="tiny" src="/voidward-logo.webp" alt="VOIDWARD TD" hidden>
<div id="modeLabel" hidden></div>
<canvas id="ambient" width="1600" height="900"></canvas>
<svg id="frame" class="all" viewBox="0 0 1600 900" stroke="#99734a">
<defs><g id="corner"><path d="M0 166V0H200 M0 96l8 -12V28L28 8H84L96 0 M3 44L44 3 M0 64L13 50M64 0L50 13" stroke-width="1.4"/><path d="M19 10L28 19L19 28L10 19Z" stroke="#ffda99" fill="#241929"/><path d="M19 15L23 19L19 23L15 19Z" stroke="none" fill="#ffdfa5"/></g></defs>
<rect x="24" y="24" width="1552" height="852" stroke-opacity=".5" stroke-width="1"/>
<use href="#corner" x="24" y="24"/><use href="#corner" transform="translate(1576,24) scale(-1,1)"/><use href="#corner" transform="translate(1576,876) scale(-1,-1)"/><use href="#corner" transform="translate(24,876) scale(1,-1)"/></svg>
<button type="button" id="skip"></button></div></main>`;
const paths={solo:'M16 20v-2a5 5 0 0 0-10 0v2H4v-2a7 7 0 0 1 14 0v2ZM15 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',coop:'M15 21v-3a6 6 0 0 0-12 0v3 M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M16 4a4 4 0 0 1 0 7M17 14q5 0 5 7',swords:'M4 3l4 1 11 12-3 3L4 7z M20 3l-4 1-4 5 3 3 5-5zM9 12l-5 5 3 3 5-5 M4 20l-2 2 M2 15l7 7m6 0 7-7m-3 4 3 3',waves:'M2 6Q5 2 9 5T16 6T22 5M2 12Q5 8 9 11T16 12T22 11M2 18Q5 14 9 17T16 18T22 17',right:'M3 12h18 M15 6l6 6-6 6',retry:'M4 6v6h6M4 12a8 8 0 1 1 2 6',full:'M4 10V4h6m4 0h6v6M4 14v6h6m4 0h6v-6',pause:'M7 4v16M16 4v16',play:'M6 4l14 8-14 8Z',silent:'M2 9h5l5-5v16l-5-5H2ZM16 9l6 6m0-6-6 6',sound:'M2 9h5l5-5v16l-5-5H2ZM16 8q4 4 0 8M19 5q7 7 0 14'};
const icon=id=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[id]+'"/></svg>';
$$('[data-icon]').forEach(e=>e.insertAdjacentHTML('afterbegin',icon(e.dataset.icon)));
const hints=[[],[
['Метеорит','Метеорит падает через секунду. Цельтесь чуть впереди отряда, по ходу его движения.','/curse-spell-meteor.webp'],
['Абсолютный ноль','Обычные враги замрут на пять секунд. Босса заклинание только замедлит.','/curse-spell-freeze.webp'],
['Разлом времени','Верните обычных врагов на шесть секунд пути назад, под огонь своих башен.','/curse-spell-rift.webp'],
['Последний рубеж','Трон станет неуязвимым на шесть секунд. Приберегите щит для прорыва босса.','/curse-spell-ward.webp'],
['Алчность','На 10 секунд золото за убийства в зоне удваивается. Выберите место, где бьют сразу несколько башен.','/curse-spell-greed.webp']
],[
['Невидимки на 7-й волне','Поставьте ауру «Обнаружение» в зоне огня башен. На этой волне нужна и защита от воздуха.','/talent-icons/precision.webp'],
['Общая оборона','Поставьте башню у перекрёстка перед мостом. Оттуда она достанет врагов на обоих путях.','/achievement-icons/coop.webp'],
['Золотая волна','На 14-й волне за врагов дают двойное золото. Укрепите оборону до её начала.','/talent-icons/wealth.webp'],
['Лёд и стрелы','Поставьте Лёд рядом с Лучником. По замедленным врагам он успеет выпустить больше стрел.','/talent-icons/ice-grip.webp'],
['Передача золота','Союзнику не хватает золота на башню? Нажмите G, чтобы открыть окно передачи.','/achievement-icons/economy.webp']
]];
const h=document.createElement('div');h.className='advice';
h.innerHTML='<div class="advlbl">Совет защитника</div><div class="hint"><div class="badge"><img alt=""></div><div><h2></h2><p></p></div></div><div class="tipnav"><button>Следующий совет '+icon('right')+'</button></div>';
const foot=document.createElement('div');foot.className='foot';
foot.innerHTML='<div class="loadhead"><span></span><aside></aside></div><div class="track"><div class="bar"></div><div class="pin"></div></div>';
const clamp=x=>Math.min(1,Math.max(0,x)),sm=x=>(x=clamp(x),x*x*(3-2*x));
const canvas=$('#ambient'),ctx=canvas.getContext('2d'),land=$('#land .painting'),brand=$('.brand'),glint=$('.gleam');
let seed=321;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const dots=Array.from({length:130},()=>[rand()*1600,rand()*950,rand(),rand(),rand()]);
function glow(x,y,rx,ry,rgb,alpha){
 ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);const shade=ctx.createRadialGradient(0,0,0,0,0,1);
 shade.addColorStop(0,'rgba('+rgb+','+alpha+')');shade.addColorStop(.34,'rgba('+rgb+','+alpha*.38+')');shade.addColorStop(1,'rgba('+rgb+',0)');ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore()
}
function flare(x,y,a,col){
 glow(x,y,98,82,col,a*.78);glow(x,y,217,3.5,col,a*.97);glow(x,y,3.6,40,col,a);glow(x,y,14,15,'255,255,255',a)
}
function atmospheric(n,t,now){
 ctx.clearRect(0,0,1600,900);ctx.globalCompositeOperation='lighter';
 let tone=n===1?'85,222,255':'179,83,255';
 if(n===0){
 const breathing=.5+.38*Math.sin(t*2);
 glow(1341,246,275,228,'151,23,251',.24+breathing*.25);
 glow(762,463,162,177,'244,121,255',.21+.13*breathing);
 for(const [x,y] of [[407,518],[666,507],[1051,686]])glow(x,y,59,47,tone,.35+.09*Math.sin(now*10+x));
 flare(800,250,.28+.74*Math.pow(Math.max(0,Math.cos((t-1.08)*2)),7),'223,111,255');
 glow(800,782,614,108,'125,50,225',.13);
 }else if(n===1){
 let f=.5+.4*Math.sin(2*t);
 glow(1486,75,202,196,'120,218,235',.29);glow(1090,575,215,192,tone,.096);
 flare(1014,583-t*1.4,.31+.33*f,'103,255,255');
 for(let j=0;j<4;j++){ctx.save();ctx.translate(1497,57);ctx.rotate(.54+Math.sin(.4*t+j)*.13+j*.085);glow(0,430,19+j*8,564,'136,228,255',.07);ctx.restore()}
 }else{
 glow(1170,543,70,66,tone,.18+.12*Math.sin(t*2.4));glow(260,370,278,166,'126,47,179',.075)
 }
 for(let [x,y,k,f,z] of dots){
 let a=now*(.6+z)+x,a1=(y+2000-now*(12+f*31))%1000-42,b=x+20*Math.sin(a*.5)+now*(f-.5)*12;
 if(n&&b<824&&a1<756&&a1>140)continue;
 let sz=.5+k*1.8,v=(.52+Math.sin(a*1.7)*.43)*(.25+z*.55);if(z>.8)glow(b,a1,sz*5,sz*5,tone,v*.53);
 ctx.save();ctx.translate(b,a1);ctx.rotate(.7+f);ctx.fillStyle='rgba('+(f>.74?'255,201,122':n===1?'162,243,255':'227,162,255')+','+v+')';ctx.fillRect(-sz*.5,-sz*.8,sz,sz*(1.25+f));ctx.restore();
 }
}
const compass=$('#compass'),lane=$('#lane');
for(let i=0;i<8;i++)compass.insertAdjacentHTML('beforeend','<use href="#gem" transform="rotate('+(45*i)+' 384 345) translate(384,22)"/>');
const english = [
 ["Meteor","The impact takes a second. Aim just ahead of the group."],
 ["Absolute Zero","Freezes ordinary enemies for five seconds. Bosses are slowed instead."],
 ["Time Rift","Send ordinary enemies six seconds back along their route, into tower range."],
 ["Last Stand","Protect the throne for six seconds. Save it for a boss about to break through."],
 ["Greed","Double kill gold in the area for ten seconds. Target overlapping fields of fire."],
 ["Invisible enemies","Cover your towers with Detection before wave 7. Prepare for air attacks too."],
 ["Shared defence","Place a tower near the junction to cover more than one road."],
 ["Golden wave","Kills on wave 14 pay double gold. Strengthen your defences before it starts."],
 ["Ice and arrows","Put Ice next to an Archer. Slower enemies stay within range for longer."],
 ["Send gold","An ally needs a tower? Press G to open the transfer panel."],
 ["On the bend","Place a tower on the inside of a bend so it can fire on both stretches of road."],
 ["Tower upgrades","Select a built tower to see its next upgrade and price."]
];
const cards=[...hints[1],...hints[2],
 ["На повороте","Поставьте башню с внутренней стороны поворота. Оттуда она прострелит два участка дороги.","/achievement-icons/construction.webp"],
 ["Улучшение башен","Выберите построенную башню, чтобы посмотреть следующее улучшение и его стоимость.","/achievement-icons/classic.webp"]
];
let current, activeTips=[], tipIndex=0, nextTip=0;
const arrow=h.querySelector("button");
function showTip(i) {
 tipIndex=i%activeTips.length;
 const k=activeTips[tipIndex];
 const [title,details]=getLanguage()==="ru"?cards[k]:english[k];
 h.querySelector("h2").textContent=title;
 h.querySelector("p").textContent=details;
 h.querySelector("img").src=cards[k][2];
 h.querySelectorAll("i").forEach(el=>el.remove());
 activeTips.forEach((_,j)=>arrow.before(Object.assign(document.createElement("i"),{className:j===tipIndex?"active":""})));
 nextTip=performance.now()+5100;
}
arrow.onclick=()=>showTip(tipIndex+1);
const palette=["#67ebff","#ffbc65","#ed9cff","#7fffa4"];
function routes(s,seat,layout){
 const {paths,core,sectors}=layout;
 const coord=([x,z])=>[384+12*x,345+12*z];
 $(".isle").setAttribute("href","/"+s.map+".webp");
 $("#throne").setAttribute("transform","translate("+coord(core).join(" ")+")");
 $("#throne text").textContent=label("ТРОН","THRONE");
 const legend=$(".maplegend");
 legend.replaceChildren();
 lane.replaceChildren();
 s.gates.forEach((gate,i)=>{
  const p=paths[gate], hue=palette[i], [x,y]=coord(p[0]);
  const d="M"+p.map(pt=>coord(pt).join(" ")).join(" L");
  lane.insertAdjacentHTML("beforeend",'<g class="path" stroke="'+hue+'"><path d="'+d+'" stroke-width="9" opacity=".64" filter="url(#lit)"/><path d="'+d+'" stroke-width="2.5"/><path class="flow" d="'+d+'" stroke-width="3.2" stroke-dasharray="4 19" stroke="#fff"/><g transform="translate('+x+' '+y+')"><circle r="19" stroke-width="2.5" fill="#0a0c20"/><circle class="pulse" r="19"/><path d="M-6 -5H-3V-2H3V-5H6V5H2V2H-2V5H-6Z" fill="'+hue+'"/></g></g>');
  const item=document.createElement("span");
  item.className="key";
  item.style.setProperty("--dot",hue);
  item.append(document.createElement("i"),(seat===i?label("Вы","You"):"P"+(i+1))+" · "+t(sectors[gate]));
  legend.append(item);
 });
}
function describe(n,{state:s,seat,layout,name,total,difficulty}) {
 const scene=scenes()[n];
 const curse=s.mode==="curse";
 const mode=s.training?t("Обучение"):curse?t("Проклятие Бездны"):label("Классический режим","Classic mode");
 scene.querySelector(".meta span").textContent=mode;
 const title=scene.querySelector("h1");
 title.textContent=name;
 title.style.fontSize="";
 for(let size=n===1?87:94;size>=48;size-=3){
   title.style.fontSize=size+"px";
   if(title.scrollHeight<=164 && title.scrollWidth<=title.clientWidth+1)break;
 }
 const count=s.n===1?t("1 игрок"):s.n+" "+label("игрока","players");
 const stats=scene.querySelectorAll(".stats b");
 const waveText=label(total+" "+(total===1?"волна":total>=2&&total<=4?"волны":"волн"),total+" waves");
 [count,difficulty,waveText].forEach((val,i)=>stats[i].lastChild.textContent=val);
 $("#modeLabel").textContent=n===1?t("Одиночная игра"):label("Совместная игра","Co-op");
 if(n===2)routes(s,seat,layout);
 activeTips=s.training?[10,11]:curse?[0,1,2,3,4]:[];
 if(!s.training&&!curse){
   activeTips=[5,8,10,11];
   if(total>=14)activeTips.push(7);
   if(s.n>1)activeTips.push(9);
   if(s.n>1 && ["pass","demo","south-study"].includes(s.map))activeTips.push(6);
 }
 const key="valeLoadingHint_"+(s.training?"training":s.mode)+(n===1?"Solo":"Team");
 let i=0;
 try{
   const previous=Number(localStorage.getItem(key));
   if(Number.isSafeInteger(previous)&&previous>=0)i=previous%activeTips.length;
   localStorage.setItem(key,String((i+1)%activeTips.length));
 }catch{}
 h.querySelector(".advlbl").textContent=label("Совет защитника","Defender tip");
 arrow.firstChild.textContent=label("Следующий совет ","Next tip ");
 showTip(i);
}
function fit(){
 if(!host.hidden)stage().style.transform="scale("+Math.min(innerWidth/1600,innerHeight/900)+")";
}
addEventListener("resize",fit);
function exit(fast=false) {
 const run=current;
 if(!run)return;
 current=null;
 cancelAnimationFrame(run.frame);
 clearTimeout(run.timer);
 run.stop?.(fast ? .07 : .4);
 host.hidden=true;
 host.style.opacity="1";
 host.dataset.result=fast?"interrupted":"ready";
 if(!fast)run.done?.();
}
export const cancelLoading=()=>exit(true);
export const loadingMatch=()=>!!current?.n;
function finish(run) {
 if(current!==run||run.ready)return;
 run.ready=performance.now();
 run.finish=Math.max(run.ready,run.start+(run.skip||reduced.matches?0:run.n?2450:4100));
 run.base=run.pct;
}
function skip(){
 const run=current;
 if(!run||run.fade)return;
 run.skip=true;
 if(run.ready)run.finish=performance.now();
}
$("#skip").onclick=skip;
window.addEventListener("keydown",e=>{
 if(!current||e.altKey||e.ctrlKey||e.metaKey||e.code==="F11")return;
 if(e.code==="Escape"||e.code==="Enter"||e.code==="Space"){
   if(e.target===host&&root.activeElement===arrow && e.code!=="Escape")return;
   skip();
 }else if(e.code==="ArrowRight"&&current.n)arrow.click();
 else if(e.code==="Tab")return;
 e.preventDefault();e.stopImmediatePropagation();
},true);
function draw(run,now){
 if(current!==run)return;
 const {n}=run, t=Math.max(0,now-run.start)/1000;
 const still=reduced.matches;
 let fade=0;
 if(run.ready){
   const duration=run.skip||still?120:n?410:760;
   const start=run.finish;
   const complete=start+duration;
   if(now>=complete){exit();return}
   if(now>=start&&!run.fade){run.fade=true;run.stop?.(duration/1000);run.stop=null}
   fade=sm((now-start)/duration);
   const travel=sm((now-run.ready)/Math.max(1,start-run.ready+duration*.33));
   run.pct=Math.max(run.pct,run.base+(1-run.base)*travel);
 }else{
   run.pct=Math.max(run.pct,.04+.81*(1-Math.exp(-t/2.2)));
 }
 const status=run.ready&&run.pct>.94?2:t>1.12?1:0;
 const titles=n?[label("Загрузка ландшафта","Loading terrain"),label("Подготовка обороны","Preparing defences"),label("Карта готова","Map ready")]:[label("Пробуждение крепости","Awakening the fortress"),label("Загрузка меню","Loading menu"),label("Меню готово","Menu ready")];
 const msg=foot.querySelector("span");
 if(msg.textContent!==titles[status])msg.textContent=titles[status];
 foot.querySelector(".bar").style.transform="scaleX("+run.pct+")";
 foot.querySelector(".pin").style.left=(100*run.pct)+"%";
 host.style.opacity=1-fade;
 const a=still?1.08:t;
 if(!n){
   const g=still?0:fade;
   brand.style.transform="translate("+(33.58*g)+"px,"+(-201*g)+"px) scale("+(1.062-.062*sm(a/2.25)-g*.1432)+")";
   brand.style.opacity=.12+.88*sm(a/1.06);
   glint.style.backgroundPosition=(100-100*sm((a-.38)/2.68))+"% 50%";
 }else{
   if(now>=nextTip&&!run.fade)showTip(tipIndex+1);
   if(n===1)land.style.transform="translateY("+(-Math.min(32,a*1.4))+"px)";
   else if(!still){
     compass.setAttribute("transform","rotate("+(a*.9)+" 384 345)");
     $$(".flow").forEach(el=>el.setAttribute("stroke-dashoffset",-a*31));
     $$(".pulse").forEach(el=>{el.setAttribute("r",19+(a%1.9)*12);el.setAttribute("opacity",1-a%1.9/1.9)});
   }
 }
 if(ctx&&(!run.painted||(!still&&now-run.painted>32))){atmospheric(n,a,a);run.painted=now}
 run.frame=requestAnimationFrame(time=>draw(run,time));
}
function start(n,data,done){
 exit(true);
 const run=current={n,start:performance.now(),pct:.035,done};
 host.dataset.scene=["launch","solo","coop"][n];
 host.dataset.result="loading";
 host.hidden=false;
 fit();
 scenes().forEach((el,i)=>el.hidden=i!==n);
 $("#tiny").hidden=$("#modeLabel").hidden=!n;
 $("#skip").textContent=label("Пропустить · Esc","Skip · Esc");
 const scene=scenes()[n];
 scene.append(foot);
 if(n){
   scene.append(h);
   describe(n,data);
 }
 run.timer=setTimeout(()=>{if(run===current)exit()},n?16000:30000);
 run.stop=playCrystal(n);
 draw(run,run.start);
 return run;
}
export function openGame(){return start(0)}
export async function menuReady(run){
 const logo=document.querySelector(".voidward-logo");
 await Promise.race([Promise.allSettled([logo?.decode?.(),document.fonts.ready]),new Promise(resolve=>setTimeout(resolve,1800))]);
 finish(run);
}
export function openMatch(data,done){
 if(data.state.phase!=="prep"||data.state.w>0){cancelLoading();return}
 try{start(data.state.n===1?1:2,data,done)}
 catch(error){cancelLoading();console.warn("VOIDWARD loading screen",error)}
}
window.addEventListener("vale-map-painted",()=>{if(current?.n)finish(current)});
window.addEventListener("vale-map-error",()=>{if(current?.n)exit()});
