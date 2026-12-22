// ─────────────────────────────────────────────────────────────────────────────
// PENGATURAN SITUS VELNORA
// Ubah nilai di sini, lalu jalankan `npm run build` di folder _build.
// Build akan menulis ulang semua halaman HTML, sitemap, dan js/config.js.
// ─────────────────────────────────────────────────────────────────────────────

export const SITE = {
  name: "VELNORA",
  // Alamat situs (tanpa garis miring di akhir). Saat ini GitHub Pages; ganti ke domain sendiri bila sudah ada.
  // Dipakai untuk canonical, Open Graph, sitemap.xml, dan robots.txt.
  url: "https://imoamm.github.io/velnora",
  tagline: "Temukan Aroma Khas Anda",
  // Animasi pembuka (logo) pada kunjungan pertama di beranda, sekitar 2 detik.
  // Set false bila ingin skor kecepatan (LCP) yang lebih baik.
  preloader: true,
};

// Nomor WhatsApp toko (format internasional tanpa +).
export const WHATSAPP_NUMBER = "6281952531217";
// Tampilan nomor CS di website.
export const CS_PHONE_DISPLAY = "+62 819-5253-1217";
export const CS_PHONE_E164 = "+6281952531217";
export const EMAIL = "hello@velnora.com";

// Tautan sosial media (ganti dengan akun asli).
export const SOCIAL = { instagram: "https://instagram.com", facebook: "https://facebook.com" };

// Ongkos kirim — sesuaikan dengan kebijakan toko.
export const SHIPPING = { freeOver: 500000, flatFee: 20000, eta: "2–5 hari kerja" };

// Metode pembayaran yang ditampilkan di halaman checkout.
export const PAYMENT_METHODS = [
  { id: "transfer", label: "Transfer Bank", desc: "Nomor rekening dikirim admin melalui WhatsApp setelah pesanan dikonfirmasi." },
  { id: "qris", label: "QRIS", desc: "Kode QRIS dikirim admin melalui WhatsApp setelah pesanan dikonfirmasi." },
];

export const CONSULT_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Halo Velnora, saya ingin konsultasi memilih parfum.")}`;
