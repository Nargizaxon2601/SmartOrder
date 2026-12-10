# Oʻzgarishlar tarixi

## 2.0.0 — 2026-12-10

Loyiha toʻliq qayta ishlandi. 1-versiyadagi tahlilda topilgan kamchiliklar va ularning yechimi:

### Tuzatilgan kamchiliklar
- **DFD qoidalari buzilgan edi** (tashqi obyekt omborga bevosita ulangan, jarayonlar raqamlanmagan, “Context / Level 0” tugmalari faqat xabar chiqarardi) → Gane–Sarson belgilari bilan haqiqiy *Kontekst diagramma* va *0-daraja DFD*; jarayonlar 1.0–4.0, omborlar D1–D2; qoidalar dasturda avtomatik tekshiriladi.
- **Forma tekshirilmasdi** → ism, telefon (+998 formati), manzil va yetkazish hududi tekshiriladi; xatolar maydon ostida koʻrsatiladi.
- **XSS xavfi** (foydalanuvchi matni `innerHTML` ga toʻgʻridan-toʻgʻri tushardi) → barcha matnlar `esc()` orqali xavfsizlantiriladi.
- **Kuzatish faqat oxirgi buyurtmani koʻrsatardi** → istalgan buyurtmani tanlash mumkin.
- **“Bekor” holati “Yangi” kabi koʻrinardi** → alohida qizil holat va xabar.
- **Kuryer statistikasi roʻyxatga mos emas edi** → statistika va roʻyxat bir xil maʼlumotdan hisoblanadi.
- **`resetDemo()` chaqirilmasdi, namunaviy buyurtmalar har safar qayta yaratilardi** → “Demo maʼlumotlarni tiklash” tugmasi (tasdiqlash bilan); namunalar faqat birinchi ochilganda yuklanadi.
- **Grafik qoʻlda yozilgan raqamlardan chizilardi** → soʻnggi 7 kunlik haqiqiy buyurtmalardan hisoblanadi.
- **SVG eksportda ranglar yoʻqolardi** (CSS oʻzgaruvchilari) → eksport aniq ranglar va fon bilan.
- **Ikki xil fayl (`index.html` va `index_kod.html`)** → bitta loyiha, HTML / CSS / JS alohida fayllarda, oʻqiladigan kod.

### Yangi imkoniyatlar
- Xarita (OpenStreetMap), geolokatsiya, manzilni avtomatik aniqlash, masofa, yetkazish narxi va vaqti.
- Kuryerning xaritadagi harakati va jonli ETA.
- Oʻzbek / rus / ingliz tillari.
- Restoran panelida holat boʻyicha filtr va bosqichli tugmalar.
- Analitika: eng koʻp sotilgan taomlar, oʻrtacha chek, bekor qilish ulushi.
- Mobil moslashuv, klaviatura bilan boshqarish, ekran oʻqiydigan dasturlar uchun yorliqlar.
- Bir nechta tab oʻrtasida sinxronlash (restoran va mijoz ekranlari).

## 1.0.0
- Dastlabki prototip: katalog, savatcha, restoran va kuryer panellari, sodda DFD.
