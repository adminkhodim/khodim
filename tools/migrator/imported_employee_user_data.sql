-- =============================================================================
-- KHODIM.id — REAL DATA SPREADSHEET MIGRATION (DB_Pegawai, DB_ROLES, DB_USERS)
-- Source Spreadsheet: 1k16KlEIL0Rl8RctzJl9IEWbe5rjs1SBUddPlyoiT2yY
-- Target Tenant: 00000000-0000-0000-0000-000000000001
-- Total Pegawai: 12, Total Akun: 56
-- =============================================================================

-- 1. Master Roles (Peran Akses Tenant)
INSERT INTO public.roles (id, tenant_id, code, name, description, is_system, created_at)
VALUES ('0c62c695-9686-4e36-afa3-fd1c38d54475', '00000000-0000-0000-0000-000000000001', 'SUPER_ADMIN', 'Super Admin', 'Kendali penuh atas sistem, database, dan pengaturan global Khodim.', true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description;

INSERT INTO public.roles (id, tenant_id, code, name, description, is_system, created_at)
VALUES ('f9b2c42c-699c-4c16-a0db-f2d46fbd779a', '00000000-0000-0000-0000-000000000001', 'ADMIN_KESANTRIAN', 'Admin Unit', 'Mengelola data harian, pendaftaran, dan administrasi umum tanpa akses ke inti sistem.', true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description;

INSERT INTO public.roles (id, tenant_id, code, name, description, is_system, created_at)
VALUES ('26bf4c3c-f87b-4034-a646-9ca8d4b232d0', '00000000-0000-0000-0000-000000000001', 'ADMIN_KEUANGAN', 'Bendahara', 'Fokus pada pengelolaan SPP, donasi, laporan keuangan pesantren, dan pengeluaran.', true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description;

INSERT INTO public.roles (id, tenant_id, code, name, description, is_system, created_at)
VALUES ('019030a5-aef4-433a-a7f9-6e0cf675e8d1', '00000000-0000-0000-0000-000000000001', 'USTADZ', 'Ustadz / Pengajar', 'Akses input nilai rapor, hafalan tahfidz, sorogan, dan absensi kelas santri.', true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description;

INSERT INTO public.roles (id, tenant_id, code, name, description, is_system, created_at)
VALUES ('8c95d9ea-ac4c-49e0-a5f1-15c92f58139c', '00000000-0000-0000-0000-000000000001', 'PIMPINAN', 'Pimpinan / Pengasuh', 'Akses dasbor eksekutif, laporan global, dan perizinan kepulangan santri.', true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description;

INSERT INTO public.roles (id, tenant_id, code, name, description, is_system, created_at)
VALUES ('00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'WALI_SANTRI', 'Wali Santri', 'Akses terbatas aplikasi mobile untuk melihat tagihan, nilai, dan rekam jejak anak.', true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description;

-- 2. Master Employees (Data Pegawai & Asatidz)
INSERT INTO public.employees (
    id, tenant_id, nip, full_name, front_title, back_title, gender, 
    employment_status, primary_position, primary_unit, last_education, 
    phone_wa, email, address, joined_date, is_active, created_at, updated_at
) VALUES (
    '244639e0-591c-48e4-af79-f8097598ec1f', '00000000-0000-0000-0000-000000000001', '198005122010', 'Nasichatul Fuadah', 'Nyai Hj.', 'Al-Hafidzah', 'P',
    'TETAP', 'Pengasuh', 'Kepengasuhan / Tarbiyah', 'S2',
    '6281234567801', 'abdulsomad@pesantren.id', 'Kompleks Pesantren Blok A-01', '2010-07-15', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    nip = EXCLUDED.nip,
    full_name = EXCLUDED.full_name,
    front_title = EXCLUDED.front_title,
    back_title = EXCLUDED.back_title,
    gender = EXCLUDED.gender,
    employment_status = EXCLUDED.employment_status,
    primary_position = EXCLUDED.primary_position,
    primary_unit = EXCLUDED.primary_unit,
    phone_wa = EXCLUDED.phone_wa,
    email = EXCLUDED.email,
    address = EXCLUDED.address,
    joined_date = EXCLUDED.joined_date,
    is_active = EXCLUDED.is_active,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.employees (
    id, tenant_id, nip, full_name, front_title, back_title, gender, 
    employment_status, primary_position, primary_unit, last_education, 
    phone_wa, email, address, joined_date, is_active, created_at, updated_at
) VALUES (
    'a8077d50-15a9-483e-ad70-8f543688ee68', '00000000-0000-0000-0000-000000000001', '198508212015', 'Robi''atul Awaliyah', 'Ustadzah', 'Al-Hafidzah', 'P',
    'TETAP', 'Bidang Tahfidz Anak', 'Madrasah Aliyah', 'S2',
    '6281234567802', 'sitiaminah@pesantren.id', 'Jl. Melati No. 14, Sleman', '2015-08-01', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    nip = EXCLUDED.nip,
    full_name = EXCLUDED.full_name,
    front_title = EXCLUDED.front_title,
    back_title = EXCLUDED.back_title,
    gender = EXCLUDED.gender,
    employment_status = EXCLUDED.employment_status,
    primary_position = EXCLUDED.primary_position,
    primary_unit = EXCLUDED.primary_unit,
    phone_wa = EXCLUDED.phone_wa,
    email = EXCLUDED.email,
    address = EXCLUDED.address,
    joined_date = EXCLUDED.joined_date,
    is_active = EXCLUDED.is_active,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.employees (
    id, tenant_id, nip, full_name, front_title, back_title, gender, 
    employment_status, primary_position, primary_unit, last_education, 
    phone_wa, email, address, joined_date, is_active, created_at, updated_at
) VALUES (
    '1a2b0f10-5eab-4b75-a494-1eca20a408d0', '00000000-0000-0000-0000-000000000001', '199203152021', 'Izza Nazila', 'Ustadzah', 'Al-Hafidzah', 'P',
    'TETAP', 'Bendahara Keuangan Santri', 'Umum & Sarpras', 'S1',
    '6281234567803', 'budisantoso@pesantren.id', 'Jl. Magelang KM 7', '2021-02-10', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    nip = EXCLUDED.nip,
    full_name = EXCLUDED.full_name,
    front_title = EXCLUDED.front_title,
    back_title = EXCLUDED.back_title,
    gender = EXCLUDED.gender,
    employment_status = EXCLUDED.employment_status,
    primary_position = EXCLUDED.primary_position,
    primary_unit = EXCLUDED.primary_unit,
    phone_wa = EXCLUDED.phone_wa,
    email = EXCLUDED.email,
    address = EXCLUDED.address,
    joined_date = EXCLUDED.joined_date,
    is_active = EXCLUDED.is_active,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.employees (
    id, tenant_id, nip, full_name, front_title, back_title, gender, 
    employment_status, primary_position, primary_unit, last_education, 
    phone_wa, email, address, joined_date, is_active, created_at, updated_at
) VALUES (
    '0e534044-1add-4092-a4d7-c246e6b0a484', '00000000-0000-0000-0000-000000000001', '198811102012', 'Nazirul Muhammad', 'Ustadz', 'Al-Hafidz', 'L',
    'TETAP', 'Kepala Kepesantrenan', 'Tahfidz Al-Qur''an', 'S1',
    '6289123123123', 'ahmadfauzan@pesantren.id', NULL, '2026-09-05', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    nip = EXCLUDED.nip,
    full_name = EXCLUDED.full_name,
    front_title = EXCLUDED.front_title,
    back_title = EXCLUDED.back_title,
    gender = EXCLUDED.gender,
    employment_status = EXCLUDED.employment_status,
    primary_position = EXCLUDED.primary_position,
    primary_unit = EXCLUDED.primary_unit,
    phone_wa = EXCLUDED.phone_wa,
    email = EXCLUDED.email,
    address = EXCLUDED.address,
    joined_date = EXCLUDED.joined_date,
    is_active = EXCLUDED.is_active,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.employees (
    id, tenant_id, nip, full_name, front_title, back_title, gender, 
    employment_status, primary_position, primary_unit, last_education, 
    phone_wa, email, address, joined_date, is_active, created_at, updated_at
) VALUES (
    'e5902b0a-e445-4819-a1e1-2ed3a7698e50', '00000000-0000-0000-0000-000000000001', '199001052018', 'Laila Luthfiana Nurul Islam', 'Ustadzah', 'Al-Hafidzah', 'P',
    'TETAP', 'Musyrif Asrama Tahfidz Anak', 'Tahfidz Anak', 'S1',
    '6281234567805', 'dewirahma@pesantren.id', 'Perumahan Candi Indah B-12', '2018-07-10', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    nip = EXCLUDED.nip,
    full_name = EXCLUDED.full_name,
    front_title = EXCLUDED.front_title,
    back_title = EXCLUDED.back_title,
    gender = EXCLUDED.gender,
    employment_status = EXCLUDED.employment_status,
    primary_position = EXCLUDED.primary_position,
    primary_unit = EXCLUDED.primary_unit,
    phone_wa = EXCLUDED.phone_wa,
    email = EXCLUDED.email,
    address = EXCLUDED.address,
    joined_date = EXCLUDED.joined_date,
    is_active = EXCLUDED.is_active,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.employees (
    id, tenant_id, nip, full_name, front_title, back_title, gender, 
    employment_status, primary_position, primary_unit, last_education, 
    phone_wa, email, address, joined_date, is_active, created_at, updated_at
) VALUES (
    'bfe13d6f-c9ab-4753-a3ec-8e6443e9ad20', '00000000-0000-0000-0000-000000000001', '199506202022', 'Naya Aulia', 'Ustadzah', 'Al-Hafidzah', 'P',
    'PENGABDIAN', 'Pendamping Asrama Tahfidz Anak', 'Kepengasuhan / Tarbiyah', 'S1',
    '6281234567806', 'ridwan@pesantren.id', 'Kamar Pembina Asrama Umar', '2022-07-01', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    nip = EXCLUDED.nip,
    full_name = EXCLUDED.full_name,
    front_title = EXCLUDED.front_title,
    back_title = EXCLUDED.back_title,
    gender = EXCLUDED.gender,
    employment_status = EXCLUDED.employment_status,
    primary_position = EXCLUDED.primary_position,
    primary_unit = EXCLUDED.primary_unit,
    phone_wa = EXCLUDED.phone_wa,
    email = EXCLUDED.email,
    address = EXCLUDED.address,
    joined_date = EXCLUDED.joined_date,
    is_active = EXCLUDED.is_active,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.employees (
    id, tenant_id, nip, full_name, front_title, back_title, gender, 
    employment_status, primary_position, primary_unit, last_education, 
    phone_wa, email, address, joined_date, is_active, created_at, updated_at
) VALUES (
    'd8990350-9fd4-4537-a034-39ea23a4005b', '00000000-0000-0000-0000-000000000001', '198304142008', 'Ulin Nuha', 'Ustadz', 'Al-Hafidz', 'L',
    'TETAP', 'Kepala Yayasan', 'Madrasah Aliyah', 'S2',
    '6281234567807', 'khamid@pesantren.id', 'Jl. Kaliurang KM 9', '2008-01-15', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    nip = EXCLUDED.nip,
    full_name = EXCLUDED.full_name,
    front_title = EXCLUDED.front_title,
    back_title = EXCLUDED.back_title,
    gender = EXCLUDED.gender,
    employment_status = EXCLUDED.employment_status,
    primary_position = EXCLUDED.primary_position,
    primary_unit = EXCLUDED.primary_unit,
    phone_wa = EXCLUDED.phone_wa,
    email = EXCLUDED.email,
    address = EXCLUDED.address,
    joined_date = EXCLUDED.joined_date,
    is_active = EXCLUDED.is_active,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.employees (
    id, tenant_id, nip, full_name, front_title, back_title, gender, 
    employment_status, primary_position, primary_unit, last_education, 
    phone_wa, email, address, joined_date, is_active, created_at, updated_at
) VALUES (
    'ac1dfbb7-5e08-4c04-a925-0d04db454a63', '00000000-0000-0000-0000-000000000001', '199407122020', 'Hidayatullah Zen', 'Ustadz', 'Al-Hafidz', 'L',
    'TETAP', 'Guru Madrasah Diniyah', 'Umum & Sarpras', 'D3',
    '6281234567808', 'nurul@pesantren.id', 'Jl. Monjali No. 45', '2020-03-01', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    nip = EXCLUDED.nip,
    full_name = EXCLUDED.full_name,
    front_title = EXCLUDED.front_title,
    back_title = EXCLUDED.back_title,
    gender = EXCLUDED.gender,
    employment_status = EXCLUDED.employment_status,
    primary_position = EXCLUDED.primary_position,
    primary_unit = EXCLUDED.primary_unit,
    phone_wa = EXCLUDED.phone_wa,
    email = EXCLUDED.email,
    address = EXCLUDED.address,
    joined_date = EXCLUDED.joined_date,
    is_active = EXCLUDED.is_active,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.employees (
    id, tenant_id, nip, full_name, front_title, back_title, gender, 
    employment_status, primary_position, primary_unit, last_education, 
    phone_wa, email, address, joined_date, is_active, created_at, updated_at
) VALUES (
    '1d802b17-3089-4012-ac88-9883be7b8e2d', '00000000-0000-0000-0000-000000000001', '200510102032', 'Ulil Abshor', 'Ustadz', NULL, 'L',
    'TETAP', 'Guru Madrasah Diniyah', 'Madrasah Diniyah', NULL,
    '6281234567809', 'ustadz.pgw009@khodim.com', 'Jl. Monjali No. 46', '2020-03-02', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    nip = EXCLUDED.nip,
    full_name = EXCLUDED.full_name,
    front_title = EXCLUDED.front_title,
    back_title = EXCLUDED.back_title,
    gender = EXCLUDED.gender,
    employment_status = EXCLUDED.employment_status,
    primary_position = EXCLUDED.primary_position,
    primary_unit = EXCLUDED.primary_unit,
    phone_wa = EXCLUDED.phone_wa,
    email = EXCLUDED.email,
    address = EXCLUDED.address,
    joined_date = EXCLUDED.joined_date,
    is_active = EXCLUDED.is_active,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.employees (
    id, tenant_id, nip, full_name, front_title, back_title, gender, 
    employment_status, primary_position, primary_unit, last_education, 
    phone_wa, email, address, joined_date, is_active, created_at, updated_at
) VALUES (
    '0b758f5d-3bf1-4541-aaf5-7a8596ae3a27', '00000000-0000-0000-0000-000000000001', '201613082044', 'Mukhlasin', 'Ustadz', 'Al-Hafidz', 'L',
    'TETAP', 'Guru Madrasah Diniyah', 'Madrasah Diniyah', NULL,
    '6281234567810', 'ustadz.pgw010@khodim.com', 'Jl. Monjali No. 47', '2020-03-03', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    nip = EXCLUDED.nip,
    full_name = EXCLUDED.full_name,
    front_title = EXCLUDED.front_title,
    back_title = EXCLUDED.back_title,
    gender = EXCLUDED.gender,
    employment_status = EXCLUDED.employment_status,
    primary_position = EXCLUDED.primary_position,
    primary_unit = EXCLUDED.primary_unit,
    phone_wa = EXCLUDED.phone_wa,
    email = EXCLUDED.email,
    address = EXCLUDED.address,
    joined_date = EXCLUDED.joined_date,
    is_active = EXCLUDED.is_active,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.employees (
    id, tenant_id, nip, full_name, front_title, back_title, gender, 
    employment_status, primary_position, primary_unit, last_education, 
    phone_wa, email, address, joined_date, is_active, created_at, updated_at
) VALUES (
    'c5ecd50a-7507-4323-a10b-270bc47e3914', '00000000-0000-0000-0000-000000000001', '202716062056', 'Sulaiman', 'Ustadz', NULL, 'L',
    'TETAP', 'Guru Madrasah Diniyah', 'Madrasah Diniyah', NULL,
    '6281234567811', 'ustadz.pgw011@khodim.com', 'Jl. Monjali No. 48', '2020-03-04', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    nip = EXCLUDED.nip,
    full_name = EXCLUDED.full_name,
    front_title = EXCLUDED.front_title,
    back_title = EXCLUDED.back_title,
    gender = EXCLUDED.gender,
    employment_status = EXCLUDED.employment_status,
    primary_position = EXCLUDED.primary_position,
    primary_unit = EXCLUDED.primary_unit,
    phone_wa = EXCLUDED.phone_wa,
    email = EXCLUDED.email,
    address = EXCLUDED.address,
    joined_date = EXCLUDED.joined_date,
    is_active = EXCLUDED.is_active,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.employees (
    id, tenant_id, nip, full_name, front_title, back_title, gender, 
    employment_status, primary_position, primary_unit, last_education, 
    phone_wa, email, address, joined_date, is_active, created_at, updated_at
) VALUES (
    '56a3f0c7-ce97-4a8a-a9e2-cc29bf24e07b', '00000000-0000-0000-0000-000000000001', '203819042068', 'Muhyiddin', 'Ustadz', NULL, 'L',
    'TETAP', 'Guru Tilawah', 'Extrakurikuler', NULL,
    '6281234567812', 'ustadz.pgw012@khodim.com', 'Jl. Monjali No. 49', '2020-03-05', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    nip = EXCLUDED.nip,
    full_name = EXCLUDED.full_name,
    front_title = EXCLUDED.front_title,
    back_title = EXCLUDED.back_title,
    gender = EXCLUDED.gender,
    employment_status = EXCLUDED.employment_status,
    primary_position = EXCLUDED.primary_position,
    primary_unit = EXCLUDED.primary_unit,
    phone_wa = EXCLUDED.phone_wa,
    email = EXCLUDED.email,
    address = EXCLUDED.address,
    joined_date = EXCLUDED.joined_date,
    is_active = EXCLUDED.is_active,
    updated_at = CURRENT_TIMESTAMP;

-- 3. Operational User Accounts
INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '1c9942d7-b65e-458a-a55a-e88148969711', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2024006', 'Bpk. Eko Purnomo', 'wali.2024006@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    'bcb9fde5-4aa6-4b28-a933-8ae190102e4b', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2024005', 'Bpk. Joko Mursyito', 'wali.2024005@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '89c3f1f8-28f4-4396-a229-6cc70a97b2de', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2024007', 'Bpk. Annas Shofirin', 'wali.2024007@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '7f322720-305b-4d27-a1b4-5321dc50257e', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2025015', 'Bpk. Kasmijan', 'wali.2025015@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    'f1fe28f2-4dd9-4721-adfe-aafcd01d8ccd', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2025016', 'Bpk. M. Muslimin', 'wali.2025016@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    'c8d64667-a76b-4ab0-a3c0-1b5ff1a2afbd', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2022009', 'Bpk. Eko Purnomo', 'wali.2022009@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '33480375-5d00-44cd-ae7d-8247316fc19d', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2021012', 'Bpk. Sudaryono', 'wali.2021012@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '8572bb9b-0fd1-4ba9-af9c-a9e1a96f9537', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2021021', 'Bpk. M. Kanzul Fikri', 'wali.2021021@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '88c2f7fc-aff0-4492-a050-65ad7601ba80', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2022011', 'Bpk. Ekta Mustofa', 'wali.2022011@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    'ff2760b4-885e-4c92-acb2-a8e8cd45e73a', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2024002', 'Bpk. Bowo Kiswanto', 'wali.2024002@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    'ff91e33a-2e3a-4a1c-afac-c45950346099', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2024003', 'Bpk. Ahmad Rikwani', 'wali.2024003@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '4c70b228-51e0-4c71-a2d7-40a0622c4b35', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2025013', 'Bpk. M. Safi''i', 'wali.2025013@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '909a71c8-b172-4116-a839-96deb91648a5', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2025014', 'Bpk. Darmanto', 'wali.2025014@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    'a1f4cb13-843b-4314-afb9-43c17dc385c8', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2023001', 'Bpk. Mas''ad', 'wali.2023001@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '703da55b-c383-4591-a185-608f875d0f89', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2024001', 'Bpk. Rozikin', 'wali.2024001@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    'ca00e4be-f976-4b49-a418-be715cbd97d3', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2020013', 'Bpk. M. Najib', 'wali.2020013@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '0f79e8b1-d4c8-4df4-a7c7-0573db3fe329', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2023006', 'Bpk. Sulkan (alm)', 'wali.2023006@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '3a74194e-1944-4145-a8d8-7eec78ac32f8', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2023007', 'Bpk. Mashadi', 'wali.2023007@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    'b41bb380-38cd-41c5-ab52-c9aba241948e', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2025012', 'Bpk. Dadang Susanto', 'wali.2025012@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    'a2b65896-7b42-4d4c-a0d5-188e1af3811b', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2025001', 'Bpk. Ahmad Asrofiq', 'wali.2025001@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    'e44cd686-2c14-482e-a7a0-1e634f5d8c95', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2025007', 'Bpk. Mustofa Lutfi', 'wali.2025007@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    'e9d26fb3-8361-43c5-a617-11a88b7b5953', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2025010', 'Bpk. Haryanto', 'wali.2025010@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '45534955-4698-4731-ab72-d764ea4a8513', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2025011', 'Bpk. M. Sabit', 'wali.2025011@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '3d4069c1-7229-4155-ac38-14ebc47f74dc', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2025002', 'Bpk. Eko', 'wali.2025002@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    'b1825d08-3441-4063-a54b-ca14204419d0', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2025008', 'Bpk. Sakdullah', 'wali.2025008@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    'e8afd932-cd98-41c8-a8df-1e30978b4a71', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2018004', 'Bpk. Sukamto', 'wali.2018004@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    'adca9dc3-0103-4676-a150-70a73c8b5100', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2017002', 'Bpk. Ahmad Mukid', 'wali.2017002@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '3aed6038-4573-4133-ae79-b4bac2e2d104', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2021016', 'Bpk. M. Abdul Latif', 'wali.2021016@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    'd9a52dd3-6ce0-48b8-aa6c-3091227a1c0b', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2025006', 'Bpk. Arif Munadir', 'wali.2025006@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '70955128-f670-472b-af01-e74d331b7507', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2022010', 'Bpk. Mundhori', 'wali.2022010@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '389f8d3b-1d35-48f3-aa55-3023f626fabd', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2022012', 'Bpk. Hartono', 'wali.2022012@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '4381fd19-2670-41c2-a945-bcbc1ce66209', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2024004', 'Bpk. Suwandi', 'wali.2024004@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    'a435bc87-4c6e-41bb-aa52-fad568437ff2', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2025004', 'Bpk. M. Kosim', 'wali.2025004@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '48ae433f-8a86-4fd2-ab8d-c3cf286d530a', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2020006', 'Bpk. Suhadi', 'wali.2020006@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '4542134e-755c-4697-a150-afb9494a2eda', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2022001', 'Bpk. Kafa Isbatul Iman', 'wali.2022001@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    'a0f1155b-c321-4fd5-a50b-0d667edf7072', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2023003', 'Bpk. Maskur', 'wali.2023003@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    'c54a150a-dba6-43d4-a9d1-4c80bd0546a6', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2023004', 'Bpk. Sami''an', 'wali.2023004@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '08c1e142-af4a-4acb-a30d-66c31b097aa9', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2018003', 'Bpk. Ponidi', 'wali.2018003@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '6896f619-c29a-45c4-aaa3-4b46cc8209e8', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2019001', 'Bpk. Ahmad Zaini', 'wali.2019001@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    'eff87b6b-497b-45ae-ab65-582d1e23eade', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2020010', 'Bpk. Widodo Utomo', 'wali.2020010@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '46becf5e-1e3b-40f8-aac2-1616f685586f', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2020012', 'Bpk. Triyono', 'wali.2020012@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '2b3a1862-2e33-4e8c-ae5e-0737c2fdf2f0', '00000000-0000-0000-0000-000000000001', 'USR-WALI-2023002', 'Bpk. M. Zen', 'wali.2023002@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '399a4837-44bf-4ba3-a527-a28e05b8b03e', '00000000-0000-0000-0000-000000000001', 'USR-WALI-NIS-0043', 'Nazirul Muhammad', 'wali.nis-0043@khodim.com', '6289602807020', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    'df4e4aa6-cac2-4b58-a04f-ca5570babfde', '00000000-0000-0000-0000-000000000001', 'USR-PGW-001', 'Nasichatul Fuadah', 'abdulsomad@pesantren.id', '6281234567801', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '60320f07-7b0c-4bc4-a79c-8c30344890c6', '00000000-0000-0000-0000-000000000001', 'USR-PGW-002', 'Robi''atul Awaliyah', 'sitiaminah@pesantren.id', '6281234567802', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '5680a06b-26f1-4c78-af21-ded49f6f5bb1', '00000000-0000-0000-0000-000000000001', 'USR-PGW-003', 'Izza Nazila', 'budisantoso@pesantren.id', '6281234567803', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '883720e3-e026-4278-a9f5-5e28f36cf077', '00000000-0000-0000-0000-000000000001', 'USR-PGW-004', 'Nazirul Muhammad', 'ahmadfauzan@pesantren.id', '6289123123123', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '9af2bf2a-6663-4221-aef8-73a9976a142c', '00000000-0000-0000-0000-000000000001', 'USR-PGW-005', 'Laila Luthfiana Nurul Islam', 'dewirahma@pesantren.id', '6281234567805', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '661454be-0a49-4ab3-a8a6-e61e07b18574', '00000000-0000-0000-0000-000000000001', 'USR-PGW-006', 'Naya Aulia', 'ridwan@pesantren.id', '6281234567806', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    'b8d67188-af1b-4d35-af2f-99824b854f38', '00000000-0000-0000-0000-000000000001', 'USR-PGW-007', 'Ulin Nuha', 'khamid@pesantren.id', '6281234567807', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '5a4d5bd4-0512-4f3d-a157-954b75fe64b7', '00000000-0000-0000-0000-000000000001', 'USR-PGW-008', 'Hidayatullah Zen', 'nurul@pesantren.id', '6281234567808', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    'a8d9e360-5f91-4ebc-a82d-c0a156b4221c', '00000000-0000-0000-0000-000000000001', 'USR-SUPERADMIN-01', 'Bpk. Super Admin', 'admin@khodim.com', '628110000001', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    'e4249267-0dfd-4b97-a073-76171ed9507f', '00000000-0000-0000-0000-000000000001', 'USR-PGW-009', 'Ulil Abshor', 'ustadz.pgw009@khodim.com', '6281234567809', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '9c7575f0-c03f-4a70-ae65-5bf9ce841656', '00000000-0000-0000-0000-000000000001', 'USR-PGW-010', 'Mukhlasin', 'ustadz.pgw010@khodim.com', '6281234567810', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '0bd6fe06-8734-42db-a83c-155a97eb8056', '00000000-0000-0000-0000-000000000001', 'USR-PGW-011', 'Sulaiman', 'ustadz.pgw011@khodim.com', '6281234567811', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '42084ab5-1999-42e4-a820-2887502f33d9', '00000000-0000-0000-0000-000000000001', 'USR-PGW-012', 'Muhyiddin', 'ustadz.pgw012@khodim.com', '6281234567812', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;

-- 4. Tenant Memberships & Assigned Roles
INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    'c0de63f7-043e-46a9-a6c8-158d9d9cfcd5', '00000000-0000-0000-0000-000000000001', '1c9942d7-b65e-458a-a55a-e88148969711', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '62c9878d-2839-4728-a3c1-e91cda003ffa', '00000000-0000-0000-0000-000000000001', 'bcb9fde5-4aa6-4b28-a933-8ae190102e4b', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '4b74f0b9-6117-4d04-a13e-4d793893cec7', '00000000-0000-0000-0000-000000000001', '89c3f1f8-28f4-4396-a229-6cc70a97b2de', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    'e3d0e3f8-8c87-4f32-abe7-c5225411ae86', '00000000-0000-0000-0000-000000000001', '7f322720-305b-4d27-a1b4-5321dc50257e', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    'bd89de0c-d426-404f-a3f5-08fe07ce4b4b', '00000000-0000-0000-0000-000000000001', 'f1fe28f2-4dd9-4721-adfe-aafcd01d8ccd', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    'fe2c5222-35bd-423c-a90b-d07a612cce13', '00000000-0000-0000-0000-000000000001', 'c8d64667-a76b-4ab0-a3c0-1b5ff1a2afbd', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    'f7428b46-2c6d-4d01-aebc-396012c0612a', '00000000-0000-0000-0000-000000000001', '33480375-5d00-44cd-ae7d-8247316fc19d', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '2ef75fe7-27c2-4e25-a850-0135d9e081f9', '00000000-0000-0000-0000-000000000001', '8572bb9b-0fd1-4ba9-af9c-a9e1a96f9537', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '96e7521b-7065-4535-a8d6-7fa091689c6d', '00000000-0000-0000-0000-000000000001', '88c2f7fc-aff0-4492-a050-65ad7601ba80', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '04e21864-1842-4bdb-a57e-1a2b3903cab0', '00000000-0000-0000-0000-000000000001', 'ff2760b4-885e-4c92-acb2-a8e8cd45e73a', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    'd55408a9-0bae-4a88-a6f9-b560d5bdf1a3', '00000000-0000-0000-0000-000000000001', 'ff91e33a-2e3a-4a1c-afac-c45950346099', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    'ad08964d-f6b9-4379-a692-6f154ead8afe', '00000000-0000-0000-0000-000000000001', '4c70b228-51e0-4c71-a2d7-40a0622c4b35', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '540b1e71-1421-4b4f-adb1-351a3dd86199', '00000000-0000-0000-0000-000000000001', '909a71c8-b172-4116-a839-96deb91648a5', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '9b9f7036-ab33-4c0c-ac00-144f859e999f', '00000000-0000-0000-0000-000000000001', 'a1f4cb13-843b-4314-afb9-43c17dc385c8', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '4a0d1d7f-6fdc-44e7-a8ae-b9c161c035c7', '00000000-0000-0000-0000-000000000001', '703da55b-c383-4591-a185-608f875d0f89', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '1e5151e8-18fc-4d84-a39f-86c9364d2293', '00000000-0000-0000-0000-000000000001', 'ca00e4be-f976-4b49-a418-be715cbd97d3', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '537f6131-c731-451d-a107-cf7359ebff51', '00000000-0000-0000-0000-000000000001', '0f79e8b1-d4c8-4df4-a7c7-0573db3fe329', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    'cf1a48ec-afbe-4702-ad60-83941a438fa8', '00000000-0000-0000-0000-000000000001', '3a74194e-1944-4145-a8d8-7eec78ac32f8', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '9a3f9a3c-b310-4001-a470-6730779d4604', '00000000-0000-0000-0000-000000000001', 'b41bb380-38cd-41c5-ab52-c9aba241948e', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    'dd39e94b-bc55-440d-a67f-1c9a97e0e673', '00000000-0000-0000-0000-000000000001', 'a2b65896-7b42-4d4c-a0d5-188e1af3811b', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    'e4a1a51b-7180-4e47-a5c2-4ad09ad74301', '00000000-0000-0000-0000-000000000001', 'e44cd686-2c14-482e-a7a0-1e634f5d8c95', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    'e246e98c-0e15-41c2-a3eb-582bdcb8ed1b', '00000000-0000-0000-0000-000000000001', 'e9d26fb3-8361-43c5-a617-11a88b7b5953', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '85401864-d64c-4b1c-ab6a-228d8d041b27', '00000000-0000-0000-0000-000000000001', '45534955-4698-4731-ab72-d764ea4a8513', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '5226c367-1815-4418-ae48-813c46c6de4f', '00000000-0000-0000-0000-000000000001', '3d4069c1-7229-4155-ac38-14ebc47f74dc', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    'ca1ee3ee-3cb4-4709-a68d-70137d48b391', '00000000-0000-0000-0000-000000000001', 'b1825d08-3441-4063-a54b-ca14204419d0', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    'ffe4205e-b761-47e2-aade-f931697ea3fc', '00000000-0000-0000-0000-000000000001', 'e8afd932-cd98-41c8-a8df-1e30978b4a71', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    'f6d4adf7-0bdf-45d8-a245-ad60e9006abc', '00000000-0000-0000-0000-000000000001', 'adca9dc3-0103-4676-a150-70a73c8b5100', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '8376d870-4016-48b5-a924-11c2ae2d0246', '00000000-0000-0000-0000-000000000001', '3aed6038-4573-4133-ae79-b4bac2e2d104', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '7436f29f-c10b-47c0-acd5-04332ed556fe', '00000000-0000-0000-0000-000000000001', 'd9a52dd3-6ce0-48b8-aa6c-3091227a1c0b', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    'c4baf7f5-c41f-43ad-a2fd-53df490564ff', '00000000-0000-0000-0000-000000000001', '70955128-f670-472b-af01-e74d331b7507', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '8743e6f4-ebb4-4153-ae22-59ce3a8b155c', '00000000-0000-0000-0000-000000000001', '389f8d3b-1d35-48f3-aa55-3023f626fabd', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    'a121ea4d-97f6-468b-a68e-f71b48bec483', '00000000-0000-0000-0000-000000000001', '4381fd19-2670-41c2-a945-bcbc1ce66209', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '95519062-e7d2-4e3e-a873-2c80fb86a168', '00000000-0000-0000-0000-000000000001', 'a435bc87-4c6e-41bb-aa52-fad568437ff2', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '6ddec058-f029-4941-afc2-361bee0f6f1d', '00000000-0000-0000-0000-000000000001', '48ae433f-8a86-4fd2-ab8d-c3cf286d530a', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '2ecedc2d-9d46-4a0e-a5c1-28ecf8d9e300', '00000000-0000-0000-0000-000000000001', '4542134e-755c-4697-a150-afb9494a2eda', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '4010e352-39f1-4e96-a1e1-c2c427e48dea', '00000000-0000-0000-0000-000000000001', 'a0f1155b-c321-4fd5-a50b-0d667edf7072', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    'd5c1f8ca-c7ee-4fad-ac9c-27344943fe90', '00000000-0000-0000-0000-000000000001', 'c54a150a-dba6-43d4-a9d1-4c80bd0546a6', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '0a368add-b9cd-4587-af89-408b1221bc11', '00000000-0000-0000-0000-000000000001', '08c1e142-af4a-4acb-a30d-66c31b097aa9', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '0818e4ba-897f-4c50-a71a-6c11949dcca9', '00000000-0000-0000-0000-000000000001', '6896f619-c29a-45c4-aaa3-4b46cc8209e8', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '9e765bd7-859d-4b3f-aa54-f298dad56899', '00000000-0000-0000-0000-000000000001', 'eff87b6b-497b-45ae-ab65-582d1e23eade', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '426fda6e-865b-4756-a1bc-513297aa0d12', '00000000-0000-0000-0000-000000000001', '46becf5e-1e3b-40f8-aac2-1616f685586f', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '0586fab9-6a38-4ef0-a8c1-d38614ce8476', '00000000-0000-0000-0000-000000000001', '2b3a1862-2e33-4e8c-ae5e-0737c2fdf2f0', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '58cfc04a-1c3d-478f-a9b0-1303e0c11288', '00000000-0000-0000-0000-000000000001', '399a4837-44bf-4ba3-a527-a28e05b8b03e', '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '9c77ea79-df73-47d0-a7b2-b8f650c6cf91', '00000000-0000-0000-0000-000000000001', 'df4e4aa6-cac2-4b58-a04f-ca5570babfde', '8c95d9ea-ac4c-49e0-a5f1-15c92f58139c', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '4df3be74-6160-434c-a531-b39af70579cb', '00000000-0000-0000-0000-000000000001', '60320f07-7b0c-4bc4-a79c-8c30344890c6', '019030a5-aef4-433a-a7f9-6e0cf675e8d1', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '5056b7a0-7370-44b1-a94a-1d0d7f348aac', '00000000-0000-0000-0000-000000000001', '5680a06b-26f1-4c78-af21-ded49f6f5bb1', '26bf4c3c-f87b-4034-a646-9ca8d4b232d0', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '015619a8-4ebf-4edd-a06a-2aaf4b04c79d', '00000000-0000-0000-0000-000000000001', '883720e3-e026-4278-a9f5-5e28f36cf077', '019030a5-aef4-433a-a7f9-6e0cf675e8d1', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '080c09bd-86b8-46dd-aff9-f149f2a67bc5', '00000000-0000-0000-0000-000000000001', '9af2bf2a-6663-4221-aef8-73a9976a142c', '019030a5-aef4-433a-a7f9-6e0cf675e8d1', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '30c18ccb-93b4-435f-af0e-2416ed583225', '00000000-0000-0000-0000-000000000001', '661454be-0a49-4ab3-a8a6-e61e07b18574', '019030a5-aef4-433a-a7f9-6e0cf675e8d1', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    'fa386b37-ccf6-42b5-a615-85559387c521', '00000000-0000-0000-0000-000000000001', 'b8d67188-af1b-4d35-af2f-99824b854f38', '019030a5-aef4-433a-a7f9-6e0cf675e8d1', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '8feaed08-8a37-4ec6-ad24-613900ede91b', '00000000-0000-0000-0000-000000000001', '5a4d5bd4-0512-4f3d-a157-954b75fe64b7', '019030a5-aef4-433a-a7f9-6e0cf675e8d1', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '10017860-c3c6-4aa8-a3e5-d80c4ebc5e7a', '00000000-0000-0000-0000-000000000001', 'a8d9e360-5f91-4ebc-a82d-c0a156b4221c', '0c62c695-9686-4e36-afa3-fd1c38d54475', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '8b479c31-4cf4-4876-adec-f5e634663f18', '00000000-0000-0000-0000-000000000001', 'e4249267-0dfd-4b97-a073-76171ed9507f', '019030a5-aef4-433a-a7f9-6e0cf675e8d1', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '7707a341-7564-45c9-a84c-2767a3782cdb', '00000000-0000-0000-0000-000000000001', '9c7575f0-c03f-4a70-ae65-5bf9ce841656', '019030a5-aef4-433a-a7f9-6e0cf675e8d1', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '80eeb10f-b0e7-4118-a380-d9e37ec01474', '00000000-0000-0000-0000-000000000001', '0bd6fe06-8734-42db-a83c-155a97eb8056', '019030a5-aef4-433a-a7f9-6e0cf675e8d1', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '4e2c9a46-c137-4244-a50f-5b623731d3a7', '00000000-0000-0000-0000-000000000001', '42084ab5-1999-42e4-a820-2887502f33d9', '019030a5-aef4-433a-a7f9-6e0cf675e8d1', '00000000-0000-0000-0000-000000000001', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';

-- 5. Employee User Links (1:1 Staff to Account)
INSERT INTO public.employee_user_links (
    id, tenant_id, employee_id, user_account_id, created_at
) VALUES (
    '5a9bc859-bd5a-4504-adf5-dda7b7ed58ea', '00000000-0000-0000-0000-000000000001', '244639e0-591c-48e4-af79-f8097598ec1f', 'df4e4aa6-cac2-4b58-a04f-ca5570babfde', CURRENT_TIMESTAMP
)
ON CONFLICT (employee_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.employee_user_links (
    id, tenant_id, employee_id, user_account_id, created_at
) VALUES (
    '1732467d-3cc9-4285-ae98-2a2acbba3b99', '00000000-0000-0000-0000-000000000001', 'a8077d50-15a9-483e-ad70-8f543688ee68', '60320f07-7b0c-4bc4-a79c-8c30344890c6', CURRENT_TIMESTAMP
)
ON CONFLICT (employee_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.employee_user_links (
    id, tenant_id, employee_id, user_account_id, created_at
) VALUES (
    'beefc3f9-de25-4448-aeb2-214558b07da8', '00000000-0000-0000-0000-000000000001', '1a2b0f10-5eab-4b75-a494-1eca20a408d0', '5680a06b-26f1-4c78-af21-ded49f6f5bb1', CURRENT_TIMESTAMP
)
ON CONFLICT (employee_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.employee_user_links (
    id, tenant_id, employee_id, user_account_id, created_at
) VALUES (
    '6e7d5f83-338a-4269-a18a-af75738e56fe', '00000000-0000-0000-0000-000000000001', '0e534044-1add-4092-a4d7-c246e6b0a484', '883720e3-e026-4278-a9f5-5e28f36cf077', CURRENT_TIMESTAMP
)
ON CONFLICT (employee_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.employee_user_links (
    id, tenant_id, employee_id, user_account_id, created_at
) VALUES (
    'fda7a671-d8b7-4089-a238-9a87d77d91f9', '00000000-0000-0000-0000-000000000001', 'e5902b0a-e445-4819-a1e1-2ed3a7698e50', '9af2bf2a-6663-4221-aef8-73a9976a142c', CURRENT_TIMESTAMP
)
ON CONFLICT (employee_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.employee_user_links (
    id, tenant_id, employee_id, user_account_id, created_at
) VALUES (
    '7b22d225-bd0d-4d41-a27f-3c03fb8c8a86', '00000000-0000-0000-0000-000000000001', 'bfe13d6f-c9ab-4753-a3ec-8e6443e9ad20', '661454be-0a49-4ab3-a8a6-e61e07b18574', CURRENT_TIMESTAMP
)
ON CONFLICT (employee_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.employee_user_links (
    id, tenant_id, employee_id, user_account_id, created_at
) VALUES (
    '1322049a-995b-48be-ad6a-c11cbc4d3c8c', '00000000-0000-0000-0000-000000000001', 'd8990350-9fd4-4537-a034-39ea23a4005b', 'b8d67188-af1b-4d35-af2f-99824b854f38', CURRENT_TIMESTAMP
)
ON CONFLICT (employee_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.employee_user_links (
    id, tenant_id, employee_id, user_account_id, created_at
) VALUES (
    'f711069c-e727-4b41-a4ef-643fca6a0386', '00000000-0000-0000-0000-000000000001', 'ac1dfbb7-5e08-4c04-a925-0d04db454a63', '5a4d5bd4-0512-4f3d-a157-954b75fe64b7', CURRENT_TIMESTAMP
)
ON CONFLICT (employee_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.employee_user_links (
    id, tenant_id, employee_id, user_account_id, created_at
) VALUES (
    '2e4ee645-677d-4935-af0e-26d33dd79bb1', '00000000-0000-0000-0000-000000000001', '1d802b17-3089-4012-ac88-9883be7b8e2d', 'e4249267-0dfd-4b97-a073-76171ed9507f', CURRENT_TIMESTAMP
)
ON CONFLICT (employee_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.employee_user_links (
    id, tenant_id, employee_id, user_account_id, created_at
) VALUES (
    'f25254cf-380e-46bf-a6b6-a7bee6125bae', '00000000-0000-0000-0000-000000000001', '0b758f5d-3bf1-4541-aaf5-7a8596ae3a27', '9c7575f0-c03f-4a70-ae65-5bf9ce841656', CURRENT_TIMESTAMP
)
ON CONFLICT (employee_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.employee_user_links (
    id, tenant_id, employee_id, user_account_id, created_at
) VALUES (
    '7c269dbf-3c81-4a79-a0df-3305ebc8f28d', '00000000-0000-0000-0000-000000000001', 'c5ecd50a-7507-4323-a10b-270bc47e3914', '0bd6fe06-8734-42db-a83c-155a97eb8056', CURRENT_TIMESTAMP
)
ON CONFLICT (employee_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.employee_user_links (
    id, tenant_id, employee_id, user_account_id, created_at
) VALUES (
    '536bf1ea-db9b-47e6-af5a-2eb4694524df', '00000000-0000-0000-0000-000000000001', '56a3f0c7-ce97-4a8a-a9e2-cc29bf24e07b', '42084ab5-1999-42e4-a820-2887502f33d9', CURRENT_TIMESTAMP
)
ON CONFLICT (employee_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

-- 6. Guardian User Links (1:1 Wali Santri to Account)
INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    'fdb47b24-85aa-4699-a060-4649bc9b807f', '00000000-0000-0000-0000-000000000001', '126b739c-54ea-4b2a-a977-90d5c5e88650', '1c9942d7-b65e-458a-a55a-e88148969711', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    '272b8257-6e3c-4b8d-ace9-f15edb084174', '00000000-0000-0000-0000-000000000001', 'af5aa734-d254-4333-a413-bf45e4df1eca', 'bcb9fde5-4aa6-4b28-a933-8ae190102e4b', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    'd60ab12a-1a01-4b8d-abba-5a08cbcc1f03', '00000000-0000-0000-0000-000000000001', 'f5a6c79d-00ec-49f9-a716-7f7a325cd80b', '89c3f1f8-28f4-4396-a229-6cc70a97b2de', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    'e8138715-6b95-4c48-a90f-a15c2c36a5c2', '00000000-0000-0000-0000-000000000001', '9ec1332f-5e71-483d-a532-6b5f3424acb0', '7f322720-305b-4d27-a1b4-5321dc50257e', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    'a2a8ce52-44d0-48a1-aa7a-92b7ba4e0cb2', '00000000-0000-0000-0000-000000000001', '6c433fc8-03ac-465a-af45-53fe91b0ffc0', 'f1fe28f2-4dd9-4721-adfe-aafcd01d8ccd', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    'bac68423-b53d-4522-a72f-89ce3343e706', '00000000-0000-0000-0000-000000000001', '126b739c-54ea-4b2a-a977-90d5c5e88650', 'c8d64667-a76b-4ab0-a3c0-1b5ff1a2afbd', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    'ce5843de-ae69-4f34-a9e1-0c585cd4452c', '00000000-0000-0000-0000-000000000001', '01dcb67f-36e5-426c-ac33-97cc9f8ba479', '33480375-5d00-44cd-ae7d-8247316fc19d', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    '2536a60f-ec37-4656-ac9e-821186b82252', '00000000-0000-0000-0000-000000000001', '33321384-2cef-4476-a35a-945e2c3fe122', '8572bb9b-0fd1-4ba9-af9c-a9e1a96f9537', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    'b8e3888c-2842-4d33-a067-220424d8c1a9', '00000000-0000-0000-0000-000000000001', '965f4c3b-3091-4f85-a7cd-b4a13f90e994', '88c2f7fc-aff0-4492-a050-65ad7601ba80', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    '2814491d-534a-46a5-a562-f0246dad95b9', '00000000-0000-0000-0000-000000000001', '692a68b2-2b34-40a7-a702-daaa3cd8bc91', 'ff2760b4-885e-4c92-acb2-a8e8cd45e73a', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    'dd4fcb1d-9f6e-4de3-a9b5-479afcfe0072', '00000000-0000-0000-0000-000000000001', '57e909eb-e186-49e6-a2ab-22fd5dd50398', 'ff91e33a-2e3a-4a1c-afac-c45950346099', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    '0c9da919-5946-4ef7-ac57-4b7e76a99150', '00000000-0000-0000-0000-000000000001', 'd52685fd-29ad-4aaa-af7a-642a4681f269', '4c70b228-51e0-4c71-a2d7-40a0622c4b35', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    '1a287f1a-03c7-41a1-a085-acb1e45a6e60', '00000000-0000-0000-0000-000000000001', 'd9114995-cd2c-4e4d-a40d-4f5e105ed11e', '909a71c8-b172-4116-a839-96deb91648a5', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    '1d02e888-79ce-43b1-a6d7-ae78e8a4c428', '00000000-0000-0000-0000-000000000001', 'ed346f02-78d3-4094-ad83-7c74814063f4', 'a1f4cb13-843b-4314-afb9-43c17dc385c8', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    '74a5976e-0618-4254-a9dc-0d8ec4d6de83', '00000000-0000-0000-0000-000000000001', '2a73b11d-5b46-476b-a3e8-d06d8bc8a6f8', '703da55b-c383-4591-a185-608f875d0f89', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    '1bd43019-06d7-4757-a900-ef55378d2744', '00000000-0000-0000-0000-000000000001', '4a2408e0-3092-4c08-a9ec-e76aae15627f', 'ca00e4be-f976-4b49-a418-be715cbd97d3', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    'f6d28412-6bc3-4b06-aee3-b4f20f709556', '00000000-0000-0000-0000-000000000001', 'cf4d1def-eddf-4683-aa60-f93616003aac', '0f79e8b1-d4c8-4df4-a7c7-0573db3fe329', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    '74aa5453-823f-4254-a5c2-82e5ee855f28', '00000000-0000-0000-0000-000000000001', 'bc81512c-dca4-4f6b-a0a2-13cd914e676b', '3a74194e-1944-4145-a8d8-7eec78ac32f8', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    'e495a164-e54b-426c-ad71-486d0071660b', '00000000-0000-0000-0000-000000000001', 'b091c190-e75b-4649-ae0c-38ada7d5440a', 'b41bb380-38cd-41c5-ab52-c9aba241948e', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    '222204ba-3f0a-4ecc-a96f-d20dd9452a85', '00000000-0000-0000-0000-000000000001', '38f03d53-148f-4db9-a10e-7b99e5c78ad1', 'a2b65896-7b42-4d4c-a0d5-188e1af3811b', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    'c9e70595-4653-4a2b-a9cb-c1855782f6a9', '00000000-0000-0000-0000-000000000001', 'e89c5ff6-208f-4041-af6b-e95dd636754e', 'e44cd686-2c14-482e-a7a0-1e634f5d8c95', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    'f5079cbf-8556-43c0-aff4-9a5e77170bf4', '00000000-0000-0000-0000-000000000001', 'ecf88626-97a1-4a35-a49c-b52c58681b22', 'e9d26fb3-8361-43c5-a617-11a88b7b5953', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    '04c56a2a-56bf-4fac-ae6a-b68d86a426f3', '00000000-0000-0000-0000-000000000001', '510bca3c-7184-4ebe-a98c-0169cc47a0e1', '45534955-4698-4731-ab72-d764ea4a8513', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    'c6292a7f-7ba3-43ab-a9d6-082d318c1b00', '00000000-0000-0000-0000-000000000001', '96f4010c-732e-41f8-a4b7-80d7a814580e', '3d4069c1-7229-4155-ac38-14ebc47f74dc', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    '5ce9c82e-a9aa-4bd3-a19c-34354185486d', '00000000-0000-0000-0000-000000000001', '4fb4ac2f-dd0d-41e5-a4d6-f95986aadfe8', 'b1825d08-3441-4063-a54b-ca14204419d0', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    'c29451ad-b3b4-4cc1-a4d6-4ccd2e16ecf0', '00000000-0000-0000-0000-000000000001', '8416bf80-3b63-4d5f-a524-103d279cee70', 'e8afd932-cd98-41c8-a8df-1e30978b4a71', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    '3e0ddcbf-ab71-4c1a-ae3d-10330c688b13', '00000000-0000-0000-0000-000000000001', 'ee4ff773-94b0-4477-a879-b24b2801aa29', 'adca9dc3-0103-4676-a150-70a73c8b5100', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    '4d1ee0d5-90a1-4ff8-a812-fdb884ba5b85', '00000000-0000-0000-0000-000000000001', 'be808927-2df3-456d-a0a0-788a935f71ce', '3aed6038-4573-4133-ae79-b4bac2e2d104', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    '8e51af17-b2b3-4c66-a776-2b5cd2fabe3f', '00000000-0000-0000-0000-000000000001', '555bc7ed-989e-419a-a85e-ae5eee1e3632', 'd9a52dd3-6ce0-48b8-aa6c-3091227a1c0b', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    '75b71ff9-0fd7-40c5-ade8-96ecd69a299a', '00000000-0000-0000-0000-000000000001', '0d1e6ff3-b0ce-49be-a5cf-0da92ac33dc4', '70955128-f670-472b-af01-e74d331b7507', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    'bd5ef362-59cb-40f1-a815-928d652c3545', '00000000-0000-0000-0000-000000000001', 'eb83b2d3-bf87-4781-a391-ad72d7e6440d', '389f8d3b-1d35-48f3-aa55-3023f626fabd', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    'af3f36b9-2df0-44aa-a9c1-a26d378ff5d5', '00000000-0000-0000-0000-000000000001', '3d06bbe7-7828-4749-a536-c266a8977128', '4381fd19-2670-41c2-a945-bcbc1ce66209', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    '73f53ac2-b4bc-4fa8-a6f0-78d313c16582', '00000000-0000-0000-0000-000000000001', '48ee1fd0-49a3-462d-a366-35511d4121a9', 'a435bc87-4c6e-41bb-aa52-fad568437ff2', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    'b9716ecf-2820-44e4-a0af-778965b739e6', '00000000-0000-0000-0000-000000000001', '9202cf77-c9f5-49a7-a663-3ef41e797617', '48ae433f-8a86-4fd2-ab8d-c3cf286d530a', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    '35754823-9c74-47c4-a509-4969fd4023b1', '00000000-0000-0000-0000-000000000001', 'a900607c-d71b-47c1-a6a2-6f1ea526182d', '4542134e-755c-4697-a150-afb9494a2eda', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    'f20c7295-0be4-4c27-af4b-6fa82a079139', '00000000-0000-0000-0000-000000000001', 'f9502655-8e21-4f98-ae53-1cf8b69a718e', 'a0f1155b-c321-4fd5-a50b-0d667edf7072', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    '22320342-5eb9-4fc4-ad1f-6afdecd22160', '00000000-0000-0000-0000-000000000001', '5e94a243-85ef-470f-ab69-fdccde7ee928', 'c54a150a-dba6-43d4-a9d1-4c80bd0546a6', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    'cc6cb2ef-3f89-4272-af7c-40fd5e851202', '00000000-0000-0000-0000-000000000001', '4f0e26c6-73a1-41ba-a6ed-75e8ce7e1422', '08c1e142-af4a-4acb-a30d-66c31b097aa9', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    '481b47c5-fae4-445b-a7dc-30343ddcfeec', '00000000-0000-0000-0000-000000000001', 'a4290950-3f90-4287-a210-d3c33625e4d4', '6896f619-c29a-45c4-aaa3-4b46cc8209e8', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    '14b10a52-034f-478b-a9b6-e1d3fa6a3110', '00000000-0000-0000-0000-000000000001', 'e0e6bf7f-a16a-47e0-a18c-7f828da9030c', 'eff87b6b-497b-45ae-ab65-582d1e23eade', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    '07d50d2c-f21b-491c-ac60-5f9ebed69567', '00000000-0000-0000-0000-000000000001', '5f352e89-0164-4153-a38d-31c43603aa53', '46becf5e-1e3b-40f8-aac2-1616f685586f', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    '1af36b06-9c0f-440a-a770-3ca89348bebb', '00000000-0000-0000-0000-000000000001', '47005334-0c18-4a82-a496-1c89b08f5fc6', '2b3a1862-2e33-4e8c-ae5e-0737c2fdf2f0', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;

INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    'e5356ca3-6c95-46c0-a501-45ef7f094571', '00000000-0000-0000-0000-000000000001', 'a94a4fab-90c3-42b2-a332-d4871ac227ae', '399a4837-44bf-4ba3-a527-a28e05b8b03e', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;
