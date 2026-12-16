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
 for(const [id,title] of [['7','Аурекс'],['4','Страж чащи'],['6','Вейрон'],['7','Аурекс']]){
  if(by('boss').value!==id){by('boss').value=id;by('boss').dispatchEvent(new Event('change'))}
  for(let i=0;i<260&&!by('loading').hidden;i++)await new Promise(ok=>setTimeout(ok,100))
  if(!by('loading').hidden||document.querySelector('h1').textContent!==title)return false
  for(const k of ['walk','attack','hit','spawn','death','cast','idle']){
   by(k).click();if(!by(k).classList.contains('active'))return false
  }
  await new Promise(ok=>requestAnimationFrame(ok))
 }
 return true
}
