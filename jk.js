// ============================================================================
// JURAGAN KOS — Pustaka bersama untuk index.html, pemilik.html, akun.html.
// Memakai window.JK_CONFIG dari config.js. Semua data lewat RPC Supabase
// (SECURITY DEFINER, sesi token) — pola yang sama dengan Rise / Properti.
// ============================================================================
(function () {
  var cfg = window.JK_CONFIG || { SUPABASE_URL: "", ANON_KEY: "" };

  var BULAN_ID = ["Januari", "Februari", "Maret", "April", "Mei", "Juni",
                  "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

  function aktif() {
    return !!(cfg.SUPABASE_URL && cfg.ANON_KEY);
  }

  // Panggil satu RPC; selalu kembalikan Promise yang resolve ke jsonb hasil.
  function rpc(nama, params) {
    return fetch(cfg.SUPABASE_URL + "/rest/v1/rpc/" + nama, {
      method: "POST",
      headers: {
        "apikey": cfg.ANON_KEY,
        "Authorization": "Bearer " + cfg.ANON_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(params || {})
    }).then(function (r) {
      return r.text().then(function (t) {
        var j = null;
        try { j = t ? JSON.parse(t) : null; } catch (e) { /* abaikan */ }
        if (!r.ok) {
          throw new Error((j && (j.message || j.hint)) || ("HTTP " + r.status));
        }
        return j;
      });
    });
  }

  // ---------- sesi (token di localStorage, sama seperti sistem Rise) ----------
  function sesi() {
    var token = localStorage.getItem("jk_token");
    if (!token) return null;
    return {
      token: token,
      peran: localStorage.getItem("jk_peran") || "",
      nama: localStorage.getItem("jk_nama") || ""
    };
  }
  function simpanSesi(hasil) {
    localStorage.setItem("jk_token", hasil.token);
    localStorage.setItem("jk_peran", hasil.peran || "");
    localStorage.setItem("jk_nama", hasil.nama || "");
  }
  function keluar() {
    localStorage.removeItem("jk_token");
    localStorage.removeItem("jk_peran");
    localStorage.removeItem("jk_nama");
  }

  // ---------- format ----------
  function rpFull(n) {
    return "Rp" + Math.round(Number(n) || 0).toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }
  // 'YYYY-MM' -> 'Desember 2026'
  function formatPeriode(p) {
    if (!p) return "-";
    var b = p.split("-");
    if (b.length !== 2) return p;
    var idx = Number(b[1]) - 1;
    return (BULAN_ID[idx] || b[1]) + " " + b[0];
  }
  // ISO timestamptz -> '2 Des 2026, 16.05 WIB'
  function formatWaktu(iso) {
    if (!iso) return "-";
    try {
      return new Date(iso).toLocaleString("id-ID", {
        timeZone: "Asia/Jakarta", day: "numeric", month: "short",
        year: "numeric", hour: "2-digit", minute: "2-digit"
      }).replace(/\./g, ":") + " WIB";
    } catch (e) { return iso; }
  }
  function labelStatusBooking(s) {
    return {
      "menunggu_bayar": "Menunggu pembayaran",
      "terkonfirmasi": "Terkonfirmasi",
      "aktif": "Aktif",
      "batal": "Batal",
      "kedaluwarsa": "Kedaluwarsa"
    }[s] || s;
  }

  // ---------- favorit (dibawa dari situs publik ke akun.html) ----------
  // Disimpan sebagai snapshot ringkas listing agar akun.html tetap bisa
  // menampilkannya walau listing berubah.
  function muatFav() {
    try { return JSON.parse(localStorage.getItem("jk_favs") || "[]"); }
    catch (e) { return []; }
  }
  function simpanFav(listings, favSet) {
    var snap = [];
    listings.forEach(function (l) {
      if (favSet.has(l.id)) {
        snap.push({
          id: l.id, nama: l.nama, area: l.area,
          hargaMulai: (typeof l.hargaMulai === "number") ? l.hargaMulai : null,
          hargaDasar: l.hargaDasar, satuan: l.satuan || "bulan"
        });
      }
    });
    try { localStorage.setItem("jk_favs", JSON.stringify(snap)); } catch (e) {}
  }

  window.JK = {
    aktif: aktif,
    rpc: rpc,
    sesi: sesi,
    simpanSesi: simpanSesi,
    keluar: keluar,
    rpFull: rpFull,
    formatPeriode: formatPeriode,
    formatWaktu: formatWaktu,
    labelStatusBooking: labelStatusBooking,
    muatFav: muatFav,
    simpanFav: simpanFav,
    // Rekening resmi pembayaran Juragan Kos (transfer persis sampai digit terakhir)
    BANK: { bank: "BCA", norek: "8915426081", an: "Bastomi" },
    // Gambar pengganti bila foto_url kosong (ikon rumah, warna merek)
    PLACEHOLDER_IMG: "data:image/svg+xml;utf8," + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500">' +
      '<rect width="800" height="500" fill="#e2f0e8"/>' +
      '<g fill="none" stroke="#0c6b4e" stroke-width="14" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M250 330 400 210l150 120"/><path d="M285 305v105h230V305"/><path d="M365 410v-60h70v60"/></g>' +
      '<text x="400" y="465" font-family="sans-serif" font-size="30" fill="#0c6b4e" text-anchor="middle">Juragan Kos</text></svg>')
  };
})();
