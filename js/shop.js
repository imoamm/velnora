/* VELNORA — halaman Belanja: cari, filter brand & aroma, urutkan, muat lebih banyak.
   Semua kartu produk sudah ada di HTML (terbaca mesin pencari); skrip ini hanya menampilkan/menyembunyikan. */
(function () {
  "use strict";
  var L = window.VLN, $ = L.$, $$ = L.$$, norm = L.T.norm;
  var PAGE = 8;

  var grid = $("#shop-grid"), cards = $$(".pcard", grid);
  cards.forEach(function (c, i) { c._i = i; c._price = +c.dataset.price; c._new = +c.dataset.new; c._frag = c.dataset.pFrag.split("|"); });
  var qEl = $("#shop-q"), sortEl = $("#shop-sort"), resetEl = $("#shop-reset"), countEl = $("#shop-count"), emptyEl = $("#shop-empty"), moreWrap = $("#shop-more");
  var brandBtns = $$("button[data-brand]"), fragBtns = $$("button[data-frag]");
  var FRAGS = fragBtns.map(function (b) { return b.dataset.frag; });

  var sp = new URLSearchParams(location.search);
  var st = {
    q: sp.get("q") || "",
    brand: sp.get("brand") || "Semua",
    sort: sp.get("sort") || "featured",
    frags: (sp.get("aroma") || "").split(",").filter(function (f) { return FRAGS.indexOf(f) > -1; }),
    visible: PAGE,
  };
  if (["featured", "new", "low", "high"].indexOf(st.sort) < 0) st.sort = "featured";

  function syncUrl() {
    var p = new URLSearchParams();
    if (st.q) p.set("q", st.q);
    if (st.brand !== "Semua") p.set("brand", st.brand);
    if (st.sort !== "featured") p.set("sort", st.sort);
    if (st.frags.length) p.set("aroma", st.frags.join(","));
    var s = p.toString();
    try { history.replaceState(null, "", location.pathname + (s ? "?" + s : "")); } catch (e) { /* file:// */ }
  }

  function render() {
    var needle = norm(st.q.trim());
    var list = cards.filter(function (c) {
      return (st.brand === "Semua" || c.dataset.pBrand === st.brand) &&
        (!st.frags.length || st.frags.some(function (f) { return c._frag.indexOf(f) > -1; })) &&
        c.dataset.search.indexOf(needle) > -1;
    });
    if (st.sort === "low") list.sort(function (a, b) { return a._price - b._price || a._i - b._i; });
    else if (st.sort === "high") list.sort(function (a, b) { return b._price - a._price || a._i - b._i; });
    else if (st.sort === "new") list.sort(function (a, b) { return b._new - a._new || a._i - b._i; });
    else list.sort(function (a, b) { return a._i - b._i; });

    var shown = list.slice(0, st.visible), set = new Set(shown);
    // susun ulang DOM sesuai urutan, lalu sembunyikan yang tidak tampil
    var frag = document.createDocumentFragment();
    list.forEach(function (c) { frag.appendChild(c); });
    cards.forEach(function (c) { if (list.indexOf(c) < 0) frag.appendChild(c); });
    grid.appendChild(frag);
    var n = 0;
    cards.forEach(function (c) {
      var show = set.has(c), was = !c.hidden;
      c.hidden = !show;
      if (show && !was) { c.style.setProperty("--i", Math.min(n % PAGE, 11)); c.classList.remove("card-in"); void c.offsetWidth; c.classList.add("card-in"); n++; }
    });

    countEl.textContent = "Menampilkan " + shown.length + " dari " + list.length + " produk";
    emptyEl.hidden = list.length > 0;
    moreWrap.hidden = st.visible >= list.length;
    resetEl.hidden = !(st.q || st.brand !== "Semua" || st.frags.length);
    brandBtns.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.brand === st.brand); });
    fragBtns.forEach(function (b) { b.setAttribute("aria-pressed", st.frags.indexOf(b.dataset.frag) > -1); });
    qEl.value = st.q; sortEl.value = st.sort;
    syncUrl();
  }

  function change(fn) { fn(); st.visible = PAGE; render(); }

  qEl.addEventListener("input", function () { change(function () { st.q = qEl.value; }); });
  sortEl.addEventListener("change", function () { change(function () { st.sort = sortEl.value; }); });
  brandBtns.forEach(function (b) { b.addEventListener("click", function () { change(function () { st.brand = b.dataset.brand; }); }); });
  fragBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      change(function () {
        var f = b.dataset.frag, i = st.frags.indexOf(f);
        if (i > -1) st.frags.splice(i, 1); else st.frags.push(f);
      });
    });
  });
  resetEl.addEventListener("click", function () { change(function () { st.q = ""; st.brand = "Semua"; st.sort = "featured"; st.frags = []; }); });
  $("#shop-more-btn").addEventListener("click", function () { st.visible += PAGE; render(); });

  render();
})();
