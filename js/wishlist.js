/* VELNORA — halaman Favorit (dirender dari localStorage). */
(function () {
  "use strict";
  var L = window.VLN, T = L.T, $ = L.$;
  var rootEl = $("#wish-root");

  function render() {
    var ids = L.wish.ids();
    var list = L.V.products.filter(function (p) { return ids.indexOf(p.id) > -1; });
    if (!list.length) {
      rootEl.innerHTML = '<div class="py-24 text-center"><p class="font-serif text-3xl text-mute">Daftar favorit Anda masih kosong.</p><a href="' + L.base + 'shop.html" class="mt-4 inline-block text-accent">Temukan aroma</a></div>';
      return;
    }
    rootEl.innerHTML = T.gridHTML(list, L.base, "", true);
    L.syncWish();
  }
  document.addEventListener("vln:wish", render);
  render();
})();
