# DapurKeluarga — Aplikasi Meal Preparation Keluarga

Aplikasi meal preparation keluarga yang simpel, minimalis, dan informatif. Dilengkapi **Jadwal Meal Prep Mingguan**, **Buku Menu**, **List Belanja & Anggaran**, serta **Manajemen User & Anggota Keluarga** menggunakan **Next.js (App Router)**, **Tailwind CSS**, dan **Supabase**.

## Fitur Utama
1. **Jadwal Meal Prep Mingguan**: Atur menu Sarapan, Makan Siang, dan Makan Malam (Senin–Minggu), lengkap dengan estimasi biaya & waktu masak.
2. **Buku Menu Keluarga**: Simpan resep, takaran bahan, estimasi harga per porsi, kalori, dan catatan meal prep (tahan kulkas/freezer).
3. **List Belanja & Anggaran**: Sinkronkan bahan dari jadwal meal prep ke daftar belanja, pantau anggaran mingguan, dan catat harga aktual belanja.
4. **Multi-User & Profil Keluarga**: Autentikasi Supabase (Daftar/Masuk), serta daftar anggota keluarga beserta preferensi/alergi makanan.

## Cara Setup & Deploy ke Vercel

### 1. Setup Supabase
1. Buat proyek baru di [supabase.com](https://supabase.com).
2. Buka **SQL Editor** di dashboard Supabase, lalu salin dan jalankan seluruh isi file `supabase/schema.sql`.
3. Masuk ke **Project Settings -> API**, salin `Project URL` dan `anon public` key.
4. Di **Authentication -> Providers**, pastikan **Email** aktif (opsional: nonaktifkan *Confirm email* jika ingin login langsung tanpa verifikasi email saat testing).

### 2. Jalankan Lokal
```bash
npm install
cp .env.example .env.local
# Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY di .env.local
npm run dev
```

### 3. Deploy ke Vercel
1. Push folder proyek ini ke repository GitHub/GitLab/Bitbucket.
2. Buka [vercel.com](https://vercel.com) -> **Add New Project** -> pilih repository Anda.
3. Pada bagian **Environment Variables**, tambahkan:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Klik **Deploy**.
