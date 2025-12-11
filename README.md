# 🛡️ Atomic Shop API: High-Concurrency Inventory System

Project ini adalah simulasi backend E-Commerce yang berfokus pada **Data Consistency** dan **Concurrency Control**. Dibangun untuk menangani masalah klasik *Overselling* (penjualan melebihi stok) saat trafik tinggi (Flash Sale) dan manajemen stok otomatis (Inventory Reservation).

## 🚀 Key Features

### 1. ACID-Compliant Checkout (Pessimistic Locking)
Menggunakan **PostgreSQL Row-Level Locking (`SELECT ... FOR UPDATE`)** via TypeORM QueryRunner.
- Mencegah *Race Condition* saat ribuan user checkout barang yang sama di milidetik yang sama.
- Menjamin stok tidak pernah minus (Atomic Transaction).

### 2. Event-Driven Inventory Reservation
Menggunakan **Redis** dan **BullMQ** untuk menangani "Ghost Orders".
- Saat checkout, stok dipotong dan timer (Job) dinyalakan.
- Jika pembayaran tidak diterima dalam batas waktu (TTL), stok otomatis dikembalikan ke gudang (*Self-Healing Inventory*).

### 3. Payment Webhook Simulation
- Endpoint simulasi untuk memvalidasi status pembayaran.
- Mencegah pembatalan stok jika user sudah membayar (*Happy Path*).

## 🛠️ Tech Stack

- **Framework:** NestJS (Node.js)
- **Database:** PostgreSQL
- **ORM:** TypeORM (Manual Transaction Mode)
- **Queue/Caching:** Redis & BullMQ
- **Validation:** class-validator

## 🧪 How It Works (The Logic)

1.  **User Checkout:**
    - Transaksi DB dimulai.
    - Product ID diurutkan (Sort) untuk mencegah **Deadlock**.
    - Query `PESSIMISTIC_WRITE` mengunci baris inventory.
    - Stok dikurangi -> Order dibuat (Status: PENDING).
    - Commit Transaksi.
    - Trigger Job ke Redis (Delay: 10 detik/5 menit).

2.  **Payment Process:**
    - Webhook menerima konfirmasi pembayaran.
    - Update status Order menjadi `PAID`.

3.  **Timeout Worker (Background Process):**
    - Saat timer habis, Worker mengecek status Order.
    - Jika `PENDING` -> Batalkan Order -> **Restock Inventory**.
    - Jika `PAID` -> Ignore.

## ⚙️ Setup & Run

1.  **Prerequisites:**
    - Node.js & NPM
    - PostgreSQL
    - Redis

2.  **Installation:**
    ```bash
    npm install
    ```

3.  **Database Configuration (.env):**
    ```env
    DB_HOST=localhost
    DB_PORT=5432
    DB_USERNAME=postgres
    DB_PASSWORD=yourpassword
    DB_NAME=atomic_shop
    ```

4.  **Run Server:**
    ```bash
    npm run start:dev
    ```

## ⚡ Stress Testing

Project ini dilengkapi script `spam-checkout.js` untuk mensimulasikan serangan *Concurrency*.

```bash
# Skenario: 30 Request bersamaan berebut 10 item
node spam-checkout.js