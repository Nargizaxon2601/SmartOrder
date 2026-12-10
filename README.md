# SmartOrder — aqlli onlayn buyurtma tizimi

🇺🇿 [Oʻzbekcha](#oʻzbekcha) · 🇷🇺 [Русский](#русский) · 🇬🇧 [English](#english)

SmartOrder — restoran uchun onlayn buyurtma tizimining brauzerda ishlaydigan prototipi. Mijoz taom tanlaydi, manzilini xaritada belgilaydi va buyurtmasini real vaqtda kuzatadi. Restoran va kuryer esa oʻz panellarida buyurtmani bosqichma-bosqich bajaradi. Loyiha axborot oqimlarini **DFD (Data Flow Diagram)** orqali tushuntirish uchun ham moʻljallangan.

> **Demo:** GitHub Pages yoqilgandan soʻng: `https://nargizaxon2601.github.io/SmartOrder/`

---

## Oʻzbekcha

### Imkoniyatlar

| Boʻlim | Nima qiladi |
|---|---|
| **Bosh sahifa** | Jami buyurtmalar, faol buyurtmalar, tushum, buyurtma yoʻli va soʻnggi 7 kunlik grafik (haqiqiy maʼlumotlardan hisoblanadi) |
| **Taomlar katalogi** | 12 ta taom, kategoriya filtri, qidiruv (`/` tugmasi), saralash (ommabop, narx, tayyorlanish vaqti), kartochkada miqdorni oʻzgartirish |
| **Savatcha va rasmiylashtirish** | 3 bosqichli jarayon, maydonlarni tekshirish, telefon niqobi (`+998 XX XXX XX XX`), toʻlov usuli, izoh |
| **Lokatsiya** | Xaritadan nuqta tanlash, belgini surish, **“Joylashuvimni aniqlash”** (GPS), manzilni avtomatik toʻldirish, masofa, yetkazish narxi va taxminiy vaqt hisoblanadi, 15 km dan uzoq manzil bloklanadi |
| **Buyurtmani kuzatish** | Istalgan buyurtmani tanlash, holatlar shkalasi, xaritada kuryer harakati, qolgan vaqt, holatlar tarixi, bekor qilish (tasdiqlash oynasi bilan), qayta buyurtma berish |
| **Restoran paneli** | Holat boʻyicha filtr, “Qabul qilish → Kuryerga topshirish” tugmalari, rad etish |
| **Kuryer paneli** | Faol topshiriqlar, masofa, qoʻngʻiroq tugmasi, barcha nuqtalar xaritada, “Topshirildi” |
| **Analitika** | Holatlar taqsimoti, eng koʻp sotilgan taomlar, oʻrtacha chek, bekor qilish ulushi, demo maʼlumotlarni tiklash |
| **DFD diagramma** | Kontekst diagramma va 0-daraja DFD, oqim animatsiyasi, SVG eksport, chop etish, oqimlar jadvali, qoidalarni avtomatik tekshirish |
| **Uch til** | Oʻzbek, rus va ingliz tillari — butun interfeys, taom nomlari va DFD yozuvlari ham tarjima qilinadi |
| **Mavzu** | Yorugʻ va qorongʻi rejim (tizim sozlamasiga qarab tanlanadi) |

### Ishga tushirish

Hech narsa oʻrnatish shart emas:

1. `index.html` faylini Chrome, Edge yoki Firefox’da oching.
2. Xarita va geolokatsiya toʻliq ishlashi uchun loyihani lokal server orqali oching:
   ```bash
   python -m http.server 8000
   # soʻng brauzerda: http://localhost:8000
   ```
3. Yoki GitHub Pages’da oching: **Settings → Pages → Branch: `main` / root → Save**.

> Xarita (OpenStreetMap) va shrift internetdan yuklanadi. Internet boʻlmasa, xarita oʻrniga sxema koʻrsatiladi, qolgan barcha funksiyalar ishlayveradi.

**Real vaqt sinovi:** ilovani ikki tabda oching — birida *Buyurtmani kuzatish*, ikkinchisida *Restoran paneli*. Restoranda holatni oʻzgartirsangiz, birinchi tab darhol yangilanadi.

### Loyiha tuzilmasi

```
SmartOrder/
├── index.html              # Sahifa karkasi
├── assets/
│   ├── css/style.css       # Dizayn tizimi, moslashuvchan dizayn, qorongʻi/yorugʻ mavzu
│   └── js/
│       ├── i18n.js         # Tarjimalar (uz / ru / en) va sana-son formatlari
│       ├── data.js         # Sozlamalar, taomlar, namunaviy buyurtmalar
│       ├── map.js          # Xarita, geolokatsiya, masofa hisobi
│       ├── dfd.js          # DFD diagrammalarini chizish va tekshirish
│       └── app.js          # Holat, sahifalar, navigatsiya, hodisalar
├── docs/
│   └── UX-PSIXOLOGIYA.md   # Qoʻllangan psixologik va UX tamoyillar
└── CHANGELOG.md            # 1-versiyadan qanday kamchiliklar tuzatildi
```

### DFD haqida

- **Kontekst diagramma** — butun tizim bitta jarayon (**0**) sifatida; tashqi obyektlar: Mijoz, Restoran, Kuryer, Administrator. Omborlar koʻrsatilmaydi.
- **0-daraja DFD** — 4 ta jarayon (**1.0** Qabul qilish, **2.0** Tayyorlash, **3.0** Yetkazish, **4.0** Boshqaruv va hisobot) va 2 ta ombor (**D1** Menyu, **D2** Buyurtmalar).
- Belgilar Gane–Sarson uslubida. Tashqi obyekt omborga **hech qachon bevosita ulanmaydi** — bu qoida dasturda avtomatik tekshiriladi.

### Psixologik va UX talablar (qisqacha)

Batafsil: [`docs/UX-PSIXOLOGIYA.md`](docs/UX-PSIXOLOGIYA.md)

- **Hik qonuni** — menyu 3 guruhga ajratilgan (Mijoz / Xodimlar / Boshqaruv), tanlov kamroq, qaror tezroq.
- **Fitts qonuni** — barcha tugmalar kamida 44 px, asosiy tugma katta va koʻzga tashlanadi.
- **Ranglar psixologiyasi** — toʻq sariq (ishtaha, harakat) asosiy tugmalarda, yashil — muvaffaqiyat, qizil — xavf; har bir holatning doimiy rangi bor.
- **Xavotirni kamaytirish** — taxminiy vaqt, kuryer xaritada, holatlar shkalasi, “maʼlumotlaringiz xavfsiz” belgisi.
- **Xatoning oldini olish** — maydonlarni tekshirish, telefon niqobi, xavfli amallardan oldin tasdiqlash, “Qaytarish” tugmasi.
- **Qulaylik (WCAG)** — klaviatura bilan boshqarish, `aria` yorliqlari, kontrast, `prefers-reduced-motion`.

### Cheklovlar

Bu — frontend prototip. Maʼlumotlar brauzer xotirasida (`localStorage`) saqlanadi; server, haqiqiy autentifikatsiya va onlayn toʻlov yoʻq. Keyingi bosqich: backend (masalan, Supabase), foydalanuvchi rollari, Click/Payme integratsiyasi, push-bildirishnomalar.

---

## Русский

**SmartOrder** — прототип системы онлайн-заказов для ресторана, работающий в браузере.

- Каталог блюд с поиском, фильтрами и сортировкой; корзина и оформление в 3 шага с проверкой полей.
- **Геолокация:** выбор точки на карте, кнопка «Определить моё местоположение», расчёт расстояния, стоимости и времени доставки.
- Отслеживание заказа: шкала статусов, движение курьера на карте, история статусов, отмена с подтверждением.
- Панели ресторана и курьера, аналитика, **DFD** (контекстная диаграмма и уровень 0) с анимацией и экспортом в SVG.
- Интерфейс на **узбекском, русском и английском**; светлая и тёмная тема; адаптивная вёрстка.

**Запуск:** откройте `index.html` или запустите `python -m http.server 8000` и перейдите на `http://localhost:8000`.

---

## English

**SmartOrder** is a browser-based prototype of an online ordering system for a restaurant.

- Menu with search, category filters and sorting; cart and a 3-step checkout with validation.
- **Location:** pick a point on the map, “Use my location” (GPS), distance-based delivery fee and ETA.
- Order tracking with a status bar, live courier marker on the map, status history and cancellation.
- Restaurant and courier panels, analytics, and a **DFD** (context + level 0) with animation and SVG export.
- Full **Uzbek / Russian / English** interface, light and dark themes, responsive layout.

**Run:** open `index.html`, or run `python -m http.server 8000` and visit `http://localhost:8000`.

---

**Muallif:** Karimova Nargizaxon · Fargʻona davlat universiteti, Kompyuter ilmlari  
**Litsenziya:** MIT
