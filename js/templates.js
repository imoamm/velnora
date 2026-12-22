/* VELNORA — templat HTML bersama.
   Dipakai di browser (window.VLN_T) dan oleh generator di _build/build.mjs (require),
   sehingga kartu produk di halaman statis dan yang dibuat JS selalu sama. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./icons.js"));
  else root.VLN_T = factory(root.VLN_ICONS);
})(typeof self !== "undefined" ? self : this, function (ICONS) {
  var fmt = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
  function idr(n) { return fmt.format(n); }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // huruf kecil + tanpa aksen, untuk pencarian
  function norm(s) { return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }

  function icon(name, size, cls) {
    size = size || 20;
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (cls ? ' class="' + cls + '"' : "") + ">" + ICONS[name] + "</svg>";
  }

  // fit "cover" = foto memenuhi area; "contain" = foto produk utuh, latar putih.
  function imgBox(o) {
    var contain = o.fit === "contain";
    var ratio = o.ratio || "aspect-[4/5]";
    var attrs = ' loading="' + (o.eager ? "eager" : "lazy") + '"' + (o.eager ? ' fetchpriority="high"' : "") + ' decoding="async"';
    return '<div class="relative w-full overflow-hidden ' + (contain ? "bg-white" : "bg-sand") + " " + ratio + (o.cls ? " " + o.cls : "") + '">' +
      '<img src="' + esc(o.src) + '" alt="' + esc(o.alt || "") + '"' + attrs + ' class="h-full w-full ' + (contain ? "object-contain" : "object-cover") + '"></div>';
  }

  function cardHTML(p, base) {
    base = base || "";
    var multi = p.variants.length > 1;
    var url = base + p.url;
    var search = norm([p.name, p.brand].concat(p.fragrance, p.notes).join(" "));
    return (
      '<div class="pcard" data-id="' + p.id + '" data-p-brand="' + esc(p.brand) + '" data-p-frag="' + esc(p.fragrance.join("|")) + '" data-price="' + p.price + '" data-new="' + (p.isNew ? 1 : 0) + '" data-search="' + esc(search) + '">' +
      '<div class="tilt rounded-2xl" data-tilt="7" data-glare>' +
      '<article class="group rounded-2xl bg-white p-3 shadow-sm transition duration-500 hover:-translate-y-1.5 hover:shadow-xl">' +
      '<div class="relative overflow-hidden rounded-xl">' +
      '<a href="' + url + '"><div class="transition-transform duration-700 group-hover:scale-105">' +
      imgBox({ src: base + p.image, alt: p.brand + " " + p.name, fit: "contain" }) + "</div></a>" +
      '<button type="button" data-wish="' + p.id + '" aria-label="Tambah ke favorit" class="round-btn top-3">' + icon("heart", 16) + "</button>" +
      '<button type="button" data-quick="' + p.id + '" aria-label="Lihat cepat ' + esc(p.name) + '" class="round-btn top-14">' + icon("eye", 16) + "</button>" +
      '<button type="button" data-add="' + p.id + '"' + (multi ? " data-multi" : "") + ' class="absolute inset-x-3 bottom-3 rounded-full bg-ink py-2.5 text-xs text-ivory transition duration-500 md:translate-y-4 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:focus-visible:translate-y-0 md:focus-visible:opacity-100"><span data-label>' + (multi ? "Pilih Ukuran" : "Tambah ke Keranjang") + "</span></button>" +
      "</div>" +
      '<a href="' + url + '" class="block px-1 pb-1 pt-4">' +
      '<p class="text-[11px] uppercase tracking-[.2em] text-mute">' + esc(p.brand) + "</p>" +
      '<h3 class="font-serif text-xl">' + esc(p.name) + "</h3>" +
      '<p class="mt-0.5 text-[11px] text-mute">' + p.sizes.join(" · ") + "</p>" +
      '<p class="text-sm text-accent">' + (multi ? '<span class="text-mute">Mulai </span>' : "") + idr(p.price) + "</p>" +
      "</a></article>" +
      '<div class="glare" aria-hidden="true"></div></div></div>'
    );
  }

  function gridHTML(products, base, empty, noReveal) {
    if (!products.length) return '<p class="py-24 text-center font-serif text-2xl text-mute">' + (empty || "Produk tidak ditemukan.") + "</p>";
    return '<div' + (noReveal ? "" : ' data-reveal="stagger"') + ' class="grid grid-cols-2 gap-3 md:gap-6 lg:grid-cols-4">' + products.map(function (p) { return cardHTML(p, base); }).join("") + "</div>";
  }

  // step: 1 = Keranjang, 2 = Pengiriman, 3 = Pembayaran, 4 = Selesai (semua langkah tuntas)
  var STEPS = ["Keranjang", "Pengiriman", "Pembayaran", "Selesai"];
  function stepsHTML(step) {
    return '<ol aria-label="Tahapan pembelian" class="mx-auto mb-10 flex max-w-2xl items-center">' + STEPS.map(function (label, i) {
      var n = i + 1, done = n < step || step === STEPS.length, current = n === step && step !== STEPS.length;
      var circle = done ? "border-ink bg-ink text-ivory" : current ? "border-ink text-ink" : "border-line text-mute";
      return '<li' + (current ? ' aria-current="step"' : "") + ' class="flex flex-1 items-center last:flex-none">' +
        '<div class="flex flex-col items-center gap-1.5 sm:flex-row sm:gap-2">' +
        '<span class="grid h-8 w-8 shrink-0 place-items-center rounded-full border text-xs transition ' + circle + '">' + (done ? icon("check", 14) : n) + "</span>" +
        '<span class="text-[11px] sm:text-sm ' + (current || done ? "text-ink" : "text-mute") + '">' + label + "</span></div>" +
        (i < STEPS.length - 1 ? '<span class="mx-2 mb-5 h-px flex-1 sm:mx-3 sm:mb-0 ' + (done ? "bg-ink" : "bg-line") + '"></span>' : "") + "</li>";
    }).join("") + "</ol>";
  }

  function sizePickerHTML(variants, value) {
    return '<div role="radiogroup" aria-label="Pilih ukuran" class="flex flex-wrap gap-2">' + variants.map(function (v) {
      return '<button type="button" role="radio" data-size="' + esc(v.size) + '" aria-checked="' + (v.size === value) + '" class="size-btn">' + esc(v.size) + "</button>";
    }).join("") + "</div>";
  }

  return { idr: idr, esc: esc, norm: norm, icon: icon, imgBox: imgBox, cardHTML: cardHTML, gridHTML: gridHTML, stepsHTML: stepsHTML, sizePickerHTML: sizePickerHTML };
});
