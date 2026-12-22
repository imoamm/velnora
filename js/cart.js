/* VELNORA — halaman Keranjang (dirender dari localStorage). */
(function () {
  "use strict";
  var L = window.VLN, T = L.T, $ = L.$;
  var rootEl = $("#cart-root");

  function row(l) {
    return '<li class="cart-row flex gap-4 rounded-2xl bg-white p-3" data-key="' + T.esc(l.key) + '">' +
      '<a href="' + L.base + l.url + '" class="w-24 shrink-0 overflow-hidden rounded-xl">' + T.imgBox({ src: L.base + l.image, alt: l.brand + " " + l.name + " " + l.size, fit: "contain" }) + "</a>" +
      '<div class="flex flex-1 flex-col justify-between gap-3">' +
      '<div class="flex justify-between gap-2"><div>' +
      '<p class="text-[11px] uppercase tracking-widest text-mute">' + T.esc(l.brand) + "</p>" +
      '<a href="' + L.base + l.url + '" class="font-serif text-xl">' + T.esc(l.name) + "</a>" +
      '<p class="text-xs text-mute">Ukuran ' + T.esc(l.size) + " · " + T.idr(l.price) + "</p></div>" +
      '<button type="button" data-remove aria-label="Hapus ' + T.esc(l.name + " " + l.size) + '" class="self-start text-mute hover:text-ink">' + T.icon("trash-2", 18) + "</button></div>" +
      '<div class="flex items-center justify-between">' +
      '<div class="flex items-center gap-3 rounded-full border border-line px-3 py-1">' +
      '<button type="button" data-dec aria-label="Kurangi">' + T.icon("minus", 14) + "</button>" +
      '<span class="w-5 text-center text-sm">' + l.qty + "</span>" +
      '<button type="button" data-inc aria-label="Tambah">' + T.icon("plus", 14) + "</button></div>" +
      '<p class="text-accent">' + T.idr(l.price * l.qty) + "</p></div></div></li>";
  }

  function render() {
    var lines = L.cart.lines(), t = L.cart.totals(lines), S = L.config.shipping;
    if (!lines.length) {
      rootEl.innerHTML = '<div class="py-24 text-center"><p class="font-serif text-4xl text-mute">Keranjang Anda masih kosong.</p><a href="' + L.base + 'shop.html" class="mt-4 inline-block text-accent">Mulai belanja</a></div>';
      return;
    }
    var pct = Math.min(100, (t.subtotal / S.freeOver) * 100);
    rootEl.innerHTML =
      '<div class="mt-8">' + T.stepsHTML(1) + "</div>" +
      '<div class="grid gap-10 lg:grid-cols-[1fr_22rem]"><div>' +
      '<div class="mb-5 rounded-2xl border border-line bg-white p-4 text-sm"><p>' +
      (t.remaining > 0
        ? 'Belanja <b class="font-medium text-accent">' + T.idr(t.remaining) + '</b> lagi untuk <b class="font-medium">gratis ongkir</b>.'
        : 'Selamat, pesanan Anda mendapat <b class="font-medium text-accent">gratis ongkir</b> 🎉') +
      '</p><div class="mt-3 h-1.5 overflow-hidden rounded-full bg-sand"><div class="h-full rounded-full bg-accent transition-all duration-500" style="width:' + pct + '%"></div></div></div>' +
      '<ul class="space-y-4">' + lines.map(row).join("") + "</ul>" +
      '<a href="' + L.base + 'shop.html" class="mt-6 inline-block text-sm text-mute underline hover:text-ink">← Lanjut belanja</a></div>' +
      '<aside class="h-fit space-y-3 rounded-2xl border border-line bg-white p-6 lg:sticky lg:top-24">' +
      '<h2 class="font-serif text-2xl">Ringkasan Pesanan</h2>' +
      '<div class="flex justify-between text-sm"><span class="text-mute">Subtotal (' + t.count + ' barang)</span><span>' + T.idr(t.subtotal) + "</span></div>" +
      '<div class="flex justify-between text-sm"><span class="text-mute">Ongkos kirim</span><span>' + (t.shipping ? T.idr(t.shipping) : "Gratis") + "</span></div>" +
      '<div class="flex justify-between border-t border-line pt-3"><span>Total</span><span class="text-lg text-accent">' + T.idr(t.total) + "</span></div>" +
      '<div class="mag mag-block"><a href="' + L.base + 'checkout.html" class="btn btn-solid w-full">Lanjut ke Checkout</a></div>' +
      '<p class="text-center text-[11px] text-mute">Alamat dan metode pembayaran diisi di langkah berikutnya.</p></aside></div>';
  }

  rootEl.addEventListener("click", function (e) {
    var li = e.target.closest("[data-key]"); if (!li) return;
    var key = li.dataset.key, line = L.cart.lines().filter(function (l) { return l.key === key; })[0];
    if (!line) return;
    if (e.target.closest("[data-inc]")) L.cart.setQty(key, line.qty + 1);
    else if (e.target.closest("[data-dec]")) L.cart.setQty(key, line.qty - 1);
    else if (e.target.closest("[data-remove]")) {
      li.classList.add("leaving");
      setTimeout(function () { L.cart.remove(key); }, 280);
    }
  });
  document.addEventListener("vln:cart", render);
  render();
})();
