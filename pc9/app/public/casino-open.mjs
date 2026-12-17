import { Color, Group } from "./three.js";

// Cutaway of the grand hall for the tactical camera. Work on the loaded asset
// once so the failure fallback, location, interaction and reel phase stay intact.
const roof = /арк[ои]|купол|карниз|рама замка|витраж|витражного|бархатный баннер|Складка бархата|Тесьма на баннере/iu;
const stonework = /Боковая плита|Боковой блок|пилястр|каннелюр|колонн|валик у колонны|Каменный задник/iu;
const lanterns = /светильника|фонаря|Опаловое тело/iu;
const cabinet = /^(Reel[1-3]|Lever)$|рамка трёх слотов|Тёмный кожух над барабанами|Тонкий золотой кант рамки/iu;
const sign = /^КАЗИНО|Каменная вывеска|Чеканная окантовка вывески/iu;
const face = /^(Голова огра|Шея между|Выступающая скула|Заострённое ухо|Верхний край уха|Тёмная складка внутри уха|Тёмная глазница|Янтарный глаз|Янтарная радужка|Круглый зрачок|Тяжёлая добродушная бровь|Морщина улыбки|Нос огра|Ноздря|Улыбка огра|Мягкая нижняя губа|Зубы в улыбке|Изогнутый клык)/iu;

export function openCasinoSilhouette(scene) {
  let house;
  scene.traverse(o=>{
    if((o.userData.name||o.name)==="Трактир огра · ROOT")house=o;
  });
  if(!house)return;
  const pieces=house.children.map(o=>[o,o.userData.name||o.name]);
  if(!pieces.some(([,n])=>n==="Reel1")||!pieces.some(([,n])=>face.test(n)))return;

  function group(label, filter, origin, destination, tilt=0, size=[1,1,1]) {
    const moved=pieces.filter(([o,n])=>o.parent===house&&filter.test(n));
    if(!moved.length)return;
    const g=new Group();
    g.name=label;
    g.position.set(...origin);
    house.add(g);
    for(const [o] of moved)g.attach(o);
    g.position.set(...destination);
    g.rotation.x=tilt;
    g.scale.set(...size);
  }
  for(const [o,n] of pieces)if(roof.test(n))o.removeFromParent();
  group("OpenCasinoRail", stonework, [0,.28,0], [0,.28,0], 0, [1,.25,1]);
  group("OpenCasinoSconces", lanterns, [0,1.5,0], [0,.62,-.13], 0,[1,.80,1]);
  group("OpenCasinoReels", cabinet, [0,1.58,.62], [0,.88,-.77], -.56, [.93,.93,.93]);
  group("OpenCasinoPlaque", sign, [0,1.98,.83], [0,.79,1.02], -.82,[.82,.82,.82]);
  group("OpenCasinoDealerFace", face, [0,.92,.47], [0,1.00,.49], -.33,[1.27,1.27,1.27]);

  const faceTint=new Color(0xb5a363), seen=new Set();
  house.traverse(o=>{
    if(!o.isMesh)return;
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      if(!m?.isMeshStandardMaterial||seen.has(m))continue;
      seen.add(m);
      if(/Кожа огра|Лицо огра|Губы огра/.test(m.name)){
        m.color.lerp(faceTint,.14);
        m.emissive.copy(m.color);
        m.emissiveIntensity=.18;
      }
    }
  });
}
