from pathlib import Path
def patch(f,*pairs):
 p=Path(f)
 s=p.read_text()
 for a,b in zip(*[iter(pairs)]*2):
  assert a in s,a
  s=s.replace(a,b)
 p.write_text(s)
p=Path("app.mjs")
s=p.read_text().replace('front, version','front, soundLabel').replace('speaker, dots, library','speaker, library').replace('cue, volume, setVolume','cue, setVolume, menuMusic')
s=s[:s.index('function leave(message)')]+'''async function leave(message) {
  const oldRoom = room;
  connected=false;
  for(const d of document.querySelectorAll("dialog[open]"))d.close();
  delete sessionStorage.vale;
  const {profile}=await window.vale.profile("init",nick);
  account=profile;
  selectedTalent=Math.min(account.learned,talents.length-1);
  me=room=s=book=null;
  id=-1;selectedUnit=null;last="";
  feed(null,0,send);
  document.documentElement.classList.remove("panorama");
  delete toast.dataset.network;
  toast.textContent="";
  const next=sessionStorage.openProfile?"profile":"";
  delete sessionStorage.openProfile;
  menuPage(next,next?null:oldRoom?.n>1?".gateway.coop":".gateway.solo");
  worker.postMessage({type:"init"});
  if(message)note(message);
}
'''+s[s.index('function connect()'):]
s=s.replace('function draw() {','''let menuState;
function draw() {
 const view=s?"match":book?"atlas":room?"lobby":page||"home";
 if(menuState!==view){
  menuState=view;menuMusic(!s&&!book);
  ui.classList.add("entering");
 }else ui.classList.remove("entering");''')
s=s.replace('profileScreen(account, selectedTalent, resetting, flash)','profileScreen(account, selectedTalent, resetting, flash).replace(\'<button data-a="return"\',\'<button data-a="book">Атлас</button><button data-a="return"\')')
s=s[:s.index('      \'<div class="menu"><div class="left lobby"')]+'''      '<div class="menu"><div class="left lobby">' +
'''+s[s.index('      `<h1>Совет'):]
s=s[:s.index("      '<div class=\"systemRow")] + '''      "</div>" + gatesCard(room,i) + "</div>";
''' +s[s.index("    if (room) {\n      invitation"):]
s=s.replace('import { qualityPicker, changeQuality }','import { changeQuality }')
s=s.replace('if (e.target.id === "menuFX")','if(e.target.id==="panSpeed")localStorage.valePan=e.target.value;\n  if (e.target.id === "menuFX")')
s=s.replace('ui.onclick = async (e) => {','''function menuHover(e){
 const b=e.target.closest(".haven button,.title .lobby button");
 if(b&&!b.disabled&&!b.contains(e.relatedTarget))cue("hover");
}
ui.addEventListener("pointerover",menuHover);
ui.addEventListener("focusin",menuHover);
ui.onclick = async (e) => {''')
s=s.replace('if (["options", "coop", "profile", "journal", "leave"].includes(a)) {\n      cue("bell");','if (["options", "coop", "profile", "leave"].includes(a)) {')
s=s.replace('j = +el.dataset.j;', 'j = +el.dataset.j;\n  if(!s&&!book)cue("choose");')
s=s.replace('el.innerHTML = icon(soundOn() ? "sound" : "mute");','el.innerHTML = page==="options"&&!room?soundLabel():icon(soundOn() ? "sound" : "mute");')
s=s.replace('if (e.code === "KeyM") ui.querySelector(\'[data-a="sound"]\')?.click();','''if(e.code==="KeyM"){ const b=ui.querySelector('[data-a="sound"]');if(b)b.click();else toggleSound(); }''')
s=s.replace('if (!s && !book && !room && !document.querySelector("dialog[open]")) {','''if(!s&&room&&e.key==="Escape"&&!document.querySelector("dialog[open]"))return ui.querySelector('[data-a="exit"]')?.click();
  if (!s && !book && !room && !document.querySelector("dialog[open]")) {''')
s=s.replace('if (!page && ["ArrowDown"', '''if(!page&&e.key==="Enter"&&e.target===document.body&&!e.altKey){e.preventDefault();return ui.querySelector(".gateway.solo")?.click()}
    if (!page && ["ArrowDown"''')
p.write_text(s)
patch("front.mjs",'<details><summary>Управление</summary>', '''<details><summary>Управление</summary>${switches("panSpeed","Скорость камеры",{"0.7":"Низкая","1":"Обычная","1.5":"Высокая"},localStorage.valePan||"1")}''')
patch("scene.mjs",'if (e.code === "F8" && !e.repeat)', 'if (e.code === "F8" && !e.repeat && state().s)','if (!book && !s) {','if (!book && !s) {\n      meter.hidden=true;canvas.title="";','* 16) / zoom','* 16 * (Number(localStorage.valePan)||1)) / zoom')
patch('../package.json','"0.19.0"','"0.20.0"')
patch('index.html','ПК 0.19','ПК 0.20')
