# Modelo 3D del consejo sanitario

`public/modelos/cuerpo.glb` se genera con Blender 5.3 a partir de los modelos del kit `kit_videos3d`:

1. `blender -b --python modelo3d/cuerpo_web.py -- salida.glb` (ajustar `KIT` al principio del script).
2. `npx @gltf-transform/cli meshopt salida.glb public/modelos/cuerpo.glb --level high`

## Licencias

- Órganos, vasos y nervios: derivados de **Z-Anatomy**, CC BY-SA 4.0. `cuerpo.glb` se distribuye con esa misma licencia.
- Figura y esqueleto: **Human Base Meshes**, Blender Studio, CC0.
