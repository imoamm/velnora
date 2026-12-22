// ─────────────────────────────────────────────────────────────────────────────
// DATA PRODUK VELNORA
// Gambar ada di /public/images (path berawalan "/" dilayani langsung oleh Vite).
// Setiap produk punya `variants` (ukuran ml → gambar & harga). Ukuran ditulis persis
// seperti pada gambar/kemasan, mis. "50ml" dan "100ml".
// ─────────────────────────────────────────────────────────────────────────────
const IMG = "/images/products";

export const BRANDS = [
  { name: "Mykonos", tagline: "Ketenangan Mediterania dalam sebotol.", image: "/images/brands/mykonos.webp" },
  { name: "Scarlett", tagline: "Tegas, floral, tak terlupakan.", image: "/images/brands/scarlett.webp" },
  { name: "Velixir", tagline: "Akord langka, eliksir modern.", image: "/images/brands/velixir.webp" },
];

// ── HARGA: PLACEHOLDER — ganti dengan harga asli ─────────────────────────────
// Mykonos 50ml = Rp139.000 (dari judul listing Coconut Dreams). Selebihnya (termasuk Scarlett 30ml) perkiraan.
const PRICE = {
  Mykonos: { "50ml": 139000, "100ml": 189000 },
  Velixir: { "5ml": 45000, "10ml": 75000, "100ml": 225000 },
  Scarlett: { "30ml": 99000 }, // PLACEHOLDER — ganti dengan harga asli Scarlett 30ml
};

// ── KAMUS ISTILAH AROMA: istilah asli (Inggris) → [tampilan Indonesia, keluarga aroma untuk filter] ──
const TERMS = {
  // notes Mykonos
  jasmine: ["Melati", "Floral"], "burnt cinnamon": ["Kayu Manis Bakar", "Rempah"], myrrh: ["Mur", "Amber"],
  violet: ["Violet", "Floral"], musk: ["Musk", "Musk"], rose: ["Mawar", "Floral"], vanilla: ["Vanila", "Manis"],
  "orange blossom": ["Bunga Jeruk", "Floral"], "pink pepper": ["Lada Merah Muda", "Rempah"], cloves: ["Cengkih", "Rempah"],
  nutmeg: ["Pala", "Rempah"], orchid: ["Anggrek", "Floral"], coffee: ["Kopi", "Gourmand"],
  "mandarin orange": ["Jeruk Mandarin", "Citrus"], lemon: ["Lemon", "Citrus"], lavender: ["Lavender", "Aromatik"],
  pear: ["Pir", "Buah"], grapefruit: ["Grapefruit", "Citrus"], bergamot: ["Bergamot", "Citrus"],
  "violet leaf": ["Daun Violet", "Hijau"], "cookie dough": ["Adonan Kue", "Gourmand"], caramel: ["Karamel", "Manis"],
  coconut: ["Kelapa", "Manis"], "aloe vera": ["Lidah Buaya", "Segar"], "lily of the valley": ["Lili Lembah", "Floral"],
  ginger: ["Jahe", "Rempah"], cardamom: ["Kapulaga", "Rempah"], pineapple: ["Nanas", "Buah"],
  "poached peach creme": ["Krim Persik Rebus", "Buah"], "cherry nectar": ["Nektar Ceri", "Buah"],
  "black cherry": ["Ceri Hitam", "Buah"], saffron: ["Saffron", "Rempah"], mango: ["Mangga", "Buah"],
  "italian lemon": ["Lemon Italia", "Citrus"], rhubarb: ["Rhubarb", "Buah"], peony: ["Peoni", "Floral"],
  lychee: ["Leci", "Buah"], "red fruits": ["Buah Merah", "Buah"], "black tea": ["Teh Hitam", "Aromatik"],
  lime: ["Jeruk Nipis", "Citrus"], orange: ["Jeruk", "Citrus"], blackcurrant: ["Blackcurrant", "Buah"],
  // karakter aroma Velixir
  amber: ["Amber", "Amber"], sweet: ["Manis", "Manis"], woody: ["Kayu", "Kayu"], earthy: ["Tanah", "Kayu"],
  floral: ["Floral", "Floral"], fresh: ["Segar", "Segar"], aromatic: ["Aromatik", "Aromatik"], spicy: ["Rempah", "Rempah"],
  citrus: ["Citrus", "Citrus"], musky: ["Musk", "Musk"], "white floral": ["Bunga Putih", "Floral"], fruity: ["Buah", "Buah"],
  powdery: ["Bedak", "Bedak"], green: ["Hijau", "Hijau"], herbal: ["Herbal", "Aromatik"], aldehydic: ["Aldehida", "Bedak"],
  gourmand: ["Gourmand", "Gourmand"], marine: ["Laut", "Segar"],
};
const parse = (src) => src.split(",").map((t) => t.trim()).filter(Boolean).map((t) => {
  const e = TERMS[t.toLowerCase()];
  if (!e) throw new Error(`Istilah aroma belum ada di kamus TERMS: "${t}"`);
  return e;
});
const list = (a) => (a.length < 2 ? a.join("") : a.length === 2 ? a.join(" dan ") : `${a.slice(0, -1).join(", ")}, dan ${a.at(-1)}`);

// build(brand, folder, labelNotes, kalimatDeskripsi)(id, nama, "notes asli", [[ukuran, file]], opsi)
const build = (brand, folder, notesLabel, phrase) => (id, name, src, sizes, extra = {}) => {
  const terms = parse(src), notes = terms.map((t) => t[0]);
  const variants = sizes
    .map(([size, file]) => ({ size, price: PRICE[brand][size], image: `${IMG}/${folder}/${file}.webp` }))
    .sort((a, b) => parseInt(a.size) - parseInt(b.size));
  return {
    id, name, brand, category: extra.category || "Unisex", notes, notesLabel,
    fragrance: [...new Set(terms.map((t) => t[1]))], description: phrase(name, notes),
    variants, sizes: variants.map((v) => v.size), price: Math.min(...variants.map((v) => v.price)), image: variants[0].image,
    best: extra.best, isNew: extra.isNew,
  };
};
const m = build("Mykonos", "mykonos", "Notes Utama", (n, notes) => `Mykonos ${n} menghadirkan ${list(notes)} sebagai karakter aroma utamanya.`);
const sc = build("Scarlett", "scarlett", "Karakter Aroma", (n, notes) => `Scarlett ${n} bernuansa ${list(notes.map((x) => x.toLowerCase()))}.`);
const v = build("Velixir", "velixir", "Karakter Aroma", (n, notes) => `Velixir ${n} bernuansa ${list(notes.map((x) => x.toLowerCase()))}.`);

const MYKONOS = [
  m(101, "Aphrodite", "Jasmine, Burnt Cinnamon, Myrrh", [["50ml", "aphrodite-50ml"]]),
  m(102, "Baby Love", "Violet, Musk, Rose", [["50ml", "baby-love-50ml"]]),
  m(103, "Black Opera", "Vanilla, Orange Blossom, Pink Pepper", [["100ml", "black-opera-100ml"]]),
  m(104, "Bonfire Vanilla", "Cloves, Nutmeg, Pink Pepper", [["50ml", "bonfire-vanilla-50ml"]], { best: true }),
  m(105, "Cafe Drops", "Orchid, Jasmine, Coffee", [["50ml", "cafe-drops-50ml"]]),
  m(106, "California Signature", "Mandarin Orange, Lemon", [["50ml", "california-signature-50ml"]]),
  m(107, "California Blue", "Lavender, Pear, Grapefruit", [["50ml", "california-blue-50ml"], ["100ml", "california-blue-edp-100ml"]]),
  m(108, "California Club", "Bergamot, Lemon, Violet Leaf", [["50ml", "california-club"]], { category: "Pria" }),
  m(109, "Caramel Fudge Cookie", "Cookie Dough, Caramel, Vanilla", [["50ml", "caramel-fudge-cookie-50ml"]]),
  m(110, "Coconut Dreams", "Coconut, Aloe Vera, Lily of the Valley", [["50ml", "coconut-dreams-50ml"]]),
  m(111, "Conquer", "Bergamot, Ginger, Cardamom", [["50ml", "conquer-50ml"], ["100ml", "conquer-100ml"]]),
  m(112, "Constantine", "Cardamom, Violet Leaf, Pineapple", [["50ml", "constantine-50ml"]]),
  m(113, "Crimson", "Poached Peach Creme, Cherry Nectar, Bergamot", [["100ml", "crimson-100ml"]]),
  m(114, "Dark Secret", "Black Cherry, Saffron, Bergamot", [["100ml", "dark-secret-100ml"]]),
  m(115, "Dreamscape", "Mango, Italian Lemon, Rhubarb", [["50ml", "dreamscape-50ml"], ["100ml", "dreamscape-100ml"]]),
  m(116, "Enchanted", "Mandarin Orange, Peony, Rose", [["50ml", "enchanted-50ml"], ["100ml", "enchanted-100ml"]]),
  m(117, "Hawaiian Crush", "Lychee, Red Fruits, Black Tea", [["50ml", "hawaiian-crush-50ml"]]),
  m(118, "Imperium", "Lime, Bergamot, Mandarin Orange", [["100ml", "empire-100ml"]]),
  m(119, "Inception", "Bergamot, Ginger, Orange", [["100ml", "inception-100ml"]]),
  m(120, "Inferno", "Blackcurrant, Bergamot, Grapefruit", [["100ml", "inferno-100ml"]], { isNew: true }),
];

const VELIXIR = [
  v(201, "Adonis", "Vanilla, amber, sweet, woody", [["100ml", "adonis"]]),
  v(202, "Aphrodite", "Woody, earthy, floral, fresh", [["100ml", "aphrodite"]], { category: "Wanita" }),
  v(203, "Apollo", "Aromatic, woody, fresh, spicy", [["100ml", "apollo"]]),
  v(204, "Ares", "Woody, citrus, amber, musky", [["100ml", "ares"]]),
  v(205, "Artemis", "Woody, white floral, sweet, fruity", [["100ml", "artemis"]]),
  v(206, "Asteria", "Citrus, powdery, white floral", [["10ml", "asteria-10ml"]]),
  v(207, "Athena", "Powdery, floral, rose, woody", [["100ml", "athena"]]),
  v(208, "Comus", "Citrus, woody, powdery, aromatic", [["100ml", "comus"]], { isNew: true }),
  v(209, "Concordia", "Citrus, fresh, spicy, green", [["100ml", "concordia"]]),
  v(210, "Demeter", "Aromatic, woody, herbal, musky", [["5ml", "demeter-5ml"]]),
  v(211, "Ether", "Powdery, musky, aldehydic, floral", [["100ml", "ether"]]),
  v(212, "Galatea", "Sweet, gourmand, caramel, vanilla", [["100ml", "galatea"]]),
  v(213, "Harmonia", "Woody, rose, floral, green", [["5ml", "harmonia-5ml"]]),
  v(214, "Helios", "Woody, marine, green, fruity", [["100ml", "helios"]], { best: true }),
  v(215, "Hera", "Powdery, woody, citrus, lavender", [["100ml", "hera"]]),
  v(216, "Icarus", "Fruity, citrus, musky, woody", [["100ml", "icarus"]], { isNew: true }),
  v(217, "Narcisus", "Citrus, fresh, white floral", [["100ml", "narcisus"]], { isNew: true }),
  v(218, "Nyx", "Woody, amber, powdery, spicy", [["100ml", "nyx"]], { isNew: true }),
  v(219, "Himeros", "Woody, green, citrus, spicy", [["100ml", "himeros"]], { isNew: true }),
  v(220, "Uranus", "Citrus, spicy, aromatic, earthy", [["100ml", "uranus"]], { isNew: true }),
];

const SCARLETT = [
  sc(301, "Banana Fusion", "Powdery, musky, vanilla, sweet", [["30ml", "banana-fusion-30ml"]]),
  sc(302, "Biru Samudra", "Musky, citrus, powdery, floral", [["30ml", "biru-samudra-30ml"]]),
  sc(303, "Caramel Latte", "Sweet, vanilla, amber, caramel", [["30ml", "caramel-latte-30ml"]]),
  sc(304, "Cotton Hug", "Powdery, sweet, floral, musky", [["30ml", "cotton-hug-30ml"]]),
  sc(305, "Desert Lumina", "Vanilla, sweet, caramel, woody", [["30ml", "desert-lumina-30ml"]]),
  sc(306, "Dreamy", "Citrus, white floral, sweet, vanilla", [["30ml", "dreamy-30ml"]]),
  sc(307, "Euphoria", "Fruity, sweet, citrus, vanilla", [["30ml", "euphoria-30ml"]]),
  sc(308, "Garden of Whisper", "White floral, fruity, sweet, woody", [["30ml", "garden-of-whisper-30ml"]]),
  sc(309, "Golden Elixir", "Vanilla, woody, amber, musky", [["30ml", "golden-elixir-30ml"]]),
  sc(310, "Jolly", "Woody, citrus, powdery, sweet", [["30ml", "jolly-30ml"]]),
  sc(311, "La Foret Fairy", "Fruity, sweet, fresh, floral", [["30ml", "la-foret-fairy-30ml"]]),
  sc(312, "Passionate", "Musky, amber, woody, green", [["30ml", "passionate-30ml"]]),
  sc(313, "Pistachio Crush", "Fresh, spicy, aromatic, vanilla", [["30ml", "pistachio-crush-30ml"]]),
  sc(314, "Purple Kiss", "Vanilla, sweet, floral, rose", [["30ml", "purple-kiss-30ml"]]),
  sc(315, "Safa Ather", "Fruity, green, sweet, woody", [["30ml", "safa-ather-30ml"]], { isNew: true }),
  sc(316, "Sahara Mirage", "Woody, white floral, fruity", [["30ml", "sahara-mirage-30ml"]]),
  sc(317, "Sweet Memories", "Amber, musky, sweet, white floral", [["30ml", "sweet-memories-30ml"]]),
  sc(318, "Sweetie Love", "Amber, sweet, musky, fruity", [["30ml", "sweetie-love-30ml"]]),
  sc(319, "Tea Amor", "White floral, musky, powdery, sweet", [["30ml", "tea-amor-30ml"]]),
  sc(320, "Velvet Rouge", "White floral, sweet, vanilla, musky", [["30ml", "velvet-rouge-30ml"]], { best: true }),
];

// Mykonos, Scarlett & Velixir selang-seling supaya halaman Belanja terlihat bervariasi.
const BRAND_LISTS = [MYKONOS, SCARLETT, VELIXIR];
const mixed = [];
for (let i = 0; i < Math.max(...BRAND_LISTS.map((l) => l.length)); i++) BRAND_LISTS.forEach((l) => l[i] && mixed.push(l[i]));
export const PRODUCTS = mixed;

export const findVariant = (p, size) => p.variants.find((x) => x.size === size) || p.variants[0];
