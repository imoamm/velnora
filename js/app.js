/* VELNORA — skrip bersama untuk semua halaman:
   keranjang & favorit (localStorage), badge, header, menu mobile, quick view,
   animasi reveal, tilt 3D, tombol magnetik, parallax hero. */
(function () {
  "use strict";
  var V = window.VELNORA, T = window.VLN_T;
  var root = document.documentElement;
  var base = root.getAttribute("data-base") || ""; // "" di halaman utama, "../" di folder produk/
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var byId = {};
  V.products.forEach(function (p) { byId[p.id] = p; });
  var variantOf = function (p, size) { return p.variants.filter(function (v) { return v.size === size; })[0] || p.variants[0]; };

  /* ── Penyimpanan (format sama dengan versi React: { state, version }) ───── */
  function load(key, version, init) {
    try { var r = JSON.parse(localStorage.getItem(key)); if (r && r.version === version && r.state) return r.state; } catch (e) { /* abaikan */ }
    return init();
  }
  function save(key, version, state) { try { localStorage.setItem(key, JSON.stringify({ state: state, version: version })); } catch (e) { /* mode privat */ } }
  function emit(name) { document.dispatchEvent(new CustomEvent("vln:" + name)); }

  /* ── Keranjang ───────────────────────────────────────────────────────────── */
  var CART = "velnora-cart";
  var cart = {
    items: function () { return load(CART, 2, function () { return { items: [] }; }).items || []; },
    set: function (items) { save(CART, 2, { items: items }); emit("cart"); },
    add: function (id, size, qty) {
      qty = qty || 1;
      var key = id + ":" + size, items = cart.items(), found = false;
      items = items.map(function (i) { if (i.key === key) { found = true; return { key: key, id: id, size: size, qty: Math.min(99, i.qty + qty) }; } return i; });
      if (!found) items.push({ key: key, id: id, size: size, qty: qty });
      cart.set(items);
    },
    setQty: function (key, qty) {
      cart.set(cart.items().map(function (i) { return i.key === key ? { key: i.key, id: i.id, size: i.size, qty: Math.min(99, Math.max(1, qty)) } : i; }));
    },
    remove: function (key) { cart.set(cart.items().filter(function (i) { return i.key !== key; })); },
    clear: function () { cart.set([]); },
    // item ({id,size,qty}) → baris lengkap (nama, harga per ukuran, gambar per ukuran)
    lines: function () {
      return cart.items().map(function (i) {
        var p = byId[i.id], v = p && p.variants.filter(function (x) { return x.size === i.size; })[0];
        return p && v ? { key: i.key, id: p.id, name: p.name, brand: p.brand, url: p.url, size: v.size, price: v.price, image: v.image, qty: i.qty } : null;
      }).filter(Boolean);
    },
    count: function () { return cart.items().reduce(function (a, i) { return a + i.qty; }, 0); },
    totals: function (lines) {
      var S = V.config.shipping;
      var subtotal = lines.reduce(function (a, l) { return a + l.price * l.qty; }, 0);
      var shipping = subtotal <= 0 || subtotal >= S.freeOver ? 0 : S.flatFee;
      return { subtotal: subtotal, shipping: shipping, total: subtotal + shipping, remaining: Math.max(0, S.freeOver - subtotal), count: lines.reduce(function (a, l) { return a + l.qty; }, 0) };
    },
  };

  /* ── Favorit ─────────────────────────────────────────────────────────────── */
  var WISH = "velnora-wishlist";
  var wish = {
    ids: function () { return load(WISH, 2, function () { return { ids: [] }; }).ids || []; },
    has: function (id) { return wish.ids().indexOf(id) > -1; },
    toggle: function (id) {
      var ids = wish.ids();
      ids = ids.indexOf(id) > -1 ? ids.filter(function (x) { return x !== id; }) : ids.concat(id);
      save(WISH, 2, { ids: ids }); emit("wish");
    },
  };

  /* ── Riwayat pesanan (20 terakhir, hanya di browser pelanggan) ───────────── */
  var ORD = "velnora-orders";
  var orders = {
    all: function () { return load(ORD, 1, function () { return { orders: [] }; }).orders || []; },
    place: function (o) { save(ORD, 1, { orders: [o].concat(orders.all()).slice(0, 20) }); },
    find: function (id) { return orders.all().filter(function (o) { return o.id === id; })[0]; },
  };

  /* ── Badge & tombol favorit ──────────────────────────────────────────────── */
  var last = {};
  function setBadge(sel, n) {
    $$(sel).forEach(function (b) {
      b.textContent = n; b.hidden = !n;
      if (last[sel] !== undefined && last[sel] !== n && n) { b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); }
    });
    last[sel] = n;
  }
  function updateBadges() { setBadge("[data-cart-count]", cart.count()); setBadge("[data-wish-count]", wish.ids().length); }
  function syncWish() {
    var ids = wish.ids();
    $$("[data-wish]").forEach(function (b) {
      var on = ids.indexOf(+b.getAttribute("data-wish")) > -1;
      b.classList.toggle("is-wished", on);
      b.setAttribute("aria-pressed", on);
      b.setAttribute("aria-label", on ? "Hapus dari favorit" : "Tambah ke favorit");
    });
  }
  document.addEventListener("vln:cart", updateBadges);
  document.addEventListener("vln:wish", function () { updateBadges(); syncWish(); });
  addEventListener("storage", function () { updateBadges(); syncWish(); emit("cart"); emit("wish"); });

  // Ubah teks tombol sementara ("Ditambahkan ✓")
  function flash(el, text, ms) {
    if (!el) return;
    if (el._orig === undefined) el._orig = el.textContent;
    el.textContent = text; clearTimeout(el._t);
    el._t = setTimeout(function () { el.textContent = el._orig; }, ms || 1200);
  }

  /* ── Quick view ──────────────────────────────────────────────────────────── */
  var qv, qvTrigger, qvProduct, qvSize;
  function buildQV() {
    qv = document.createElement("div");
    qv.className = "qv"; qv.id = "quick-view";
    qv.innerHTML = '<div class="qv-panel relative grid max-h-[90vh] w-full max-w-3xl overflow-auto rounded-3xl bg-ivory md:grid-cols-2" role="dialog" aria-modal="true" aria-labelledby="qv-title">' +
      '<button type="button" data-qv-close aria-label="Tutup" class="absolute right-4 top-4 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/80 backdrop-blur transition hover:rotate-90">' + T.icon("x", 18) + "</button>" +
      '<div data-qv-img></div><div class="flex flex-col justify-center p-6 md:p-10" data-qv-body></div></div>';
    document.body.appendChild(qv);
    qv.addEventListener("click", function (e) {
      if (e.target === qv || e.target.closest("[data-qv-close]")) return closeQuick();
      var s = e.target.closest("[data-size]");
      if (s) { qvSize = s.getAttribute("data-size"); paintQV(); }
      if (e.target.closest("[data-qv-add]")) { cart.add(qvProduct.id, qvSize, 1); flash($("[data-qv-add]", qv), "Ditambahkan ✓", 1200); }
    });
  }
  function paintQV() {
    var p = qvProduct, v = variantOf(p, qvSize);
    $("[data-qv-img]", qv).innerHTML = T.imgBox({ src: base + v.image, alt: p.brand + " " + p.name + " " + v.size, fit: "contain", ratio: "aspect-[4/5] md:aspect-auto md:h-full" });
    var body = $("[data-qv-body]", qv);
    body.innerHTML =
      '<p class="text-[11px] uppercase tracking-[.25em] text-mute">' + T.esc(p.brand) + " · " + T.esc(p.category) + "</p>" +
      '<h3 id="qv-title" class="mt-2 font-serif text-4xl">' + T.esc(p.name) + "</h3>" +
      '<p class="mt-2 text-xl text-accent">' + T.idr(v.price) + "</p>" +
      '<p class="mt-4 text-sm text-mute">' + T.esc(p.description) + "</p>" +
      '<p class="mt-4 text-sm"><span class="text-mute">' + T.esc(p.notesLabel) + ": </span>" + T.esc(p.notes.join(" · ")) + "</p>" +
      '<div class="mt-5"><p class="label-sm">Ukuran</p>' + T.sizePickerHTML(p.variants, qvSize) + "</div>" +
      '<div class="mt-6 flex flex-wrap gap-3">' +
      '<div class="mag"><button type="button" data-qv-add class="btn btn-solid">Tambah ke Keranjang</button></div>' +
      '<div class="mag"><a href="' + base + p.url + '" class="btn btn-ghost">Detail Lengkap</a></div></div>';
  }
  function openQuick(id, trigger) {
    qvProduct = byId[id]; if (!qvProduct) return;
    qvSize = qvProduct.variants[0].size; qvTrigger = trigger || document.activeElement;
    if (!qv) buildQV();
    paintQV();
    document.body.style.overflow = "hidden";
    qv.classList.add("open");
    $("[data-qv-close]", qv).focus();
  }
  function closeQuick() {
    if (!qv || !qv.classList.contains("open")) return;
    qv.classList.remove("open"); document.body.style.overflow = "";
    if (qvTrigger && qvTrigger.focus) qvTrigger.focus();
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeQuick(); closeMenu(); }
    if (e.key === "Tab" && qv && qv.classList.contains("open")) { // jaga fokus di dalam dialog
      var f = $$("button, a[href]", qv).filter(function (x) { return x.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], lastEl = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
      else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
    }
  });

  /* ── Klik global: favorit, quick view, tambah ke keranjang ───────────────── */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-wish]");
    if (b) { wish.toggle(+b.getAttribute("data-wish")); return; }
    b = e.target.closest("[data-quick]");
    if (b) { openQuick(+b.getAttribute("data-quick"), b); return; }
    b = e.target.closest("[data-add]");
    if (b) {
      var id = +b.getAttribute("data-add");
      if (b.hasAttribute("data-multi")) openQuick(id, b);
      else { cart.add(id, byId[id].variants[0].size, 1); flash($("[data-label]", b), "Ditambahkan ✓", 1200); }
    }
  });

  /* ── Header & menu mobile ────────────────────────────────────────────────── */
  var header = $(".site-header"), menu = $("#mobile-menu"), menuBtn = $("#menu-open");
  function onScroll() { if (header) header.classList.toggle("is-scrolled", window.scrollY > 30); }
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  function openMenu() { menu.classList.add("open"); menu.removeAttribute("inert"); menuBtn.setAttribute("aria-expanded", "true"); document.body.style.overflow = "hidden"; $("#menu-close").focus(); }
  function closeMenu() {
    if (!menu || !menu.classList.contains("open")) return;
    menu.classList.remove("open"); menu.setAttribute("inert", ""); menuBtn.setAttribute("aria-expanded", "false"); document.body.style.overflow = ""; menuBtn.focus();
  }
  if (menu) { menuBtn.addEventListener("click", openMenu); $("#menu-close").addEventListener("click", closeMenu); }

  /* ── Reveal saat scroll ──────────────────────────────────────────────────── */
  function initReveal(scope) {
    var els = $$("[data-reveal]:not(.in)", scope);
    if (reduce || !("IntersectionObserver" in window)) { els.forEach(function (el) { el.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } });
    }, { rootMargin: "0px 0px -12% 0px" });
    els.forEach(function (el) {
      if (el.getAttribute("data-reveal") === "stagger") Array.prototype.forEach.call(el.children, function (c, i) { c.style.setProperty("--i", Math.min(i, 11)); });
      io.observe(el);
    });
  }

  /* ── Tilt 3D, kilau, tombol magnetik ─────────────────────────────────────── */
  var fine = matchMedia("(hover: hover) and (pointer: fine)");
  function tiltReset(t) {
    t.classList.remove("is-over"); t.style.transform = "";
    var s = $("[data-shift]", t); if (s) s.style.translate = "";
  }
  document.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse" || reduce || !fine.matches || !e.target.closest) return;
    var t = e.target.closest("[data-tilt]");
    if (t) {
      var r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, max = +t.getAttribute("data-tilt") || 7;
      t.classList.add("is-over");
      t.style.transform = "perspective(900px) rotateX(" + (0.5 - y) * 2 * max + "deg) rotateY(" + (x - 0.5) * 2 * max + "deg)";
      t.style.setProperty("--gx", x * 100 + "%"); t.style.setProperty("--gy", y * 100 + "%");
      var s = $("[data-shift]", t); if (s) s.style.translate = (0.5 - x) * 32 + "px " + (0.5 - y) * 32 + "px";
    }
    var m = e.target.closest(".mag");
    if (m) {
      var q = m.getBoundingClientRect();
      m.style.transform = "translate(" + (e.clientX - q.left - q.width / 2) * 0.25 + "px," + (e.clientY - q.top - q.height / 2) * 0.25 + "px)";
    }
  });
  document.addEventListener("pointerout", function (e) {
    if (!e.target.closest) return;
    var t = e.target.closest("[data-tilt]"); if (t && !t.contains(e.relatedTarget)) tiltReset(t);
    var m = e.target.closest(".mag"); if (m && !m.contains(e.relatedTarget)) m.style.transform = "";
  });

  /* ── Parallax hero ───────────────────────────────────────────────────────── */
  var par = $$("[data-parallax]");
  if (par.length && !reduce) {
    var tick = false;
    var run = function () {
      tick = false;
      par.forEach(function (el) {
        var host = el.closest("section") || el, r = host.getBoundingClientRect();
        var p = Math.min(1, Math.max(0, -r.top / r.height));
        el.style.translate = "0 " + p * (+el.getAttribute("data-parallax") || 90) + "px";
      });
    };
    addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(run); } }, { passive: true });
  }

  /* ── Tahun di footer ─────────────────────────────────────────────────────── */
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ── API untuk skrip halaman ─────────────────────────────────────────────── */
  window.VLN = {
    V: V, T: T, base: base, byId: byId, variantOf: variantOf, cart: cart, wish: wish, orders: orders,
    $: $, $$: $$, flash: flash, openQuick: openQuick, syncWish: syncWish, updateBadges: updateBadges, initReveal: initReveal,
    config: V.config, idr: T.idr, esc: T.esc,
  };

  updateBadges(); syncWish(); initReveal();
})();
