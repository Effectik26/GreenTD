import {SPELLS,ULTIMATES} from './curse-spell-defs.mjs';
import {TREE,treeTalents} from './talent-tree.mjs';
import {items} from './items.mjs';
import {monsters} from './data.mjs';
import {chiefs} from './enemies.mjs';
import {CURSES} from './hardcore-enemies.mjs';

const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const tabs={spells:'Заклинания',talents:'Таланты',battle:'Волны и боссы',stock:'Ресурсы',world:'Мир и события'};
const opt=(v,k,sel)=>`<option value="${esc(v)}" ${String(v)===String(sel)?'selected':''}>${esc(k)}</option>`;
const pick=(id,rows,sel)=>`<select id="a-${id}">${rows.map(([v,k])=>opt(v,k,sel)).join('')}</select>`;
const button=(a,t,v='',cl='')=>`<button type="button" class="${cl}" data-do="${a}" data-v="${esc(v)}">${t}</button>`;
const input=(id,n,min,max)=>`<input id="a-${id}" type="number" min="${min}" max="${max}" value="${n}">`;
const toggles={hold:'Остановить таймер',freeze:'Заморозить движение',immortal:'Бессмертие трона',noCooldown:'Без перезарядки',rich:'Бесконечные ресурсы',skipDraft:'Пропускать дары'};
const toggle=k=>button('toggle',toggles[k],k,'lab-switch');
const card=(title,text)=>`<section><h3>${title}</h3>${text}</section>`;
const row=body=>`<div class="lab-row">${body}</div>`;
const label=(s,body)=>`<label>${s}${body}</label>`;
export function createLabUI(send){
 let redraw=null,room,seat=0,player=0,auth=false,connected=false,tab='spells',last='',target='meteor',slot=0,level=1,pending='',previousCode=null,confirm='';
 const launcher=document.createElement('button'),panel=document.createElement('dialog');
 launcher.id='lab-open';launcher.hidden=true;launcher.type='button';launcher.dataset.noI18n='';
 panel.id='lab-panel';panel.setAttribute('aria-label','Панель администратора');panel.dataset.noI18n='';
 document.body.append(launcher,panel);
 const $=sel=>panel.querySelector(sel),val=id=>$('#a-'+id)?.value,num=id=>Number(val(id));
 const setMsg=(text,ok=true)=>{const q=$('.lab-note');if(q){q.textContent=text;q.classList.toggle('bad',!ok);}};
 const state=()=>room?.s;
 function act(action,data={}){
  if(!connected||seat!==0)return setMsg('Ведущий отключён',false);
  if(pending)return;
  pending=action;setMsg('Применяю…');
  send('lab',{action,seat:player,...data});
  setTimeout(()=>{if(pending===action){pending='';setMsg('Нет ответа. Проверь подключение.',false);}},3000);
 }
 function open(){
  if(!room||seat!==0||room.training)return;
  if(panel.open){panel.close();return;}
  render();panel.showModal();sync();$('#a-pin')?.focus();
 }
 launcher.onclick=open;
 window.addEventListener('keydown',e=>{
  if((e.code==='F8'||e.key==='F8')&&room&&!room.training&&seat===0){
   e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)open();return;
  }
  if(!panel.open)return;
  e.stopImmediatePropagation();
  if(e.key==='Escape'){e.preventDefault();panel.close();}
  if(e.key==='Enter'&&$('#a-pin')){e.preventDefault();login();}
 },true);
 panel.addEventListener('close',()=>{confirm='';if($('#a-pin'))$('#a-pin').value='';});
 function login(){
  const pin=val('pin');if(!/^\d{4}$/.test(pin))return setMsg('Введи четыре цифры',false);
  act('login',{pin});$('#a-pin').value='';
 }
 function spellView(s){
  if(!s.curse)return card('Классическая оборона','<p>Заклинания доступны в «Проклятии Бездны». При смене режима текущий бой начнётся заново.</p>'+button('restart','Перейти в «Проклятие Бездны»','curse','lab-main'));
  const p=s.curse.spells.players[player],ult=slot===3;
  const list=ult?ULTIMATES:SPELLS;
  if(!list[target])target=Object.keys(list)[0];
  const def=list[target],up=ult?[]:[...def.upgrades,def.legendary].filter(Boolean);
  const current=p.normal[slot],chosen=current?.id===target&&current.level===level?current.upgrades:null;
  const slots=[0,1,2,3].map(j=>{
   const spell=j===3?p.ultimate:p.normal[j];
   return button('slot',`<small>${j===3?'УЛЬТА':'СЛОТ '+(j+1)}</small>${esc((j===3?ULTIMATES:SPELLS)[spell?.id]?.name||'Свободно')}${spell?.level?' · '+spell.level:''}`,j,j===slot?'on':'');
  }).join('');
  return `<div class="lab-slots">${slots}</div><div class="lab-split"><div class="lab-cards">${Object.entries(list).map(([k,v])=>button('spell',`<img alt="" src="/curse-spell-${k}.webp"><span>${esc(v.name)}</span>`,k,k===target?'on':'')).join('')}</div>
  <section class="lab-preview"><h3>${esc(def.name)}</h3><p>${esc(def.description)}</p>
  ${ult?'<p>Один заряд. Восстанови его кнопкой ниже.</p>':row(label('Уровень',pick('level',[1,2,3,4,5].map(v=>[v,v]),level)))+
  `<div id="a-mods"><small>Выбери улучшения · ${level-1}</small>${level>1?up.map((u,k)=>`<label title="${esc(u.description)}"><input type="checkbox" value="${esc(u.id)}" ${(chosen?chosen.includes(u.id):k<level-1)?'checked':''}>${esc(u.name)}${u===def.legendary?' ◆':''}</label>`).join(''):''}</div>`}
  ${button('equip',ult?'Выдать ульту':'Назначить в слот '+(slot+1),'','lab-main')}<p>Пустые слоты заполняются по порядку. Повторный выбор меняет спеллы местами.</p></section></div>`+
  row(toggle('noCooldown')+button('refresh','Сбросить перезарядку')+button('empty','Очистить слоты'))+
  row(toggle('skipDraft')+button('draftOff','Закрыть выбор для всех')+pick('draft',[[0,'Первый дар'],[5,'Дар после 5-й'],[10,'Третий дар'],[15,'Дар после 15-й'],[20,'Дар после 20-й'],[25,'Дар после 25-й'],[30,'Ультимативный дар'],[35,'Легендарный дар']])+button('draft','Открыть дар'));
 }
 function talentView(s){
  const t=s.talents[player],r=t?.labRanks??t?.ranks??{};
  return '<p>Меняй ранги независимо от уровня и соседних талантов. Изменения действуют до конца матча.</p>'+
   `<div class="lab-tree">${TREE.map(b=>`<section style="--accent:${b.color}"><h3>${esc(b.name)}</h3>${b.talents.map(k=>`<label title="${esc(k.name)}">${esc(k.name)}${pick('rank-'+k.id,Array.from({length:k.maxRank+1},(_,i)=>[i,i]),r[k.id]||0)}</label>`).join('')}</section>`).join('')}</div>`+
   row(button('max','Все на максимум')+button('zero','Обнулить все')+button('talents','Применить таланты','','lab-main'));
 }
 function battleView(s){
  return card('Управление волнами',row(label('Волна · 1–40',input('wave',Math.min(40,s.w+Number(s.phase==='prep')),1,40))+button('prepare','Подготовка')+button('jump','Запустить волну','','lab-main')+button('clear','Убрать всех врагов'))+
   '<p>При переходе сохраняются башни, ресурсы и спеллы. Старые враги исчезают. На паузе волна ждёт возобновления.</p>'+
   row(toggle('hold')+toggle('freeze')+toggle('immortal')))+
   card('Вызов на линию выбранного игрока',row(label('Отряд',pick('enemy',[...monsters.slice(0,9).map((k,i)=>[i,k]),...chiefs.map(([name],i)=>[9+i,'Босс · '+name])]))+label('Количество',input('count',5,1,24))+label('Путь, %',input('route',25,0,85))+button('spawn','Вызвать','','lab-main'))+
   '<p>Во время подготовки появится только выбранная группа. Боссы вызываются по одному.</p>')+
   card('Трон и результат',row(label('Здоровье',input('hp',s.hp,1,100000))+button('health','Установить')+button('heal','Вылечить')+button('win','Победа')+button('lose','Поражение')));
 }
 function stockView(s){
  return card('Ресурсы выбранного игрока',row(label('Золото',input('gold',s.gold[player],0,10000000))+label('Кристаллы фарта',input('crystals',s.crystals[player],0,100000))+label('Токены',input('permits',s.permits[player],0,999))+button('resources','Применить','','lab-main'))+
  row(button('supply','Выдать 100 000 золота и 500 кристаллов')+toggle('rich')))+
  card('Строительство',row(button('gallery','10 башен V уровня с Хаосом')+button('plots','Открыть все участки')+button('upgrade','Башни до V · ветка 1',1)+button('upgrade','Башни до V · ветка 2',2))+'<p>Ветка применяется к башням, для которых она ещё не выбрана. Улучшения бесплатные.</p>')+
  card('Снаряжение',row(label('Предмет',pick('item',items.map(o=>[o.k,o.name])))+button('item','Положить в сумку','','lab-main')+button('merchant','Вызвать торговца')));
 }
 function worldView(s){
  return card('Освещение и погода',row([['auto','По времени'],['day','День'],['night','Ночь'],['blood','Багровая луна']].map(([k,n])=>button('sky',n,k)).join('')))+
   card('Врата Бездны',row(['Пробуждение','Вторжение','Гнев Бездны'].map((n,i)=>button('gates',(i+1)+' · '+n,i+1)).join(''))+'<p>Заменяет текущую волну испытанием после 10-й, 20-й или 30-й волны.</p>')+
   (s.curse?card('Проклятия и рынок',row(pick('curse',[['none','Снять проклятие'],...Object.entries(CURSES).map(([k,c])=>[k,c.name])],s.curse.curse?.id)+button('curse','Применить'))+row(button('market','Чёрный рынок')+button('deal','Сделка Бездны'))):'')+
   card('Новый матч',row(button('restart','Классический','classic')+button('restart','Проклятие Бездны','curse'))+'<p>Бой начнётся с нуля на той же карте.</p>');
 }
 function render(){
  const s=state(),inGame=!!s&&!['won','lost'].includes(s.phase);
  panel.classList.toggle('small',!auth||!s);
  let body='';
  if(!auth){
   body='<div class="lab-pin"><h2>Доступ ведущего</h2><p>После входа комната станет тестовой до выхода в меню. Награды тестовых боёв не записываются.</p><input id="a-pin" type="password" autocomplete="off" placeholder="••••" inputmode="numeric" maxlength="4" aria-label="Пароль">'+button('login','Открыть панель','','lab-main')+'</div>';
  }else if(!s){
   body=card('Тестовый режим включён','<p>В лобби доступны четыре карты Сердца Бездны и все четыре сложности. Выбери карту под размер команды и запусти матч.</p><p>В «Проклятии Бездны» получишь три стартовых заклинания. Таймер подготовки остановлен. Снова нажми F8 для управления боем.</p>'+button('close','Вернуться в лобби','','lab-main'));
  }else if(!inGame){
   body=card('Матч окончен',row(button('restart','Новая классика','classic')+button('restart','Новое проклятие','curse')));
  }else{
   body=`<nav>${Object.entries(tabs).map(([k,title])=>button('tab',title,k,k===tab?'on':'')).join('')}</nav>
    <div class="lab-strip">${pick('seat',room.players.map((p,i)=>[i,'P'+(i+1)+' · '+p.name]),player)}<span id="lab-data"></span>${button('pause','Пауза')}${pick('speed',[.25,.5,1,2,4].map(v=>[v,'×'+v]),s.lab?.speed??1)}</div>
    <div class="lab-body">${({spells:spellView,talents:talentView,battle:battleView,stock:stockView,world:worldView})[tab](s)}</div>`;
  }
  panel.innerHTML=`<header><b>VOIDWARD TD　 /　 ${auth?'ТЕСТОВЫЙ МАТЧ':'HEART QA'}</b><span>${auth?button('lock','Заблокировать'):''}${button('close','Закрыть · F8')}</span></header>${body}<footer><span class="lab-note" role="status"></span><small>Локальная панель ведущего</small></footer>`;
  sync();
 }
 function sync(){
  const s=state();if(!panel.open||!s?.lab||!auth)return;
  if($('#lab-data'))$('#lab-data').textContent='Волна '+Math.min(40,s.w+Number(s.phase==='prep'))+' / 40　·　♥ '+Number(s.hp.toFixed(1))+'　·　Врагов на карте '+s.units.length;
  const pause=$('[data-do=pause]');if(pause)pause.textContent=s.paused?'Продолжить':'Пауза';
  for(const b of panel.querySelectorAll('.lab-switch'))b.setAttribute('aria-pressed',String(!!s.lab[b.dataset.v]));
  for(const b of panel.querySelectorAll('[data-do=sky]'))b.classList.toggle('on',b.dataset.v===(s.lab.sky??'auto'));
 }
 function selectSlot(j){
  slot=j;const p=state().curse.spells.players[player],ab=j===3?p.ultimate:p.normal[j];
  target=ab?.id||(j===3?'armageddon':'meteor');level=ab?.level||1;render();
  if(ab?.upgrades)for(const el of panel.querySelectorAll('#a-mods input'))el.checked=ab.upgrades.includes(el.value);
 }
 panel.onchange=e=>{
  if(e.target.id==='a-seat'){player=num('seat');slot=0;render();}
  if(e.target.id==='a-speed')act('speed',{value:num('speed')});
  if(e.target.id==='a-level'){level=num('level');render();}
  if(e.target.id==='a-enemy'&&num('enemy')>=9)$('#a-count').value=1;
 };
 panel.onclick=e=>{
  const el=e.target.closest('[data-do]');if(!el)return;
  const a=el.dataset.do,v=el.dataset.v,s=state();
  if(a==='close')return panel.close();
  if(a==='login')return login();
  if(!auth)return;
  if(['restart','win','lose'].includes(a)&&confirm!==a+v){confirm=a+v;return setMsg('Нажми ещё раз для подтверждения. Текущий бой завершится.',false);}
  confirm='';
  if(a==='tab'){tab=v;render();panel.scrollTop=0;return;}
  if(a==='slot')return selectSlot(+v);
  if(a==='spell'){target=v;level=1;render();return;}
  if(a==='toggle')return act(v,{value:!s.lab[v]});
  if(a==='equip'){
   const upgrades=Array.from(panel.querySelectorAll('#a-mods input:checked'),el=>el.value);
   if(slot<3&&upgrades.length!==level-1)return setMsg('Выбери улучшения в количестве '+(level-1),false);
   return act(a,{id:target,slot,level,upgrades});
  }
  if(a==='zero'||a==='max'){for(const t of treeTalents)$('#a-rank-'+t.id).value=a==='max'?t.maxRank:0;return setMsg('Нажми «Применить таланты».');}
  if(a==='talents')return act(a,{value:treeTalents.map(t=>num('rank-'+t.id))});
  if(a==='spawn'){const j=num('enemy');return act(a,{kind:Math.min(j,9),boss:j-9,count:j>=9?1:num('count'),distance:num('route')});}
  if(a==='resources')return act(a,{gold:num('gold'),crystals:num('crystals'),permits:num('permits')});
  if(a==='supply')return act('resources',{gold:100000,crystals:500,permits:25});
  if(a==='restart')return act(a,{mode:v});
  if(a==='curse')return act(a,{value:val('curse')});
  if(['jump','prepare','health','item','draft'].includes(a))return act(a,{value:num(({jump:'wave',prepare:'wave',health:'hp'})[a]||a)});
  act(a,{value:a==='sky'?v:Number(v)});
 };
 function update(next,i,online){
  connected=online;room=next;seat=i;
  if(!room||room.code!==previousCode||!online){auth=false;player=0;pending='';redraw=null;panel.close();last='';}
  previousCode=room?.code;
  launcher.hidden=!connected||!room||!!room.training||(i!==0&&!room.lab);
  launcher.disabled=i!==0;
  launcher.textContent=i!==0?'ТЕСТ':auth?'F8 · ТЕСТ':'F8 · АДМИН';
  if(player>=(room?.players?.length||1))player=0;
  const key=[room?.lab,room?.mode,room?.matchId,['lost','won'].includes(state()?.phase),room?.players?.length].join('/');
  if(key!==last){last=key;if(panel.open)render();}
  flushReply();sync();
 }
 function flushReply(){
  if(!redraw||!state()||state().serials?.[0]<redraw.opId)return;
  const e=redraw;redraw=null;
  if(e.matchId===room.matchId&&panel.open&&auth&&!pending){render();setMsg(e.message);}
 }
 function reply(e){
  const a=pending;pending='';
  if(!e.ok){if(e.message==='Введите пароль'){auth=false;render();}return setMsg(e.message,false);}
  if(a==='login'){auth=true;render();}
  if(a==='lock'){auth=false;panel.close();}
  if(['restart','draft','market','deal','merchant'].includes(a))panel.close();
  if(['equip','empty','resources','health','heal','jump','prepare','gates'].includes(a)){redraw=e;flushReply();}
  setMsg(e.message);
 }
 return {update,reply};
}
