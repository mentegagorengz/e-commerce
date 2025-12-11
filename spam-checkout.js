const axios = require('axios');

// Pastikan URL sesuai dengan port NestJS kamu (default 3000)
const URL = 'http://localhost:3000/checkout';

// Skenario: 30 Orang berebut 10 Barang
const TOTAL_REQUESTS = 30;
const STOK_AWAL = 10;

async function spamServer() {
  console.log(
    `🔥 PERANG DIMULAI: ${TOTAL_REQUESTS} user vs ${STOK_AWAL} stok...`,
  );
  console.log('------------------------------------------------');

  const requests = [];

  // Siapkan 30 request serentak
  for (let i = 1; i <= TOTAL_REQUESTS; i++) {
    const payload = {
      userId: i,
      items: [{ productId: 1, qty: 1 }], // User beli 1 biji iPhone
    };

    // Tembak API
    requests.push(
      axios
        .post(URL, payload)
        .then((res) => ({
          id: i,
          status: '✅ SUKSES',
          msg: 'Order Created',
        }))
        .catch((err) => ({
          id: i,
          status: '❌ GAGAL ',
          msg: err.response?.data?.message || err.message,
        })),
    );
  }

  // JALAN!
  const results = await Promise.all(requests);

  // Hitung Skor
  const sukses = results.filter((r) => r.status.includes('SUKSES')).length;
  const gagal = results.filter((r) => r.status.includes('GAGAL')).length;

  // Cetak Log Per Request (biar kelihatan siapa yang menang)
  results.forEach((r) => console.log(`User ${r.id}: ${r.status} -> ${r.msg}`));

  console.log('\n------------------------------------------------');
  console.log(`📊 HASIL AKHIR:`);
  console.log(`Stok Awal : ${STOK_AWAL}`);
  console.log(`Terjual   : ${sukses}`);
  console.log(`Ditolak   : ${gagal}`);
  console.log('------------------------------------------------');

  if (sukses === STOK_AWAL) {
    console.log('🏆 SISTEM SEMPURNA! Tidak ada overselling.');
  } else if (sukses > STOK_AWAL) {
    console.log('💀 FATAL ERROR: Overselling terjadi! (Stok minus)');
  } else {
    console.log('⚠️ ANEH: Terjual kurang dari stok? Cek error log.');
  }
}

spamServer();
