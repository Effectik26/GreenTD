import { CONTENT_EN } from "./i18n-content-en.mjs";

// Offline UI localization. Locale is browser-only and never enters a profile,
// a save file, the game simulation, a map ID or a network packet.
export const LANGUAGES = Object.freeze([
 ["ru","Русский"],["en","English"],["es","Español"],["pt-BR","Português (Brasil)"],
 ["de","Deutsch"],["fr","Français"],["it","Italiano"],["pl","Polski"],["uk","Українська"],
 ["tr","Türkçe"],["zh-CN","简体中文"],["ja","日本語"],["ko","한국어"],["ar","العربية"],
 ["hi","हिन्दी"],["id","Bahasa Indonesia"],["vi","Tiếng Việt"],["th","ไทย"],
 ["nl","Nederlands"],["cs","Čeština"],["sv","Svenska"]
].map(([id,name])=>Object.freeze({id,name})));
const codes=LANGUAGES.slice(1).map(l=>l.id);
const dictionaries=Object.fromEntries(LANGUAGES.map(({id})=>[id,new Map()]));
// All languages below translate the main menu, settings navigation, lobby,
// maps, difficulty, controls, basic HUD and profile/atlas navigation.
// Deeper descriptions deliberately fall back to English where present, then Russian.
// Keys are exact Russian display strings, never values used for gameplay.
const rows=String.raw`Язык|Language|Idioma|Idioma|Sprache|Langue|Lingua|Język|Мова|Dil|语言|言語|언어|اللغة|भाषा|Bahasa|Ngôn ngữ|ภาษา|Taal|Jazyk|Språk
Обучение|Tutorial|Tutorial|Tutorial|Tutorial|Tutoriel|Tutorial|Samouczek|Навчання|Eğitim|教程|チュートリアル|튜토리얼|التدريب|प्रशिक्षण|Tutorial|Hướng dẫn|บทช่วยสอน|Tutorial|Výuka|Handledning
Одиночная игра|Play solo|Individual|Jogar solo|Einzelspieler|Solo|Giocatore singolo|Gra solo|Одиночна гра|Tek oyuncu|单人游戏|ソロプレイ|싱글 플레이|لعب فردي|एकल खेल|Main solo|Chơi đơn|เล่นคนเดียว|Solo spelen|Hra jednoho hráče|Enspelare
Кооператив|Co-op|Cooperativo|Cooperativo|Koop|Coop|Co-op|Kooperacja|Кооператив|Eşli oyun|合作游戏|協力プレイ|협동 플레이|لعب تعاوني|सहकारी खेल|Kooperatif|Chơi phối hợp|ร่วมมือ|Coöp|Kooperace|Samarbete
Профиль и таланты|Profile & talents|Perfil y talentos|Perfil e talentos|Profil & Talente|Profil et talents|Profilo e talenti|Profil i talenty|Профіль і таланти|Profil ve yetenekler|档案与天赋|プロフィールと才能|프로필 및 특성|الملف والمواهب|प्रोफ़ाइल और प्रतिभाएँ|Profil & bakat|Hồ sơ và tài năng|โปรไฟล์และพรสวรรค์|Profiel en talenten|Profil a talenty|Profil och talanger
Атлас мира|World atlas|Atlas del mundo|Atlas do mundo|Weltatlas|Atlas du monde|Atlante del mondo|Atlas świata|Атлас світу|Dünya atlası|世界图鉴|世界図鑑|세계 도감|أطلس العالم|विश्व एटलस|Atlas dunia|Bản đồ thế giới|สารานุกรมโลก|Wereldatlas|Atlas světa|Världsatlas
Настройки|Settings|Ajustes|Configurações|Einstellungen|Paramètres|Impostazioni|Ustawienia|Налаштування|Ayarlar|设置|設定|설정|الإعدادات|सेटिंग्स|Pengaturan|Cài đặt|การตั้งค่า|Instellingen|Nastavení|Inställningar
Выход|Exit|Salir|Sair|Beenden|Quitter|Esci|Wyjście|Вихід|Çıkış|退出|終了|종료|خروج|बाहर निकलें|Keluar|Thoát|ออก|Afsluiten|Ukončit|Avsluta
ЗАЩИТИ ПОСЛЕДНИЙ ТРОН|DEFEND THE LAST THRONE|DEFIENDE EL ÚLTIMO TRONO|DEFENDA O ÚLTIMO TRONO|VERTEIDIGE DEN LETZTEN THRON|DÉFENDS LE DERNIER TRÔNE|DIFENDI L'ULTIMO TRONO|BROŃ OSTATNIEGO TRONU|ЗАХИСТИ ОСТАННІЙ ТРОН|SON TAHTI SAVUN|守护最后的王座|最後の玉座を守れ|최후의 왕좌를 지켜라|احمِ العرش الأخير|अंतिम सिंहासन की रक्षा करो|LINDUNGI TAKHTA TERAKHIR|BẢO VỆ NGAI VÀNG CUỐI CÙNG|ปกป้องบัลลังก์สุดท้าย|VERDEDIG DE LAATSTE TROON|BRAŇ POSLEDNÍ TRŮN|FÖRSVARA DEN SISTA TRONEN
ТАКТИЧЕСКАЯ ОБОРОНА · 1–4 ИГРОКА|TACTICAL DEFENSE · 1–4 PLAYERS|DEFENSA TÁCTICA · 1–4 JUGADORES|DEFESA TÁTICA · 1–4 JOGADORES|TAKTISCHE VERTEIDIGUNG · 1–4 SPIELER|DÉFENSE TACTIQUE · 1–4 JOUEURS|DIFESA TATTICA · 1–4 GIOCATORI|OBRONA TAKTYCZNA · 1–4 GRACZY|ТАКТИЧНА ОБОРОНА · 1–4 ГРАВЦІ|TAKTİK SAVUNMA · 1–4 OYUNCU|战术防御 · 1–4 人|戦術防衛 · 1–4人|전술 방어 · 1–4인|دفاع تكتيكي · 1–4 لاعبين|सामरिक रक्षा · 1–4 खिलाड़ी|PERTAHANAN TAKTIS · 1–4 PEMAIN|PHÒNG THỦ CHIẾN THUẬT · 1–4 NGƯỜI|การป้องกันเชิงกลยุทธ์ · 1–4 คน|TACTISCHE VERDEDIGING · 1–4 SPELERS|TAKTICKÁ OBRANA · 1–4 HRÁČI|TAKTISKT FÖRSVAR · 1–4 SPELARE
Главное меню|Main menu|Menú principal|Menu principal|Hauptmenü|Menu principal|Menu principale|Menu główne|Головне меню|Ana menü|主菜单|メインメニュー|메인 메뉴|القائمة الرئيسية|मुख्य मेनू|Menu utama|Menu chính|เมนูหลัก|Hoofdmenu|Hlavní nabídka|Huvudmeny
Открыть профиль игрока|Open player profile|Abrir perfil del jugador|Abrir perfil do jogador|Spielerprofil öffnen|Ouvrir le profil|Apri profilo giocatore|Otwórz profil gracza|Відкрити профіль гравця|Oyuncu profilini aç|打开玩家档案|プレイヤープロフィールを開く|플레이어 프로필 열기|فتح ملف اللاعب|खिलाड़ी प्रोफ़ाइल खोलें|Buka profil pemain|Mở hồ sơ người chơi|เปิดโปรไฟล์ผู้เล่น|Spelersprofiel openen|Otevřít profil hráče|Öppna spelarprofil
Ур.|Lv.|Niv.|Nv.|St.|Niv.|Liv.|Poz.|Рів.|Sv.|等级|Lv.|레벨|مستوى|स्तर|Lv.|Cấp|เลเวล|Niv.|Úr.|Niv.
Уровень|Level|Nivel|Nível|Stufe|Niveau|Livello|Poziom|Рівень|Seviye|等级|レベル|레벨|المستوى|स्तर|Level|Cấp độ|เลเวล|Niveau|Úroveň|Nivå
Кристаллы уникальности|Unique crystals|Cristales únicos|Cristais únicos|Einzigartige Kristalle|Cristaux uniques|Cristalli unici|Unikalne kryształy|Кристали унікальності|Eşsiz kristaller|独特水晶|ユニーククリスタル|고유 수정|بلورات فريدة|अद्वितीय क्रिस्टल|Kristal unik|Pha lê độc nhất|คริสตัลหายาก|Unieke kristallen|Unikátní krystaly|Unika kristaller
Свободные очки талантов|Available talent points|Puntos de talento libres|Pontos de talento livres|Freie Talentpunkte|Points de talent disponibles|Punti talento liberi|Wolne punkty talentów|Вільні очки талантів|Boş yetenek puanı|可用天赋点|利用可能な才能ポイント|사용 가능한 특성 포인트|نقاط المواهب المتاحة|उपलब्ध प्रतिभा अंक|Poin bakat tersedia|Điểm tài năng khả dụng|แต้มพรสวรรค์ที่มี|Vrije talentpunten|Volné body talentů|Lediga talangpoäng
Одиночная игра и кооператив|Solo & co-op|Solo y cooperativo|Solo e cooperativo|Solo & Koop|Solo et coop|Solo e co-op|Solo i kooperacja|Одиночна гра й кооператив|Tek ve eşli oyun|单人及合作|ソロ＆協力|싱글 및 협동|فردي وتعاوني|एकल और सहकारी|Solo & kooperatif|Chơi đơn & phối hợp|เดี่ยวและร่วมมือ|Solo en coöp|Solo a kooperace|Enspelare och samarbete
Версия|Version|Versión|Versão|Version|Version|Versione|Wersja|Версія|Sürüm|版本|バージョン|버전|الإصدار|संस्करण|Versi|Phiên bản|เวอร์ชัน|Versie|Verze|Version
Назад|Back|Atrás|Voltar|Zurück|Retour|Indietro|Wstecz|Назад|Geri|返回|戻る|뒤로|رجوع|वापस|Kembali|Quay lại|ย้อนกลับ|Terug|Zpět|Tillbaka
Отмена|Cancel|Cancelar|Cancelar|Abbrechen|Annuler|Annulla|Anuluj|Скасувати|İptal|取消|キャンセル|취소|إلغاء|रद्द करें|Batal|Hủy|ยกเลิก|Annuleren|Zrušit|Avbryt
До {n} игроков|Up to {n} players|Hasta {n} jugadores|Até {n} jogadores|Bis zu {n} Spieler|Jusqu'à {n} joueurs|Fino a {n} giocatori|Do {n} graczy|До {n} гравців|En çok {n} oyuncu|最多 {n} 人|最大 {n} 人|최대 {n}명|حتى {n} لاعبين|अधिकतम {n} खिलाड़ी|Hingga {n} pemain|Tối đa {n} người|สูงสุด {n} คน|Tot {n} spelers|Až {n} hráči|Upp till {n} spelare
Создать комнату|Create room|Crear sala|Criar sala|Raum erstellen|Créer une salle|Crea stanza|Utwórz pokój|Створити кімнату|Oda oluştur|创建房间|ルーム作成|방 만들기|إنشاء غرفة|कमरा बनाएँ|Buat ruang|Tạo phòng|สร้างห้อง|Kamer maken|Vytvořit místnost|Skapa rum
Подключиться по IP|Join by IP|Unirse por IP|Entrar por IP|Per IP beitreten|Rejoindre par IP|Entra tramite IP|Dołącz przez IP|Підключитися за IP|IP ile katıl|通过 IP 加入|IPで参加|IP로 참가|انضمام عبر IP|IP से जुड़ें|Gabung via IP|Tham gia qua IP|เข้าร่วมด้วย IP|Deelnemen via IP|Připojit přes IP|Anslut via IP
Фон меню|Menu background|Fondo del menú|Fundo do menu|Menühintergrund|Arrière-plan du menu|Sfondo del menu|Tło menu|Фон меню|Menü arka planı|菜单背景|メニュー背景|메뉴 배경|خلفية القائمة|मेनू पृष्ठभूमि|Latar menu|Nền menu|พื้นหลังเมนู|Menuachtergrond|Pozadí nabídky|Menybakgrund
Живой|Animated|Animado|Animado|Animiert|Animé|Animato|Animowane|Анімований|Hareketli|动态|アニメーション|애니메이션|متحرك|एनिमेटेड|Animasi|Động|เคลื่อนไหว|Geanimeerd|Animované|Animerad
Статичный|Static|Estático|Estático|Statisch|Statique|Statico|Statyczne|Статичний|Sabit|静态|静止|정적|ثابت|स्थिर|Statis|Tĩnh|นิ่ง|Statisch|Statické|Statisk
Критические удары|Critical hits|Golpes críticos|Acertos críticos|Kritische Treffer|Coups critiques|Colpi critici|Trafienia krytyczne|Критичні удари|Kritik vuruşlar|暴击|クリティカル|치명타|الضربات الحرجة|क्रिटिकल हिट|Serangan kritis|Đòn chí mạng|คริติคอล|Kritieke treffers|Kritické zásahy|Kritiska träffar
Все|All|Todos|Todos|Alle|Tous|Tutti|Wszystkie|Усі|Tümü|全部|すべて|모두|الكل|सभी|Semua|Tất cả|ทั้งหมด|Alles|Vše|Alla
Реже|Less often|Menos frecuente|Menos frequente|Seltener|Moins souvent|Meno spesso|Rzadziej|Рідше|Daha seyrek|较少|少なめ|드물게|أقل تكرارًا|कम बार|Lebih jarang|Ít hơn|น้อยลง|Minder vaak|Méně často|Mer sällan
Выкл.|Off|Desact.|Desl.|Aus|Désact.|Disatt.|Wył.|Вимк.|Kapalı|关闭|オフ|끔|إيقاف|बंद|Mati|Tắt|ปิด|Uit|Vyp.|Av
Звук|Sound|Sonido|Som|Ton|Son|Audio|Dźwięk|Звук|Ses|声音|サウンド|사운드|الصوت|ध्वनि|Suara|Âm thanh|เสียง|Geluid|Zvuk|Ljud
Включён|On|Activado|Ligado|An|Activé|Attivo|Wł.|Увімкнено|Açık|开启|オン|켬|تشغيل|चालू|Aktif|Bật|เปิด|Aan|Zap.|På
Выключен|Off|Desactivado|Desligado|Aus|Désactivé|Disattivo|Wył.|Вимкнено|Kapalı|关闭|オフ|끔|إيقاف|बंद|Mati|Tắt|ปิด|Uit|Vyp.|Av
Полный экран|Fullscreen|Pantalla completa|Tela cheia|Vollbild|Plein écran|Schermo intero|Pełny ekran|Повний екран|Tam ekran|全屏|フルスクリーン|전체 화면|ملء الشاشة|पूर्ण स्क्रीन|Layar penuh|Toàn màn hình|เต็มจอ|Volledig scherm|Celá obrazovka|Helskärm
Управление|Controls|Controles|Controles|Steuerung|Commandes|Comandi|Sterowanie|Керування|Kontroller|操作|操作|조작|التحكم|नियंत्रण|Kontrol|Điều khiển|การควบคุม|Besturing|Ovládání|Kontroller
Скорость камеры|Camera speed|Velocidad de cámara|Velocidade da câmera|Kamerageschwindigkeit|Vitesse caméra|Velocità telecamera|Szybkość kamery|Швидкість камери|Kamera hızı|镜头速度|カメラ速度|카메라 속도|سرعة الكاميرا|कैमरा गति|Kecepatan kamera|Tốc độ camera|ความเร็วกล้อง|Camerasnelheid|Rychlost kamery|Kamerahastighet
Низкая|Low|Baja|Baixa|Niedrig|Basse|Bassa|Niska|Низька|Düşük|低|低|낮음|منخفضة|कम|Rendah|Thấp|ต่ำ|Laag|Nízká|Låg
Обычная|Normal|Normal|Normal|Normal|Normale|Normale|Normalna|Звичайна|Normal|普通|標準|보통|عادية|सामान्य|Normal|Bình thường|ปกติ|Normaal|Normální|Normal
Высокая|High|Alta|Alta|Hoch|Haute|Alta|Wysoka|Висока|Yüksek|高|高|높음|عالية|उच्च|Tinggi|Cao|สูง|Hoog|Vysoká|Hög
Выйти из VOIDWARD TD?|Exit VOIDWARD TD?|¿Salir de VOIDWARD TD?|Sair de VOIDWARD TD?|VOIDWARD TD beenden?|Quitter VOIDWARD TD ?|Uscire da VOIDWARD TD?|Opuścić VOIDWARD TD?|Вийти з VOIDWARD TD?|VOIDWARD TD'den çıkılsın mı?|退出 VOIDWARD TD？|VOIDWARD TD を終了しますか？|VOIDWARD TD 종료?|الخروج من VOIDWARD TD؟|VOIDWARD TD से बाहर निकलें?|Keluar dari VOIDWARD TD?|Thoát VOIDWARD TD?|ออกจาก VOIDWARD TD?|VOIDWARD TD afsluiten?|Ukončit VOIDWARD TD?|Avsluta VOIDWARD TD?
Выйти из игры|Exit game|Salir del juego|Sair do jogo|Spiel beenden|Quitter le jeu|Esci dal gioco|Wyjdź z gry|Вийти з гри|Oyundan çık|退出游戏|ゲーム終了|게임 종료|الخروج من اللعبة|खेल से बाहर|Keluar game|Thoát game|ออกจากเกม|Spel afsluiten|Ukončit hru|Avsluta spelet
Совет героев|War council|Consejo de héroes|Conselho de heróis|Kriegsrat|Conseil de guerre|Consiglio di guerra|Rada wojenna|Рада героїв|Savaş konseyi|英雄议会|作戦会議|전쟁 회의|مجلس الحرب|युद्ध परिषद|Dewan perang|Hội đồng chiến tranh|สภาสงคราม|Oorlogsraad|Válečná rada|Krigsråd
Карта|Map|Mapa|Mapa|Karte|Carte|Mappa|Mapa|Карта|Harita|地图|マップ|지도|الخريطة|मानचित्र|Peta|Bản đồ|แผนที่|Kaart|Mapa|Karta
Сложность|Difficulty|Dificultad|Dificuldade|Schwierigkeit|Difficulté|Difficoltà|Trudność|Складність|Zorluk|难度|難易度|난이도|الصعوبة|कठिनाई|Kesulitan|Độ khó|ความยาก|Moeilijkheid|Obtížnost|Svårighet
Каменный тракт|Stone road|Camino de piedra|Estrada de pedra|Steinweg|Route de pierre|Via di pietra|Kamienny trakt|Кам'яний тракт|Taş yolu|石之路|石の街道|돌길|الطريق الحجري|पत्थर का मार्ग|Jalan batu|Đường đá|ทางหิน|Stenen weg|Kamenná cesta|Stenvägen
Двойная застава|Twin outposts|Puestos gemelos|Postos gêmeos|Zwillingsposten|Postes jumelés|Avamposti gemelli|Bliźniacze strażnice|Подвійні застави|İkiz karakollar|双子哨站|双子の前哨基地|쌍둥이 전초기지|الموقعان التوأمان|जुड़वाँ चौकियाँ|Pos kembar|Tiền đồn đôi|ป้อมคู่|Tweelingposten|Dvojí stráž|Tvillingposterna
Три перевала|Three passes|Tres pasos|Três passagens|Drei Pässe|Trois cols|Tre passi|Trzy przełęcze|Три перевали|Üç geçit|三道关隘|三つの峠|세 고개|ثلاثة ممرات|तीन दर्रे|Tiga celah|Ba đèo|สามช่องเขา|Drie passen|Tři průsmyky|Tre bergspass
Южные врата|Southern gates|Puertas del sur|Portões do sul|Südtore|Portes du sud|Porte del sud|Południowe wrota|Південна брама|Güney kapıları|南方之门|南門|남쪽 관문|البوابات الجنوبية|दक्षिणी द्वार|Gerbang selatan|Cổng phía nam|ประตูใต้|Zuidelijke poorten|Jižní brány|Södra portarna
Сумеречная переправа|Twilight crossing|Cruce del crepúsculo|Travessia do crepúsculo|Dämmerungsübergang|Passage du crépuscule|Passaggio del crepuscolo|Przeprawa zmierzchu|Сутінкова переправа|Alacakaranlık geçidi|暮光渡口|黄昏の渡し場|황혼의 건널목|معبر الشفق|सांध्य पार|Penyeberangan senja|Đường qua hoàng hôn|ทางข้ามยามสนธยา|Schemerovertocht|Soumračný přechod|Skymningsövergången
Аметистовый рубеж|Amethyst frontier|Frontera de amatista|Fronteira de ametista|Amethystgrenze|Frontière d'améthyste|Frontiera di ametista|Ametystowa granica|Аметистовий рубіж|Ametist sınırı|紫晶防线|アメジストの境界|자수정 전선|حدود الجمشت|ऐमेथिस्ट मोर्चा|Perbatasan ametis|Biên giới thạch anh tím|แนวป้องกันอเมทิสต์|Amethistgrens|Ametystová hranice|Ametistgränsen
Лунный водопад|Moonfall|Cascada lunar|Cachoeira lunar|Mondfall|Cascade lunaire|Cascata lunare|Księżycowy wodospad|Місячний водоспад|Ay şelalesi|月瀑|月の滝|달빛 폭포|شلال القمر|चंद्र झरना|Air terjun bulan|Thác trăng|น้ำตกจันทรา|Maanwaterval|Měsíční vodopád|Månvattenfallet
1 игрок|1 player|1 jugador|1 jogador|1 Spieler|1 joueur|1 giocatore|1 gracz|1 гравець|1 oyuncu|1 人|1 人|1명|لاعب واحد|1 खिलाड़ी|1 pemain|1 người|1 คน|1 speler|1 hráč|1 spelare
1–{n} игрока|1–{n} players|1–{n} jugadores|1–{n} jogadores|1–{n} Spieler|1–{n} joueurs|1–{n} giocatori|1–{n} graczy|1–{n} гравці|1–{n} oyuncu|1–{n} 人|1–{n} 人|1–{n}명|1–{n} لاعبين|1–{n} खिलाड़ी|1–{n} pemain|1–{n} người|1–{n} คน|1–{n} spelers|1–{n} hráči|1–{n} spelare
Классический|Classic|Clásico|Clássico|Klassisch|Classique|Classico|Klasyczny|Класичний|Klasik|经典|クラシック|클래식|كلاسيكي|क्लासिक|Klasik|Cổ điển|คลาสสิก|Klassiek|Klasický|Klassisk
Проклятие Бездны|Curse of the Abyss|Maldición del Abismo|Maldição do Abismo|Fluch des Abgrunds|Malédiction des Abysses|Maledizione dell'Abisso|Klątwa Otchłani|Прокляття Безодні|Uçurumun laneti|深渊诅咒|深淵の呪い|심연의 저주|لعنة الهاوية|रसातल का श्राप|Kutukan jurang|Lời nguyền vực thẳm|คำสาปห้วงเหว|Vloek van de afgrond|Kletba Propasti|Avgrundens förbannelse
Режим игры|Game mode|Modo de juego|Modo de jogo|Spielmodus|Mode de jeu|Modalità di gioco|Tryb gry|Режим гри|Oyun modu|游戏模式|ゲームモード|게임 모드|نمط اللعبة|खेल मोड|Mode permainan|Chế độ chơi|โหมดเกม|Spelmodus|Herní režim|Spelläge
Код комнаты|Room code|Código de sala|Código da sala|Raumcode|Code de salle|Codice stanza|Kod pokoju|Код кімнати|Oda kodu|房间代码|ルームコード|방 코드|رمز الغرفة|कमरा कोड|Kode ruang|Mã phòng|รหัสห้อง|Kamercode|Kód místnosti|Rumskod
Свободно|Free|Libre|Livre|Frei|Libre|Libero|Wolne|Вільно|Boş|空闲|空き|빈 자리|متاح|खाली|Kosong|Trống|ว่าง|Vrij|Volné|Ledig
(вы)|(you)|(tú)|(você)|(du)|(vous)|(tu)|(ty)|(ви)|(sen)|(你)|(あなた)|(나)|(أنت)|(आप)|(Anda)|(bạn)|(คุณ)|(jij)|(vy)|(du)
Ожидание|Waiting|Esperando|Aguardando|Warten|En attente|In attesa|Oczekiwanie|Очікування|Bekleniyor|等待中|待機中|대기 중|انتظار|प्रतीक्षा|Menunggu|Đang chờ|กำลังรอ|Wachten|Čekání|Väntar
✓ Готов|✓ Ready|✓ Listo|✓ Pronto|✓ Bereit|✓ Prêt|✓ Pronto|✓ Gotowy|✓ Готовий|✓ Hazır|✓ 就绪|✓ 準備完了|✓ 준비|✓ جاهز|✓ तैयार|✓ Siap|✓ Sẵn sàng|✓ พร้อม|✓ Gereed|✓ Připraven|✓ Redo
В лобби|In lobby|En la sala|Na sala|In Lobby|Dans le salon|Nella lobby|W lobby|У лобі|Lobide|在大厅|ロビー内|대기실|في الردهة|लॉबी में|Di lobi|Trong sảnh|ในล็อบบี้|In lobby|V hale|I lobbyn
Готов к бою|Ready for battle|Listo para luchar|Pronto para lutar|Kampfbereit|Prêt au combat|Pronto alla battaglia|Gotowy do walki|Готовий до бою|Savaşa hazır|准备战斗|戦闘準備完了|전투 준비|جاهز للقتال|युद्ध के लिए तैयार|Siap bertempur|Sẵn sàng chiến đấu|พร้อมรบ|Klaar voor strijd|Připraven k boji|Redo för strid
Начать матч|Start match|Iniciar partida|Iniciar partida|Partie starten|Lancer la partie|Avvia partita|Rozpocznij mecz|Почати матч|Maçı başlat|开始对局|試合開始|매치 시작|بدء المباراة|मैच शुरू करें|Mulai pertandingan|Bắt đầu trận|เริ่มเกม|Wedstrijd starten|Zahájit zápas|Starta match
В главное меню|Main menu|Menú principal|Menu principal|Hauptmenü|Menu principal|Menu principale|Menu główne|До головного меню|Ana menü|主菜单|メインメニュー|메인 메뉴|القائمة الرئيسية|मुख्य मेनू|Menu utama|Menu chính|เมนูหลัก|Hoofdmenu|Hlavní nabídka|Huvudmeny
Ваша позиция|Your position|Tu posición|Sua posição|Deine Position|Votre position|La tua posizione|Twoja pozycja|Ваша позиція|Konumun|你的位置|あなたの位置|내 위치|موقعك|आपकी स्थिति|Posisi Anda|Vị trí của bạn|ตำแหน่งของคุณ|Jouw positie|Vaše pozice|Din position
Выберите ворота|Choose a gate|Elige una puerta|Escolha um portão|Tor wählen|Choisir une porte|Scegli una porta|Wybierz wrota|Виберіть браму|Bir kapı seç|选择门户|門を選択|관문 선택|اختر بوابة|द्वार चुनें|Pilih gerbang|Chọn cổng|เลือกประตู|Kies een poort|Vyberte bránu|Välj en port
Схема|Overlay|Esquema|Esquema|Übersicht|Schéma|Schema|Schemat|Схема|Şema|路线图|ルート表示|경로 표시|المخطط|आरेख|Skema|Sơ đồ|ผังเส้นทาง|Schema|Schéma|Schema
Выбрать|Select|Elegir|Selecionar|Auswählen|Choisir|Seleziona|Wybierz|Вибрати|Seç|选择|選択|선택|اختيار|चुनें|Pilih|Chọn|เลือก|Kiezen|Vybrat|Välj
Профиль|Profile|Perfil|Perfil|Profil|Profil|Profilo|Profil|Профіль|Profil|档案|プロフィール|프로필|الملف|प्रोफ़ाइल|Profil|Hồ sơ|โปรไฟล์|Profiel|Profil|Profil
Таланты|Talents|Talentos|Talentos|Talente|Talents|Talenti|Talenty|Таланти|Yetenekler|天赋|才能|특성|المواهب|प्रतिभाएँ|Bakat|Tài năng|พรสวรรค์|Talenten|Talenty|Talanger
Достижения|Achievements|Logros|Conquistas|Erfolge|Succès|Obiettivi|Osiągnięcia|Досягнення|Başarılar|成就|実績|업적|الإنجازات|उपलब्धियाँ|Pencapaian|Thành tựu|ความสำเร็จ|Prestaties|Úspěchy|Prestationer
Таланты и достижения|Talents & achievements|Talentos y logros|Talentos e conquistas|Talente & Erfolge|Talents et succès|Talenti e obiettivi|Talenty i osiągnięcia|Таланти й досягнення|Yetenekler ve başarılar|天赋与成就|才能と実績|특성 및 업적|المواهب والإنجازات|प्रतिभाएँ और उपलब्धियाँ|Bakat & pencapaian|Tài năng và thành tựu|พรสวรรค์และความสำเร็จ|Talenten en prestaties|Talenty a úspěchy|Talanger och prestationer
Сумка|Bag|Bolsa|Bolsa|Tasche|Sac|Borsa|Torba|Сумка|Çanta|背包|バッグ|가방|الحقيبة|बैग|Tas|Túi|กระเป๋า|Tas|Brašna|Väska
Строительство|Build|Construir|Construir|Bauen|Construire|Costruisci|Budowa|Будівництво|İnşa et|建造|建設|건설|البناء|निर्माण|Bangun|Xây dựng|ก่อสร้าง|Bouwen|Stavba|Bygg
Волна|Wave|Oleada|Onda|Welle|Vague|Ondata|Fala|Хвиля|Dalga|波次|ウェーブ|웨이브|الموجة|लहर|Gelombang|Đợt|ระลอก|Golf|Vlna|Våg
Врата бездны|Abyss gates|Puertas del Abismo|Portões do Abismo|Abgrundtore|Portes des Abysses|Porte dell'Abisso|Wrota Otchłani|Врата Безодні|Uçurum kapıları|深渊之门|深淵の門|심연의 관문|بوابات الهاوية|रसातल द्वार|Gerbang jurang|Cổng vực thẳm|ประตูห้วงเหว|Afgrondpoorten|Brány Propasti|Avgrundsportar
Настройки матча|Match settings|Ajustes de partida|Configurações da partida|Partie-Einstellungen|Paramètres de partie|Impostazioni partita|Ustawienia meczu|Налаштування матчу|Maç ayarları|对局设置|試合設定|매치 설정|إعدادات المباراة|मैच सेटिंग्स|Pengaturan pertandingan|Cài đặt trận|ตั้งค่าการแข่งขัน|Wedstrijdinstellingen|Nastavení zápasu|Matchinställningar
Пауза|Pause|Pausa|Pausa|Pause|Pause|Pausa|Pauza|Пауза|Duraklat|暂停|一時停止|일시 정지|إيقاف مؤقت|रोकें|Jeda|Tạm dừng|หยุดชั่วคราว|Pauze|Pozastavit|Paus
Продолжить|Resume|Continuar|Continuar|Fortsetzen|Reprendre|Riprendi|Wznów|Продовжити|Devam et|继续|再開|계속|استئناف|जारी रखें|Lanjutkan|Tiếp tục|ดำเนินต่อ|Hervatten|Pokračovat|Fortsätt
Выйти|Leave|Salir|Sair|Verlassen|Quitter|Esci|Opuść|Вийти|Çık|离开|退出|나가기|مغادرة|छोड़ें|Keluar|Rời|ออก|Verlaten|Odejít|Lämna
Закрыть|Close|Cerrar|Fechar|Schließen|Fermer|Chiudi|Zamknij|Закрити|Kapat|关闭|閉じる|닫기|إغلاق|बंद करें|Tutup|Đóng|ปิด|Sluiten|Zavřít|Stäng
Золото|Gold|Oro|Ouro|Gold|Or|Oro|Złoto|Золото|Altın|金币|ゴールド|골드|الذهب|सोना|Emas|Vàng|ทอง|Goud|Zlato|Guld
Опыт|Experience|Experiencia|Experiência|Erfahrung|Expérience|Esperienza|Doświadczenie|Досвід|Deneyim|经验|経験値|경험치|الخبرة|अनुभव|Pengalaman|Kinh nghiệm|ประสบการณ์|Ervaring|Zkušenosti|Erfarenhet
Трон|Throne|Trono|Trono|Thron|Trône|Trono|Tron|Трон|Taht|王座|玉座|왕좌|العرش|सिंहासन|Takhta|Ngai vàng|บัลลังก์|Troon|Trůn|Tron
Здоровье|Health|Salud|Vida|Gesundheit|Santé|Salute|Zdrowie|Здоров'я|Can|生命值|体力|체력|الصحة|स्वास्थ्य|Kesehatan|Máu|พลังชีวิต|Gezondheid|Zdraví|Hälsa
Скорость|Speed|Velocidad|Velocidade|Geschwindigkeit|Vitesse|Velocità|Prędkość|Швидкість|Hız|速度|速度|속도|السرعة|गति|Kecepatan|Tốc độ|ความเร็ว|Snelheid|Rychlost|Hastighet
День|Day|Día|Dia|Tag|Jour|Giorno|Dzień|День|Gündüz|白天|昼|낮|النهار|दिन|Siang|Ngày|กลางวัน|Dag|Den|Dag
Ночь|Night|Noche|Noite|Nacht|Nuit|Notte|Noc|Ніч|Gece|夜晚|夜|밤|الليل|रात|Malam|Đêm|กลางคืน|Nacht|Noc|Natt
Багровая ночь|Crimson night|Noche carmesí|Noite rubra|Purpurnacht|Nuit écarlate|Notte cremisi|Karmazynowa noc|Багряна ніч|Kızıl gece|绯红之夜|紅の夜|핏빛 밤|الليلة القرمزية|लाल रात|Malam merah|Đêm đỏ thẫm|ราตรีสีเลือด|Karmozijnnacht|Karmínová noc|Karmosinnatt
Начать сейчас|Start now|Iniciar ahora|Iniciar agora|Jetzt starten|Commencer maintenant|Inizia ora|Zacznij teraz|Почати зараз|Şimdi başlat|立即开始|今すぐ開始|지금 시작|ابدأ الآن|अभी शुरू करें|Mulai sekarang|Bắt đầu ngay|เริ่มทันที|Start nu|Začít nyní|Starta nu
Идёт бой|Battle in progress|Batalla en curso|Batalha em andamento|Kampf läuft|Combat en cours|Battaglia in corso|Trwa walka|Триває бій|Savaş sürüyor|战斗中|戦闘中|전투 중|المعركة جارية|युद्ध जारी|Pertempuran berlangsung|Đang chiến đấu|กำลังต่อสู้|Strijd bezig|Probíhá boj|Strid pågår
Обзор|Overview|Vista general|Visão geral|Übersicht|Vue d'ensemble|Panoramica|Przegląd|Огляд|Genel bakış|总览|概要|전체 보기|نظرة عامة|अवलोकन|Ikhtisar|Tổng quan|ภาพรวม|Overzicht|Přehled|Översikt
Мой сектор|My sector|Mi sector|Meu setor|Mein Sektor|Mon secteur|Il mio settore|Mój sektor|Мій сектор|Bölgem|我的区域|自分の区域|내 구역|قطاعي|मेरा क्षेत्र|Sektor saya|Khu vực của tôi|เขตของฉัน|Mijn sector|Můj sektor|Min sektor
Чат|Chat|Chat|Chat|Chat|Chat|Chat|Czat|Чат|Sohbet|聊天|チャット|채팅|دردشة|चैट|Obrolan|Trò chuyện|แชท|Chat|Chat|Chatt
Имя игрока|Player name|Nombre del jugador|Nome do jogador|Spielername|Nom du joueur|Nome giocatore|Nazwa gracza|Ім'я гравця|Oyuncu adı|玩家名称|プレイヤー名|플레이어 이름|اسم اللاعب|खिलाड़ी का नाम|Nama pemain|Tên người chơi|ชื่อผู้เล่น|Spelersnaam|Jméno hráče|Spelarnamn
Сохранить имя|Save name|Guardar nombre|Salvar nome|Namen speichern|Enregistrer le nom|Salva nome|Zapisz nazwę|Зберегти ім'я|Adı kaydet|保存名称|名前を保存|이름 저장|حفظ الاسم|नाम सहेजें|Simpan nama|Lưu tên|บันทึกชื่อ|Naam opslaan|Uložit jméno|Spara namn
Атлас|Atlas|Atlas|Atlas|Atlas|Atlas|Atlante|Atlas|Атлас|Atlas|图鉴|図鑑|도감|الأطلس|एटलस|Atlas|Atlas|สารานุกรม|Atlas|Atlas|Atlas
В матч|To match|A la partida|Para partida|Zur Partie|Vers la partie|Alla partita|Do meczu|У матч|Maça dön|返回对局|試合へ|매치로|إلى المباراة|मैच में|Ke pertandingan|Vào trận|เข้าสู่เกม|Naar wedstrijd|Do zápasu|Till matchen
Копировать|Copy|Copiar|Copiar|Kopieren|Copier|Copia|Kopiuj|Копіювати|Kopyala|复制|コピー|복사|نسخ|कॉपी|Salin|Sao chép|คัดลอก|Kopiëren|Kopírovat|Kopiera
Подключиться|Connect|Conectar|Conectar|Verbinden|Connecter|Connetti|Połącz|Підключитися|Bağlan|连接|接続|연결|اتصال|कनेक्ट करें|Sambungkan|Kết nối|เชื่อมต่อ|Verbinden|Připojit|Anslut
Остаться|Stay|Quedarse|Ficar|Bleiben|Rester|Rimani|Zostań|Залишитися|Kal|留下|残る|남기|البقاء|रुकें|Tetap|Ở lại|อยู่ต่อ|Blijven|Zůstat|Stanna
В меню|To menu|Al menú|Ao menu|Zum Menü|Au menu|Al menu|Do menu|До меню|Menüye dön|返回菜单|メニューへ|메뉴로|إلى القائمة|मेनू पर|Ke menu|Về menu|กลับเมนู|Naar menu|Do nabídky|Till menyn
Общий поиск|Search all|Buscar todo|Buscar tudo|Gesamtsuche|Recherche globale|Cerca tutto|Szukaj wszędzie|Загальний пошук|Genel arama|全局搜索|全体検索|전체 검색|بحث عام|सभी खोजें|Cari semua|Tìm kiếm toàn bộ|ค้นหาทั้งหมด|Alles zoeken|Hledat vše|Sök överallt
Фильтр|Filter|Filtro|Filtro|Filter|Filtre|Filtro|Filtr|Фільтр|Filtre|筛选|フィルター|필터|تصفية|फ़िल्टर|Filter|Bộ lọc|ตัวกรอง|Filter|Filtr|Filter
Сортировка|Sort|Ordenar|Ordenar|Sortieren|Tri|Ordina|Sortowanie|Сортування|Sırala|排序|並べ替え|정렬|ترتيب|क्रमबद्ध करें|Urutkan|Sắp xếp|จัดเรียง|Sorteren|Řazení|Sortera
Подробности|Details|Detalles|Detalhes|Details|Détails|Dettagli|Szczegóły|Подробиці|Ayrıntılar|详情|詳細|세부 정보|التفاصيل|विवरण|Detail|Chi tiết|รายละเอียด|Details|Podrobnosti|Detaljer
Башни|Towers|Torres|Torres|Türme|Tours|Torri|Wieże|Башти|Kuleler|防御塔|タワー|타워|الأبراج|टावर|Menara|Tháp|หอคอย|Torens|Věže|Torn
Враги|Enemies|Enemigos|Inimigos|Feinde|Ennemis|Nemici|Wrogowie|Вороги|Düşmanlar|敌人|敵|적|الأعداء|शत्रु|Musuh|Kẻ địch|ศัตรู|Vijanden|Nepřátelé|Fiender
Боссы|Bosses|Jefes|Chefes|Bosse|Boss|Boss|Bossowie|Боси|Patronlar|首领|ボス|보스|الزعماء|बॉस|Bos|Trùm|บอส|Bazen|Bossové|Bossar
Карты|Maps|Mapas|Mapas|Karten|Cartes|Mappe|Mapy|Карти|Haritalar|地图|マップ|지도|الخرائط|मानचित्र|Peta|Bản đồ|แผนที่|Kaarten|Mapy|Kartor
Волны|Waves|Oleadas|Ondas|Wellen|Vagues|Ondate|Fale|Хвилі|Dalgalar|波次|ウェーブ|웨이브|الموجات|लहरें|Gelombang|Các đợt|ระลอก|Golven|Vlny|Vågor
Предметы|Items|Objetos|Itens|Gegenstände|Objets|Oggetti|Przedmioty|Предмети|Eşyalar|物品|アイテム|아이템|الأغراض|वस्तुएँ|Barang|Vật phẩm|ไอเทม|Voorwerpen|Předměty|Föremål
Выбор языка|Select language|Elegir idioma|Escolher idioma|Sprache auswählen|Choisir la langue|Scegli lingua|Wybierz język|Вибір мови|Dil seç|选择语言|言語選択|언어 선택|اختيار اللغة|भाषा चुनें|Pilih bahasa|Chọn ngôn ngữ|เลือกภาษา|Kies taal|Vybrat jazyk|Välj språk
Часть описаний ещё не переведена.|Some descriptions are not translated yet.|Algunas descripciones aún no están traducidas.|Algumas descrições ainda não foram traduzidas.|Einige Beschreibungen sind noch nicht übersetzt.|Certaines descriptions ne sont pas encore traduites.|Alcune descrizioni non sono ancora tradotte.|Niektóre opisy nie są jeszcze przetłumaczone.|Деякі описи ще не перекладено.|Bazı açıklamalar henüz çevrilmedi.|部分说明尚未翻译。|一部の説明は未翻訳です。|일부 설명은 아직 번역되지 않았습니다.|بعض الأوصاف لم تُترجم بعد.|कुछ विवरण अभी अनूदित नहीं हैं।|Beberapa deskripsi belum diterjemahkan.|Một số mô tả chưa được dịch.|คำอธิบายบางส่วนยังไม่ได้แปล|Sommige beschrijvingen zijn nog niet vertaald.|Některé popisy ještě nejsou přeloženy.|Vissa beskrivningar är inte översatta än.
`;
for(const row of rows.trim().split("\n")){
 const [key,...values]=row.split("|");
 if(values.length!==codes.length)throw new Error("Invalid locale row: "+key+" "+values.length);
 values.forEach((value,i)=>dictionaries[codes[i]].set(key,value));
}
const moreRows=String.raw`Графика|Graphics|Gráficos|Gráficos|Grafik|Graphismes|Grafica|Grafika|Графіка|Grafikler|画质|グラフィック|그래픽|الرسومات|ग्राफ़िक्स|Grafis|Đồ họa|กราฟิก|Grafische instellingen|Grafika|Grafik
Низкое|Low|Bajo|Baixo|Niedrig|Faible|Basso|Niskie|Низька|Düşük|低|低|낮음|منخفض|कम|Rendah|Thấp|ต่ำ|Laag|Nízká|Låg
Среднее|Medium|Medio|Médio|Mittel|Moyen|Medio|Średnie|Середня|Orta|中|中|중간|متوسط|मध्यम|Sedang|Trung bình|ปานกลาง|Gemiddeld|Střední|Medel
Высокое|High|Alto|Alto|Hoch|Élevé|Alto|Wysokie|Висока|Yüksek|高|高|높음|مرتفع|उच्च|Tinggi|Cao|สูง|Hoog|Vysoká|Hög
Ультра|Ultra|Ultra|Ultra|Ultra|Ultra|Ultra|Ultra|Ультра|Ultra|极高|最高|울트라|فائق|अल्ट्रा|Ultra|Cực cao|สูงสุด|Ultra|Ultra|Ultra
Общая громкость|Master volume|Volumen general|Volume geral|Gesamtlautstärke|Volume principal|Volume generale|Głośność główna|Загальна гучність|Ana ses|总音量|マスター音量|전체 볼륨|مستوى الصوت العام|मुख्य वॉल्यूम|Volume utama|Âm lượng tổng|ระดับเสียงหลัก|Hoofdvolume|Hlavní hlasitost|Huvudvolym
Музыка|Music|Música|Música|Musik|Musique|Musica|Muzyka|Музика|Müzik|音乐|音楽|음악|الموسيقى|संगीत|Musik|Âm nhạc|เพลง|Muziek|Hudba|Musik
Боевые эффекты|Combat effects|Efectos de combate|Efeitos de combate|Kampfeffekte|Effets de combat|Effetti di combattimento|Efekty walki|Бойові ефекти|Savaş efektleri|战斗特效|戦闘効果|전투 효과|تأثيرات القتال|युद्ध प्रभाव|Efek pertempuran|Hiệu ứng chiến đấu|เอฟเฟกต์การต่อสู้|Gevechtseffecten|Bojové efekty|Stridseffekter
Окружение|Ambience|Ambiente|Ambiente|Umgebung|Ambiance|Ambiente|Otoczenie|Оточення|Ortam|环境音|環境音|환경음|المحيط|परिवेश|Suara sekitar|Âm thanh môi trường|เสียงแวดล้อม|Omgeving|Prostředí|Omgivning
Интерфейс|Interface|Interfaz|Interface|Benutzeroberfläche|Interface|Interfaccia|Interfejs|Інтерфейс|Arayüz|界面|インターフェース|인터페이스|الواجهة|इंटरफ़ेस|Antarmuka|Giao diện|อินเทอร์เฟซ|Interface|Rozhraní|Gränssnitt
Игровые оповещения|Game notifications|Avisos del juego|Notificações do jogo|Spielhinweise|Notifications du jeu|Notifiche di gioco|Powiadomienia gry|Ігрові сповіщення|Oyun bildirimleri|游戏通知|ゲーム通知|게임 알림|إشعارات اللعبة|खेल सूचनाएँ|Notifikasi game|Thông báo game|การแจ้งเตือนเกม|Spelmeldingen|Herní oznámení|Spelnotiser
Лёгкая|Easy|Fácil|Fácil|Leicht|Facile|Facile|Łatwa|Легка|Kolay|简单|簡単|쉬움|سهلة|आसान|Mudah|Dễ|ง่าย|Makkelijk|Lehká|Lätt
Сложная|Hard|Difícil|Difícil|Schwer|Difficile|Difficile|Trudna|Складна|Zor|困难|難しい|어려움|صعبة|कठिन|Sulit|Khó|ยาก|Moeilijk|Těžká|Svår
Осада|Siege|Asedio|Cerco|Belagerung|Siège|Assedio|Oblężenie|Облога|Kuşatma|围城|包囲戦|공성전|حصار|घेराबंदी|Pengepungan|Vây hãm|ปิดล้อม|Belegering|Obléhání|Belägring
Одиночная игра · без сети|Solo · offline|Solo · sin conexión|Solo · offline|Solo · offline|Solo · hors ligne|Solo · offline|Solo · offline|Одиночна · без мережі|Tek · çevrimdışı|单人 · 离线|ソロ · オフライン|싱글 · 오프라인|فردي · دون اتصال|एकल · ऑफ़लाइन|Solo · luring|Chơi đơn · ngoại tuyến|เดี่ยว · ออฟไลน์|Solo · offline|Solo · offline|Enspelare · offline
Выберите карту и сложность.|Choose a map and difficulty.|Elige mapa y dificultad.|Escolha mapa e dificuldade.|Wähle Karte und Schwierigkeit.|Choisissez une carte et une difficulté.|Scegli mappa e difficoltà.|Wybierz mapę i trudność.|Виберіть карту й складність.|Harita ve zorluk seç.|选择地图与难度。|マップと難易度を選択。|지도와 난이도를 선택하세요.|اختر خريطة وصعوبة.|मानचित्र और कठिनाई चुनें।|Pilih peta dan kesulitan.|Chọn bản đồ và độ khó.|เลือกแผนที่และความยาก|Kies kaart en moeilijkheid.|Vyberte mapu a obtížnost.|Välj karta och svårighet.
Режим обороны|Defense mode|Modo de defensa|Modo de defesa|Verteidigungsmodus|Mode de défense|Modalità difesa|Tryb obrony|Режим оборони|Savunma modu|防御模式|防衛モード|방어 모드|نمط الدفاع|रक्षा मोड|Mode pertahanan|Chế độ phòng thủ|โหมดป้องกัน|Verdedigingsmodus|Režim obrany|Försvarsläge
Выбирает ведущий|Host chooses|Elige el anfitrión|O anfitrião escolhe|Host entscheidet|L'hôte choisit|Sceglie l'host|Decyduje gospodarz|Вибирає ведучий|Sunucu seçer|房主选择|ホストが選択|호스트 선택|المضيف يختار|होस्ट चुनता है|Host memilih|Chủ phòng chọn|โฮสต์เป็นผู้เลือก|Host kiest|Vybírá hostitel|Värden väljer
40 волн · обычные правила|40 waves · standard rules|40 oleadas · reglas normales|40 ondas · regras padrão|40 Wellen · Standardregeln|40 vagues · règles standard|40 ondate · regole standard|40 fal · standardowe zasady|40 хвиль · звичайні правила|40 dalga · standart kurallar|40 波 · 标准规则|40ウェーブ · 標準ルール|40웨이브 · 표준 규칙|40 موجة · قواعد عادية|40 लहरें · सामान्य नियम|40 gelombang · aturan standar|40 đợt · luật chuẩn|40 ระลอก · กฎมาตรฐาน|40 golven · standaardregels|40 vln · běžná pravidla|40 vågor · standardregler
Хардкор · заклинания · ×2 XP|Hardcore · spells · ×2 XP|Difícil · hechizos · ×2 XP|Hardcore · feitiços · ×2 XP|Hardcore · Zauber · ×2 EP|Hardcore · sorts · ×2 XP|Hardcore · incantesimi · ×2 XP|Hardcore · zaklęcia · ×2 PD|Хардкор · закляття · ×2 XP|Zorlu · büyüler · ×2 XP|硬核 · 法术 · 双倍经验|ハードコア · 魔法 · ×2 XP|하드코어 · 주문 · ×2 XP|صعب · تعاويذ · ×2 XP|हार्डकोर · मंत्र · ×2 XP|Hardcore · mantra · ×2 XP|Hardcore · phép · ×2 XP|ฮาร์ดคอร์ · เวทมนตร์ · ×2 XP|Hardcore · spreuken · ×2 XP|Hardcore · kouzla · ×2 XP|Hardcore · besvärjelser · ×2 XP
Кристаллы фарта|Luck crystals|Cristales de suerte|Cristais da sorte|Glückskristalle|Cristaux de chance|Cristalli della fortuna|Kryształy szczęścia|Кристали удачі|Şans kristalleri|幸运水晶|幸運のクリスタル|행운 수정|بلورات الحظ|भाग्य क्रिस्टल|Kristal keberuntungan|Pha lê may mắn|คริสตัลโชค|Gelukskristallen|Krystaly štěstí|Turkristaller
Участки|Plots|Parcelas|Terrenos|Bauplätze|Emplacements|Piazzole|Pola|Ділянки|Alanlar|地块|建設区画|건설 구역|قطع البناء|भूखंड|Petak|Ô đất|ช่องก่อสร้าง|Percelen|Staveniště|Byggplatser
Токены|Tokens|Fichas|Fichas|Marken|Jetons|Gettoni|Żetony|Токени|Jetonlar|代币|トークン|토큰|الرموز|टोकन|Token|Token|โทเคน|Tokens|Žetony|Polletter
Сила|Power|Poder|Poder|Kraft|Puissance|Potenza|Siła|Сила|Güç|力量|力|힘|القوة|शक्ति|Kekuatan|Sức mạnh|พลัง|Kracht|Síla|Kraft
Контроль|Control|Control|Controle|Kontrolle|Contrôle|Controllo|Kontrola|Контроль|Kontrol|控制|制御|제어|التحكم|नियंत्रण|Kontrol|Kiểm soát|ควบคุม|Controle|Kontrola|Kontroll
Устойчивость|Resilience|Resistencia|Resiliência|Widerstandskraft|Résilience|Resilienza|Odporność|Стійкість|Direnç|韧性|耐久|회복력|المرونة|सहनशीलता|Ketahanan|Bền bỉ|ความทนทาน|Veerkracht|Odolnost|Motståndskraft
Сбросить|Reset|Restablecer|Redefinir|Zurücksetzen|Réinitialiser|Ripristina|Resetuj|Скинути|Sıfırla|重置|リセット|초기화|إعادة تعيين|रीसेट|Atur ulang|Đặt lại|รีเซ็ต|Resetten|Obnovit|Återställ
Пресеты|Presets|Preajustes|Predefinições|Vorlagen|Préréglages|Preset|Zestawy|Пресети|Hazır ayarlar|预设|プリセット|프리셋|إعدادات مسبقة|प्रीसेट|Prasetel|Thiết lập sẵn|ค่าที่ตั้งไว้|Voorinstellingen|Předvolby|Förinställningar
Бонусы|Bonuses|Bonificaciones|Bônus|Boni|Bonus|Bonus|Bonusy|Бонуси|Bonuslar|加成|ボーナス|보너스|مكافآت|बोनस|Bonus|Thưởng|โบนัส|Bonussen|Bonusy|Bonusar
Награда|Reward|Recompensa|Recompensa|Belohnung|Récompense|Ricompensa|Nagroda|Нагорода|Ödül|奖励|報酬|보상|مكافأة|इनाम|Hadiah|Phần thưởng|รางวัล|Beloning|Odměna|Belöning
Карта и позиция|Map & position|Mapa y posición|Mapa e posição|Karte & Position|Carte et position|Mappa e posizione|Mapa i pozycja|Карта й позиція|Harita ve konum|地图与位置|マップと位置|지도 및 위치|الخريطة والموقع|मानचित्र और स्थिति|Peta & posisi|Bản đồ và vị trí|แผนที่และตำแหน่ง|Kaart en positie|Mapa a pozice|Karta och position
`;
for(const row of moreRows.trim().split("\n")){
 const [key,...values]=row.split("|");
 if(values.length!==codes.length)throw new Error("Invalid locale row: "+key+" "+values.length);
 values.forEach((value,i)=>dictionaries[codes[i]].set(key,value));
}
const controlRows=String.raw`Стрелки|Arrow keys|Flechas|Setas|Pfeiltasten|Flèches|Frecce|Strzałki|Стрілки|Ok tuşları|方向键|矢印キー|화살표 키|مفاتيح الأسهم|तीर कुंजियाँ|Tombol panah|Phím mũi tên|ปุ่มลูกศร|Pijltjestoetsen|Šipky|Piltangenter
Колесо|Scroll wheel|Rueda|Roda|Mausrad|Molette|Rotellina|Kółko|Коліщатко|Tekerlek|滚轮|ホイール|휠|عجلة الفأرة|स्क्रॉल व्हील|Roda gulir|Con lăn|ล้อเมาส์|Muiswiel|Kolečko|Mushjul
ПКМ|Right mouse|Clic derecho|Botão direito|Rechte Maustaste|Clic droit|Tasto destro|Prawy przycisk|ПКМ|Sağ fare|鼠标右键|右クリック|마우스 오른쪽|زر الفأرة الأيمن|दायाँ माउस|Klik kanan|Chuột phải|เมาส์ขวา|Rechtermuisknop|Pravé tlačítko|Höger musknapp
Пробел|Space|Espacio|Espaço|Leertaste|Espace|Spazio|Spacja|Пробіл|Boşluk|空格|スペース|스페이스|المسافة|स्पेस|Spasi|Phím cách|ปุ่มเว้นวรรค|Spatie|Mezerník|Mellanslag
Камера|Camera|Cámara|Câmera|Kamera|Caméra|Telecamera|Kamera|Камера|Kamera|镜头|カメラ|카메라|الكاميرا|कैमरा|Kamera|Camera|กล้อง|Camera|Kamera|Kamera
Масштаб|Zoom|Zoom|Zoom|Zoom|Zoom|Zoom|Powiększenie|Масштаб|Yakınlaştırma|缩放|ズーム|확대|تكبير|ज़ूम|Zoom|Thu phóng|ซูม|Zoomen|Přiblížení|Zoom
Наклон|Tilt|Inclinación|Inclinação|Neigung|Inclinaison|Inclinazione|Nachylenie|Нахил|Eğim|俯仰|傾き|기울기|إمالة|झुकाव|Kemiringan|Nghiêng|เอียง|Kantelen|Náklon|Lutning
К своим воротам|Own gate|Tu puerta|Seu portão|Eigenes Tor|Votre porte|La tua porta|Własne wrota|До своєї брами|Kendi kapın|自己的门|自分の門|내 관문|بوابتك|अपना द्वार|Gerbang sendiri|Cổng của mình|ประตูของคุณ|Eigen poort|Vlastní brána|Egen port
Шахта|Mine|Mina|Mina|Mine|Mine|Miniera|Kopalnia|Шахта|Maden|矿井|鉱山|광산|المنجم|खदान|Tambang|Mỏ|เหมือง|Mijn|Důl|Gruva
Казино|Casino|Casino|Cassino|Kasino|Casino|Casinò|Kasyno|Казино|Kumarhane|赌场|カジノ|카지노|الكازينو|कैसीनो|Kasino|Sòng bạc|คาสิโน|Casino|Kasino|Kasino
Разведка|Scout|Exploración|Reconhecimento|Aufklärung|Reconnaissance|Ricognizione|Zwiad|Розвідка|Keşif|侦察|偵察|정찰|استطلاع|टोही|Pengintaian|Trinh sát|สอดแนม|Verkenning|Průzkum|Spaning
Войти в отряд|Join party|Unirse al grupo|Entrar no grupo|Gruppe beitreten|Rejoindre le groupe|Unisciti al gruppo|Dołącz do drużyny|Приєднатися до загону|Takıma katıl|加入队伍|パーティー参加|파티 참가|الانضمام للفريق|दल में शामिल हों|Gabung tim|Vào đội|เข้าร่วมทีม|Deelnemen aan groep|Připojit ke skupině|Gå med i grupp
Покинуть отряд?|Leave the party?|¿Abandonar el grupo?|Sair do grupo?|Gruppe verlassen?|Quitter le groupe ?|Lasciare il gruppo?|Opuścić drużynę?|Залишити загін?|Takımdan ayrılsın mı?|离开队伍？|パーティーを離れますか？|파티를 떠나시겠습니까?|مغادرة الفريق؟|दल छोड़ें?|Keluar dari tim?|Rời đội?|ออกจากทีมไหม|Groep verlaten?|Opustit skupinu?|Lämna gruppen?
Приглашение или IP с портом|Invitation or IP and port|Invitación o IP y puerto|Convite ou IP e porta|Einladung oder IP und Port|Invitation ou IP et port|Invito o IP e porta|Zaproszenie lub IP i port|Запрошення або IP і порт|Davet veya IP ve port|邀请码或 IP 及端口|招待またはIPとポート|초대 또는 IP와 포트|دعوة أو IP ومنفذ|आमंत्रण या IP और पोर्ट|Undangan atau IP dan port|Lời mời hoặc IP và cổng|คำเชิญหรือ IP และพอร์ต|Uitnodiging of IP en poort|Pozvánka nebo IP a port|Inbjudan eller IP och port
Пинг|Ping|Ping|Ping|Ping|Ping|Ping|Ping|Пінг|Ping|延迟|Ping|핑|زمن الاستجابة|पिंग|Ping|Ping|ปิง|Ping|Ping|Ping
Нет связи|Offline|Sin conexión|Sem conexão|Offline|Hors ligne|Offline|Brak połączenia|Немає зв'язку|Çevrimdışı|未连接|オフライン|오프라인|غير متصل|ऑफ़लाइन|Luring|Ngoại tuyến|ออฟไลน์|Offline|Offline|Offline
Скопировано|Copied|Copiado|Copiado|Kopiert|Copié|Copiato|Skopiowano|Скопійовано|Kopyalandı|已复制|コピー済み|복사됨|تم النسخ|कॉपी हुआ|Disalin|Đã sao chép|คัดลอกแล้ว|Gekopieerd|Zkopírováno|Kopierat
Переподключиться|Reconnect|Reconectar|Reconectar|Neu verbinden|Reconnecter|Riconnetti|Połącz ponownie|Перепідключитися|Yeniden bağlan|重新连接|再接続|다시 연결|إعادة الاتصال|फिर जुड़ें|Sambungkan ulang|Kết nối lại|เชื่อมต่อใหม่|Opnieuw verbinden|Znovu připojit|Återanslut
Подтвердить|Confirm|Confirmar|Confirmar|Bestätigen|Confirmer|Conferma|Potwierdź|Підтвердити|Onayla|确认|確認|확인|تأكيد|पुष्टि करें|Konfirmasi|Xác nhận|ยืนยัน|Bevestigen|Potvrdit|Bekräfta
Справочник цитадели|Citadel compendium|Compendio de la ciudadela|Compêndio da cidadela|Zitadellenkompendium|Compendium de la citadelle|Compendio della cittadella|Kompendium cytadeli|Довідник цитаделі|Hisar ansiklopedisi|堡垒图鉴|城塞の図鑑|성채 도감|موسوعة القلعة|किले का ज्ञानकोश|Ensiklopedia benteng|Bách khoa thành trì|สารานุกรมป้อมปราการ|Citadelcompendium|Kompendium citadely|Citadellens kompendium
Победа|Victory|Victoria|Vitória|Sieg|Victoire|Vittoria|Zwycięstwo|Перемога|Zafer|胜利|勝利|승리|النصر|विजय|Kemenangan|Chiến thắng|ชัยชนะ|Overwinning|Vítězství|Seger
Цитадель пала|Citadel has fallen|La ciudadela ha caído|A cidadela caiu|Zitadelle gefallen|La citadelle est tombée|La cittadella è caduta|Cytadela upadła|Цитадель впала|Hisar düştü|堡垒沦陷|城塞陥落|성채 함락|سقطت القلعة|किला गिर गया|Benteng runtuh|Thành trì thất thủ|ป้อมปราการแตก|Citadel gevallen|Citadela padla|Citadellet föll
`;
for(const row of controlRows.trim().split("\n")){
 const [key,...values]=row.split("|");
 if(values.length!==codes.length)throw new Error("Invalid locale row: "+key+" "+values.length);
 values.forEach((value,i)=>dictionaries[codes[i]].set(key,value));
}
const shortcutKeys=Object.freeze({
 "Стрелки — камера":["Стрелки","Камера"],"Колесо — масштаб":["Колесо","Масштаб"],
 "ПКМ — наклон":["ПКМ","Наклон"],"Пробел — к своим воротам":["Пробел","К своим воротам"],
 "P — профиль":["P","Профиль"],"T — таланты":["T","Таланты"],"B/I — сумка":["B/I","Сумка"],
 "C — строительство":["C","Строительство"],"F — шахта":["F","Шахта"],"Pause — пауза":["Pause","Пауза"],
 "M — звук":["M","Звук"],"F9 — интерфейс":["F9","Интерфейс"],"G — золото":["G","Золото"],
 "R — казино":["R","Казино"],"V — разведка":["V","Разведка"],"Enter — чат":["Enter","Чат"]
});
const english=String.raw`Стрелки — камера|Arrow keys — camera
Колесо — масштаб|Scroll — zoom
ПКМ — наклон|Right mouse — tilt
Пробел — к своим воротам|Space — your gate
P — профиль|P — profile
T — таланты|T — talents
B/I — сумка|B/I — bag
C — строительство|C — build
F — шахта|F — mine
Pause — пауза|Pause — pause
M — звук|M — sound
F9 — интерфейс|F9 — interface
G — золото|G — gold
R — казино|R — casino
V — разведка|V — scout
Enter — чат|Enter — chat
Летопись VOIDWARD TD|VOIDWARD TD Chronicle
Бой продолжается. Esc — вернуться к матчу.|The battle continues. Esc — return to match.
Esc — закрыть атлас.|Esc — close atlas.
Волна через|Wave in
Дар Бездны · выбор отряда|Gift of the Abyss · party choice
Врата бездны · выбор отряда|Abyss gates · party choice
Врата бездны · вне основной волны|Abyss gates · bonus wave
На линии|On lane
Всего|Total
Ваш путь|Your route
У ворот|At the gates
На подходе|Approaching
Участок|Plot
Участок строительства|Building plot
Выбрать участок на карте|Choose a plot on the map
Не хватает|Need
Выбрать ауру|Choose aura
Построить за|Build for
Дальность|Range
Девять аур на выбор|Nine auras to choose from
Доход за волну|Income per wave
Текущий эффект|Current effect
Следующий ранг|Next rank
Максимальный ранг|Max rank
Классика|Classic
Проклятие|Curse
Урон и наступление|Damage and offense
Темп и ослабление|Tempo and weakening
Защита и экономика|Defense and economy
Вложено|Spent
Финал|Final
Таланты меняются до начала матча|Talents can be changed before a match
Полностью изучен|Fully learned
Нажмите, чтобы изучить следующий ранг|Click to learn the next rank
Свободные очки|Available points
Профиль героя|Hero profile
Матчи|Matches
Победы|Wins
Поражения|Losses
Улучшения|Upgrades
Прокрутки|Spins
Усиления|Boosts
Крит. попадания|Critical hits
Нанесено урона|Damage dealt
Заклинания|Spells
Существа и торговцы|Creatures and merchants
Боссы и Врата|Bosses and Gates
Элитные NPC|Elite enemies
Кооп матчи|Co-op matches
Рекорды классических карт|Classic map records
Военная летопись суммирует прогресс обоих режимов. Рекорды отдельных режимов остаются раздельными.|The war chronicle tracks both modes. Each mode keeps separate records.
Максимум уровня|Maximum level
Профиль героя|Hero profile
Смешанный билд|Mixed build
Итоговые постоянные характеристики|Total permanent attributes
Характеристика|Attribute
Итого|Total
Вложите очко таланта или получите награду достижения.|Spend a talent point or claim an achievement reward.
Предметы, артефакты и временные эффекты матча применяются дополнительно; их множители рассчитывает хост.|Items, artifacts and temporary effects apply separately; the host calculates their multipliers.
Пресеты · три бесплатных слота|Presets · three free slots
Сохранить|Save
Загрузить|Load
Удалить|Delete
Подтвердить сброс|Confirm reset
Вложите очки|Spend points
Летопись подвигов · постоянный прогресс во всех матчах|Chronicle of feats · permanent progress in every match
Категории|Categories
Категории достижений|Achievement categories
Все достижения|All achievements
Книга славы|Book of glory
Список|List
Карточки|Cards
Получены|Claimed
Готовы|Ready
В процессе|In progress
Не начаты|Not started
Почти выполнены|Almost complete
Получить|Claim
Забрать награду|Claim reward
Награда получена|Reward claimed
Готово к получению|Ready to claim
Не начато|Not started
Уже получено|Already claimed
Подвиг|Feat
Сила героя|Hero power
Слава защитника|Defender's glory
Постоянные бонусы|Permanent bonuses
Коллекция героя|Hero collection
Титулы|Titles
Рамки портрета|Portrait frames
Знаки|Badges
Недавние награды|Recent rewards
Пока нет|None yet
Пока не открыты|Not unlocked
Выберите достижение|Choose an achievement
Прогресс летописи|Chronicle progress
Боевые бонусы вступают в силу со следующего матча.|Combat bonuses take effect in the next match.
Нет достижений с выбранными параметрами.|No achievements match these filters.
Бронзовая|Bronze
Серебряная|Silver
Золотая|Gold
Редкая|Rare
Эпическая|Epic
Легендарная|Legendary
Ультимативная|Ultimate
Все режимы|All modes
Нет|None
Активно|Active
Босс|Boss
Элита|Elite
Противник|Enemy
Радиус|Radius
Действие|Duration
Дар Бездны|Gift of the Abyss
Далее|Next
Подтвердить|Confirm
Перебросить|Reroll
Сделки Бездны|Abyss deals
Победа|Victory
Цитадель пала|Citadel has fallen
VOIDWARD TD · ПОДГОТОВКА|VOIDWARD TD · PREPARATION
Проверьте условия и подтвердите готовность.|Check the settings and confirm you're ready.
Выберите сеть и скопируйте приглашение для друзей.|Select the network and copy an invite for your friends.
Испытания Врат обязательны после 10/20/30-й волн.|Abyss trials are mandatory after waves 10, 20 and 30.
Врата бездны доступны после 10-й, 20-й и 30-й волн. Выбор сложности запускает испытание без голосования.|Abyss gates are available after waves 10, 20 and 30. Choosing the difficulty starts the trial without voting.
свободн.|available
маршрут|route
маршрута|routes
свободные линии не активируются|unused lanes remain inactive
Четыре бастиона защищают общий мост к трону. На маршрутах стоят баррикады.|Four bastions defend a shared bridge to the throne. Barricades stand along the routes.
Четыре извилистые дороги сходятся у единственного моста. Без баррикад.|Four winding roads merge at a single bridge. No barricades.
Четыре извилистых тракта, центральное казино и старый мост. 15 площадок в каждом секторе.|Four winding paths, a central casino and an old bridge. 15 plots per sector.
Игровой режим|Game mode
Заклинания, элита, мутации, проклятия и обязательные Врата Бездны. Трон вдвое слабее.|Spells, elites, mutations, curses and mandatory Abyss trials. The throne has half health.
Стандартная оборона трона: 40 волн, башни и события.|Standard throne defense: 40 waves, towers and events.
снять выбор|deselect
✓ Ваша позиция|✓ Your position
✓ Ваши · снять|✓ Yours · deselect
Прочность цитадели|Throne health
Передать золото · G|Transfer gold · G
Золото · Открыть сумку|Gold · Open bag
Кристаллы фарта · Огр · R|Luck crystals · Ogre · R
Открыть профиль|Open profile
Командная панель|Command bar
Открыть Атлас мира|Open world atlas
Максимальный уровень|Maximum level
Параметры звука и боевых эффектов|Sound and combat effects
вкл|on
выкл|off
Прочность баррикады|Barricade health
Отряд|Party
Пауза · Pause|Pause · Pause
Синхронизация|Synchronizing
Переместить камеру|Move camera
Открытые и закрытые площадки · Токены строительства|Open and locked plots · Build tokens
закрыто|locked
Починить заслон · 25|Repair barricade · 25
Гибрид|Hybrid
Боевые эффекты · Проклятие Бездны|Combat effects · Curse of the Abyss
Качество эффектов|Effect quality
Цифры урона|Damage numbers
Весь урон|All damage
Только критический|Critical only
Только заклинания|Spells only
Отключено|Disabled
Интенсивность частиц|Particle intensity
Малая|Low
Тряска камеры|Camera shake
Вспышки экрана|Screen flashes
Эффекты смерти|Death effects
Эффекты союзников|Ally effects
Серии убийств|Kill streaks
Звуки готовности|Ready sounds
Динамическая музыка|Dynamic music
Громкость уведомлений|Notification volume
Меняет только изображение и звук; правила матча и сервер остаются неизменными.|Changes visuals and sound only; match rules and server are unchanged.
Клавиши заклинаний|Spell hotkeys
Ультиматум|Ultimate
Слот|Slot
Цифры 1–9, без конфликтов с клавишами строительства.|Keys 1–9, without conflicts with building hotkeys.
КООПЕРАТИВ　 /　 2–4 ИГРОКА|CO-OP / 2–4 PLAYERS
Войти в отряд|Join party
Вставьте приглашение целиком или введите адрес ведущего и код из лобби.|Paste your full invitation or enter the host address and lobby code.
Приглашение или IP с портом|Invitation or IP and port
Локальная сеть　·　Radmin VPN　·　Hamachi|Local network · Radmin VPN · Hamachi
Покинуть отряд?|Leave the party?
Ядро|Core
Казна отряда|Party treasury
Передать золото|Transfer gold
Получатель|Recipient
Сумма · у вас|Amount · you have
зол.|g
Сумма|Amount
Передать|Transfer
Состояние сети|Network status
Связь с хостом|Host connection
В лобби новый снимок приходит только при изменениях. В бою его номер растёт постоянно.|Lobby snapshots update only when changed. In combat the counter increases continuously.
Переподключиться|Reconnect
Подключаемся…|Connecting…
Ожидаем ответ ведущего…|Waiting for the host…
Проверьте IPv4 и порт. Пример — 26.12.34.56:3070|Check the IPv4 address and port. Example: 26.12.34.56:3070
Введите 5 знаков кода из лобби.|Enter the five-character lobby code.
Вы ведущий. Комната закроется у всех игроков.|You're the host. The room will close for every player.
Текущее место и прогресс матча будут потеряны.|Your place and progress in this match will be lost.
Пинг|Ping
Нет связи|Offline
Сверка|Syncing
Тайм-аут|Timeout
Ждём ответа ведущего|Waiting for host response
Выберите адрес общей сети|Choose a shared network address
Адрес для гостей|Address for guests
Скопировать IP, порт и код комнаты|Copy IP, port and room code
Скопировано|Copied
Повторить|Retry
протокол|protocol
Для подключения нужна та же версия VOIDWARD TD|You need the same version of VOIDWARD TD to connect
В матч · Esc|To match · Esc
Назад · Esc|Back · Esc
кр. уник.|unique crystals
Справочник цитадели|Citadel compendium
Закрыть атлас|Close atlas
Разделы атласа|Atlas sections
Каталог|Catalog
Например: молния, волна 20, золото|For example: lightning, wave 20, gold
По порядку|Default order
По названию|By name
Сначала изменения|Updated first
Выберите карточку, чтобы открыть подробности|Select an entry to see its details
Все записи|All entries
Новое и обновлённое|New and updated
Поиск во всём атласе|Searching all sections
В разделе|In section
Ничего не найдено. Попробуйте изменить запрос или сбросить фильтр.|No results. Change your search or reset the filter.
Летопись Изумрудного рубежа|Chronicle of VOIDWARD TD
Выберите запись слева. Здесь можно рассмотреть башню или врага, изучить карту и проверить, что ждёт на следующей волне.|Choose an entry on the left. Inspect a tower or enemy, study a map and check the next wave.
Мини-карта: маршруты, площадки и позиции игроков|Minimap: routes, plots and player positions
Цветные линии — пути врагов · точки — площадки · P — позиции игроков|Colored lines: enemy paths · dots: plots · P: player positions
Зажмите и потяните для вращения · колесо для приближения|Drag to rotate · scroll to zoom
Модель и улучшение|Model and upgrade
Анимация|Animation
Движение|Movement
Атака|Attack
Способность|Ability
Урон|Damage
Гибель|Death
Повторить анимацию|Replay animation
Отдалить|Zoom out
Приблизить|Zoom in
Новое|New
Обновлено|Updated
Игра и правила|Game rules
Товары|Items
Казино|Casino
Торговец|Merchant
Погода|Weather
События|Events
Летопись|Chronicle
1. Режимы игры|1. Game modes
Стрелки — камера　·　Колесо — масштаб|Arrow keys — camera · scroll — zoom
ПКМ — наклон　·　Пробел — к своим воротам|Right mouse — tilt · Space — return to own gate
P — профиль　·　T — таланты　·　B/I — сумка|P — profile · T — talents · B/I — bag
C — строительство　·　F — шахта|C — build · F — mine
Pause — пауза　·　M — звук　·　F9 — интерфейс|Pause — pause · M — sound · F9 — interface
G — золото　·　R — казино|G — gold · R — casino
V — разведка　·　Enter — чат|V — scout · Enter — chat
Сердце Хаоса|Heart of Chaos
Башня Хаоса|Chaos Tower
Коллапс|Collapse
Сингулярность|Singularity
Пробудить|Awaken
Заряд|Charge
Пройдено волн|Waves cleared
Уже построена|Already built
Хаос · Молния {rank} · после волны {wave}|Chaos · Lightning {rank} · after wave {wave}
Сначала бьёт босса, затем самого живучего врага. После двух «Лучей Бездны» выпускает «Сингулярность» с двойным уроном по области.|Prioritizes bosses, then the enemy with the most health. Two Abyss Rays are followed by a Singularity dealing double area damage.
Одна на игрока. Кристаллы фарта при продаже не возвращаются.|One per player. Selling does not refund Luck Crystals.
Выберите свою Молнию и нажмите «Пробудить». Обе ветки подходят. Снаряжение сохранится.|Select your Lightning tower and press Awaken. Either path works. Equipped items stay in place.
Луч Бездны наносит соседям 60% урона. Сингулярность поражает все видимые цели в круге на полную силу.|Abyss Ray deals 60% damage to nearby enemies. Singularity hits every visible enemy in the circle at full strength.
До зачистки|Until cleared
До конца проклятия|Until curse ends
Цикл|Cycle
Матч|Match
смена через|changes in
Разведка и будущие волны · V|Scout and upcoming waves · V
Основные волны:|Main waves:
Далее|Next
По одному на линию|One per lane
Вейрон · по одному на линию|Veyron · one per lane
Нужна аура обнаружения|Detection aura required
Последний рубеж|Last stand
`;
for(const row of english.trim().split("\n")){
 const [key,value]=row.split("|"); if(!dictionaries.en.has(key))dictionaries.en.set(key,value);
}
for(const [key,value] of Object.entries(CONTENT_EN))if(!dictionaries.en.has(key))dictionaries.en.set(key,value);
let current="ru";
try {const stored=globalThis.localStorage?.valeLanguage;if(Object.hasOwn(dictionaries,stored))current=stored;}catch{}
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export const getLanguage=()=>current;
export function setLanguage(value){
 if(!Object.hasOwn(dictionaries,value))return false;
 current=value;
 try{globalThis.localStorage?.setItem("valeLanguage",current);}catch{}
 if(globalThis.document){document.documentElement.lang=current;document.documentElement.dataset.locale=current;}
 return true;
}
// Optional placeholders are inserted after selecting the translation.
export function t(source,params={}){
 if(typeof source!=="string")return source;
 if(current!=="ru" && Object.hasOwn(shortcutKeys,source))return shortcutKeys[source].map(v=>t(v)).join(" — ");
 const up=source.match(/^До ([234]) игроков$/);
 if(up)return t("До {n} игроков",{n:up[1]});
 if(source==="{n} игрока"&&current!=="ru")return t("1–{n} игрока",params).replace(/^1–/,"");
 if(source.endsWith(" ▾"))return t(source.slice(0,-2),params)+" ▾";
 const suffix=source.match(/^(Полный экран|Назад|В матч)\s+([· ]*\s*(?:F11|Esc))$/);
 if(suffix && current!=="ru")return t(suffix[1])+" · "+suffix[2].replace(/^[·\s]+/,"");
 const value=current==="ru"?source:(dictionaries[current].get(source)??dictionaries.en.get(source)??source);
 return value.replace(/\{([\w]+)\}/g,(all,key)=>Object.hasOwn(params,key)?String(params[key]):all);
}
export function formatNumber(n,opts){return new Intl.NumberFormat(current,opts).format(n);}
export function languagePicker(){
 return `<label class="language-picker" title="${esc(t("Выбор языка"))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M5 6.5c4 2 10 2 14 0M5 17.5c4-2 10-2 14 0"/></svg><select id="voidwardLanguage" dir="auto" aria-label="${esc(t("Выбор языка"))}" title="${esc(t(current==="ru"?"Выбор языка":"Часть описаний ещё не переведена."))}">${LANGUAGES.map(({id,name})=>`<option value="${id}" lang="${id}" ${id===current?"selected":""}>${esc(name)}</option>`).join("")}</select></label>`;
}
// Translate only static, caller-designated UI containers. Retain the original
// node value for locale switches, but if the app overwrites it, use that value.
// Never apply this helper to chat, player lists or editable values.
const originals=new WeakMap();
const attrs=["title","aria-label","placeholder"];
function localized(value){
 const inner=value.trim();
 if(!inner)return value;
 const translated=t(inner);
 return translated===inner?value:value.replace(inner,translated);
}
function updateTracked(node,key,value,write){
 let all=originals.get(node);
 if(!all)originals.set(node,all={});
 const old=all[key];
 const original=old&&value===old.last?old.original:value;
 const last=localized(original);
 all[key]={original,last};
 if(last!==value)write(last);
}
export function localizeStatic(root){
 if(!root)return;
 const elements=[root,...root.querySelectorAll("*")];
 for(const el of elements){
  if(el.closest("script,style,textarea,output,#bank select option,option:not([value]),[data-no-l10n],[data-no-i18n],.host,.netstats"))continue;
  for(const attr of attrs)if(el.hasAttribute(attr))updateTracked(el,attr,el.getAttribute(attr),value=>el.setAttribute(attr,value));
  for(const child of el.childNodes)if(child.nodeType===3)updateTracked(child,"text",child.nodeValue,value=>{child.nodeValue=value;});
 }
}
setLanguage(current);
