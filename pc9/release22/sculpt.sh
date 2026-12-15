blender -b -t 2 --factory-startup --python-exit-code 1 -P app/art-source/highroller.py >release22/model.log 2>&1
tail -16 release22/model.log
