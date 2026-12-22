/* VELNORA — halaman konfirmasi pesanan (membaca riwayat pesanan dari localStorage). */
(function () {
  "use strict";
  var L = window.VLN, T = L.T, $ = L.$, esc = T.esc, C = L.config;
  var rootEl = $("#order-root");
  var id = new URLSearchParams(location.search).get("id") || "";
  var o = L.orders.find(id);

  var fullAddress = function (c) { return c.address + ", " + c.city + ", " + c.province + " " + c.postal; };
  var formatDate = function (iso) { return new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeStyle: "short" }).format(new Date(iso)); };

  function waMessage(o) {
    var lines = o.lines.map(function (l, i) { return (i + 1) + ". " + l.brand + " " + l.name + " (" + l.size + ") x" + l.qty + " — " + T.idr(l.price * l.qty); }).join("\n");
    return [
      "Halo VELNORA, saya ingin mengonfirmasi pesanan berikut:", "",
      "No. Pesanan: " + o.id, "Nama: " + o.customer.name, "WhatsApp: " + o.customer.phone, o.customer.email ? "Email: " + o.customer.email : null,
      "Alamat: " + fullAddress(o.customer), "", "Pesanan:", lines, "",
      "Subtotal: " + T.idr(o.totals.subtotal), "Ongkir: " + (o.totals.shipping ? T.idr(o.totals.shipping) : "Gratis"), "Total: " + T.idr(o.totals.total), "",
      "Pembayaran: " + o.payment.label, o.customer.note ? "Catatan: " + o.customer.note : null,
    ].filter(function (x) { return x !== null; }).join("\n");
  }

  if (!o) {
    rootEl.innerHTML = '<div class="py-32 text-center"><p class="font-serif text-4xl">Pesanan tidak ditemukan</p><p class="mt-2 text-sm text-mute">Riwayat pesanan hanya tersimpan di browser yang digunakan saat memesan.</p><a href="shop.html" class="mt-4 inline-block text-accent">Kembali ke toko</a></div>';
    return;
  }

  var wa = C.whatsapp ? "https://wa.me/" + C.whatsapp + "?text=" + encodeURIComponent(waMessage(o)) : "";
  var NEXT = [
    ["Konfirmasi via WhatsApp", "Kirim ringkasan pesanan ke admin kami dengan tombol di atas."],
    ["Verifikasi & pembayaran", "Admin memastikan stok dan mengirim detail pembayaran sesuai metode yang Anda pilih."],
    ["Pesanan dikirim", "Pesanan dikemas dan dikirim setelah pembayaran diterima. Estimasi tiba " + C.shipping.eta + "."],
  ];
  var card = "rounded-2xl border border-line bg-white p-6";

  rootEl.innerHTML =
    T.stepsHTML(4) +
    '<div class="mx-auto max-w-3xl"><div class="text-center">' +
    '<span class="mx-auto grid h-14 w-14 place-items-center rounded-full bg-ink text-ivory">' + T.icon("check", 26) + "</span>" +
    '<h1 class="mt-5 font-serif text-4xl md:text-5xl">Pesanan Anda Telah Dibuat</h1>' +
    '<p class="mt-2 text-mute">Terima kasih, ' + esc(o.customer.name.split(" ")[0]) + ". Satu langkah lagi: konfirmasikan pesanan ke admin kami.</p></div>" +

    '<div class="mt-8 ' + card + ' text-center"><p class="text-[11px] uppercase tracking-[.25em] text-mute">Nomor Pesanan</p>' +
    '<p class="mt-1 flex items-center justify-center gap-2 font-serif text-3xl tracking-wide">' + esc(o.id) +
    '<button type="button" id="copy-id" aria-label="Salin nomor pesanan" class="text-mute hover:text-ink">' + T.icon("copy", 18) + "</button></p>" +
    '<p class="mt-1 text-xs text-mute">' + formatDate(o.createdAt) + ' · Status: <span class="text-accent">' + esc(o.status) + "</span></p>" +
    '<div class="mt-5 flex flex-wrap justify-center gap-3">' +
    (wa ? '<div class="mag"><a href="' + wa + '" target="_blank" rel="noopener noreferrer" class="btn btn-solid">' + T.icon("message-circle", 16) + " Konfirmasi via WhatsApp</a></div>"
      : '<p class="max-w-sm text-sm text-mute">Admin kami akan menghubungi Anda melalui WhatsApp di <b class="font-medium text-ink">' + esc(o.customer.phone) + "</b>.</p>") +
    '<div class="mag"><a href="shop.html" class="btn btn-ghost">Lanjut Belanja</a></div></div>' +
    (wa ? '<p class="mt-3 text-[11px] text-mute">Tombol akan membuka WhatsApp dengan ringkasan pesanan yang sudah terisi.</p>' : "") + "</div>" +

    '<div class="mt-6 grid gap-6 md:grid-cols-2"><section class="' + card + '"><h2 class="font-serif text-2xl">Rincian Pesanan</h2><ul class="mt-4 space-y-3">' +
    o.lines.map(function (l) {
      return '<li class="flex gap-3 text-sm"><div class="w-12 shrink-0">' + T.imgBox({ src: l.image, alt: "", fit: "contain", cls: "rounded-lg" }) + "</div>" +
        '<div class="flex-1"><p class="leading-tight">' + esc(l.brand + " " + l.name) + '</p><p class="text-xs text-mute">' + esc(l.size) + " · " + l.qty + " × " + T.idr(l.price) + "</p></div><p>" + T.idr(l.price * l.qty) + "</p></li>";
    }).join("") + "</ul>" +
    '<div class="mt-4 space-y-2 border-t border-line pt-4 text-sm">' +
    '<div class="flex justify-between"><span class="text-mute">Subtotal</span><span>' + T.idr(o.totals.subtotal) + "</span></div>" +
    '<div class="flex justify-between"><span class="text-mute">Ongkos kirim</span><span>' + (o.totals.shipping ? T.idr(o.totals.shipping) : "Gratis") + "</span></div>" +
    '<div class="flex justify-between border-t border-line pt-3"><span>Total</span><span class="text-lg text-accent">' + T.idr(o.totals.total) + "</span></div></div></section>" +

    '<section class="space-y-5 ' + card + ' text-sm"><div><h2 class="font-serif text-2xl">Pengiriman</h2><p class="mt-3">' + esc(o.customer.name) + "</p>" +
    '<p class="text-mute">' + esc(o.customer.phone) + (o.customer.email ? " · " + esc(o.customer.email) : "") + "</p>" +
    '<p class="mt-2 text-mute">' + esc(fullAddress(o.customer)) + "</p>" +
    (o.customer.note ? '<p class="mt-2 text-xs text-mute">Catatan: ' + esc(o.customer.note) + "</p>" : "") + "</div>" +
    '<div class="border-t border-line pt-5"><h2 class="font-serif text-2xl">Pembayaran</h2><p class="mt-3">' + esc(o.payment.label) + '</p><p class="text-xs text-mute">' + esc(o.payment.desc) + "</p></div></section></div>" +

    '<section class="mt-6 ' + card + '"><h2 class="font-serif text-2xl">Langkah Selanjutnya</h2><ol class="mt-4 space-y-4">' +
    NEXT.map(function (n, i) {
      return '<li class="flex gap-4"><span class="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line text-xs text-mute">' + (i + 1) + '</span><div><p class="text-sm">' + n[0] + '</p><p class="text-xs text-mute">' + n[1] + "</p></div></li>";
    }).join("") + "</ol></section></div>";

  var copy = $("#copy-id");
  copy.addEventListener("click", function () {
    var done = function () { copy.innerHTML = T.icon("check", 18); setTimeout(function () { copy.innerHTML = T.icon("copy", 18); }, 1500); };
    if (navigator.clipboard) navigator.clipboard.writeText(o.id).then(done, function () { /* clipboard tidak tersedia */ });
  });
})();
