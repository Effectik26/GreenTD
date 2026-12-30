# Gold Vein • Blender 4.3

Generate in a working directory with tex/ and output/. Both game models contain mutually exclusive groups. Use gold-vein.mjs to choose the rank. The standalone GLB uses V / Income. Ranks IV and V have the winch, ranks II–V have the cart. Coordinates are in local tower units.

Source textures from [Poly Haven](https://polyhaven.com/license) under CC0. Rock Boulder Cracked, Metal Plate 02 and Rough Linen use the same processed maps as Citadel. [Wood Table 001](https://polyhaven.com/a/wood_table_001) provides oak diffuse and OpenGL normals. All eight JPEGs can be extracted byte-for-byte using the Python snippet in Citadel.md with ../public/vein.glb as input.

Run Blender in background mode with --factory-startup -P gold-vein.py -- and one argument per invocation. Use low for the field asset, export for both detailed GLBs, draft for a quick render, high for the packaged Blender scene and cover, icons for eight portraits. The icon renders are /tmp/mine0.png through /tmp/mine7.png. Resize to 256 pixels and encode as WebP quality 94. Update checksums in playtest/build.py after replacing assets.

The extra terrain and studio lights are illustration scenery only. Earnings follow the original game logic. Coin particles are client-side decoration.
