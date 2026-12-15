from pathlib import Path
def patch(file,*edits):
 p=Path('public/'+file)
 s=p.read_text()
 for a,b in edits:
  assert a in s,a
  s=s.replace(a,b,1)
 p.write_text(s)
patch('front.mjs',('import { volume, soundOn }','import { volume, soundOn, channels }'),('''<label>Громкость <input aria-label="Громкость" type="range" min="0" max="100" value="${volume()}"><output>${volume()}%</output></label>''','''<section class="mixer">${Object.entries(channels).map(([key,label])=>`<label><span>${label}</span><input data-mix="${key}" aria-label="${label}" type="range" min="0" max="100" value="${volume(key)}"><output>${volume(key)}%</output></label>`).join("")}</section>'''))
patch('app.mjs',('  menuMusic,','  menuMusic,\n  environment,'),('import { bosses,','import { battleAudio } from "./battle-audio.mjs";\nimport { bosses,'),('          room = m;', '          battleAudio(connected ? room : null, m, me.i, cue, environment);\n          room = m;'),('          changes(s, m.s, me.i, note);','          const priorAudio = connected ? room : null;\n          changes(s, m.s, me.i, note);'),('battleAudio(connected ? room : null,','battleAudio(priorAudio,'),('if (e.target.type === "range") {\n    setVolume(+e.target.value);','if (e.target.dataset.mix) {\n    const channel = e.target.dataset.mix;\n    setVolume(+e.target.value, channel);'),('readout.textContent = volume()','readout.textContent = volume(channel)'),('flash = previous;\n          cue("bell");','flash = previous;\n          cue("talent");'))
patch('scene.mjs',('''    if (lastState.w !== s.w) cue("wave");
    if (s.phase !== lastState.phase && ["won", "lost"].includes(s.phase))
      cue(s.phase);
''',''),('        cue("build", t.pos);\n',''),('      cue("boss", u.pos);\n',''),('        cue(9, u.pos);\n',''),('        cue(e.k === 14 ? "silence" : "bell", e.pos);\n',''),('      cue(e.k, e.pos);\n',''),('      listenAt(focus);\n',''),('      cam.left = -(cam.right = cam.top * aspect);','      cam.left = -(cam.right = cam.top * aspect);\n      listenAt(focus, cam.right, cam.top / sin(angle));'))
patch('wave-ui.mjs',('cue(bossWave(w) ? "boss" : "wave");','if (!bossWave(w)) cue("bell");'))
patch('overlays.mjs',('''        cue(
          big
            ? "treasure"
            : prizes[roll.pid].type === "permit"
              ? "stamp"
              : roll.pid
                ? "bell"
                : 11,
        );''','''        const type=prizes[roll.pid].type;
        if(roll.player===i || big)
          cue(type==="jackpot"?"jackpot":big?"treasure":type==="permit"?"stamp":type==="loss"?"miss":"loot");'''),('if (!r.done && ticks.get(r.rollId) !== k)', 'if (r.player===mine && !r.done && ticks.get(r.rollId) !== k)'))
