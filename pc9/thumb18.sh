set -e
for map in "$@"; do
 h=692
 if [ "$map" = solo ];then h=684;fi
 convert "${map}18.png" -gravity center -crop 940x${h}+0+0 +repage -resize "768x648!" -quality 90 app/public/${map}.webp
done
