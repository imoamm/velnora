/* VELNORA — halaman Checkout: validasi form, 2 tahap (Pengiriman → Pembayaran), simpan pesanan. */
(function () {
  "use strict";
  var L = window.VLN, T = L.T, $ = L.$, $$ = L.$$, esc = T.esc;
  var C = L.config;

  var PHONE = /^(?:\+?62|0)8\d{7,12}$/;
  var RULES = {
    name: function (v) { return v.trim().length < 3 ? "Masukkan nama lengkap (minimal 3 karakter)." : ""; },
    phone: function (v) { return PHONE.test(v.replace(/[\s\-().]/g, "")) ? "" : "Masukkan nomor WhatsApp yang valid, contoh: 081234567890."; },
    email: function (v) { return v.trim() && !/^\S+@\S+\.\S+$/.test(v.trim()) ? "Format email tidak valid." : ""; },
    address: function (v) { return v.trim().length < 10 ? "Tulis alamat lengkap: jalan, nomor, RT/RW, kelurahan, kecamatan." : ""; },
    city: function (v) { return v.trim().length < 3 ? "Masukkan kota atau kabupaten." : ""; },
    province: function (v) { return v ? "" : "Pilih provinsi."; },
    postal: function (v) { return /^\d{5}$/.test(v.trim()) ? "" : "Kode pos terdiri dari 5 digit angka."; },
  };
  var ORDER = Object.keys(RULES);
  var touched = {}, stage = "ship", busy = false;

  var form = $("#co-form"), main = $("#co-main"), empty = $("#co-empty");
  var val = function (k) { return $("#" + k).value; };
  var errOf = function (k) { return RULES[k](val(k)); };

  function show(k) {
    var el = $("#" + k), e = touched[k] ? errOf(k) : "", p = $("#" + k + "-err"), h = $("#" + k + "-hint");
    p.textContent = e; p.hidden = !e;
    el.setAttribute("aria-invalid", !!e);
    if (e) el.setAttribute("aria-describedby", k + "-err"); else el.removeAttribute("aria-describedby");
    if (h) h.hidden = !!e;
  }
  ORDER.forEach(function (k) {
    var el = $("#" + k);
    el.addEventListener("blur", function () { touched[k] = true; show(k); });
    el.addEventListener("input", function () { if (touched[k]) show(k); });
  });
  var touchAll = function () { ORDER.forEach(function (k) { touched[k] = true; show(k); }); };
  var firstError = function () { return ORDER.filter(function (k) { return errOf(k); })[0]; };

  function fullAddress(c) { return c.address + ", " + c.city + ", " + c.province + " " + c.postal; }

  function renderSummary() {
    var lines = L.cart.lines(), t = L.cart.totals(lines);
    $("#co-aside").innerHTML =
      '<div class="flex items-center justify-between"><h2 class="font-serif text-2xl">Ringkasan Pesanan</h2><a href="cart.html" class="text-xs text-mute underline hover:text-ink">Ubah</a></div>' +
      '<ul class="max-h-64 space-y-3 overflow-auto px-2 pb-1 pt-2">' + lines.map(function (l) {
        return '<li class="flex gap-3 text-sm"><div class="relative w-14 shrink-0">' + T.imgBox({ src: l.image, alt: "", fit: "contain", cls: "rounded-lg" }) +
          '<span class="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-ink text-[10px] text-ivory">' + l.qty + "</span></div>" +
          '<div class="flex-1"><p class="leading-tight">' + esc(l.brand + " " + l.name) + '</p><p class="text-xs text-mute">' + esc(l.size) + "</p></div>" +
          "<p>" + T.idr(l.price * l.qty) + "</p></li>";
      }).join("") + "</ul>" +
      '<div class="space-y-2 border-t border-line pt-4 text-sm">' +
      '<div class="flex justify-between"><span class="text-mute">Subtotal (' + t.count + ' barang)</span><span>' + T.idr(t.subtotal) + "</span></div>" +
      '<div class="flex justify-between"><span class="text-mute">Ongkos kirim</span><span>' + (t.shipping ? T.idr(t.shipping) : "Gratis") + "</span></div>" +
      '<div class="flex justify-between border-t border-line pt-3"><span>Total</span><span class="text-lg text-accent">' + T.idr(t.total) + "</span></div></div>";
  }

  function refresh() {
    var has = L.cart.lines().length > 0;
    main.hidden = !has; empty.hidden = has;
    if (has) renderSummary();
  }

  function go(next) {
    stage = next;
    var ship = next === "ship";
    $("#stage-ship").hidden = !ship; $("#stage-pay").hidden = ship;
    $("#co-back-cart").hidden = !ship; $("#co-back-ship").hidden = ship;
    $("#co-steps").innerHTML = T.stepsHTML(ship ? 2 : 3);
    $("#co-submit [data-label]").innerHTML = ship ? "Lanjut ke Pembayaran " + T.icon("arrow-right", 16) : T.icon("lock", 14) + " Buat Pesanan";
    if (!ship) {
      var v = {}; ORDER.concat("note").forEach(function (k) { v[k] = val(k).trim(); });
      $("#pay-summary").innerHTML =
        "<p>" + esc(v.name) + "</p>" +
        '<p class="text-mute">' + esc(v.phone) + (v.email ? " · " + esc(v.email) : "") + "</p>" +
        '<p class="text-mute">' + esc(fullAddress(v)) + "</p>" +
        (v.note ? '<p class="pt-1 text-xs text-mute">Catatan: ' + esc(v.note) + "</p>" : "");
    }
    window.scrollTo(0, 0);
  }
  $("#co-edit").addEventListener("click", function () { go("ship"); });
  $("#co-back-ship").addEventListener("click", function () { go("ship"); });

  function newOrderId() {
    var ch = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", n = new Date(), rnd = "";
    for (var i = 0; i < 4; i++) rnd += ch[Math.floor(Math.random() * ch.length)];
    var d = String(n.getFullYear()).slice(2) + String(n.getMonth() + 1).padStart(2, "0") + String(n.getDate()).padStart(2, "0");
    return "VLN-" + d + "-" + rnd;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (busy) return;
    var bad = firstError();
    if (stage === "ship") {
      if (bad) { touchAll(); $("#" + bad).focus(); return; }
      go("pay"); return;
    }
    if (bad) { touchAll(); go("ship"); return; } // pengaman: data belum lengkap
    busy = true;
    var lines = L.cart.lines(), t = L.cart.totals(lines);
    var pm = C.payments.filter(function (m) { return m.id === form.elements.payment.value; })[0] || C.payments[0];
    var customer = {}; ORDER.concat("note").forEach(function (k) { customer[k] = val(k).trim(); });
    var order = {
      id: newOrderId(), createdAt: new Date().toISOString(), status: "Menunggu konfirmasi",
      customer: customer, lines: lines, totals: t, payment: { id: pm.id, label: pm.label, desc: pm.desc },
    };
    L.orders.place(order); L.cart.clear();
    location.replace("pesanan.html?id=" + encodeURIComponent(order.id));
  });

  document.addEventListener("vln:cart", function () { if (!busy) refresh(); });
  refresh(); go("ship");
})();
