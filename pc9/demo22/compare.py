from pathlib import Path
import base64,shutil
out=Path('/workspace/output')
def data(n):return 'data:image/jpeg;base64,'+base64.b64encode(Path(n+'.jpg').read_bytes()).decode()
page="""<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>GreenTD · Южные врата</title>
<style>
*{box-sizing:border-box}body{background:#0d1014;color:#ede0bd;font:16px system-ui;margin:0 auto;max-width:min(1440px,141vh);padding:1em}header,footer,nav{display:flex;align-items:center;justify-content:space-between;gap:.6em;flex-wrap:wrap}h1{font:normal clamp(19px,3vw,34px) Georgia;margin:.32em 0}button{background:transparent;color:#d7c9ab;border:1px solid #736449;padding:.55em 1em;cursor:pointer;font:inherit}button[aria-pressed=true]{background:#372d20;border-color:#dfb571;color:#ffdfa4}
main{position:relative;margin:12px 0;--x:50%;aspect-ratio:1.6;background:#101012}img{position:absolute;width:100%;height:100%}#old{clip-path:inset(0 calc(100% - var(--x)) 0 0)}i{left:var(--x);position:absolute;width:2px;background:#ffe2ae;inset-block:0;box-shadow:0 0 6px black}i:after{content:"‹  ›";width:2em;height:2em;line-height:1.8em;position:absolute;top:50%;translate:-50% -50%;text-align:center;font-style:normal;border:1px solid #f4ce8c;background:#1a1714;border-radius:50%}input{position:absolute;width:100%;height:100%;opacity:0;cursor:ew-resize;margin:0;touch-action:none}main:focus-within{outline:2px solid #efc688}footer{font-size:90%}p{font-size:85%;color:#baa988}
</style><header><h1>GreenTD · Южные врата</h1><nav><button aria-pressed="true">Общий план</button><button aria-pressed="false">Вблизи</button></nav></header>
<main><img id="demo" alt="Демо"><img id="old" alt="Исходная карта"><i></i><input aria-label="Доля исходного изображения" type="range" min="0" max="100" value="50"></main><footer><span>Оригинал · Squad</span><span>Демо — 4 игрока</span></footer>
<p>Перемещайте разделитель мышью или стрелками. Оба ракурса сняты в клиенте GreenTD при одинаковом масштабе и настройках графики.</p>
<script>
const views=VIEWS,buttons=document.querySelectorAll('button'),line=document.querySelector('input');
line.oninput=()=>document.querySelector('main').style.setProperty('--x',line.value+'%');
buttons.forEach((b,j)=>b.onclick=()=>{
buttons.forEach((x,k)=>x.setAttribute('aria-pressed',k===j));
document.querySelector('#old').src=views[j][0];document.querySelector('#demo').src=views[j][1];
});buttons[0].click()
</script></html>"""
import json
(out/'GreenTD-Demo4-Compare.html').write_text(page.replace('VIEWS',json.dumps([[data(m+'-'+k) for m in ['pass','demo']] for k in ['wide','detail']])))
for name in ['pass-wide','pass-detail','demo-wide','demo-detail','demo-bridge','demo-lobby']:
 shutil.copy(name+'.jpg',out/('GreenTD-'+name+'.jpg'))
