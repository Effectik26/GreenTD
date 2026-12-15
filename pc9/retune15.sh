set -e
for n in "$@"; do
 if [ "$n" = 16 ]; then names=veyron;else names="vale$n vale${n}b";fi
 for name in $names;do cp ../Windows/Vale/resources/app/public/$name.glb public/$name.glb;done
done
OPENBLAS_NUM_THREADS=1 python3 art-source/refine.py "$@"
