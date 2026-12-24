import { getLanguage } from "./i18n.mjs";
const RU = {
 intro:["Добро пожаловать, защитник!","Твоя задача — не дать врагам добраться до трона. Стрелки перемещают камеру, колёсико меняет масштаб, ПКМ наклоняет вид. Пробел возвращает к сектору. Здесь волны ждут тебя.","Начать обучение","next"],
 archer:["Первая башня","На учебном рубеже у тебя 500 золота. Выбери площадку рядом с дорогой и построй Лучника за 60. Башня автоматически атакует врагов.","Показать площадку","focus"],
 ice:["Замедление врагов","Построй Лёд за 80 рядом с Лучником. Замороженные враги дольше остаются в радиусе других башен. Комбинируй разные типы защиты.","Показать площадку","focus"],
 wave1:["Первая волна","Войска идут из портала по дороге к трону. Запусти волну, когда будешь готов. Золото начисляется за убитых врагов.","Начать волну","wave"],
 fight1:["Первые враги","Следи за башнями, здоровьем врагов и трона. Если враги прорвутся, трон потеряет здоровье. Дождись конца волны."],
 upgrade:["Улучшение башни","За завершение волны ты получаешь золото. Выбери построенную башню и улучши её. Следующие уровни открывают ветви развития.","Показать башню","focus"],
 scout:["Разведка","Враги отличаются бронёй, скоростью, иммунитетами и способностями. Открой разведку (V), чтобы увидеть характеристики следующей волны.","Открыть разведку","scout"],
 wave2:["Проверка обороны","Во второй волне идут скелеты. Можно построить ещё башни, открыть участок либо починить баррикаду. Сражайся, когда готов.","Начать волну","wave"],
 fight2:["Вторая волна","Наблюдай, как улучшенная оборона справляется со скелетами. В основной игре тебя ждут 40 волн, в том числе боссы."],
 recap:["Что дальше?","Ты освоил строительство, замедление, улучшения и разведку. В обычном матче каждые 5 волн приходит торговец; после 10/20/30 доступны Врата Бездны. Грум принимает кристаллы фарта. В режиме «Проклятие Бездны» появятся заклинания и мутации. Таланты и достижения открываются в профиле; Атлас объясняет все механики.","Завершить обучение","next"],
 done:["Обучение пройдено!","Теперь попробуй «Каменный тракт» на лёгкой сложности. Поиграй с комбинациями башен и затем зови друзей. Учебное золото, опыт и достижения не переносятся в профиль.","В главное меню","exit"],
 lost:["Трон пал","Ничего страшного. Повтори обучение: строй башни ближе к дороге и комбинируй урон с замедлением.","Повторить","again"]
};
const EN = {
 intro:["Welcome, defender!","Stop enemies reaching the throne. Arrow keys move the camera, the wheel zooms, right mouse tilts, Space returns to your sector. Waves wait until you are ready.","Start tutorial","next"],
 archer:["Your first tower","You have 500 training gold. Choose a plot near the road and build an Archer for 60. Towers attack automatically.","Show plot","focus"],
 ice:["Slow enemies","Build an Ice tower for 80 near the Archer. Slowed enemies stay in range longer. Combine different defenses.","Show plot","focus"],
 wave1:["First wave","Enemies march from the portal toward the throne. Start when ready. Kills earn gold.","Start wave","wave"],
 fight1:["First enemies","Watch your towers and enemy and throne health. Leaks damage the throne. Wait for the wave to end."],
 upgrade:["Upgrade a tower","Finishing a wave grants gold. Select an existing tower and upgrade it. Later levels unlock upgrade branches.","Show tower","focus"],
 scout:["Scout the next wave","Enemies differ in armor, speed, immunities and abilities. Open scouting (V) to inspect the next wave.","Open scouting","scout"],
 wave2:["Test your defense","Skeletons are coming. Build more towers, unlock plots or repair the barricade if needed. Start when ready.","Start wave","wave"],
 fight2:["Second wave","Watch your upgraded defenses fight skeletons. Normal matches contain 40 waves, including bosses."],
 recap:["What comes next?","You learned building, slowing, upgrading and scouting. In normal matches the merchant arrives every 5 waves; Abyss Gates are offered after waves 10/20/30. Groom takes luck crystals. Curse of the Abyss adds spells and mutations. Talents and achievements live in your profile; consult the Atlas for every mechanic.","Finish tutorial","next"],
 done:["Tutorial complete!","Try Stone Road on Easy next. Experiment with tower combinations and invite friends. Training gold, XP and achievements do not carry over.","Main menu","exit"],
 lost:["The throne fell","No problem. Try again: build near the road and combine damage with slows.","Retry","again"]
};
const steps=["intro","archer","ice","wave1","fight1","upgrade","scout","wave2","fight2","recap","done"];
export const trainingName=()=>getLanguage()==="ru"?"Учебный рубеж":"Training Grounds";
export function createTrainingGuide(action){
 const el=document.createElement("aside");el.id="trainingGuide";el.hidden=true;el.setAttribute("aria-label","Tutorial");document.body.append(el);
 let key="";
 el.addEventListener("click",e=>{const a=e.target.closest("button")?.dataset.tutorialAction;if(a)action(a);});
 return (s,ui)=>{
  if(!s?.training){el.hidden=true;key="";document.body.removeAttribute("data-training");document.body.removeAttribute("data-training-stage");return;}
  document.body.dataset.training="true";
  const ru=getLanguage()==="ru",stage=s.phase==="lost"?"lost":s.training.stage,row=(ru?RU:EN)[stage];
  if(!row){el.hidden=true;return;}el.hidden=false;document.body.dataset.trainingStage=stage;
  const nextKey=stage+":"+getLanguage();
  if(key!==nextKey){
   key=nextKey;
   const step=Math.max(0,steps.indexOf(stage)),percent=stage==="lost"?0:100*step/(steps.length-1);
   el.innerHTML=`<header><span>◆ ${trainingName()}</span><small>${stage==="lost"?"":Math.min(step+1,steps.length)+"/"+steps.length}</small></header><div class="training-progress"><i style="width:${percent}%"></i></div><h2 role="status">${row[0]}</h2><p>${row[1]}</p><div class="training-live"></div>${row[2]?`<button data-tutorial-action="${row[3]}">${row[2]} →</button>`:""}`;
  }
  const live=el.querySelector(".training-live");
  const text=s.phase==="fight"?`${ru?"Врагов осталось":"Enemies left"}: ${(s.left||0)+s.units.length}`:"";
  if(live.textContent!==text)live.textContent=text;
  const btn=el.querySelector("button");if(btn)btn.disabled=!!s.sync||!!s.paused||(stage==="lost"&&s.finale<5);
  const wave=ui.querySelector('[data-a="wave"]');
  if(wave)wave.disabled=!["wave1","wave2"].includes(stage)||s.sync||s.paused;
  const clock=ui.querySelector("#clock");
  if(clock)clock.textContent=ru?"Подготовка · без таймера":"Preparation · no timer";
 };
}
