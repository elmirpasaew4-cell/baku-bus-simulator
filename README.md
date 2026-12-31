# BAKU BUS SIMULATOR — ULTIMATE COMPLETE EDITION

> ### 📲 СКАЧАТЬ ANDROID APK (ПРЯМАЯ ССЫЛКА)
> **[⬇️ Скачать BakuBusSimulator-v1.0.3-debug.apk (Android 8.0–15, мобильный интерфейс и управление)](https://github.com/elmirpasaew4-cell/baku-bus-simulator/releases/download/v1.0.3/BakuBusSimulator-v1.0.3-debug.apk)**
> *(Важно: скачивайте именно файл `.apk` по ссылке выше, а НЕ «Code → Download ZIP» и НЕ «Source code.zip»!)*

Полноценный 3D-симулятор городских, пригородных и междугородних автобусов Баку (Азербайджан) на **WebGL 2.0 / Three.js + TypeScript**, готовый к запуску на ПК (клавиатура + мышь) и упаковке в **Android APK** (сенсорные педали, WebView WebGL 2.0, адаптация под мобильную производительность).

## Реализованные 16 модулей и ключевые возможности

1. **Автопарк Баку (`BusDatabase` — 39 моделей всех запрошенных марок):**
   - **BYD:** K9UD / B12E01 (подтверждённые борта BakuBus `#15500 / 77-JG-565`, `#67441 / 77-JR-658`, `#67726 / 90-JQ-145`), B12 / B12.b, K9UB + B10C04, B18B (18м гармошка), K9UE с честным статусом неподтверждённости в Баку.
   - **BMC:** Procity 12 CNG, Procity 18 CNG (18м гармошка), Neocity 9 CNG + дизельные модификации.
   - **Iveco / Irisbus:** Urbanway 12 CNG, Urbanway 18 CNG (испытания №1 2015), Crealis 12 CNG (BRT с обтекателями колёсных арок), Crossway, Citelis 12.
   - **Anadolu Isuzu:** Citiport 12 (Xaliq Faiqoğlu `#10206`), Citiport 12 CNG, Citibus (Vətən-AZ Trans `#28108 / 99-JT-533`), Ecobus, Novo Ultra/Turkuaz, Citybus.
   - **Daewoo:** BS090 New (`#10075 / 10-TH-239`), BS090 Royal Midi Busan (`#65076`), BS090 Royal Midi Ulsan (`#65100 / 50-DY-372`), исторический BC212MA.
   - **Otokar:** Kent C 12 CNG (Xaliq Faiqoğlu Euro-6), Kent C 12, Kent C 18.75 (гармошка), Sultan Komfort.
   - **King Long & Yutong:** King Long XMQ6106G (Çinar Trans — 82 машины в Баку, `#01420 / 77-JT-936`, `#01442 / 77-JV-421`), Yutong ZK6126/U12 (контракт 2026), Yutong C12 Pro.
   - **Mercedes-Benz & MAN:** Sprinter 519, историческая маршрутка T1, Travego, Citaro O530/C2, MAN Lion's City 12 E (локализация 2026), Lion's City A21/A23.
   - **Дополнительно:** Neoplan Cityliner (H1 Aero Express), Hyundai County / Super Aero City, культовый бакинский Otoyol M29, GAZ-3221, Golden Dragon XML6127, TEMSA Prestij SX, Karsan Atak, SAZ LE60, Neman 420224, Zhongtong LCK6125, Foton BJ6122, JAC HK6105G, Ankai HFF6120G.
   - Полный отчёт исследования с источниками: [docs/BAKU_FLEET_RESEARCH.md](docs/BAKU_FLEET_RESEARCH.md).

2. **Оригинальные 3D-модели и интерьеры (`VehicleModelSystem`):**
   - Уникальная параметрическая 3D-геометрия: разные маски кузова, фары, фонари, крыши (батареи EV / Blade плоские пантографы / CNG-кожухи / кондиционеры), реальные 18-метровые гармошки с двумя секциями, анимированным гофрированным сочленением и 3 осями.
   - Полный 3D-салон: водительская кабина с вращающимся рулём, живой 3D-дисплей приборной панели, пассажирские сиденья (включая приоритетные), поручни, подсветка салона, работающие дворники, 3D-валидаторы BakıKart, внутреннее инфотабло.

3. **Конфигуратор (`BUS CONFIGURATION`) и `VehicleIdentitySystem`:**
   - Мгновенная смена модели, раскраски (10 аутентичных бакинских схем), логотипов, рекламы, бортового номера, госномера (с защитой метки верификации), интерьера, освещения, дверей и пресетов с сохранением в `localStorage` и JSON.

4. **Динамические электронные LED-табло (`DestinationDisplaySystem`):**
   - 4 независимых живых матричных дисплея: передний, задний, боковой и внутрисалонный (AZ / EN / двуязычный, 4 стиля LED, яркость, масштаб, свечение, разворот направления).

5. **Индивидуальное управление дверьми (`DoorController`):**
   - Независимое управление Дверями 1, 2, 3, 4 и «Все», выбор стороны (Правая / Левая / Обе), выбор реального механизма открывания (`Inward-Gliding`, `Outward-Swing`, `Plug-Sliding`, `Bi-Fold` — меняет реальную 3D-геометрию движения створок!), скорость, автозакрытие, детектор препятствий, блокировка хода.

6. **Виртуальная система оплаты `BakıKart` (`BakuCardSystem`):**
   - Реальные актуальные тарифы Баку (0.60 AZN городские / 1.30 AZN аэроэкспресс H1), выпуск виртуальных карт, пополнение AZN, блокировка, история транзакций, живой 3D-экран валидатора со звуками подтверждения/отказа и интеграция с входящими 3D-пассажирами.

7. **Салонный MP3-плеер (`MP3PlayerSystem`):**
   - Play/Pause/Stop/Next/Prev/Seek/Volume/Repeat/Shuffle, 4 встроенных трека, **импорт локальных MP3/WAV/OGG файлов** и 3D-акустика салона (чистый звук внутри / приглушённый снаружи, реагирует на открытые двери).

8. **Реальная география Баку (`BakuMapSystem`) и 14 маршрутов (`RouteSystem`):**
   - Все 18 районов и ориентиров на реальных координатах: 28 May, Gənclik, Koroğlu, Nərimanov, Sahil, İçərişəhər (Девичья башня), Azneft, Nizami, Yasamal, Ağ Şəhər, Bakıxanov, Badamdar, Neftçilər, Əhmədli, Həzi Aslanov, Приморский бульвар + Baku Eye, Flame Towers (с ночным огненным LED-шоу), Heydər Əliyev Prospekti и Центр Гейдара Алиева, Каспийское море, светофоры, остановки AYNA и интерактивное **депо BakuBus Zığ** (зарядка BYD 200 кВт, заправка CNG, автомойка, техобслуживание).
   - 14 реальных маршрутов: **1, 2, 5, 6, 7A, 13, 14, 21, 40, 65, 88, 125, M5, H1 Aero Express**.

## Запуск на ПК
```bash
npm install
npm run dev
```

## Тестирование и сборка
```bash
npm test
npm run build
```

## Упаковка Android APK
```bash
npm run android:sync
cd android && ./gradlew assembleDebug
```
Готовый APK появится по пути `android/app/build/outputs/apk/debug/app-debug.apk`.
