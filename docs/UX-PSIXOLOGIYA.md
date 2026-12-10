# SmartOrder’da qoʻllangan psixologik va UX tamoyillar

Bu hujjat interfeysdagi har bir muhim qaror qaysi tamoyilga asoslanganini tushuntiradi. Himoya yoki taqdimotda foydalanish mumkin.

## 1. Kognitiv yukni kamaytirish

| Tamoyil | Qisqacha | SmartOrder’da |
|---|---|---|
| **Hik qonuni** | Tanlov qancha koʻp boʻlsa, qaror shuncha sekin | Menyu 8 ta boʻlimni 3 guruhga ajratadi: *Mijoz*, *Xodimlar*, *Boshqaruv*. Katalogda kategoriya filtrlari bor |
| **Miller qonuni (7±2)** | Odam bir vaqtda 5–9 ta elementni eslab qoladi | Bosh sahifada 4 ta asosiy koʻrsatkich, soʻnggi 5 ta buyurtma, 4 bosqichli buyurtma yoʻli |
| **Progressiv ochilish** | Faqat hozir kerakli narsani koʻrsatish | Savatcha boʻsh boʻlsa — forma emas, “Taomlarni koʻrish” tugmasi; kuryer xaritasi faqat yoʻldagi buyurtmalarni koʻrsatadi |
| **Tanib olish, eslab qolish emas** | Foydalanuvchi eslab qolishga majbur boʻlmasin | Ism, telefon va manzil keyingi buyurtma uchun saqlanadi; holatlar har doim rang va matn bilan yoziladi |

## 2. Harakatga undash va qulaylik

| Tamoyil | SmartOrder’da |
|---|---|
| **Fitts qonuni** — katta va yaqin nishonni bosish oson | Barcha tugmalar ≥ 44 px; “Buyurtma berish” tugmasi eng katta, jami summa yozilgan; mobil versiyada tugmalar butun kenglikda |
| **Maqsad gradienti effekti** — maqsadga yaqinlashgan sari motivatsiya oshadi | Rasmiylashtirishda 3 bosqichli shkala (1-bosqich bajarilgan deb belgilangan); katalog pastida “Savatchada N ta taom · summa” paneli |
| **Fon–figura / vizual ierarxiya** | Har sahifada bitta asosiy (toʻq sariq) tugma, qolganlari ikkinchi darajali (konturli) |
| **Odatlar (Jakob qonuni)** | Savatcha, qidiruv, til va mavzu tugmalari foydalanuvchi kutgan joyda — yuqori oʻng burchakda |

## 3. Ranglar psixologiyasi

- **Toʻq sariq** — ishtaha va harakatni uygʻotadi → asosiy tugmalar, savatcha belgisi.
- **Zangori-yashil (brend rangi)** — yangilik, ishonch, tozalik → faol menyu, havolalar, xarita marshruti.
- **Yashil** — muvaffaqiyat → “Yetkazildi”, tasdiq xabarlari.
- **Qizil** — xavf → bekor qilish, xatolar.
- **Holatlar uchun doimiy ranglar:** Yangi — sariq, Tayyorlanmoqda — koʻk, Yoʻlda — binafsha, Yetkazildi — yashil, Bekor — qizil. Rang hech qachon yolgʻiz ishlatilmaydi — yonida doim matn bor (rangni ajrata olmaydiganlar uchun).

## 4. Xavotir va noaniqlikni kamaytirish

Ovqat buyurtma qilgan odamning asosiy savoli — *“Buyurtmam qayerda va qachon keladi?”*

- **Taxminiy vaqt (ETA)** rasmiylashtirishdayoq koʻrsatiladi va kuzatishda har soniya yangilanadi.
- **Kuryer xaritada** harakatlanadi — kutish “koʻrinadigan” boʻlsa, u qisqaroq tuyuladi.
- **Holatlar shkalasi** va **holatlar tarixi** vaqt bilan — tizimning ochiqligi (Nielsen evristikasi №1).
- **Ishonch belgisi**: “Maʼlumotlaringiz faqat shu qurilmada saqlanadi” 🛡.
- **Yetkazish narxi oldindan** — masofaga qarab hisoblanadi, kutilmagan toʻlov yoʻq.

## 5. Xatoning oldini olish va tuzatish

- Maydonlar **kiritish vaqtida** tekshiriladi (maydondan chiqqanda), xato matni maydon ostida, nima qilish kerakligi bilan yoziladi.
- Telefon raqami **avtomatik formatlanadi** (`+998 90 123 45 67`).
- Yetkazish hududidan tashqari manzil tanlansa, tugma bloklanadi va sababi tushuntiriladi.
- **Qaytariladigan amallar**: savatchadan taom oʻchirilsa, 6 soniya ichida “Qaytarish” mumkin.
- **Qaytarib boʻlmaydigan amallar** (bekor qilish, rad etish, maʼlumotlarni tiklash) — tasdiqlash oynasi bilan.

## 6. Fikr-mulohaza (feedback)

- Har bir amaldan keyin qisqa bildirishnoma (toast): ✓ yashil — muvaffaqiyat, ⚠ qizil — xato.
- Savatcha belgisi taom qoʻshilganda “sakraydi” — harakat sezildi.
- “Joylashuvimni aniqlash” bosilganda tugma aylanadi va “Aniqlanmoqda…” yoziladi.
- Boʻsh holatlar (savatcha, qidiruv natijasi) — tushuntirish va keyingi qadam tugmasi bilan.

## 7. Qulaylik (Accessibility, WCAG 2.1)

- Butun ilova **klaviatura** bilan boshqariladi; fokus aniq koʻrinadi; “Asosiy qismga oʻtish” havolasi.
- Ikonka-tugmalarda `aria-label`, bildirishnomalar `aria-live` orqali ekran oʻqiydigan dasturlarga yetadi.
- Matn va fon kontrasti AA darajasida; minimal shrift 12 px.
- `prefers-reduced-motion` — harakatga sezgir foydalanuvchilar uchun animatsiyalar oʻchadi.
- `lang` atributi tanlangan tilga qarab oʻzgaradi (ekran oʻqiydigan dastur toʻgʻri talaffuz qiladi).

## 8. Madaniy moslashuv

- Uch til: oʻzbek (lotin, toʻgʻri `ʻ` va `ʼ` belgilari bilan), rus, ingliz. Brauzer tiliga qarab avtomatik tanlanadi.
- Pul birligi va son formati tilga mos: `35 000 soʻm`, `35 000 сум`, `35,000 UZS`.
- Mahalliy menyu (Fargʻona oshi, manti, koʻk choy) va Fargʻona manzillari.
