# VELNORA — situs statis (HTML, CSS, JS)

Buka `index.html` langsung di browser, atau upload seluruh isi folder ini ke hosting statis
(Netlify, Vercel, Cloudflare Pages, GitHub Pages, cPanel).

## Sebelum publikasi
1. **Ganti domain**: buka `_build/site.config.mjs`, ubah `SITE.url`, lalu jalankan build (lihat bawah).
   Domain ini dipakai untuk canonical, Open Graph, `sitemap.xml`, dan `robots.txt`.
2. Ganti tautan Instagram/Facebook di `SOCIAL` (file yang sama).
3. Kirim `sitemap.xml` ke Google Search Console.

## Struktur
- `*.html`, `produk/*.html` — halaman jadi (satu file HTML per produk, URL berbasis nama)
- `css/style.css` — stylesheet hasil kompilasi Tailwind (sumber: `_build/style.src.css`)
- `js/` — skrip biasa tanpa framework. `app.js` (umum), `shop.js`, `product.js`, `cart.js`, `checkout.js`, `order.js`, `wishlist.js`
- `images/`, `fonts/` — aset (font di-host sendiri)

## Mengubah produk, harga, atau pengaturan
Edit `_build/products.mjs` (produk) atau `_build/site.config.mjs` (WhatsApp, ongkir, pembayaran), lalu:

    cd _build
    npm install      # sekali saja (butuh Node.js 18+)
    npm run build    # menulis ulang semua HTML, sitemap, dan CSS

Folder `_build` tidak perlu di-upload ke hosting.

## Catatan
- Keranjang, favorit, dan riwayat pesanan disimpan di `localStorage` browser pelanggan. Pesanan dikonfirmasi lewat WhatsApp; tidak ada server.
- Animasi pembuka logo bisa dimatikan dengan `SITE.preloader = false` (membantu skor kecepatan).
- Status stok pada data terstruktur produk (`schema.org`) diset "InStock"; sesuaikan di `_build/build.mjs` bila perlu.
