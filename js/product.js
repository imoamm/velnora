/* VELNORA — halaman detail produk: pilih ukuran, jumlah, tambah ke keranjang, beli sekarang.
   Konten produk sudah ada di HTML; skrip ini hanya membuatnya interaktif. */
(function () {
  "use strict";
  var L = window.VLN, $ = L.$, $$ = L.$$;
  var box = $("#product");
  var p = L.byId[+box.dataset.id];
  var size = p.variants[0].size, qty = 1, t;

  var img = $("[data-p-image]"), price = $("[data-p-price]"), qtyEl = $("[data-qty]"), added = $("[data-added]");

  function paintVariant() {
    var v = L.variantOf(p, size);
    img.src = L.base + v.image; img.alt = p.brand + " " + p.name + " " + v.size;
    price.textContent = L.idr(v.price);
    $$("[data-size]", box).forEach(function (b) { b.setAttribute("aria-checked", b.dataset.size === size); });
  }
  $$("[data-size]", box).forEach(function (b) { b.addEventListener("click", function () { size = b.dataset.size; paintVariant(); }); });

  $("[data-minus]").addEventListener("click", function () { qty = Math.max(1, qty - 1); qtyEl.textContent = qty; });
  $("[data-plus]").addEventListener("click", function () { qty = Math.min(99, qty + 1); qtyEl.textContent = qty; });

  var addBtn = $("[data-p-add] [data-label]") || $("[data-p-add]");
  $("[data-p-add]").addEventListener("click", function () {
    L.cart.add(p.id, size, qty);
    L.flash(addBtn, "Ditambahkan ✓", 1400);
    $("[data-added-text]").textContent = qty + "× " + p.name + " (" + size + ") masuk keranjang. ";
    added.hidden = false; clearTimeout(t); t = setTimeout(function () { added.hidden = true; }, 1400);
  });
  $("[data-p-buy]").addEventListener("click", function () {
    L.cart.add(p.id, size, qty);
    location.href = L.base + "checkout.html";
  });
})();
