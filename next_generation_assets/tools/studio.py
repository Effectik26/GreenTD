"""Optional Intel OIDN 1.4 runtime via OIDN_LIB on Blender builds without denoising."""
import ctypes as C,numpy as np,tempfile
def denoise(a):
 lib=C.CDLL(os.environ['OIDN_LIB'])
 ptr=C.c_void_p;string=C.c_char_p;I=C.c_int;Z=C.c_size_t
 def call(name,args,*values,result=None):
  f=getattr(lib,'oidn'+name);f.argtypes=args;f.restype=result;return f(*values)
 dev=call('NewDevice',[I],0,result=ptr)
 call('SetDevice1i',[ptr,string,I],dev,b'numThreads',2)
 call('CommitDevice',[ptr],dev)
 f=call('NewFilter',[ptr,string],dev,b'RT',result=ptr)
 h,w=a.shape[:2]
 for name in [b'color',b'output']:
  call('SetSharedFilterImage',[ptr,string,ptr,I,Z,Z,Z,Z,Z],f,name,a.ctypes.data,3,w,h,0,16,w*16)
 call('CommitFilter',[ptr],f)
 call('ExecuteFilter',[ptr],f)
 msg=string();err=call('GetDeviceError',[ptr,C.POINTER(string)],dev,C.byref(msg),result=I)
 if err:raise ValueError(msg.value)
 call('ReleaseFilter',[ptr],f);call('ReleaseDevice',[ptr],dev)
def save(a,path,q):
 h,w=a.shape[:2]
 im=bpy.data.images.new('Proof',width=w,height=h,alpha=False)
 im.pixels.foreach_set(np.ascontiguousarray(a).ravel())
 sc.render.image_settings.file_format='JPEG';sc.render.image_settings.quality=q
 im.save_render(str(path)+'.jpg',scene=sc);bpy.data.images.remove(im)
def proof(F,suffix,w,h,num,el,scale,zc):
 view(0,el,scale,w,h,(0,0,zc))
 dst=ROOT/F
 ext='OIDN_LIB' in os.environ
 sc.cycles.use_denoising=not ext and bpy.app.build_options.cycles
 sc.cycles.samples=num;sc.cycles.max_bounces=2
 sc.view_settings.exposure=-.46;sc.view_settings.view_transform='AgX'
 sc.view_settings.look='AgX - Medium High Contrast'
 sc.render.image_settings.file_format='PNG'
 with tempfile.TemporaryDirectory() as td:
  sc.render.filepath=td+'/raw.png'
  bpy.ops.render.render(write_still=True)
  buf=bpy.data.images.load(sc.render.filepath)
  pixels=np.empty((h,w,4),'f');buf.pixels.foreach_get(pixels.ravel())
  bpy.data.images.remove(buf)
 if ext:denoise(pixels)
 sc.view_settings.view_transform='Standard';sc.view_settings.look='None';sc.view_settings.exposure=0
 save(pixels,dst/(F+'_'+suffix),92)
 if suffix=='study':
  for j in range(3):
   x=int(w*(.5+(j-1)*2.48/scale))
   save(pixels[:,x-w//6:x+w//6],dst/(F+'_T'+str(j+1)),94)
def plates(idx):
 global sc
 F=families[idx]
 bpy.ops.wm.open_mainfile(filepath=str(ROOT/F/(F+'.blend')))
 sc=bpy.context.scene
 proof(F,'study',1590,846,7,22,7.65,1.53)
 proof(F,'angle45',1140,515,4,45,7.65,1.49)
 proof(F,'play',1020,404,4,59,7.65,1.28)
