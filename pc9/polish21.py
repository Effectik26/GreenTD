from pathlib import Path
p=Path('public/sound.mjs');s=p.read_text().replace('v.src.stop(t + duration + 0.005);','v.src.stop(t + duration);\n  return t + duration;')
s=s.replace('const ordinary =','''// A frame can contain an entire volley. Pick the closest audible occurrence
// per cue, then allocate voices in priority order before starting any nodes.
const pending = new Map();
function flush() {
 const batch = [...pending.values()].sort((a,b)=>b.weight-a.weight);
 pending.clear();
 if (!enabled || document.hidden) return;
 for(const event of batch) startVoice(event);
}
const ordinary =''')
s=s.replace('  let combat = 0,','''  if (pending.get(key)?.weight >= weight) return;
  if (!pending.size) queueMicrotask(flush);
  pending.set(key,{key,channel,weight,distance,amount,pan,limit});
}
function startVoice({key,channel,weight,distance,amount,pan,limit}) {
  const now=ctx.currentTime;
  let combat = 0,''')
s=s.replace('  if (victim) {','  let start=now;\n  if (victim) {').replace('    release(victim);','''    // Hand the slot over only after a short de-click fade.
    if(victim.start>now){
      start=victim.start;voices.delete(victim);victim.src.stop(now)
    }else start=release(victim,.009);''').replace('Object.assign(v, { key, weight });','Object.assign(v, { key, weight, start });').replace('v.src.start(now, offset, duration);','v.src.start(start, offset, duration);')
s=s.replace('  if (enabled) wake();','''  if (key==="hall"){
    for(const v of voices)if(v.channel!=="ui")release(v,.15);
  }
  if (enabled) wake();''')
s=s.replace('    ctx = new AudioContext({ latencyHint: "interactive", sampleRate: 32000 });','''    try {
      ctx = new AudioContext({ latencyHint: "interactive", sampleRate: 32000 });
    } catch(error) {
      console.warn("GreenTD audio", error);
      return;
    }''')
p.write_text(s)
p=Path('public/app.mjs');s=p.read_text().replace('const priorAudio = connected ? room : null;', 'const priorAudio = connected && s ? room : null;');p.write_text(s)
p=Path('../Windows/Vale/README.txt')
s=p.read_text().replace('0.20.0','0.21.0').replace('ПРОФИЛЬ И ТАЛАНТЫ','''ЗВУК  ·  0.21.0

В «Настройках» регулируются общая громкость, музыка, боевые эффекты,
окружение, интерфейс и игровые оповещения. Клавиша M отключает звук
без сброса уровней. Все записи работают без интернета.
Источники и лицензии указаны в resources\\app\\AUDIO_LICENSES.md.

ПРОФИЛЬ И ТАЛАНТЫ''')
p.write_bytes(s.replace('\n','\r\n').encode())
