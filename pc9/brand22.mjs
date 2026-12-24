import * as PE from "pe-library"
import * as R from "resedit"
import fs from 'node:fs'
import {Resvg} from '@resvg/resvg-js'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const sizes=[16,24,32,48,64,128,256]
const pngs=sizes.map(width=>new Resvg(fs.readFileSync('crest.svg'),{fitTo:{mode:'width',value:width}}).render().asPng())
const header=Buffer.alloc(6+sizes.length*16)
header[2]=1;header[4]=sizes.length
let offset=header.length
pngs.forEach((png,i)=>{
 const pos=6+i*16
 header[pos]=header[pos+1]=sizes[i] % 256
 header[pos+4]=1;header[pos+6]=32
 header.writeUInt32LE(png.length,pos+8);header.writeUInt32LE(offset,pos+12)
 offset+=png.length
})
const ico=Buffer.concat([header,...pngs])
const runtime=process.env.GREENTD_RUNTIME || '../pc7/win32'
const version=JSON.parse(fs.readFileSync('app/package.json','utf8')).version.split('.').map(Number)
const exe=PE.NtExecutable.from(fs.readFileSync(runtime+'/electron.exe'))
const hash=x=>createHash('sha256').update(Buffer.from(x)).digest('hex')
function sections(obj) {
 return obj.getAllSections().filter(s=>s.info.name!=='.rsrc').map(s=>[s.info.name,s.info.virtualAddress,s.info.virtualSize,s.data&&hash(s.data)])
}
const original=sections(exe)
const res=PE.NtExecutableResource.from(exe)
const icons=R.Data.IconFile.from(ico)
R.Resource.IconGroupEntry.replaceIconsForResource(res.entries,1,1033,icons.icons.map(v=>v.data))
const vi=R.Resource.VersionInfo.fromEntries(res.entries)[0]
vi.setFileVersion(...version,0,1033)
vi.setProductVersion(...version,0,1033)
vi.setStringValues({lang:1033,codepage:1200},{FileDescription:'VOIDWARD TD',ProductName:'VOIDWARD TD',OriginalFilename:'VOIDWARD-TD.exe',InternalName:'VOIDWARD-TD',CompanyName:'VOIDWARD TD'})
vi.outputToResourceEntries(res.entries)
res.outputResource(exe)
const output=Buffer.from(exe.generate())
const parsed=PE.NtExecutable.from(output)
// The relocations follow the new resource table. Verify its new RVA in the PE directory.
const dir=output.readUInt32LE(60)+24+112
for(const [slot,name] of [[5,'.reloc'],[2,'.rsrc']]){
 const sec=parsed.getAllSections().find(s=>s.info.name===name)
 assert.equal(output.readUInt32LE(dir+slot*8),sec.info.virtualAddress)
 if(name==='.reloc')original.find(a=>a[0]===name)[1]=sec.info.virtualAddress
}
assert.deepEqual(sections(parsed),original)
const entries=PE.NtExecutableResource.from(parsed).entries
console.log(R.Resource.VersionInfo.fromEntries(entries)[0].getStringValues({lang:1033,codepage:1200}),original.map(s=>s[0]))
console.log('PE sections verified. Icon sizes',R.Resource.IconGroupEntry.fromEntries(entries)[0].icons.map(i=>i.width||256))
fs.writeFileSync('release22/VOIDWARD-TD/VOIDWARD-TD.exe',output,{mode:0o755})
