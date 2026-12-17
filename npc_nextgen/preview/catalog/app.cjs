const {app,BrowserWindow}=require('electron')
const path=require('node:path')
const test=process.argv.includes('--check-preview')
if(test){app.commandLine.appendSwitch('enable-unsafe-swiftshader');app.commandLine.appendSwitch('use-angle','swiftshader')}
app.whenReady().then(async()=>{
 const win=new BrowserWindow({title:'GreenTD • Бестиарий',width:1500,height:930,minWidth:910,minHeight:600,backgroundColor:'#0b1019',autoHideMenuBar:true,show:!test,webPreferences:{sandbox:true,nodeIntegration:false,contextIsolation:true,backgroundThrottling:!test}})
 win.removeMenu()
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 win.webContents.on('will-navigate',e=>e.preventDefault())
 win.webContents.on('render-process-gone',()=>app.exit(2))
 win.webContents.on('before-input-event',(e,k)=>{if(k.key==='F11'&&k.type==='keyDown')win.setFullScreen(!win.isFullScreen())})
 await win.loadFile(path.join(__dirname,'index.html'))
 if(test){
  try{
   const ok=await win.webContents.executeJavaScript('('+check.toString()+')()')
   app.exit(ok?0:1)
  }catch(e){console.error(e.message);app.exit(1)}
 }
}).catch(()=>app.exit(1))
app.on('window-all-closed',()=>app.quit())
async function check(){
 const by=id=>document.getElementById(id)
 const wait=async(predicate)=>{
  for(let i=0;i<350;i++){
   if(predicate())return true
   await new Promise(ok=>setTimeout(ok,100))
  }
  return false
 }
 const select=(id,value)=>{
  by(id).value=value;by(id).dispatchEvent(new Event('change'))
 }
 const loaded=(title)=>by('loading').hidden&&document.querySelector('h1').textContent===title
 const animate=(keys)=>keys.every(k=>{if(by(k).disabled)return false;by(k).click();return by(k).classList.contains('active')})
 if(by('boss').value!=='8'||!await wait(()=>loaded('Гоблин')&&by('variant').dataset.loaded==='full'))return false
 for(const [id,title] of [['7','Аурекс'],['4','Страж чащи'],['6','Вейрон']]){
  if(by('boss').value!==id)select('boss',id)
  if(!await wait(()=>loaded(title))||!animate(['walk','attack','hit','spawn','death','cast','idle']))return false
 }
 select('boss','8')
 for(const variant of ['full','original','lod','full']){
  if(by('variant').value!==variant)select('variant',variant)
  if(!await wait(()=>loaded('Гоблин')&&by('variant').dataset.loaded===variant))return false
  if(!animate(['idle','walk','run','attack','hit','death']))return false
  await new Promise(ok=>requestAnimationFrame(ok))
 }
 select('boss','7')
 return await wait(()=>loaded('Аурекс')&&by('variant').hidden)&&animate(['cast','idle'])
}
