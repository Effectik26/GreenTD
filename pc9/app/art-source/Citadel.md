# Heart of Chaos · Citadel

The Blender generator produces a separate game asset and Atlas asset. The camera, staging, fog glow, lighting and ruins stay outside the GLB files. Keep all eight group names and the vertical axis through the origin when editing. The forward cannon is barrel zero. Runtime materials and motion live in public/chaos-model.mjs.

## Textures

Poly Haven [CC0](https://polyhaven.com/license) 1K diffuse and OpenGL normals from [Rock Boulder Cracked](https://polyhaven.com/a/rock_boulder_cracked), [Metal Plate 02](https://polyhaven.com/a/metal_plate_02) and [Rough Linen](https://polyhaven.com/a/rough_linen). The shipped detailed GLB embeds the processed JPGs.

## Rebuild with Blender 4.3

Use the directory containing this file as working directory. Extract the texture images from the detailed GLB with Python 3 and run Blender.

```python
import json
from pathlib import Path
raw = Path('../public/chaos-citadel.glb').read_bytes()
end = 20 + int.from_bytes(raw[12:16], 'little')
doc = json.loads(raw[20:end])
Path('tex').mkdir(exist_ok=True)
for image in doc['images']:
    view = doc['bufferViews'][image['bufferView']]
    start = end + 8 + view.get('byteOffset', 0)
    Path('tex', Path(image['name']).stem+'.jpg').write_bytes(raw[start:start+view['byteLength']])
```

```sh
mkdir -p output
blender -b --factory-startup -P chaos-citadel.py -- low
blender -b --factory-startup -P chaos-citadel.py -- high
```

Review both local GLBs and the render before replacing the files in public. Refresh the SHA-256 values in playtest/build.py after approved art changes.
