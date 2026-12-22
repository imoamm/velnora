// ─────────────────────────────────────────────────────────────────────────────
// VELNORA — generator situs statis
//   npm install        (sekali saja)
//   npm run build      (jalankan setiap kali produk/pengaturan berubah)
//
// Menulis: semua halaman .html, produk/*.html, sitemap.xml, robots.txt,
//          js/data.js, js/icons.js, fonts/, css/style.css
// Sumber data produk: products.mjs · Pengaturan: site.config.mjs
// ─────────────────────────────────────────────────────────────────────────────
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { SITE, WHATSAPP_NUMBER, CS_PHONE_DISPLAY, CS_PHONE_E164, EMAIL, SOCIAL, SHIPPING, PAYMENT_METHODS, CONSULT_URL } from "./site.config.mjs";
import { PRODUCTS as RAW, BRANDS as RAW_BRANDS } from "./products.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, "..");
const require = createRequire(import.meta.url);
const write = (rel, data) => { const f = path.join(ROOT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, data); };
const today = new Date().toISOString().slice(0, 10);

// ── 1. Data produk: tambah slug & URL, jadikan path gambar relatif ───────────
const rel = (p) => p.replace(/^\//, "");
const slugify = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const seen = new Set();
const PRODUCTS = RAW.map((p) => {
  const slug = slugify(`${p.brand} ${p.name}`);
  if (seen.has(slug)) throw new Error(`Slug ganda: ${slug}`);
  seen.add(slug);
  return { ...p, slug, url: `produk/${slug}.html`, image: rel(p.image), variants: p.variants.map((v) => ({ ...v, image: rel(v.image) })) };
});
const BRANDS = RAW_BRANDS.map((b) => ({ ...b, image: rel(b.image) }));

// ── 2. Ikon (lucide) → js/icons.js ───────────────────────────────────────────
const ICON_NAMES = ["heart", "shopping-bag", "menu", "x", "message-circle", "arrow-right", "eye", "minus", "plus", "trash-2", "check", "copy", "lock", "shield-check", "truck", "rotate-ccw", "clock", "scan-search", "spray-can", "instagram", "facebook", "chevron-down"];
const icons = {};
for (const n of ICON_NAMES) {
  const svg = fs.readFileSync(path.join(here, "node_modules/lucide-static/icons", `${n}.svg`), "utf8");
  icons[n] = svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>[\s\S]*$/, "").replace(/\s*\n\s*/g, "");
}
write("js/icons.js", `/* Dibuat otomatis oleh _build/build.mjs — ikon Lucide (ISC License). */\n(function (r, f) { if (typeof module === "object" && module.exports) module.exports = f(); else r.VLN_ICONS = f(); })(typeof self !== "undefined" ? self : this, function () {\n  return ${JSON.stringify(icons, null, 2)};\n});\n`);
const T = require(path.join(ROOT, "js/templates.js"));
const { idr, esc, icon } = T;

// ── 3. js/data.js ────────────────────────────────────────────────────────────
const clientProducts = PRODUCTS.map(({ id, slug, url, name, brand, category, notes, notesLabel, fragrance, description, variants, sizes, price, image, best, isNew }) =>
  ({ id, slug, url, name, brand, category, notes, notesLabel, fragrance, description, variants, sizes, price, image, ...(best ? { best: true } : {}), ...(isNew ? { isNew: true } : {}) }));
write("js/data.js", `/* Dibuat otomatis oleh _build/build.mjs dari _build/products.mjs dan _build/site.config.mjs — jangan edit manual. */\nwindow.VELNORA = ${JSON.stringify({
  config: { whatsapp: WHATSAPP_NUMBER, csPhone: CS_PHONE_DISPLAY, consultUrl: CONSULT_URL, shipping: SHIPPING, payments: PAYMENT_METHODS },
  brands: BRANDS, products: clientProducts,
})};\n`);

// ── 4. Konten bersama ────────────────────────────────────────────────────────
const FAQ = [
  ["Bagaimana cara memesan?", "Pilih parfum dan ukuran, masukkan ke keranjang, lalu isi data pengiriman dan buat pesanan. Admin akan menghubungi Anda melalui WhatsApp untuk konfirmasi stok dan detail pembayaran."],
  ["Metode pembayaran apa yang tersedia?", `${PAYMENT_METHODS.map((m) => m.label).join(" dan ")}. Detail pembayaran dikirim admin melalui WhatsApp setelah pesanan dikonfirmasi, jadi tidak ada pembayaran yang dipotong saat Anda membuat pesanan.`],
  ["Berapa ongkos kirim dan lama pengirimannya?", `Gratis ongkir untuk belanja minimal ${idr(SHIPPING.freeOver)}; di bawah itu ongkos kirim ${idr(SHIPPING.flatFee)}. Estimasi tiba ${SHIPPING.eta} setelah pembayaran diterima.`],
  ["Apakah parfum Velnora original?", "Ya, semua produk yang kami jual adalah original dari brand resminya."],
  ["Bisakah saya mengembalikan produk?", "Produk yang belum dibuka dapat dikembalikan dalam 7 hari setelah diterima."],
  ["Bagaimana cara menghubungi CS?", `Hubungi customer service kami melalui WhatsApp di ${CS_PHONE_DISPLAY}.`],
];
const faqHTML = () => `<div class="border-t border-line">${FAQ.map(([q, a]) => `
  <details class="group border-b border-line py-5">
    <summary class="flex cursor-pointer list-none items-center justify-between gap-4"><span class="font-serif text-xl md:text-2xl">${esc(q)}</span>${icon("chevron-down", 20, "shrink-0 text-mute transition-transform duration-300 group-open:rotate-180")}</summary>
    <p class="mt-3 max-w-xl text-sm leading-relaxed text-mute">${esc(a)}</p>
  </details>`).join("")}</div>`;
const faqLD = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };

const BASE_PATH = new URL(SITE.url).pathname.replace(/\/$/, "") + "/"; // "/velnora/" di GitHub Pages, "/" di domain sendiri
const abs = (p) => `${SITE.url}/${p.replace(/^\//, "")}`;
const NAV = [["Beranda", "index.html"], ["Belanja", "shop.html"], ["Brand", "brands.html"], ["Tentang", "about.html"]];
const OG_IMAGE = abs("og-image.jpg");
const banner = idr(SHIPPING.freeOver).replace(/\s/g, "");

// Tombol dengan efek magnetik (tampilan sama dengan AnimatedButton versi React)
const btn = ({ href, label, variant = "solid", ext = false, cls = "", wrap = "" }) =>
  `<div class="mag ${wrap}"><a href="${href}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ""} class="btn btn-${variant} ${cls}">${label}</a></div>`;
const CONSULT_LINK = (extra) => `<a href="${CONSULT_URL}" target="_blank" rel="noopener noreferrer" class="${extra}">`;

// ── 5. Layout halaman ────────────────────────────────────────────────────────
function layout({ base = "", file, title, description, noindex = false, ogImage = OG_IMAGE, ogAlt = "VELNORA — parfum pilihan", ogType = "website", ld = [], scripts = [], main, active, home = false, preloadImg }) {
  const canonical = file === "index.html" ? `${SITE.url}/` : `${SITE.url}/${file}`;
  const jsons = ld.map((o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`).join("\n");
  const navLinks = NAV.map(([l, to]) => `<a href="${base}${to}" class="nav-link"${active === to ? ' aria-current="page"' : ""}>${l}</a>`).join("\n          ");
  const mobile = [...NAV, ["Kontak", "contact.html"]].map(([l, to], i) => `<div class="m-link" style="--i:${i}"><a href="${base}${to}">${l}</a></div>`).join("\n      ");
  const iconLink = "relative transition-transform hover:scale-110 hover:text-accent";
  const preloader = SITE.preloader && home;
  return `<!doctype html>
<html lang="id" data-base="${base}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="${noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large"}">
${noindex ? "" : `<link rel="canonical" href="${canonical}">\n`}<meta name="theme-color" content="#F7F4EE">
<link rel="icon" href="${base}favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${base}apple-touch-icon.png">
<meta property="og:site_name" content="${SITE.name}">
<meta property="og:locale" content="id_ID">
<meta property="og:type" content="${ogType}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${ogImage}">
<meta property="og:image:alt" content="${esc(ogAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${ogImage}">
<link rel="preload" href="${base}fonts/inter-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${base}fonts/cormorant-garamond-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
${preloadImg ? `<link rel="preload" as="image" href="${base}${preloadImg}" fetchpriority="high">\n` : ""}<script>document.documentElement.classList.add("js");${preloader ? `try{if(!sessionStorage.getItem("vln-pre")){sessionStorage.setItem("vln-pre","1");document.documentElement.classList.add("pre")}}catch(e){}` : ""}</script>
<link rel="stylesheet" href="${base}css/style.css">
${jsons}
</head>
<body>
<a href="#main" class="sr-only-link">Lewati ke konten</a>
${preloader ? `<div id="preloader" aria-hidden="true">
  <div class="flex font-serif text-4xl tracking-[.3em] md:text-6xl">${"VELNORA".split("").map((c, i) => `<span class="ch" style="--i:${i}">${c}</span>`).join("")}</div>
  <div class="bar"></div>
</div>
` : ""}<div class="bg-ink py-2 text-center text-[11px] tracking-[.2em] text-ivory">GRATIS ONGKIR UNTUK PESANAN DI ATAS ${banner}</div>
<header class="site-header">
  <div class="wrap flex items-center justify-between">
    <a href="${base}index.html" class="font-serif text-2xl tracking-[.3em]" aria-label="VELNORA — beranda">VELNORA</a>
    <nav aria-label="Navigasi utama" class="hidden gap-6 text-sm md:flex lg:gap-10">
          ${navLinks}
    </nav>
    <div class="flex items-center gap-5">
      ${CONSULT_LINK("hidden items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm text-ivory transition-colors hover:bg-accent md:inline-flex")}${icon("message-circle", 16)}<span class="lg:hidden">Konsultasi</span><span class="hidden lg:inline">Konsultasi Sekarang</span></a>
      <a href="${base}wishlist.html" aria-label="Favorit" class="${iconLink}">${icon("heart", 20)}<span class="badge" data-wish-count hidden></span></a>
      <a href="${base}cart.html" aria-label="Keranjang" class="${iconLink}">${icon("shopping-bag", 20)}<span class="badge" data-cart-count hidden></span></a>
      <button type="button" id="menu-open" aria-label="Menu" aria-expanded="false" aria-controls="mobile-menu" class="md:hidden">${icon("menu", 22)}</button>
    </div>
  </div>
</header>
<div id="mobile-menu" class="mobile-menu" inert>
  <button type="button" id="menu-close" aria-label="Tutup" class="self-end">${icon("x", 26)}</button>
  <nav aria-label="Navigasi seluler" class="mt-10 flex flex-col gap-6 font-serif text-5xl">
      ${mobile}
  </nav>
  ${CONSULT_LINK("mt-auto flex items-center justify-center gap-2 rounded-full bg-ink px-7 py-4 text-sm text-ivory")}${icon("message-circle", 18)} Konsultasi Sekarang</a>
</div>
<main id="main">
${main}
</main>
<footer class="mt-32 bg-sand">
  <div class="wrap grid gap-10 py-16 md:grid-cols-4">
    <div class="md:col-span-2">
      <p class="font-serif text-3xl tracking-[.3em]">VELNORA</p>
      <p class="mt-3 text-sm text-mute">Temukan Aroma Khas Anda.</p>
    </div>
    <nav aria-label="Brand" class="space-y-2 text-sm">
      <p class="text-xs uppercase tracking-[.2em] text-mute">Brand</p>
      ${BRANDS.map((b) => `<a class="block hover:text-accent" href="${base}shop.html?brand=${b.name}">${b.name}</a>`).join("\n      ")}
    </nav>
    <nav aria-label="Bantuan" class="space-y-2 text-sm">
      <p class="text-xs uppercase tracking-[.2em] text-mute">Bantuan</p>
      ${[["Belanja", "shop.html"], ["Tentang", "about.html"], ["Kontak", "contact.html"], ["Keranjang", "cart.html"]].map(([l, to]) => `<a class="block hover:text-accent" href="${base}${to}">${l}</a>`).join("\n      ")}
      <a class="block pt-2 hover:text-accent" href="https://wa.me/${WHATSAPP_NUMBER}" target="_blank" rel="noopener noreferrer"><span class="block text-xs text-mute">CS WhatsApp</span>${CS_PHONE_DISPLAY}</a>
    </nav>
  </div>
  <p class="border-t border-line py-5 text-center text-xs text-mute">© <span data-year>${new Date().getFullYear()}</span> VELNORA. Seluruh hak cipta dilindungi.</p>
</footer>
${["data.js", "icons.js", "templates.js", "app.js", ...scripts].map((s) => `<script src="${base}js/${s}" defer></script>`).join("\n")}
</body>
</html>
`;
}

const eyebrow = (k, t, to, base = "") => `
      <div data-reveal class="mb-10 flex items-end justify-between">
        <div><p class="text-xs uppercase tracking-[.3em] text-accent">${k}</p><h2 class="mt-2 font-serif text-4xl md:text-5xl">${t}</h2></div>
        ${to ? `<a href="${base}${to}" class="flex items-center gap-1 text-sm hover:text-accent">Lihat semua ${icon("arrow-right", 14)}</a>` : ""}
      </div>`;
const grid = (list, base = "") => T.gridHTML(list, base);
const pages = []; // untuk sitemap

// ── 6. Beranda ───────────────────────────────────────────────────────────────
const FAMILIES = [
  { name: "Segar & Citrus", aroma: ["Citrus", "Segar"], desc: "Ringan, bersih, dan menyegarkan. Pas untuk siang hari, kantor, dan cuaca panas.", tags: ["Bergamot", "Lemon", "Jeruk"] },
  { name: "Floral", aroma: ["Floral"], desc: "Lembut dan elegan, dari mawar hingga bunga putih. Cocok untuk acara santai maupun formal.", tags: ["Mawar", "Melati", "Bunga Putih"] },
  { name: "Manis & Gourmand", aroma: ["Manis", "Gourmand"], desc: "Hangat dan menggoda dengan kesan vanila dan karamel. Nyaman untuk sore hingga malam.", tags: ["Vanila", "Karamel", "Kopi"] },
  { name: "Kayu & Amber", aroma: ["Kayu", "Amber"], desc: "Dalam dan berkarakter, memberi kesan tenang dan percaya diri. Cocok untuk malam dan acara penting.", tags: ["Kayu", "Amber", "Rempah"] },
  { name: "Musk & Bedak", aroma: ["Musk", "Bedak"], desc: "Lembut seperti wangi bersih di kulit. Nyaman dipakai seharian.", tags: ["Musk", "Bedak", "Bunga Putih"] },
];
const TIPS = [
  ["clock", "Kenali momen pemakaian", "Aroma segar dan ringan cocok untuk siang dan kantor. Yang hangat dan pekat lebih pas untuk malam atau acara spesial."],
  ["scan-search", "Baca karakter aromanya", "Di halaman tiap produk, lihat bagian Karakter Aroma atau Notes Utama untuk membayangkan seperti apa wanginya."],
  ["spray-can", "Beri waktu di kulit", "Aroma berkembang setelah 15–30 menit. Semprot di nadi, jangan digosok, lalu rasakan tahap akhirnya."],
];
const famCount = (aroma) => PRODUCTS.filter((p) => aroma.some((a) => p.fragrance.includes(a))).length;
const guideHTML = () => `
      <div data-reveal="stagger" class="grid gap-4 md:grid-cols-3 md:gap-6">
        ${FAMILIES.map((f) => `<a href="shop.html?aroma=${encodeURIComponent(f.aroma.join(","))}" class="group flex flex-col rounded-2xl border border-line bg-white p-6 transition-shadow duration-500 hover:shadow-xl md:p-8">
          <h3 class="font-serif text-2xl">${f.name}</h3>
          <p class="mt-2 flex-1 text-sm leading-relaxed text-mute">${f.desc}</p>
          <div class="mt-5 flex flex-wrap gap-2">${f.tags.map((t) => `<span class="rounded-full bg-sand px-3 py-1 text-xs text-mute">${t}</span>`).join("")}</div>
          <p class="mt-5 flex items-center gap-1 border-t border-line pt-4 text-sm group-hover:text-accent">Lihat ${famCount(f.aroma)} parfum ${icon("arrow-right", 14, "transition-transform group-hover:translate-x-1")}</p>
        </a>`).join("\n        ")}
        <div class="flex flex-col justify-between rounded-2xl bg-ink p-6 text-ivory md:p-8">
          <div>
            <h3 class="font-serif text-2xl">Masih bingung?</h3>
            <p class="mt-2 text-sm leading-relaxed text-ivory/70">Ceritakan selera dan acara Anda. Kami bantu pilihkan aroma yang paling cocok.</p>
          </div>
          ${CONSULT_LINK("mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-ivory px-6 py-3 text-sm text-ink transition-colors hover:bg-accent hover:text-white")}${icon("message-circle", 16)} Konsultasi Sekarang</a>
        </div>
      </div>
      <div data-reveal="stagger" class="mt-10 grid gap-8 border-t border-line pt-10 md:grid-cols-3">
        ${TIPS.map(([ic, t, s], i) => `<div class="flex gap-4">
          <span class="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-white text-accent">${icon(ic, 18)}</span>
          <div><p class="text-xs uppercase tracking-[.2em] text-mute">Langkah ${i + 1}</p><h3 class="mt-1 font-serif text-xl">${t}</h3><p class="mt-1 text-sm leading-relaxed text-mute">${s}</p></div>
        </div>`).join("\n        ")}
      </div>`;

const homeMain = `
<div>
  <section class="wrap grid min-h-[85vh] items-center gap-10 py-10 md:grid-cols-2">
    <div>
      <p class="hero-fade mb-6 text-xs uppercase tracking-[.3em] text-mute" style="animation-delay:var(--d)">Velnora Parfum</p>
      <h1 class="font-serif text-5xl leading-[.95] md:text-7xl lg:text-8xl">
        ${["TEMUKAN", "AROMA", "KHAS", "ANDA."].map((w, i) => `<span class="block overflow-hidden"><span class="hero-word" style="--i:${i}">${w}</span></span>`).join("\n        ")}
      </h1>
      <p class="hero-fade mt-6 max-w-sm text-mute" style="animation-delay:calc(var(--d) + .6s)">Lebih dari sekadar wewangian. Cerminan identitas Anda.</p>
      <div class="hero-fade mt-8 flex flex-wrap gap-3" style="animation-delay:calc(var(--d) + .8s)">
        ${btn({ href: "shop.html", label: `Jelajahi Koleksi ${icon("arrow-right", 16)}` })}
        ${btn({ href: "brands.html", label: "Pelajari Lebih Lanjut", variant: "ghost" })}
      </div>
    </div>
    <div class="relative" data-parallax="90">
      <div class="float-a">
        <div class="tilt" data-tilt="6">
          <div class="hero-clip">
            <div class="relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-sand shadow-2xl shadow-ink/10">
              <img src="images/hero.webp" alt="Botol parfum Velnora di atas podium marmer" width="1005" height="1508" fetchpriority="high" decoding="async" data-shift class="hero-img h-full w-full object-cover">
            </div>
          </div>
        </div>
      </div>
      <div class="float-b pointer-events-none absolute -left-6 top-10 h-24 w-24 rounded-full bg-accent2/60 blur-xl"></div>
      <div class="float-c pointer-events-none absolute -bottom-6 -right-4 h-32 w-32 rounded-full bg-accent/25 blur-2xl"></div>
    </div>
  </section>

  <section class="wrap mt-28">${eyebrow("Brand Kami", "Pilih Brand Favorit Anda", "brands.html")}
    <div data-reveal="stagger" class="grid grid-cols-3 gap-3 md:gap-6">
      ${BRANDS.map((b) => `<a href="shop.html?brand=${b.name}" class="group block overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition-shadow duration-500 hover:shadow-xl">
        <div class="overflow-hidden border-b border-line"><div class="transition-transform duration-700 group-hover:scale-105">${T.imgBox({ src: b.image, alt: `Koleksi parfum ${b.name}`, ratio: "aspect-square" })}</div></div>
        <div class="flex items-center justify-between gap-2 p-3 md:p-5">
          <div><h3 class="font-serif text-lg md:text-2xl">${b.name}</h3><p class="hidden text-xs text-mute sm:block">${b.tagline}</p></div>
          ${icon("arrow-right", 16, "shrink-0 text-mute transition group-hover:translate-x-1 group-hover:text-accent")}
        </div>
      </a>`).join("\n      ")}
    </div>
  </section>

  <section class="wrap mt-28">${eyebrow("Produk Baru", "Baru Tiba", "shop.html?sort=new")}
    ${grid(PRODUCTS.filter((p) => p.isNew))}
  </section>

  <section class="wrap mt-28">${eyebrow("Panduan", "Cara Memilih Parfum yang Tepat")}${guideHTML()}
  </section>

  <section class="wrap mt-28">${eyebrow("Mengapa Velnora", "Dibuat dengan Penuh Perhatian")}
    <div data-reveal="stagger" class="grid gap-6 md:grid-cols-3">
      ${[["Rumah Parfum Pilihan", "Tiga brand berbeda, masing-masing dengan karakternya sendiri."], ["Tahan Lama", "Komposisi pekat yang menemani Anda sepanjang hari."], ["Dikirim dengan Teliti", "Kemasan premium, pengiriman cepat dan aman."]].map(([t, s]) => `<div class="rounded-2xl border border-line bg-white p-8"><h3 class="font-serif text-2xl">${t}</h3><p class="mt-2 text-sm text-mute">${s}</p></div>`).join("\n      ")}
    </div>
  </section>

  <section class="wrap mt-28">
    <div data-reveal class="rounded-[2rem] bg-sand px-6 py-16 text-center md:py-20">
      <p class="text-xs uppercase tracking-[.3em] text-accent">Konsultasi</p>
      <h2 class="mt-2 font-serif text-4xl md:text-5xl">Bingung Memilih Parfum?</h2>
      <p class="mx-auto mt-3 max-w-md text-sm text-mute">Ceritakan selera dan acara Anda. Tim kami siap membantu memilihkan aroma yang paling cocok melalui WhatsApp.</p>
      <div class="mt-8 flex flex-wrap justify-center gap-3">
        ${btn({ href: CONSULT_URL, ext: true, label: `${icon("message-circle", 16)} Konsultasi Sekarang` })}
        ${btn({ href: "shop.html", label: "Lihat Koleksi", variant: "ghost" })}
      </div>
    </div>
  </section>

  <section class="wrap mt-28">
    <div class="grid gap-10 md:grid-cols-[1fr_1.6fr] md:gap-16">
      <div data-reveal class="md:sticky md:top-28 md:self-start">
        <p class="text-xs uppercase tracking-[.3em] text-accent">FAQ</p>
        <h2 class="mt-2 font-serif text-4xl md:text-5xl">Pertanyaan Umum</h2>
        <p class="mt-4 max-w-xs text-sm text-mute">Belum menemukan jawabannya? Tim customer service kami siap membantu.</p>
        <p class="mt-6 text-xs uppercase tracking-[.2em] text-mute">Customer Service</p>
        <p class="mt-1 font-serif text-2xl">${CS_PHONE_DISPLAY}</p>
        <div class="mt-5">${btn({ href: `https://wa.me/${WHATSAPP_NUMBER}`, ext: true, label: `${icon("message-circle", 16)} Chat via WhatsApp` })}</div>
      </div>
      <div data-reveal>${faqHTML()}</div>
    </div>
  </section>
</div>`;

const orgLD = {
  "@context": "https://schema.org", "@type": "Organization", name: SITE.name, url: `${SITE.url}/`, logo: abs("apple-touch-icon.png"),
  email: EMAIL, contactPoint: [{ "@type": "ContactPoint", telephone: CS_PHONE_E164, contactType: "customer service", areaServed: "ID", availableLanguage: "id" }],
};
const siteLD = {
  "@context": "https://schema.org", "@type": "WebSite", name: SITE.name, url: `${SITE.url}/`, inLanguage: "id",
  potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${SITE.url}/shop.html?q={search_term_string}` }, "query-input": "required name=search_term_string" },
};
write("index.html", layout({
  file: "index.html", home: true, active: "index.html", preloadImg: "images/hero.webp", ogImage: abs("images/hero.webp"), ogAlt: "Botol parfum Velnora di atas podium marmer",
  title: `${SITE.name} — Toko Parfum Original Mykonos, Scarlett & Velixir`,
  description: `Belanja parfum original Mykonos, Scarlett, dan Velixir di VELNORA. Temukan aroma khas Anda, gratis ongkir di atas ${banner}, konsultasi aroma via WhatsApp.`,
  ld: [orgLD, siteLD, faqLD], main: homeMain,
}));
pages.push({ loc: `${SITE.url}/`, priority: "1.0", changefreq: "weekly" });

// ── 7. Belanja ───────────────────────────────────────────────────────────────
const FRAGS = [...new Set(PRODUCTS.flatMap((p) => p.fragrance))].sort((a, b) => a.localeCompare(b, "id"));
const shopMain = `
<div class="wrap py-10">
  <h1 class="font-serif text-5xl md:text-6xl">Belanja</h1>
  <p class="mt-3 max-w-2xl text-sm text-mute">Jelajahi ${PRODUCTS.length} parfum original dari Mykonos, Scarlett, dan Velixir. Saring berdasarkan brand atau karakter aroma untuk menemukan wangi yang paling cocok.</p>
  <div class="mt-8 space-y-5">
    <input id="shop-q" type="search" aria-label="Cari produk" placeholder="Cari produk, brand, atau aroma…" autocomplete="off" class="field rounded-full px-5 md:max-w-md">
    <div><p class="label-sm">Brand</p><div class="flex flex-wrap gap-2">${["Semua", ...BRANDS.map((b) => b.name)].map((b) => `<button type="button" data-brand="${b}" aria-pressed="${b === "Semua"}" class="chip">${b}</button>`).join("")}</div></div>
    <div><p class="label-sm">Aroma</p><div class="flex flex-wrap gap-2">${FRAGS.map((f) => `<button type="button" data-frag="${f}" aria-pressed="false" class="chip">${f}</button>`).join("")}</div></div>
    <div class="flex flex-wrap items-center justify-end gap-3">
      <button type="button" id="shop-reset" hidden class="text-sm text-mute underline hover:text-ink">Atur ulang filter</button>
      <select id="shop-sort" aria-label="Urutkan" class="rounded-full border border-line bg-white px-4 py-2 text-sm outline-none">
        ${[["featured", "Pilihan Kami"], ["new", "Terbaru"], ["low", "Harga: Rendah ke Tinggi"], ["high", "Harga: Tinggi ke Rendah"]].map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}
      </select>
    </div>
  </div>
  <p id="shop-count" aria-live="polite" class="mb-4 mt-8 text-sm text-mute">Menampilkan 8 dari ${PRODUCTS.length} produk</p>
  <div id="shop-grid" class="grid grid-cols-2 gap-3 md:gap-6 lg:grid-cols-4">
    ${PRODUCTS.map((p) => T.cardHTML(p)).join("\n    ")}
  </div>
  <p id="shop-empty" hidden class="py-24 text-center font-serif text-2xl text-mute">Tidak ada produk yang cocok dengan filter Anda.</p>
  <div id="shop-more" class="mt-12 text-center"><div class="mag"><button type="button" id="shop-more-btn" class="btn btn-ghost">Muat Lebih Banyak</button></div></div>
</div>`;
write("shop.html", layout({
  file: "shop.html", active: "shop.html", scripts: ["shop.js"],
  title: "Belanja Parfum Original — Mykonos, Scarlett & Velixir | VELNORA",
  description: `Belanja ${PRODUCTS.length} parfum original Mykonos, Scarlett, dan Velixir. Filter berdasarkan brand dan aroma: floral, citrus, manis, kayu, dan lainnya.`,
  ld: [{ "@context": "https://schema.org", "@type": "CollectionPage", name: "Belanja Parfum VELNORA", url: `${SITE.url}/shop.html`, mainEntity: { "@type": "ItemList", itemListElement: PRODUCTS.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: abs(p.url), name: `${p.brand} ${p.name}` })) } }],
  main: shopMain,
}));
pages.push({ loc: `${SITE.url}/shop.html`, priority: "0.9", changefreq: "weekly" });

// ── 8. Brand ─────────────────────────────────────────────────────────────────
const brandsMain = `
<div class="wrap py-10">
  <h1 class="font-serif text-5xl md:text-6xl">Brand</h1>
  ${BRANDS.map((b) => `<section class="mt-16" id="${slugify(b.name)}">
    <div class="mb-6 flex items-end justify-between border-b border-line pb-4">
      <div><h2 class="font-serif text-4xl">${b.name}</h2><p class="text-sm text-mute">${b.tagline}</p></div>
      <a href="shop.html?brand=${b.name}" class="text-sm hover:text-accent">Lihat koleksi ${b.name}</a>
    </div>
    ${grid(PRODUCTS.filter((p) => p.brand === b.name))}
  </section>`).join("\n  ")}
</div>`;
write("brands.html", layout({
  file: "brands.html", active: "brands.html",
  title: "Brand Parfum — Mykonos, Scarlett & Velixir | VELNORA",
  description: "Kenali tiga rumah parfum pilihan VELNORA: Mykonos dengan ketenangan Mediterania, Scarlett yang tegas dan floral, serta Velixir dengan akord langka.",
  main: brandsMain,
}));
pages.push({ loc: `${SITE.url}/brands.html`, priority: "0.7", changefreq: "monthly" });

// ── 9. Tentang & Kontak ──────────────────────────────────────────────────────
write("about.html", layout({
  file: "about.html", active: "about.html", ogImage: abs("images/about.webp"), ogAlt: "Koleksi parfum Mykonos, Scarlett, dan Velixir di atas podium",
  title: "Tentang VELNORA — Kurator Parfum Pilihan",
  description: "VELNORA mengkurasi tiga rumah parfum pilihan — Mykonos, Scarlett, dan Velixir — untuk membantu Anda menemukan wewangian yang terasa benar-benar milik Anda.",
  main: `
<div class="wrap grid items-center gap-12 py-16 md:grid-cols-2">
  <div>
    <p class="text-xs uppercase tracking-[.3em] text-accent">Tentang Velnora</p>
    <h1 class="mt-3 font-serif text-5xl md:text-7xl">Aroma adalah bentuk identitas yang paling tenang.</h1>
    <p class="mt-6 text-mute">VELNORA mengkurasi tiga rumah parfum pilihan — Mykonos, Scarlett, dan Velixir — untuk membantu Anda menemukan wewangian yang terasa benar-benar milik Anda.</p>
  </div>
  ${T.imgBox({ src: "images/about.webp", alt: "Koleksi parfum Mykonos, Scarlett, dan Velixir di atas podium", cls: "rounded-[2rem] shadow-2xl shadow-ink/10" })}
</div>`,
}));
pages.push({ loc: `${SITE.url}/about.html`, priority: "0.5", changefreq: "yearly" });

write("contact.html", layout({
  file: "contact.html",
  title: "Kontak & FAQ — Hubungi VELNORA via WhatsApp",
  description: `Hubungi customer service VELNORA di ${CS_PHONE_DISPLAY} atau ${EMAIL}. Temukan jawaban seputar cara memesan, pembayaran, ongkir, dan retur.`,
  ld: [faqLD, { "@context": "https://schema.org", "@type": "ContactPage", name: "Kontak VELNORA", url: `${SITE.url}/contact.html` }],
  main: `
<div class="wrap py-16">
  <h1 class="font-serif text-5xl md:text-6xl">Kontak</h1>
  <div class="mt-10 grid gap-12 md:grid-cols-2">
    <div class="space-y-4 text-sm">
      <p class="text-xs uppercase tracking-[.2em] text-mute">Customer Service</p>
      <p class="font-serif text-3xl"><a href="tel:${CS_PHONE_E164}">${CS_PHONE_DISPLAY}</a></p>
      <p class="text-mute"><a href="mailto:${EMAIL}" class="hover:text-ink">${EMAIL}</a></p>
      ${btn({ href: `https://wa.me/${WHATSAPP_NUMBER}`, ext: true, label: `${icon("message-circle", 16)} WhatsApp` })}
      <div class="flex gap-4 pt-2">
        <a href="${SOCIAL.instagram}" target="_blank" rel="noopener noreferrer me" aria-label="Instagram" class="hover:text-accent">${icon("instagram", 24)}</a>
        <a href="${SOCIAL.facebook}" target="_blank" rel="noopener noreferrer me" aria-label="Facebook" class="hover:text-accent">${icon("facebook", 24)}</a>
      </div>
    </div>
    <div>
      <h2 class="mb-4 font-serif text-3xl">Pertanyaan Umum</h2>
      ${faqHTML()}
    </div>
  </div>
</div>`,
}));
pages.push({ loc: `${SITE.url}/contact.html`, priority: "0.5", changefreq: "yearly" });

// ── 10. Halaman produk (satu file per produk) ────────────────────────────────
const ASSURANCE = [["shield-check", "100% original"], ["truck", `Pengiriman ${SHIPPING.eta}`], ["rotate-ccw", "Retur 7 hari (belum dibuka)"]];
for (const p of PRODUCTS) {
  const base = "../";
  const v0 = p.variants[0];
  const related = PRODUCTS.filter((x) => x.brand === p.brand && x.id !== p.id).concat(PRODUCTS.filter((x) => x.brand !== p.brand)).slice(0, 4);
  const sizes = p.sizes.join(" & ");
  const fullName = `${p.brand} ${p.name}`;
  const priceTxt = p.variants.length > 1 ? `Mulai ${idr(p.price)}` : idr(p.price);
  let desc = `${p.description} Parfum ${p.category.toLowerCase()} ${sizes}. ${priceTxt}. Original, estimasi tiba ${SHIPPING.eta}.`;
  if (desc.length > 158) desc = `${p.description} Parfum ${p.category.toLowerCase()} ${sizes}. ${priceTxt}, original.`;
  const productLD = {
    "@context": "https://schema.org", "@type": "Product", name: fullName, description: p.description,
    image: p.variants.map((v) => abs(v.image)), sku: `VLN-${p.id}`, category: "Parfum",
    brand: { "@type": "Brand", name: p.brand },
    offers: p.variants.map((v) => ({ "@type": "Offer", name: `${fullName} ${v.size}`, url: abs(p.url), priceCurrency: "IDR", price: v.price, availability: "https://schema.org/InStock", itemCondition: "https://schema.org/NewCondition", seller: { "@type": "Organization", name: SITE.name } })),
  };
  const crumbLD = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [["Belanja", `${SITE.url}/shop.html`], [p.brand, `${SITE.url}/shop.html?brand=${p.brand}`], [p.name, abs(p.url)]].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })),
  };
  const imgHTML = T.imgBox({ src: base + v0.image, alt: `${p.brand} ${p.name} ${v0.size}`, fit: "contain", eager: true, cls: "rounded-3xl" }).replace("<img ", "<img data-p-image ");
  const main = `
<div class="wrap py-10" id="product" data-id="${p.id}">
  <nav aria-label="Breadcrumb" class="mb-6 text-xs text-mute"><a href="${base}shop.html" class="hover:text-ink">Belanja</a> / <a href="${base}shop.html?brand=${p.brand}" class="hover:text-ink">${p.brand}</a> / <span class="text-ink" aria-current="page">${esc(p.name)}</span></nav>
  <div class="grid gap-10 md:grid-cols-2">
    ${imgHTML}
    <div class="md:pt-8">
      <p class="text-xs uppercase tracking-[.3em] text-mute">${p.brand} · ${p.category}</p>
      <h1 class="mt-2 font-serif text-5xl">${esc(p.name)}<span class="sr-only"> — Parfum ${p.brand} ${sizes}</span></h1>
      <p class="mt-3 text-2xl text-accent" data-p-price>${idr(v0.price)}</p>
      <p class="mt-6 text-mute">${esc(p.description)}</p>
      <div class="mt-6">
        <p class="label-sm">${p.notesLabel}</p>
        <ul class="flex flex-wrap gap-2">${p.notes.map((n) => `<li class="rounded-full border border-line bg-white px-4 py-1.5 text-sm">${esc(n)}</li>`).join("")}</ul>
      </div>
      <div class="mt-6"><p class="label-sm">Ukuran</p>${T.sizePickerHTML(p.variants, v0.size)}</div>
      <div class="mt-6 flex items-center gap-4">
        <div class="flex items-center gap-4 rounded-full border border-line bg-white px-4 py-2">
          <button type="button" data-minus aria-label="Kurangi">${icon("minus", 16)}</button><span aria-live="polite" data-qty class="w-5 text-center">1</span><button type="button" data-plus aria-label="Tambah">${icon("plus", 16)}</button>
        </div>
        <button type="button" data-wish="${p.id}" aria-label="Tambah ke favorit" class="grid h-11 w-11 place-items-center rounded-full border border-line bg-white">${icon("heart", 18)}</button>
      </div>
      <div class="mt-6 flex flex-wrap gap-3">
        <div class="mag"><button type="button" data-p-add class="btn btn-ghost"><span data-label>Tambah ke Keranjang</span></button></div>
        <div class="mag"><button type="button" data-p-buy class="btn btn-solid">Beli Sekarang</button></div>
      </div>
      <p role="status" data-added hidden class="mt-3 text-sm text-mute"><span data-added-text></span><a href="${base}cart.html" class="text-accent underline">Lihat keranjang</a></p>
      <ul class="mt-8 grid gap-3 border-t border-line pt-6 text-sm text-mute sm:grid-cols-3">
        ${ASSURANCE.map(([ic, t]) => `<li class="flex items-center gap-2">${icon(ic, 16, "shrink-0 text-accent")}${t}</li>`).join("\n        ")}
      </ul>
    </div>
  </div>
  <h2 class="mb-6 mt-24 font-serif text-4xl">Produk Terkait</h2>
  ${grid(related, base)}
</div>`;
  write(p.url, layout({
    base, file: p.url, scripts: ["product.js"], ogType: "product", ogImage: abs(v0.image), ogAlt: `${fullName} ${v0.size}`,
    title: `${fullName} ${sizes} — Parfum ${p.category} | VELNORA`,
    description: desc, ld: [productLD, crumbLD], main,
  }));
  pages.push({ loc: abs(p.url), priority: "0.8", changefreq: "monthly", images: p.variants.map((v) => ({ loc: abs(v.image), title: `${fullName} ${v.size}` })) });
}

// ── 11. Halaman fungsional (tidak diindeks) ──────────────────────────────────
const noscript = `<noscript><p class="py-10 text-mute">Halaman ini membutuhkan JavaScript untuk menampilkan data dari browser Anda.</p></noscript>`;
write("cart.html", layout({
  file: "cart.html", noindex: true, scripts: ["cart.js"], title: "Keranjang | VELNORA", description: "Keranjang belanja VELNORA.",
  main: `<div class="wrap py-10"><h1 class="font-serif text-5xl md:text-6xl">Keranjang</h1><div id="cart-root"></div>${noscript}</div>`,
}));
write("wishlist.html", layout({
  file: "wishlist.html", noindex: true, scripts: ["wishlist.js"], title: "Favorit | VELNORA", description: "Daftar parfum favorit Anda di VELNORA.",
  main: `<div class="wrap py-10"><h1 class="font-serif text-5xl md:text-6xl">Favorit</h1><div id="wish-root" class="mt-8"></div>${noscript}</div>`,
}));
write("pesanan.html", layout({
  file: "pesanan.html", noindex: true, scripts: ["order.js"], title: "Pesanan Anda | VELNORA", description: "Konfirmasi pesanan VELNORA.",
  main: `<div class="wrap py-10"><div id="order-root"></div>${noscript}</div>`,
}));

const PROVINCES = ["Aceh", "Sumatera Utara", "Sumatera Barat", "Riau", "Kepulauan Riau", "Jambi", "Sumatera Selatan", "Kepulauan Bangka Belitung", "Bengkulu", "Lampung", "DKI Jakarta", "Jawa Barat", "Banten", "Jawa Tengah", "DI Yogyakarta", "Jawa Timur", "Bali", "Nusa Tenggara Barat", "Nusa Tenggara Timur", "Kalimantan Barat", "Kalimantan Tengah", "Kalimantan Selatan", "Kalimantan Timur", "Kalimantan Utara", "Sulawesi Utara", "Gorontalo", "Sulawesi Tengah", "Sulawesi Barat", "Sulawesi Selatan", "Sulawesi Tenggara", "Maluku", "Maluku Utara", "Papua", "Papua Barat", "Papua Barat Daya", "Papua Selatan", "Papua Tengah", "Papua Pegunungan"];
const fld = (id, label, control, { optional = false, hint = "" } = {}) =>
  `<div><label for="${id}" class="mb-1.5 block text-sm">${label}${optional ? '<span class="text-mute"> (opsional)</span>' : ""}</label>${control}${hint ? `<p id="${id}-hint" class="mt-1.5 text-xs text-mute">${hint}</p>` : ""}<p id="${id}-err" role="alert" class="mt-1.5 text-xs text-red-700" hidden></p></div>`;
const sec = (n, title, body) => `<section class="rounded-2xl border border-line bg-white p-5 md:p-7"><h2 class="mb-5 flex items-center gap-3 font-serif text-2xl"><span class="grid h-7 w-7 place-items-center rounded-full bg-ink font-sans text-xs text-ivory">${n}</span>${title}</h2><div class="space-y-4">${body}</div></section>`;
const checkoutMain = `
<div class="wrap py-10">
  <h1 class="font-serif text-5xl md:text-6xl">Checkout</h1>
  ${noscript}
  <div id="co-empty" hidden class="py-24 text-center"><p class="font-serif text-4xl text-mute">Keranjang Anda masih kosong.</p><a href="shop.html" class="mt-4 inline-block text-accent">Mulai belanja</a></div>
  <div id="co-main" hidden>
    <div class="mt-8" id="co-steps"></div>
    <form id="co-form" novalidate class="grid gap-10 lg:grid-cols-[1fr_24rem]">
      <div class="space-y-6">
        <div id="stage-ship" class="space-y-6">
          ${sec(1, "Informasi Kontak", `
            ${fld("name", "Nama lengkap", `<input id="name" name="name" class="field" autocomplete="name">`)}
            <div class="grid gap-4 sm:grid-cols-2">
              ${fld("phone", "Nomor WhatsApp", `<input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="08xxxxxxxxxx" class="field">`, { hint: "Konfirmasi pesanan dikirim ke nomor ini." })}
              ${fld("email", "Email", `<input id="email" name="email" type="email" autocomplete="email" class="field">`, { optional: true })}
            </div>`)}
          ${sec(2, "Alamat Pengiriman", `
            ${fld("address", "Alamat lengkap", `<textarea id="address" name="address" rows="3" autocomplete="street-address" class="field"></textarea>`, { hint: "Nama jalan, nomor rumah, RT/RW, kelurahan, kecamatan." })}
            <div class="grid gap-4 sm:grid-cols-2">
              ${fld("city", "Kota / Kabupaten", `<input id="city" name="city" autocomplete="address-level2" class="field">`)}
              ${fld("postal", "Kode pos", `<input id="postal" name="postal" inputmode="numeric" maxlength="5" autocomplete="postal-code" class="field">`)}
            </div>
            ${fld("province", "Provinsi", `<select id="province" name="province" autocomplete="address-level1" class="field"><option value="">Pilih provinsi</option>${PROVINCES.map((x) => `<option>${x}</option>`).join("")}</select>`)}
            <div><label for="note" class="mb-1.5 block text-sm">Catatan untuk penjual<span class="text-mute"> (opsional)</span></label><textarea id="note" name="note" rows="2" maxlength="200" placeholder="Contoh: tolong dibungkus sebagai hadiah" class="field"></textarea></div>`)}
        </div>
        <div id="stage-pay" hidden class="space-y-6">
          <section class="rounded-2xl border border-line bg-white p-5 md:p-7">
            <div class="mb-4 flex items-center justify-between"><h2 class="font-serif text-2xl">Dikirim ke</h2><button type="button" id="co-edit" class="text-sm text-accent underline">Ubah</button></div>
            <div id="pay-summary" class="space-y-1 text-sm"></div>
            <p class="mt-4 flex items-center gap-2 border-t border-line pt-4 text-xs text-mute">${icon("truck", 14, "shrink-0 text-accent")}Estimasi tiba ${SHIPPING.eta} setelah pembayaran diterima.</p>
          </section>
          ${sec(3, "Metode Pembayaran", `
            <div role="radiogroup" aria-label="Metode pembayaran" class="space-y-3">
              ${PAYMENT_METHODS.map((m, i) => `<label class="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-4 transition hover:border-accent has-[:checked]:border-ink has-[:checked]:bg-ivory"><input type="radio" name="payment" value="${m.id}"${i === 0 ? " checked" : ""} class="mt-1 accent-[#292722]"><span><span class="block text-sm">${m.label}</span><span class="block text-xs text-mute">${m.desc}</span></span></label>`).join("\n              ")}
            </div>
            <p class="flex items-start gap-2 rounded-xl bg-sand/60 p-4 text-xs text-mute">${icon("shield-check", 14, "mt-0.5 shrink-0 text-accent")}Belum ada pembayaran yang dipotong saat Anda membuat pesanan. Admin akan mengonfirmasi stok dan mengirim detail pembayaran melalui WhatsApp.</p>`)}
        </div>
        <div class="flex flex-col-reverse items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
          <a id="co-back-cart" href="cart.html" class="text-center text-sm text-mute underline hover:text-ink">← Kembali ke keranjang</a>
          <button type="button" id="co-back-ship" hidden class="text-center text-sm text-mute underline hover:text-ink">← Kembali ke pengiriman</button>
          <div class="mag w-full sm:w-auto"><button type="submit" id="co-submit" class="btn btn-solid w-full sm:w-auto"><span data-label class="inline-flex items-center gap-2">Lanjut ke Pembayaran ${icon("arrow-right", 16)}</span></button></div>
        </div>
      </div>
      <aside id="co-aside" aria-label="Ringkasan pesanan" class="h-fit space-y-4 rounded-2xl border border-line bg-white p-6 lg:sticky lg:top-24"></aside>
    </form>
  </div>
</div>`;
write("checkout.html", layout({ file: "checkout.html", noindex: true, scripts: ["checkout.js"], title: "Checkout | VELNORA", description: "Selesaikan pesanan Anda di VELNORA.", main: checkoutMain }));

write("404.html", layout({
  base: BASE_PATH, file: "404.html", noindex: true, title: "Halaman Tidak Ditemukan | VELNORA", description: "Halaman yang Anda cari tidak ditemukan.",
  main: `<div class="wrap py-32 text-center"><p class="text-xs uppercase tracking-[.3em] text-accent">Error 404</p><h1 class="mt-3 font-serif text-5xl md:text-6xl">Halaman tidak ditemukan</h1><p class="mx-auto mt-4 max-w-md text-mute">Tautan yang Anda buka mungkin sudah berubah atau tidak tersedia lagi.</p><div class="mt-8 flex flex-wrap justify-center gap-3">${btn({ href: `${BASE_PATH}index.html`, label: "Ke Beranda" })}${btn({ href: `${BASE_PATH}shop.html`, label: "Lihat Koleksi", variant: "ghost" })}</div></div>`,
}));

// ── 12. sitemap.xml, robots.txt, favicon ─────────────────────────────────────
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${pages.map((u) => `  <url>
    <loc>${esc(u.loc)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>${(u.images || []).map((i) => `
    <image:image><image:loc>${esc(i.loc)}</image:loc><image:title>${esc(i.title)}</image:title></image:image>`).join("")}
  </url>`).join("\n")}
</urlset>
`);
write("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${SITE.url}/sitemap.xml\n`);
write("favicon.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#292722"/><text x="32" y="46" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-size="40" fill="#F7F4EE">V</text></svg>\n`);

// ── 13. Font self-hosted + CSS ───────────────────────────────────────────────
const fonts = [["cormorant-garamond", [400, 500, 600]], ["inter", [300, 400, 500]]];
for (const [fam, ws] of fonts) for (const w of ws) {
  const f = `${fam}-latin-${w}-normal.woff2`;
  write(`fonts/${f}`, fs.readFileSync(path.join(here, "node_modules/@fontsource", fam, "files", f)));
}
fs.mkdirSync(path.join(ROOT, "css"), { recursive: true });
execSync("npx @tailwindcss/cli -i style.src.css -o ../css/style.css --minify", { cwd: here, stdio: "inherit" });

console.log(`\n✓ ${PRODUCTS.length} halaman produk + ${pages.length - PRODUCTS.length} halaman utama, sitemap.xml, robots.txt, css/style.css`);
if (SITE.url.includes("github.io")) console.log("ℹ  SITE.url masih github.io. Bila pakai domain sendiri, ganti di site.config.mjs lalu build ulang.");
