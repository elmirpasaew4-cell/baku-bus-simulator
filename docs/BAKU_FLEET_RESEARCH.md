# Baku Bus Fleet & Public Transport Research Report (Verified Sources)

Этот документ содержит верифицированные данные об автобусном парке, перевозчиках, маршрутах и тарифной системе Баку (Азербайджан), собранные из открытых источников (AYNA, AZCON Holding, BakuBus MMC, TransPhoto, BusCloud, 2GIS, BakıKart, Sustainable Bus, Wikipedia) и заложенные напрямую в модули `BusDatabase`, `VehicleIdentitySystem`, `LiverySystem`, `RouteSystem` и `BakuCardSystem`.

## 1. Классификация верификации
Согласно требованиям ТЗ, ни одна неподтверждённая модель не выдаётся за подтверждённую:
- **`confirmed_active`** — подтверждённая эксплуатация в Баку (фотографии, реестры TransPhoto/BusCloud, официальные пресс-релизы AYNA/BakuBus/AZCON).
- **`confirmed_historical`** — подтверждённая историческая эксплуатация в Баку (архивы фото, BusCloud, городские маршруты 2000–2020-х).
- **`confirmed_procurement`** — официально подписанные контракты поставки/локализации в Азербайджане (2025–2026).
- **`unconfirmed_in_baku`** — модель из каталога производителя, включённая в симулятор с оригинальной 3D-геометрией и физикой, но **без документального подтверждения регулярной эксплуатации конкретно этой модификации на маршрутах Баку**.

## 2. Подтверждённый автопарк Баку и реальные бортовые/госномера

### BYD (Электробусы — BakuBus MMC / Zığ & Albalılıq Electric Bus Depots)
- **BYD K9UD / B12E01 (12 м, EV)** — `confirmed_active`. Первый тестовый электробус прибыл в апреле 2023 года; к COP29 (октябрь–ноябрь 2024) поставлено 160 ед., далее локализация сборки в Сумгайытском промпарке (2025–2026).
  - Реальные подтверждённые экземпляры (TransPhoto):
    - `#15500` — госномер `77-JG-565` (2023, депо Zığ)
    - `#67408` — госномер `77-JP-947` (2024, депо Zığ)
    - `#67441` — госномер `77-JR-658` (2024, депо Zığ)
    - `#67540` — госномер `77-JS-684` (2024, депо Zığ)
    - `#67590` — госномер `77-JB-089` (2024, депо Zığ)
    - `#67726` — госномер `90-JQ-145` (2025, депо Albalılıq)
- **BYD B12 / B12.b (12 м, Blade Battery EV)** — `confirmed_active` (эксплуатация на маршруте M5 и локальная сборка 2025–2026).
- **BYD K9UB (12 м, EV)** — `confirmed_active` (подтверждён в Баку по материалам BYD K-series).
- **BYD B10C04 (10 м, EV)** — `unconfirmed_in_baku` (включён в симулятор с отдельной 10-метровой 3D-моделью и пометкой статуса).
- **BYD B18B (18 м, сочленённый EV)** — `unconfirmed_in_baku` (отдельная 18-метровая сочленённая 3D-модель EV с пометкой статуса).
- **BYD K9UE (12 м, EV)** — `unconfirmed_in_baku` (отдельная модификация с пометкой статуса).

### BMC (BakuBus MMC — основной CNG-парк)
- **BMC Procity 12 CNG (12 м, CNG)** — `confirmed_active` (массовые поставки 320+ ед. для BakuBus).
- **BMC Procity 18 CNG (18 м, сочленённый CNG)** — `confirmed_active` (магистральные линии BakuBus, 4 двери, 3 оси).
- **BMC Neocity 9 CNG (9 м, мидибус CNG)** — `confirmed_active` (BakuBus на узких и вспомогательных маршрутах).
- **BMC Procity 12 Diesel / Procity 18 Diesel / Neocity 8.5 Diesel** — включены с честной маркировкой подтверждения для Баку.

### IVECO / IRISBUS (BakuBus MMC — основа запуска 2015 г.)
- **Iveco Urbanway 12 CNG (12 м, CNG)** — `confirmed_active` (французская сборка, флагманские красные автобусы BakuBus с 2015 г.).
- **Iveco Urbanway 18 CNG (18 м, сочленённый CNG)** — `confirmed_historical` (проходил испытания на маршруте №1 в ноябре 2015 г.).
- **Iveco Crealis 12 CNG (12 м, BRT-дизайн CNG)** — `confirmed_active` (BakuBus, аэродинамический кузов с накладками на колёсные арки).
- **Irisbus Crossway / Citelis** — `confirmed_active` (пригородные/междугородние и городские партии).

### ANADOLU ISUZU (Xaliq Faiqoğlu, Vətən-AZ Trans, пригородные линии)
- **Anadolu Isuzu Citiport 12 (12 м, Diesel)** — `confirmed_active` (`"Xaliq Faiqoğlu" MMC`, подтверждённый борт `#10206` на BusCloud).
- **Anadolu Isuzu Citiport 12 CNG (12 м, CNG)** — `confirmed_active` (частные городские перевозчики Баку).
- **Anadolu Isuzu Citibus (9.5 м, Diesel)** — `confirmed_active` (`"Vətən-AZ Trans" MMC`, подтверждённый борт `#28108`, госномер `99-JT-533`).
- **Isuzu Ecobus / Novo Ultra / Turkuaz** — `confirmed_active` (пригородные и междугородние линии Азербайджана).
- **Isuzu Citybus** — `unconfirmed_in_baku` (отдельная модификация с честной пометкой).

### DAEWOO (Частные перевозчики и исторический парк Баку)
- **Daewoo BS090 (New) (9 м, Diesel)** — `confirmed_active` (подтверждённые борта BusCloud: `"Xaliq Faiqoğlu" MMC` `#10075 / 10-TH-239`, `#10113`; `"Menloqq" MMC` `#65079 / 77-JG-455`; `"Vətən" MMC` `#14023 / 10-TH-039`).
- **Daewoo BS090 Royal Midi (Busan & Ulsan)** — `confirmed_active` (BusCloud: `"Menloqq" MMC` `#65076`, `#65100 / 50-DY-372`, `"General Auto Company" MMC`).
- **Daewoo BC212MA (11.5 м, высокопольный/полунизкопольный Diesel)** — `confirmed_historical` (легендарный исторический городской автобус Баку 2000–2010-х).

### OTOKAR (Xaliq Faiqoğlu MMC и пригород)
- **Otokar Kent LF / Kent C 12 CNG (12 м, Euro-6 CNG)** — `confirmed_active` (`"Xaliq Faiqoğlu" MMC`, поставка 2022 г.).
- **Otokar Kent C 12 Diesel** — `confirmed_active`.
- **Otokar Kent C 18.75 (18.75 м, сочленённый)** — `unconfirmed_in_baku`.
- **Otokar Sultan Komfort (пригородный/туристический)** — `confirmed_active`.

### KING LONG & YUTONG (Новые поставки 2024–2026)
- **King Long XMQ6106G (10.5 м, Diesel/CNG)** — `confirmed_active` (82 ед. в Баку по данным BusCloud, `"Çinar Trans" MMC`: `#01420 / 77-JT-936`, `#01439 / 77-JV-415`, `#01442 / 77-JV-421`).
- **Yutong ZK6126 / C12 / U12** — `confirmed_active` / `confirmed_procurement` (закупки BakuBus / Bakı Metropoliteni 2026 года у Yutong Bus Co. Ltd. и междугородние C12).

### MERCEDES-BENZ & MAN
- **Mercedes-Benz Sprinter (микроавтобус/пригород)** — `confirmed_active`.
- **Mercedes-Benz T1 (историческая бакинская маршрутка)** — `confirmed_historical`.
- **Mercedes-Benz Travego / O403 (междугородний)** — `confirmed_active`.
- **Mercedes-Benz Citaro / Citaro C2** — `unconfirmed_in_baku` (в каталоге для выбора и сравнения, с честной маркировкой).
- **MAN Lion's City E (12 м, EV)** — `confirmed_procurement` (соглашение о локальной сборке MAN в Азербайджане с 2026 г. через Improtex Trucks & Buses).
- **MAN Lion's City A21 / A23** — `unconfirmed_in_baku` (включены с отдельной геометрией 12 м и 18 м и пометкой статуса).

### Дополнительные производители в каталоге
- **Neoplan Cityliner / Tourliner** (`confirmed_active`, междугородний / H1 Aero Express / чартер).
- **Hyundai County** (`confirmed_active`, пригородный / корпоративный) и **Hyundai Super Aero City** (`confirmed_historical`).
- **Otoyol M29 / Eurobus** (`confirmed_historical`, культовый бакинский мидибус 2000-х).
- **GAZelle / GAZ-3221** (`confirmed_historical`, бакинские маршрутки 1990–2000-х).
- **Golden Dragon XML6127** (`confirmed_active`, междугородний).
- **TEMSA Prestij SX / HD C12** (`confirmed_active`, пригородный/междугородний).
- **Karsan Jest / Atak**, **SAZ LE60**, **Neman 4202**, **Zhongtong LCK6125**, **Foton BJ6122**, **JAC HK6105**, **Ankai HFF6120** — включены с честным статусом верификации и индивидуальными 3D-профилями кузова.

## 3. Тарифы BakıKart (актуально на 2025–2026)
- Стандартный городской проезд (с 1 октября 2025 г.): **0.60 AZN** (ранее 0.50 AZN).
- Пригородные/зональные маршруты: **0.60 – 1.00 AZN**.
- Экспресс в аэропорт **H1 (28 May — Koroğlu — Heydar Aliyev International Airport)**: **1.30 AZN**.
- Стоимость выпуска новой пластиковой карты BakıKart (с 1 июля 2026 г.): **3.00 AZN**.

## 4. Реальные маршруты Баку в симуляторе
1. **№ 1** — `28 May m/st ↔ Koroğlu NMM ↔ Neftçilər m/st` (BakuBus, 0.60 AZN)
2. **№ 2** — `Dərnəgül ↔ Gənclik ↔ 28 May ↔ Beynəlxalq Avtovağzal` (BakuBus, 0.60 AZN)
3. **№ 5** — `Nəriman Nərimanov m/st ↔ 28 May ↔ Sahil ↔ Azneft ↔ 20-ci Sahə` (BakuBus, 0.60 AZN)
4. **№ 6** — `Azadlıq m/st ↔ Gənclik ↔ Nizami ↔ Yasamal` (BakuBus, 0.60 AZN)
5. **№ 7A** — `Əhmədli / Gəncə pr. ↔ Ağ Şəhər ↔ 28 May ↔ Avtovağzal` (BakuBus, 0.60 AZN)
6. **№ 13** — `Koroğlu NMM ↔ Heydər Əliyev pr. ↔ Gənclik ↔ Avtovağzal` (BakuBus, 0.60 AZN)
7. **№ 14** — `28 May NMM ↔ Nizami ↔ Yasamal ↔ Avtovağzal` (BakuBus, 0.60 AZN)
8. **№ 21** — `28 May ↔ Ağ Şəhər ↔ Neftçilər ↔ Əhmədli ↔ Həzi Aslanov` (BakuBus, 0.60 AZN)
9. **№ 65** — `İçərişəhər / Filarmoniya ↔ Azneft ↔ Badamdar ↔ Yasamal` (Xaliq Faiqoğlu, 0.60 AZN)
10. **№ 88** — `Nərimanov / Dərnəgül ↔ 28 May ↔ Bulvar ↔ 20-ci Sahə` (BakuBus, 0.60 AZN)
11. **№ 125** — `28 May ↔ Azneft ↔ Bayıl ↔ Lökbatan (пригород)` (BakuBus, 0.70 AZN)
12. **№ M5** — `Gənclik m/st ↔ Nizami ↔ 20 Yanvar` (BakuBus EV BYD, 0.60 AZN)
13. **№ 40** — `Bakıxanov ↔ Neftçilər ↔ Koroğlu NMM` (Çinar Trans King Long, 0.60 AZN)
14. **H1 (Aero Express)** — `28 May NMM ↔ Koroğlu NMM ↔ Hava Limanı T1/T2` (BakuBus, 1.30 AZN, 24/7)
