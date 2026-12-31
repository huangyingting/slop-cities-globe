#!/bin/bash
# Bakes the surfaces and compresses them into public/textures: mostly 1024 pixels square, for the GPU's own compressed formats (KTX2).
# Needs Blender 5 and KTX-Software 4.4, and a Python with numpy, pillow & OpenEXR:
#
#   BLENDER=.../blender KTX=.../KTX-Software-4.4.2-Linux-x86_64 PYTHON=.../python bash tools/textures/build.sh <working folder>
set -e
here=$(cd "$(dirname "$0")" && pwd); work=$1; out=$here/../../public/textures
mkdir -p "$work/exr" "$work/png" "$out"
[ -n "$SKIP_BAKE" ] || "$BLENDER" -b --python "$here/bake.py" -- "$work/exr" "${SIZE:-1024}" | grep BAKED
if [ -z "$SKIP_BAKE" ]; then
  for part in torso sleeve leg; do "$BLENDER" -b --python "$here/cloth.py" -- "$work" $part | grep SIMULATED & done
  wait
fi
"$PYTHON" "$here/pack.py" "$work/exr" "$work/png" "$work/preview.jpg"
export LD_LIBRARY_PATH=$KTX/lib
for name in brick stone asphalt concrete grass; do
  "$KTX/bin/toktx" --t2 --genmipmap --assign_oetf linear --assign_primaries none --encode etc1s --clevel 4 --qlevel 200 "$out/$name-a.ktx2" "$work/png/$name-a.png"
done
for name in brick stone asphalt concrete grass cloth; do
  "$KTX/bin/toktx" --t2 --genmipmap --assign_oetf linear --assign_primaries none --encode uastc --uastc_quality 2 --uastc_rdo_l 4 --uastc_rdo_d 32768 --zcmp 22 "$out/$name-b.ktx2" "$work/png/$name-b.png"
done
ls -l "$out" | awk 'NR > 1 { print $5, $9; sum += $5 } END { print sum, "in all" }'
