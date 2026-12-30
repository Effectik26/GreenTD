// Node 24+. Creates a temporary test copy. No changes to the game or its profiles.
import {cpSync,readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
const dir=mkdtempSync(join(tmpdir(),'voidward-pt2-'))
try {
 cpSync(new URL('../Content/resources/app/',import.meta.url),dir,{recursive:true})
 cpSync(new URL('./Tests/',import.meta.url),dir,{recursive:true})
 const match=readFileSync(join(dir,'run-match.mjs'),'utf8')
 writeFileSync(join(dir,'instrument.mjs'),match.replace('    phase: s.phase,','    s, phase: s.phase,'))
 for (const id of ['vein-test','chaos-test','chaos-lan-test','defeat-audio-test','throne-test','field-audio-test','spell-audio-test','spell-light-test','guard','limits','curse','curse-lan-test','play','release-lan-maps-test','training-test']){
   const r=spawnSync(process.execPath,[id+'.mjs'],{cwd:dir,stdio:'inherit',timeout:150000})
   if(r.status!==0)throw new Error('Test failed: '+id)
 }
}finally{rmSync(dir,{recursive:true,force:true})}
