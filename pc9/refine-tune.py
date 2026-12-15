from edit15 import *
f='art-source/refine.py'
sub(f,'.16*pulse(.12,.5,.87),0,.94*side*S(.32,.89)', '.055*pulse(.12,.5,.87),0,.59*side*S(.29,.88)')
sub(f,'(.92 if \'Arm\' in name else -.9)*a,0,d*.32*bow','(-.81 if \'Arm\' in name else .89)*a,0,d*.11*bow')
sub(f,"(.81 if 'Fore' in name else -.82)*a","(-.73 if 'Fore' in name else .78)*a")
sub(f,'d*(.15+.40*bow+.14*side*d*a)','d*(.12+.75*bow+.1*side*d*a+.19*a)')
sub(f,'-.2-.6*a+.46*bow,0,d*.14*bow','-.2-.6*a+.24*bow,0,d*(.21*bow+(.41*a if k in (2,9,15,6,12) else 0))')
sub(f,'-.18*kneel-.73*bow','-.02*kneel-.27*bow')
sub(f,'-.73*a-.23*bow','-1.19*a-.38*bow')
sub(f," # Solve support",''' else:
  channels['Mantle','rotation'][:]=quat(-.32*S(0,.14)-.34*S(.2,.51)+.42*S(.46,.76))
 # Solve support''')
