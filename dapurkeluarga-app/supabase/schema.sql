-- ============================================================================
-- DapurKeluarga — Supabase PostgreSQL Schema & Row Level Security (RLS)
-- Jalankan script ini di Supabase Dashboard -> SQL Editor
-- ============================================================================

create extension if not exists "uuid-ossp";

-- 1. Tabel Keluarga (Workspace bersama untuk satu keluarga)
create table if not exists public.families (
  id uuid primary key default uuid_generate_v4(),
  name text not null default 'Keluarga Saya',
  weekly_budget integer not null default 500000,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 2. Tabel Profil User (Terhubung dengan auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default 'Pengguna',
  role text not null default 'Ibu',
  family_id uuid references public.families(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 3. Tabel Anggota Keluarga (Untuk catatan preferensi/alergi saat meal prep)
create table if not exists public.family_members (
  id uuid primary key default uuid_generate_v4(),
  family_id uuid not null references public.families(id) on delete cascade,
  name text not null,
  role text not null default 'Anggota',
  dietary_notes text default '',
  created_at timestamptz not null default now()
);

-- 4. Tabel Buku Menu (Resep)
create table if not exists public.recipes (
  id uuid primary key default uuid_generate_v4(),
  family_id uuid not null references public.families(id) on delete cascade,
  title text not null,
  category text not null check (category in ('Sarapan', 'Lauk Utama', 'Sayur & Kuah', 'Camilan & Bekal')),
  prep_minutes integer not null default 20,
  servings integer not null default 4,
  estimated_cost integer not null default 25000,
  calories integer not null default 350,
  prep_notes text default '',
  instructions text default '',
  ingredients jsonb not null default '[]'::jsonb,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 5. Tabel Jadwal Meal Prep Mingguan
create table if not exists public.meal_plans (
  id uuid primary key default uuid_generate_v4(),
  family_id uuid not null references public.families(id) on delete cascade,
  day_index integer not null check (day_index between 0 and 6),
  meal_slot text not null check (meal_slot in ('Sarapan', 'Makan Siang', 'Makan Malam')),
  recipe_id uuid references public.recipes(id) on delete cascade,
  servings integer not null default 4,
  notes text default '',
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (family_id, day_index, meal_slot)
);

-- 6. Tabel List Belanja & Anggaran
create table if not exists public.shopping_items (
  id uuid primary key default uuid_generate_v4(),
  family_id uuid not null references public.families(id) on delete cascade,
  name text not null,
  quantity numeric not null default 1,
  unit text not null default 'pcs',
  category text not null default 'Lainnya' check (category in ('Protein', 'Sayur & Buah', 'Sembako', 'Bumbu & Lainnya', 'Lainnya')),
  estimated_price integer not null default 0,
  actual_price integer,
  is_checked boolean not null default false,
  added_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Helper Function
create or replace function public.get_my_family_id()
returns uuid
language sql
stable
security definer
as $$
  select family_id from public.profiles where id = auth.uid() limit 1;
$$;

-- Trigger Otomatis saat User Daftar
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  new_family_id uuid;
begin
  insert into public.families (name, weekly_budget, created_by)
  values (coalesce(new.raw_user_meta_data->>'family_name', 'Keluarga ' || split_part(new.email, '@', 1)), 500000, new.id)
  returning id into new_family_id;

  insert into public.profiles (id, email, full_name, role, family_id)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'role', 'Ibu'),
    new_family_id
  );

  insert into public.family_members (family_id, name, role, dietary_notes)
  values (
    new_family_id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'role', 'Ibu'),
    'Admin Dapur'
  );

  insert into public.recipes (family_id, title, category, prep_minutes, servings, estimated_cost, calories, prep_notes, instructions, ingredients, created_by)
  values
    (new_family_id, 'Ayam Ungkep Lengkuas', 'Lauk Utama', 35, 4, 48000, 380, 'Tahan 4 hari di kulkas chiller atau 2 minggu di freezer.', 'Haluskan bumbu, ungkep ayam dengan lengkuas parut hingga air menyusut, simpan dalam wadah kedap udara.', '[{"name":"Ayam Potong","qty":1,"unit":"kg","category":"Protein","est_price":38000},{"name":"Lengkuas & Bumbu Kuning","qty":1,"unit":"paket","category":"Bumbu & Lainnya","est_price":10000}]'::jsonb, new.id),
    (new_family_id, 'Sayur Sop Bening Bakso', 'Sayur & Kuah', 20, 4, 24000, 190, 'Potong wortel & kentang di awal minggu, rebus saat akan disajikan.', 'Didihkan air kaldu, masukkan wortel, kentang, bakso, lalu buncis dan seledri.', '[{"name":"Wortel & Kentang","qty":500,"unit":"gr","category":"Sayur & Buah","est_price":12000},{"name":"Bakso Sapi","qty":1,"unit":"bungkus","category":"Protein","est_price":12000}]'::jsonb, new.id),
    (new_family_id, 'Oatmeal Pisang & Madu', 'Sarapan', 10, 2, 16000, 280, 'Bisa dijadikan overnight oats di jar untuk 2-3 hari.', 'Masak oat dengan susu UHT, sajikan dengan irisan pisang dan madu.', '[{"name":"Rolled Oats","qty":200,"unit":"gr","category":"Sembako","est_price":10000},{"name":"Pisang Cavendish","qty":2,"unit":"buah","category":"Sayur & Buah","est_price":6000}]'::jsonb, new.id),
    (new_family_id, 'Tempe Orek Kering Kacang', 'Camilan & Bekal', 25, 6, 18000, 240, 'Awet 1 minggu di toples kedap udara, cocok untuk stok bekal.', 'Goreng tempe tipis hingga kering, tumis bersama bumbu kecap dan cabai merah.', '[{"name":"Tempe Papan","qty":2,"unit":"papan","category":"Protein","est_price":10000},{"name":"Kecap Manis & Cabai","qty":1,"unit":"set","category":"Bumbu & Lainnya","est_price":8000}]'::jsonb, new.id);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Row Level Security (RLS)
alter table public.families enable row level security;
alter table public.profiles enable row level security;
alter table public.family_members enable row level security;
alter table public.recipes enable row level security;
alter table public.meal_plans enable row level security;
alter table public.shopping_items enable row level security;

create policy "Users can view own profile" on public.profiles
  for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);

create policy "Family members can view their family" on public.families
  for select using (id = public.get_my_family_id());
create policy "Family members can update their family" on public.families
  for update using (id = public.get_my_family_id());

create policy "Family members CRUD" on public.family_members
  for all using (family_id = public.get_my_family_id())
  with check (family_id = public.get_my_family_id());

create policy "Recipes CRUD by family" on public.recipes
  for all using (family_id = public.get_my_family_id())
  with check (family_id = public.get_my_family_id());

create policy "Meal plans CRUD by family" on public.meal_plans
  for all using (family_id = public.get_my_family_id())
  with check (family_id = public.get_my_family_id());

create policy "Shopping items CRUD by family" on public.shopping_items
  for all using (family_id = public.get_my_family_id())
  with check (family_id = public.get_my_family_id());
