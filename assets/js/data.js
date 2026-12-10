/* SmartOrder — demo maʼlumotlar va sozlamalar */

const CONFIG = {
  restaurant: { lat: 40.3864, lng: 71.7843 }, // Fargʻona shahri markazi
  maxDistanceKm: 15,     // yetkazish hududi radiusi
  baseDelivery: 5000,    // 2 km gacha
  perKm: 1500,           // 2 km dan keyingi har bir km uchun
  freeKm: 2,
  maxDelivery: 25000,
  minutesPerKm: 3,       // shahar ichida kuryer tezligi (taxminan)
  demoRideMs: 90 * 1000, // demo: kuryer yoʻli 90 soniyada "bosib oʻtiladi"
  storageVersion: 2
};

const CATEGORIES = ["pizza", "burger", "salad", "snack", "national", "drink", "dessert"];

const FOODS = [
  { id: 1, cat: "pizza", price: 35000, emoji: "🍕", rating: 4.8, orders: 320, cook: 18,
    name: { uz: "Margarita pitsa", ru: "Пицца Маргарита", en: "Margherita pizza" },
    desc: { uz: "Pishloq, pomidor va rayhon", ru: "Сыр, томаты и базилик", en: "Cheese, tomato and basil" } },
  { id: 2, cat: "burger", price: 28000, emoji: "🍔", rating: 4.9, orders: 410, cook: 12,
    name: { uz: "Chicken burger", ru: "Чикен бургер", en: "Chicken burger" },
    desc: { uz: "Tovuq goʻshti va maxsus sous", ru: "Курица и фирменный соус", en: "Chicken fillet and signature sauce" } },
  { id: 3, cat: "salad", price: 25000, emoji: "🥗", rating: 4.7, orders: 150, cook: 8,
    name: { uz: "Sezar salati", ru: "Салат Цезарь", en: "Caesar salad" },
    desc: { uz: "Yangi koʻkatlar, tovuq va sous", ru: "Свежая зелень, курица и соус", en: "Fresh greens, chicken and dressing" } },
  { id: 4, cat: "pizza", price: 40000, emoji: "🍕", rating: 4.9, orders: 290, cook: 18,
    name: { uz: "Pepperoni pitsa", ru: "Пицца Пепперони", en: "Pepperoni pizza" },
    desc: { uz: "Pepperoni va mozzarella", ru: "Пепперони и моцарелла", en: "Pepperoni and mozzarella" } },
  { id: 5, cat: "snack", price: 12000, emoji: "🍟", rating: 4.6, orders: 380, cook: 6,
    name: { uz: "Kartoshka fri", ru: "Картофель фри", en: "French fries" },
    desc: { uz: "Qarsildoq oltin kartoshka", ru: "Хрустящий золотистый картофель", en: "Crispy golden fries" } },
  { id: 6, cat: "drink", price: 8000, emoji: "🥤", rating: 4.6, orders: 450, cook: 1,
    name: { uz: "Coca-Cola 0,5 L", ru: "Coca-Cola 0,5 л", en: "Coca-Cola 0.5 L" },
    desc: { uz: "Sovuq ichimlik", ru: "Холодный напиток", en: "Chilled soft drink" } },
  { id: 7, cat: "national", price: 32000, emoji: "🍛", rating: 4.9, orders: 360, cook: 10,
    name: { uz: "Fargʻona oshi", ru: "Ферганский плов", en: "Fergana plov" },
    desc: { uz: "Anʼanaviy oʻzbek oshi, qazi bilan", ru: "Традиционный узбекский плов с казы", en: "Traditional Uzbek plov with kazy" } },
  { id: 8, cat: "dessert", price: 18000, emoji: "🍰", rating: 4.7, orders: 140, cook: 4,
    name: { uz: "Shokoladli desert", ru: "Шоколадный десерт", en: "Chocolate dessert" },
    desc: { uz: "Yumshoq va shirin", ru: "Нежный и сладкий", en: "Soft and rich" } },
  { id: 9, cat: "national", price: 27000, emoji: "🌯", rating: 4.8, orders: 270, cook: 9,
    name: { uz: "Lavash", ru: "Лаваш", en: "Lavash wrap" },
    desc: { uz: "Mol goʻshti va sabzavotlar", ru: "Говядина и овощи", en: "Beef and vegetables" } },
  { id: 10, cat: "national", price: 30000, emoji: "🥟", rating: 4.8, orders: 210, cook: 20,
    name: { uz: "Manti (5 dona)", ru: "Манты (5 шт.)", en: "Manti (5 pcs)" },
    desc: { uz: "Bugʻda pishirilgan goʻshtli manti", ru: "Манты на пару с мясом", en: "Steamed meat dumplings" } },
  { id: 11, cat: "drink", price: 6000, emoji: "🍵", rating: 4.9, orders: 300, cook: 3,
    name: { uz: "Koʻk choy", ru: "Зелёный чай", en: "Green tea" },
    desc: { uz: "Choynakda, issiq", ru: "Горячий, в чайнике", en: "Hot, served in a teapot" } },
  { id: 12, cat: "salad", price: 24000, emoji: "🥒", rating: 4.6, orders: 120, cook: 7,
    name: { uz: "Grek salati", ru: "Греческий салат", en: "Greek salad" },
    desc: { uz: "Pomidor, bodring, feta pishlogʻi", ru: "Томаты, огурцы, сыр фета", en: "Tomato, cucumber and feta" } }
];

/* Namunaviy buyurtmalar — faqat birinchi ochilganda yoki "tiklash" bosilganda yuklanadi */
function buildSeedOrders() {
  const now = Date.now();
  const H = 3600 * 1000, M = 60 * 1000, D = 24 * H;
  const people = [
    ["Ali Karimov", "+998 90 111 22 33", "Mustaqillik koʻchasi, 15", 40.3893, 71.7781],
    ["Malika Saidova", "+998 91 222 33 44", "Al-Fargʻoniy koʻchasi, 42", 40.3790, 71.7915],
    ["Javohir Toʻrayev", "+998 93 333 44 55", "Murabbiylar koʻchasi, 7", 40.3950, 71.7960],
    ["Zarina Valiyeva", "+998 94 444 55 66", "Qirguli mavzesi, 12-uy", 40.3702, 71.7700],
    ["Sardor Rahimov", "+998 95 555 66 77", "Margʻilon yoʻli, 88", 40.4010, 71.7640],
    ["Dilnoza Ergasheva", "+998 97 666 77 88", "Yangi Fargʻona, 3-uy", 40.3765, 71.8050],
    ["Bekzod Nazarov", "+998 99 777 88 99", "Ahmad Yassaviy koʻchasi, 21", 40.3920, 71.7865]
  ];
  // [kishi, taomlar, holat, necha vaqt oldin]
  const plan = [
    [0, [[1, 1], [6, 1]], "new", 6 * M],
    [1, [[2, 2], [5, 1]], "cooking", 14 * M],
    [2, [[7, 1], [11, 1]], "delivering", 26 * M],
    [3, [[4, 1]], "done", 2 * H],
    [4, [[10, 1], [11, 2]], "done", D + 3 * H],
    [5, [[3, 1], [8, 1]], "done", D + 7 * H],
    [6, [[9, 2], [6, 2]], "done", 2 * D + 2 * H],
    [0, [[7, 2]], "cancelled", 2 * D + 5 * H],
    [1, [[1, 1], [4, 1], [6, 2]], "done", 3 * D + 4 * H],
    [2, [[2, 1], [5, 2]], "done", 4 * D + 1 * H],
    [3, [[12, 1], [11, 1]], "done", 4 * D + 6 * H],
    [4, [[7, 1], [9, 1]], "done", 5 * D + 2 * H],
    [5, [[10, 2]], "done", 6 * D + 3 * H],
    [6, [[1, 2], [6, 2]], "done", 6 * D + 8 * H]
  ];
  return plan.map(([p, items, status, ago], i) => {
    const [name, phone, address, lat, lng] = people[p];
    const createdAt = now - ago;
    return makeOrder({
      id: "SO-" + String(1250 - i),
      name, phone, address, lat, lng,
      items: items.map(([id, q]) => ({ id, q, price: FOODS.find((f) => f.id === id).price })),
      payment: i % 3 === 0 ? "card" : "cash",
      note: "",
      createdAt,
      status,
      seed: true
    });
  });
}
