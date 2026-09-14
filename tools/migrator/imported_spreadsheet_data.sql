-- =============================================================================
-- KHODIM.id — REAL DATA SPREADSHEET MIGRATION (DATA_SANTRI)
-- Source Spreadsheet: 1k16KlEIL0Rl8RctzJl9IEWbe5rjs1SBUddPlyoiT2yY
-- Target Tenant: 00000000-0000-0000-0000-000000000001
-- Total Santri: 43
-- =============================================================================

-- 1. Master Gedung Asrama
INSERT INTO public.buildings (id, tenant_id, name, building_code, building_type, floors_count, status, created_at)
VALUES ('f561f279-f8b3-4c19-ac87-28b921b25633', '00000000-0000-0000-0000-000000000001', 'Gedung Al Firdaus', 'GDG_AL_FIRDAUS', 'ASRAMA', 1, 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, building_code = EXCLUDED.building_code;

INSERT INTO public.buildings (id, tenant_id, name, building_code, building_type, floors_count, status, created_at)
VALUES ('a2ff72b5-2977-4c93-ada8-426a2d732a70', '00000000-0000-0000-0000-000000000001', 'Gedung Al Ma''wa', 'GDG_AL_MA_WA', 'ASRAMA', 1, 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, building_code = EXCLUDED.building_code;

INSERT INTO public.buildings (id, tenant_id, name, building_code, building_type, floors_count, status, created_at)
VALUES ('c4e225f7-2cd8-4023-aad2-94c49a72571e', '00000000-0000-0000-0000-000000000001', 'Gedung An Na''im', 'GDG_AN_NA_IM', 'ASRAMA', 1, 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, building_code = EXCLUDED.building_code;

INSERT INTO public.buildings (id, tenant_id, name, building_code, building_type, floors_count, status, created_at)
VALUES ('9e65f1cb-60fc-41cb-a8d4-033b3495b7bb', '00000000-0000-0000-0000-000000000001', 'Gedung As Salam', 'GDG_AS_SALAM', 'ASRAMA', 1, 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, building_code = EXCLUDED.building_code;

INSERT INTO public.buildings (id, tenant_id, name, building_code, building_type, floors_count, status, created_at)
VALUES ('804b76bb-e826-44d5-a3eb-3ac301350352', '00000000-0000-0000-0000-000000000001', 'Gedung Jabal Nur', 'GDG_JABAL_NUR', 'ASRAMA', 1, 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, building_code = EXCLUDED.building_code;

INSERT INTO public.buildings (id, tenant_id, name, building_code, building_type, floors_count, status, created_at)
VALUES ('45ec6e55-cdd7-4d9a-ad5c-3474780444cc', '00000000-0000-0000-0000-000000000001', 'Gedung Jabal Rohmah', 'GDG_JABAL_ROHMAH', 'ASRAMA', 1, 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, building_code = EXCLUDED.building_code;

INSERT INTO public.buildings (id, tenant_id, name, building_code, building_type, floors_count, status, created_at)
VALUES ('e033157f-575b-4754-adf8-7e7e5f95c5c9', '00000000-0000-0000-0000-000000000001', 'Gedung Jabal Uhud', 'GDG_JABAL_UHUD', 'ASRAMA', 1, 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, building_code = EXCLUDED.building_code;

-- 2. Master Kamar Asrama
INSERT INTO public.rooms (id, tenant_id, building_id, name, room_code, floor_number, gender_type, capacity, status, created_at)
VALUES ('a4da4c63-8e22-4b79-a235-faa05ae65834', '00000000-0000-0000-0000-000000000001', 'f561f279-f8b3-4c19-ac87-28b921b25633', 'Kamar A (Al Firdaus)', 'KMR_A_AL_FIRDAUS', 1, 'L', 10, 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, room_code = EXCLUDED.room_code;

INSERT INTO public.rooms (id, tenant_id, building_id, name, room_code, floor_number, gender_type, capacity, status, created_at)
VALUES ('4c24a861-bb15-432e-ac5e-af3c5053fc02', '00000000-0000-0000-0000-000000000001', 'a2ff72b5-2977-4c93-ada8-426a2d732a70', 'Kamar A (Al Ma''wa)', 'KMR_A_AL_MA_WA', 1, 'P', 10, 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, room_code = EXCLUDED.room_code;

INSERT INTO public.rooms (id, tenant_id, building_id, name, room_code, floor_number, gender_type, capacity, status, created_at)
VALUES ('4e83d0ac-51e5-466b-a5aa-355929e18e12', '00000000-0000-0000-0000-000000000001', 'c4e225f7-2cd8-4023-aad2-94c49a72571e', 'Kamar A (An Na''im)', 'KMR_A_AN_NA_IM', 1, 'P', 10, 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, room_code = EXCLUDED.room_code;

INSERT INTO public.rooms (id, tenant_id, building_id, name, room_code, floor_number, gender_type, capacity, status, created_at)
VALUES ('b80f20cb-05c2-491f-a94b-2c9478b3e1df', '00000000-0000-0000-0000-000000000001', '9e65f1cb-60fc-41cb-a8d4-033b3495b7bb', 'Kamar A (As Salam)', 'KMR_A_AS_SALAM', 1, 'L', 10, 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, room_code = EXCLUDED.room_code;

INSERT INTO public.rooms (id, tenant_id, building_id, name, room_code, floor_number, gender_type, capacity, status, created_at)
VALUES ('bbc869b9-b509-4e76-ad51-96058fe54a60', '00000000-0000-0000-0000-000000000001', '804b76bb-e826-44d5-a3eb-3ac301350352', 'Kamar A (Jabal Nur)', 'KMR_A_JABAL_NUR', 1, 'P', 10, 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, room_code = EXCLUDED.room_code;

INSERT INTO public.rooms (id, tenant_id, building_id, name, room_code, floor_number, gender_type, capacity, status, created_at)
VALUES ('d6cb69e7-09bb-499d-a0ad-9340312bec9e', '00000000-0000-0000-0000-000000000001', '45ec6e55-cdd7-4d9a-ad5c-3474780444cc', 'Kamar A (Jabal Rohmah)', 'KMR_A_JABAL_ROHMAH', 1, 'P', 10, 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, room_code = EXCLUDED.room_code;

INSERT INTO public.rooms (id, tenant_id, building_id, name, room_code, floor_number, gender_type, capacity, status, created_at)
VALUES ('7a7e2092-1e15-4c12-afe5-7d2117cc2d1d', '00000000-0000-0000-0000-000000000001', 'e033157f-575b-4754-adf8-7e7e5f95c5c9', 'Kamar A (Jabal Uhud)', 'KMR_A_JABAL_UHUD', 1, 'P', 10, 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, room_code = EXCLUDED.room_code;

-- 3. Master Wali Santri
INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('126b739c-54ea-4b2a-a977-90d5c5e88650', '00000000-0000-0000-0000-000000000001', 'Bpk. Eko Purnomo', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('af5aa734-d254-4333-a413-bf45e4df1eca', '00000000-0000-0000-0000-000000000001', 'Bpk. Joko Mursyito', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('f5a6c79d-00ec-49f9-a716-7f7a325cd80b', '00000000-0000-0000-0000-000000000001', 'Bpk. Annas Shofirin', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('9ec1332f-5e71-483d-a532-6b5f3424acb0', '00000000-0000-0000-0000-000000000001', 'Bpk. Kasmijan', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('6c433fc8-03ac-465a-af45-53fe91b0ffc0', '00000000-0000-0000-0000-000000000001', 'Bpk. M. Muslimin', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('01dcb67f-36e5-426c-ac33-97cc9f8ba479', '00000000-0000-0000-0000-000000000001', 'Bpk. Sudaryono', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('33321384-2cef-4476-a35a-945e2c3fe122', '00000000-0000-0000-0000-000000000001', 'Bpk. M. Kanzul Fikri', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('965f4c3b-3091-4f85-a7cd-b4a13f90e994', '00000000-0000-0000-0000-000000000001', 'Bpk. Ekta Mustofa', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('692a68b2-2b34-40a7-a702-daaa3cd8bc91', '00000000-0000-0000-0000-000000000001', 'Bpk. Bowo Kiswanto', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('57e909eb-e186-49e6-a2ab-22fd5dd50398', '00000000-0000-0000-0000-000000000001', 'Bpk. Ahmad Rikwani', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('d52685fd-29ad-4aaa-af7a-642a4681f269', '00000000-0000-0000-0000-000000000001', 'Bpk. M. Safi''i', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('d9114995-cd2c-4e4d-a40d-4f5e105ed11e', '00000000-0000-0000-0000-000000000001', 'Bpk. Darmanto', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('ed346f02-78d3-4094-ad83-7c74814063f4', '00000000-0000-0000-0000-000000000001', 'Bpk. Mas''ad', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('2a73b11d-5b46-476b-a3e8-d06d8bc8a6f8', '00000000-0000-0000-0000-000000000001', 'Bpk. Rozikin', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('4a2408e0-3092-4c08-a9ec-e76aae15627f', '00000000-0000-0000-0000-000000000001', 'Bpk. M. Najib', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('cf4d1def-eddf-4683-aa60-f93616003aac', '00000000-0000-0000-0000-000000000001', 'Bpk. Sulkan (alm)', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('bc81512c-dca4-4f6b-a0a2-13cd914e676b', '00000000-0000-0000-0000-000000000001', 'Bpk. Mashadi', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('b091c190-e75b-4649-ae0c-38ada7d5440a', '00000000-0000-0000-0000-000000000001', 'Bpk. Dadang Susanto', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('38f03d53-148f-4db9-a10e-7b99e5c78ad1', '00000000-0000-0000-0000-000000000001', 'Bpk. Ahmad Asrofiq', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('e89c5ff6-208f-4041-af6b-e95dd636754e', '00000000-0000-0000-0000-000000000001', 'Bpk. Mustofa Lutfi', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('ecf88626-97a1-4a35-a49c-b52c58681b22', '00000000-0000-0000-0000-000000000001', 'Bpk. Haryanto', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('510bca3c-7184-4ebe-a98c-0169cc47a0e1', '00000000-0000-0000-0000-000000000001', 'Bpk. M. Sabit', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('96f4010c-732e-41f8-a4b7-80d7a814580e', '00000000-0000-0000-0000-000000000001', 'Bpk. Eko', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('4fb4ac2f-dd0d-41e5-a4d6-f95986aadfe8', '00000000-0000-0000-0000-000000000001', 'Bpk. Sakdullah', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('8416bf80-3b63-4d5f-a524-103d279cee70', '00000000-0000-0000-0000-000000000001', 'Bpk. Sukamto', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('ee4ff773-94b0-4477-a879-b24b2801aa29', '00000000-0000-0000-0000-000000000001', 'Bpk. Ahmad Mukid', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('be808927-2df3-456d-a0a0-788a935f71ce', '00000000-0000-0000-0000-000000000001', 'Bpk. M. Abdul Latif', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('555bc7ed-989e-419a-a85e-ae5eee1e3632', '00000000-0000-0000-0000-000000000001', 'Bpk. Arif Munadir', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('0d1e6ff3-b0ce-49be-a5cf-0da92ac33dc4', '00000000-0000-0000-0000-000000000001', 'Bpk. Mundhori', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('eb83b2d3-bf87-4781-a391-ad72d7e6440d', '00000000-0000-0000-0000-000000000001', 'Bpk. Hartono', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('3d06bbe7-7828-4749-a536-c266a8977128', '00000000-0000-0000-0000-000000000001', 'Bpk. Suwandi', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('48ee1fd0-49a3-462d-a366-35511d4121a9', '00000000-0000-0000-0000-000000000001', 'Bpk. M. Kosim', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('9202cf77-c9f5-49a7-a663-3ef41e797617', '00000000-0000-0000-0000-000000000001', 'Bpk. Suhadi', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('a900607c-d71b-47c1-a6a2-6f1ea526182d', '00000000-0000-0000-0000-000000000001', 'Bpk. Kafa Isbatul Iman', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('f9502655-8e21-4f98-ae53-1cf8b69a718e', '00000000-0000-0000-0000-000000000001', 'Bpk. Maskur', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('5e94a243-85ef-470f-ab69-fdccde7ee928', '00000000-0000-0000-0000-000000000001', 'Bpk. Sami''an', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('4f0e26c6-73a1-41ba-a6ed-75e8ce7e1422', '00000000-0000-0000-0000-000000000001', 'Bpk. Ponidi', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('a4290950-3f90-4287-a210-d3c33625e4d4', '00000000-0000-0000-0000-000000000001', 'Bpk. Ahmad Zaini', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('e0e6bf7f-a16a-47e0-a18c-7f828da9030c', '00000000-0000-0000-0000-000000000001', 'Bpk. Widodo Utomo', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('5f352e89-0164-4153-a38d-31c43603aa53', '00000000-0000-0000-0000-000000000001', 'Bpk. Triyono', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('47005334-0c18-4a82-a496-1c89b08f5fc6', '00000000-0000-0000-0000-000000000001', 'Bpk. M. Zen', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('a94a4fab-90c3-42b2-a332-d4871ac227ae', '00000000-0000-0000-0000-000000000001', 'Nazirul Muhammad', '6289602807020', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;

-- 4. Master Data Santri
INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    'ddea6d44-adce-444d-a17c-3b06cbf191cf',
    '00000000-0000-0000-0000-000000000001',
    '2024006',
    '3321022012120001',
    'Ahmad Alindra Dwi Mantara',
    'L',
    'Demak',
    '2013-01-13',
    2024,
    'REGULER',
    'Rimbukidul 01/07',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    'https://drive.google.com/thumbnail?id=13fPDTcZt_FzfFevVMosXOhsn298jZp8p&sz=w1000',
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    '00000000-0000-0000-0000-000000000064',
    '00000000-0000-0000-0000-000000000001',
    '2024005',
    '3321022012120002',
    'Jamaludin Akbar Mursyit',
    'L',
    'Demak',
    '2013-01-14',
    2024,
    'REGULER',
    'Rimbukidul 01/08',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    'https://drive.google.com/thumbnail?id=1sc2DtjvwbvkbWKJvXwDT4bvR2dNsdoez&sz=w1000',
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    '6444d129-ef4e-4c63-a5c7-59612f20a7c4',
    '00000000-0000-0000-0000-000000000001',
    '2024007',
    NULL,
    'M. Syarif HIdayatullah',
    'L',
    'Demak',
    '2013-01-18',
    2024,
    'REGULER',
    'Rimbukidul 01/09',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    '5c769a7e-a283-4850-aada-7d87286b80c8',
    '00000000-0000-0000-0000-000000000001',
    '2025015',
    NULL,
    'Ahmad Erda Sanjaya',
    'L',
    'Demak',
    '2013-01-21',
    2025,
    'REGULER',
    'Rimbukidul 01/10',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    '722da3e1-3ca5-4754-a607-63c6ff54ec0f',
    '00000000-0000-0000-0000-000000000001',
    '2025016',
    NULL,
    'Muhammad Yusuf',
    'L',
    'Demak',
    '2013-01-22',
    2025,
    'REGULER',
    'Rimbukidul 01/11',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    'fa3afb46-248b-45f4-ad86-645b0be32b3d',
    '00000000-0000-0000-0000-000000000001',
    '2022009',
    NULL,
    'Qotrun Nada Rahma Syifa',
    'P',
    'Demak',
    '2012-12-11',
    2022,
    'REGULER',
    'Rimbukidul 01/12',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    'https://drive.google.com/thumbnail?id=1J84lmyaO0HT3lfNDmUzg5JuAtaBWxbqJ&sz=w1000',
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    '1649fc19-272d-4f5e-a655-6a97e7bec33d',
    '00000000-0000-0000-0000-000000000001',
    '2021012',
    NULL,
    'Usma Nova Elmira',
    'P',
    'Demak',
    '2013-01-11',
    2023,
    'REGULER',
    'Rimbukidul 01/13',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    'fd22be18-8fbc-4534-a36d-2389e7bf825e',
    '00000000-0000-0000-0000-000000000001',
    '2021021',
    NULL,
    'Shafiyah El Musy',
    'P',
    'Demak',
    '2013-01-11',
    2023,
    'REGULER',
    'Rimbukidul 01/14',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    'https://drive.google.com/thumbnail?id=13eYciiFVtJeYoQn6vNc8ibI-IbQT7vsy&sz=w1000',
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    '1074135e-bbd0-42ad-ab12-2bc7645054c2',
    '00000000-0000-0000-0000-000000000001',
    '2022011',
    NULL,
    'Layulfa Chusna',
    'P',
    'Demak',
    '2013-01-13',
    2024,
    'REGULER',
    'Rimbukidul 01/15',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    '00000000-0000-0000-0000-000000000061',
    '00000000-0000-0000-0000-000000000001',
    '2024002',
    NULL,
    'Zahra Maharani Wijayanti',
    'P',
    'Demak',
    '2013-01-15',
    2024,
    'REGULER',
    'Rimbukidul 01/16',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    '00000000-0000-0000-0000-000000000062',
    '00000000-0000-0000-0000-000000000001',
    '2024003',
    NULL,
    'Bilqis Nur Hidayatul Hikmah',
    'P',
    'Demak',
    '2013-01-16',
    2024,
    'REGULER',
    'Rimbukidul 01/17',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    'fd2a8a26-432d-4e58-ab9c-c2060d9ed49f',
    '00000000-0000-0000-0000-000000000001',
    '2025013',
    NULL,
    'Elsa Feby Damayanti',
    'P',
    'Demak',
    '2013-01-19',
    2025,
    'REGULER',
    'Rimbukidul 01/18',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    'bb04c81f-bac1-476d-ad9d-6ff49d7710d6',
    '00000000-0000-0000-0000-000000000001',
    '2025014',
    NULL,
    'Faza Oktavia Septiani',
    'P',
    'Demak',
    '2013-01-20',
    2025,
    'REGULER',
    'Rimbukidul 01/19',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    'df0c0f08-0346-481d-a325-86fccbb6207b',
    '00000000-0000-0000-0000-000000000001',
    '2023001',
    NULL,
    'Hana Safitri',
    'P',
    'Demak',
    '2012-12-23',
    2022,
    'REGULER',
    'Rimbukidul 01/20',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    '00000000-0000-0000-0000-000000000060',
    '00000000-0000-0000-0000-000000000001',
    '2024001',
    NULL,
    'Naya Aulia',
    'P',
    'Demak',
    '2012-12-28',
    2022,
    'REGULER',
    'Rimbukidul 01/21',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    'c5b89a4c-187b-45db-ace6-c2d6609776f1',
    '00000000-0000-0000-0000-000000000001',
    '2020013',
    NULL,
    'Atika Tsama Salsabila',
    'P',
    'Demak',
    '2013-01-01',
    2023,
    'REGULER',
    'Rimbukidul 01/22',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    '62508563-0790-4dc0-a79f-086e299d7e1d',
    '00000000-0000-0000-0000-000000000001',
    '2023006',
    NULL,
    'M. Danil Firmansyah',
    'L',
    'Demak',
    '2012-12-13',
    2022,
    'REGULER',
    'Rimbukidul 01/23',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    '4a844992-ebba-484f-aecc-6f7c6a242fbb',
    '00000000-0000-0000-0000-000000000001',
    '2023007',
    NULL,
    'M. Faiz Khoirul Anam',
    'L',
    'Demak',
    '2012-12-14',
    2022,
    'REGULER',
    'Rimbukidul 01/24',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    'e601a197-3cc5-46c0-a686-52fe32f53cfa',
    '00000000-0000-0000-0000-000000000001',
    '2025012',
    NULL,
    'Wahyu Nur Wakhid',
    'L',
    'Demak',
    '2012-12-20',
    2022,
    'REGULER',
    'Rimbukidul 01/25',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    'f0e58d5c-d9fd-4f57-ad26-717e7ef26372',
    '00000000-0000-0000-0000-000000000001',
    '2025001',
    NULL,
    'Siti Nur Afifah',
    'P',
    'Demak',
    '2012-12-15',
    2022,
    'REGULER',
    'Rimbukidul 01/26',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    '96a4e854-8b25-4028-a303-9072f0d33709',
    '00000000-0000-0000-0000-000000000001',
    '2025007',
    NULL,
    'Afika Naila Imara',
    'P',
    'Demak',
    '2012-12-17',
    2022,
    'REGULER',
    'Rimbukidul 01/27',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    '2e137f76-5122-4620-a17a-32af2b627f4a',
    '00000000-0000-0000-0000-000000000001',
    '2025010',
    NULL,
    'Nilna Aulia Safira',
    'P',
    'Demak',
    '2012-12-18',
    2022,
    'REGULER',
    'Rimbukidul 01/28',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    'da197e61-83ce-40b7-a186-1aa48ebc0712',
    '00000000-0000-0000-0000-000000000001',
    '2025011',
    NULL,
    'Erna Safaatus Sholekhah',
    'P',
    'Demak',
    '2012-12-19',
    2022,
    'REGULER',
    'Rimbukidul 01/29',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    '550d6269-c40f-4459-a667-0663c516c441',
    '00000000-0000-0000-0000-000000000001',
    '2025002',
    NULL,
    'Vicha Meisila Afriana',
    'P',
    'Demak',
    '2012-12-25',
    2022,
    'REGULER',
    'Rimbukidul 01/30',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    'f9203c32-829d-4f9d-aa2c-44f558908c7b',
    '00000000-0000-0000-0000-000000000001',
    '2025008',
    NULL,
    'Faiqotul Himmah',
    'P',
    'Demak',
    '2012-12-26',
    2022,
    'REGULER',
    'Rimbukidul 01/31',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    '7e9b202a-bf41-4652-af75-72d33bc6ce56',
    '00000000-0000-0000-0000-000000000001',
    '2018004',
    NULL,
    'Haniva Jihan Nafisah',
    'P',
    'Demak',
    '2012-12-30',
    2022,
    'REGULER',
    'Rimbukidul 01/32',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    '6d31ddfc-67bb-4d8d-abd4-48eb1fc56935',
    '00000000-0000-0000-0000-000000000001',
    '2017002',
    NULL,
    'Nabila Niswatul Jannah',
    'P',
    'Demak',
    '2013-01-05',
    2023,
    'REGULER',
    'Rimbukidul 01/33',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    'a0adb89e-47da-484c-a282-88d087d0de4a',
    '00000000-0000-0000-0000-000000000001',
    '2021016',
    NULL,
    'Dina Izzatul Apriliani',
    'P',
    'Demak',
    '2012-12-27',
    2022,
    'REGULER',
    'Rimbukidul 01/34',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    'eb1b75b1-6c14-461e-af2b-9e60e6b4ff91',
    '00000000-0000-0000-0000-000000000001',
    '2025006',
    NULL,
    'Dian Amalia Ramadhani',
    'P',
    'Demak',
    '2012-12-16',
    2022,
    'REGULER',
    'Rimbukidul 01/35',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    'c75532c3-7e7c-400d-a05b-74a432518cc0',
    '00000000-0000-0000-0000-000000000001',
    '2022010',
    NULL,
    'Zafira Nur Fadilah Hasna',
    'P',
    'Demak',
    '2012-12-21',
    2022,
    'REGULER',
    'Rimbukidul 01/36',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    '5aec9439-149b-415d-af46-bfd682d6e569',
    '00000000-0000-0000-0000-000000000001',
    '2022012',
    NULL,
    'Nur Hayati',
    'P',
    'Demak',
    '2012-12-22',
    2022,
    'REGULER',
    'Rimbukidul 01/37',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    '00000000-0000-0000-0000-000000000063',
    '00000000-0000-0000-0000-000000000001',
    '2024004',
    NULL,
    'Aulia Afi',
    'P',
    'Demak',
    '2012-12-24',
    2022,
    'REGULER',
    'Rimbukidul 01/38',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    '255b20af-4b99-40af-a884-13a9cf2b8ab9',
    '00000000-0000-0000-0000-000000000001',
    '2025004',
    NULL,
    'Adilla Qotrun Nada',
    'P',
    'Demak',
    '2012-12-29',
    2022,
    'REGULER',
    'Rimbukidul 01/39',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    'aed831b6-506f-4e22-a027-bfdb98005a8e',
    '00000000-0000-0000-0000-000000000001',
    '2020006',
    NULL,
    'Kaysatun Nikmah',
    'P',
    'Demak',
    '2012-12-31',
    2022,
    'REGULER',
    'Rimbukidul 01/40',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    'b6bc06f8-7fb4-4853-aa3b-be749ff4cfe9',
    '00000000-0000-0000-0000-000000000001',
    '2022001',
    NULL,
    'Maulida Faizatul Husna',
    'P',
    'Demak',
    '2013-01-02',
    2023,
    'REGULER',
    'Rimbukidul 01/41',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    '115c7465-9b9a-4de8-a730-634007b36ce7',
    '00000000-0000-0000-0000-000000000001',
    '2023003',
    NULL,
    'Khusniyah Salsabila',
    'P',
    'Demak',
    '2013-01-03',
    2023,
    'REGULER',
    'Rimbukidul 01/42',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    'b9fade0d-66dd-413c-a21e-b1ac6628e91c',
    '00000000-0000-0000-0000-000000000001',
    '2023004',
    NULL,
    'Azza Putri Rahmawati',
    'P',
    'Demak',
    '2013-01-04',
    2023,
    'REGULER',
    'Rimbukidul 01/43',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    '3678299a-ed01-44aa-a196-ce7f72f4e786',
    '00000000-0000-0000-0000-000000000001',
    '2018003',
    NULL,
    'Fitrotun Nufus',
    'P',
    'Demak',
    '2013-01-06',
    2023,
    'REGULER',
    'Rimbukidul 01/44',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    '43ba40f1-58d3-4131-a12c-9b2670361690',
    '00000000-0000-0000-0000-000000000001',
    '2019001',
    NULL,
    'Laila Silviatur Rohmah',
    'P',
    'Demak',
    '2013-01-07',
    2023,
    'REGULER',
    'Rimbukidul 01/45',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    '09e4c84f-8955-4ec5-ab62-7de71f6f8363',
    '00000000-0000-0000-0000-000000000001',
    '2020010',
    NULL,
    'Widya Anastasya Putri',
    'P',
    'Demak',
    '2013-01-08',
    2023,
    'REGULER',
    'Rimbukidul 01/46',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    '37360d1e-5e4e-41f4-a122-f168a6d2cdb9',
    '00000000-0000-0000-0000-000000000001',
    '2020012',
    NULL,
    'Tutik Egiq Lestari',
    'P',
    'Demak',
    '2013-01-09',
    2023,
    'REGULER',
    'Rimbukidul 01/47',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    'b7d04436-1d04-44d4-a8ef-b73421da3ff1',
    '00000000-0000-0000-0000-000000000001',
    '2023002',
    NULL,
    'Naila Anggi Maulina',
    'P',
    'Demak',
    '2013-01-10',
    2023,
    'REGULER',
    'Rimbukidul 01/48',
    'Rejosari',
    'Karangawen',
    'Demak',
    'Jawa Tengah',
    NULL,
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    '67907694-a04c-406b-a82c-898da0647bdf',
    '00000000-0000-0000-0000-000000000001',
    'NIS-0043',
    NULL,
    'izzat atabik',
    'L',
    'Demak',
    '2020-03-28',
    2026,
    'REGULER',
    'Rimbukidul 01/07',
    'REJOSARI',
    'KARANGAWEN',
    'KABUPATEN DEMAK',
    'JAWA TENGAH',
    'https://drive.google.com/thumbnail?id=1wBNC6BrXEMaQxQekDp786oTDL3haPp0J&sz=w1000',
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;

-- 5. Penugasan Kamar Santri
INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('cb3fd8df-3934-4d20-a6b7-928c1fdf8d9e', '00000000-0000-0000-0000-000000000001', 'ddea6d44-adce-444d-a17c-3b06cbf191cf', 'a4da4c63-8e22-4b79-a235-faa05ae65834', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('41532224-d42b-4327-a2aa-ff3ebfe6c9af', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000064', 'a4da4c63-8e22-4b79-a235-faa05ae65834', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('2542e83f-8f5a-4dfd-a702-b214b82e9a5f', '00000000-0000-0000-0000-000000000001', '6444d129-ef4e-4c63-a5c7-59612f20a7c4', 'a4da4c63-8e22-4b79-a235-faa05ae65834', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('3af7bf6f-a27c-446e-a671-34fc79a16f1b', '00000000-0000-0000-0000-000000000001', '5c769a7e-a283-4850-aada-7d87286b80c8', 'a4da4c63-8e22-4b79-a235-faa05ae65834', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('4d96828b-d24b-4eed-a776-74aa3960dbfb', '00000000-0000-0000-0000-000000000001', '722da3e1-3ca5-4754-a607-63c6ff54ec0f', 'a4da4c63-8e22-4b79-a235-faa05ae65834', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('127a8e4e-a40e-4283-a42b-715708df7fbd', '00000000-0000-0000-0000-000000000001', 'fa3afb46-248b-45f4-ad86-645b0be32b3d', '4c24a861-bb15-432e-ac5e-af3c5053fc02', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('ff80b4df-ac09-4b2c-abe9-4998e3fb9582', '00000000-0000-0000-0000-000000000001', '1649fc19-272d-4f5e-a655-6a97e7bec33d', '4c24a861-bb15-432e-ac5e-af3c5053fc02', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('4e39fdc2-24ad-4b7d-a61d-bed7045d2fee', '00000000-0000-0000-0000-000000000001', 'fd22be18-8fbc-4534-a36d-2389e7bf825e', '4c24a861-bb15-432e-ac5e-af3c5053fc02', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('850388af-17f3-4bfa-a5d6-d5302a281d42', '00000000-0000-0000-0000-000000000001', '1074135e-bbd0-42ad-ab12-2bc7645054c2', '4c24a861-bb15-432e-ac5e-af3c5053fc02', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('1c8c9352-6517-4a21-a9e8-b59f46fade7f', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000061', '4c24a861-bb15-432e-ac5e-af3c5053fc02', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('6c21594a-b86f-4acf-a288-bc9d880bec6d', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000062', '4c24a861-bb15-432e-ac5e-af3c5053fc02', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('5efd07ae-29be-4226-ab8a-0c401d74642d', '00000000-0000-0000-0000-000000000001', 'fd2a8a26-432d-4e58-ab9c-c2060d9ed49f', '4c24a861-bb15-432e-ac5e-af3c5053fc02', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('296a26be-087b-4660-a45c-315f1485df47', '00000000-0000-0000-0000-000000000001', 'bb04c81f-bac1-476d-ad9d-6ff49d7710d6', '4c24a861-bb15-432e-ac5e-af3c5053fc02', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('f2878ff3-177a-48d3-a19a-786f0e5bbf61', '00000000-0000-0000-0000-000000000001', 'df0c0f08-0346-481d-a325-86fccbb6207b', '4e83d0ac-51e5-466b-a5aa-355929e18e12', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('7cdb8697-4cdb-4f14-a20a-0dfcfbd1b786', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000060', '4e83d0ac-51e5-466b-a5aa-355929e18e12', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('5479f11a-e0ba-4128-a1f2-7a07b47e3ee0', '00000000-0000-0000-0000-000000000001', 'c5b89a4c-187b-45db-ace6-c2d6609776f1', '4e83d0ac-51e5-466b-a5aa-355929e18e12', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('269ef03b-0f76-4d3c-a842-3e2d1fdb6226', '00000000-0000-0000-0000-000000000001', '62508563-0790-4dc0-a79f-086e299d7e1d', 'b80f20cb-05c2-491f-a94b-2c9478b3e1df', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('0af2c500-ccfc-4016-ac39-69817ee9f571', '00000000-0000-0000-0000-000000000001', '4a844992-ebba-484f-aecc-6f7c6a242fbb', 'b80f20cb-05c2-491f-a94b-2c9478b3e1df', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('626cfd84-8d9c-491d-a1ec-d347522c2991', '00000000-0000-0000-0000-000000000001', 'e601a197-3cc5-46c0-a686-52fe32f53cfa', 'b80f20cb-05c2-491f-a94b-2c9478b3e1df', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('3a9a1586-2724-4faa-a369-a77ab457656c', '00000000-0000-0000-0000-000000000001', 'f0e58d5c-d9fd-4f57-ad26-717e7ef26372', 'bbc869b9-b509-4e76-ad51-96058fe54a60', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('30d40e99-32e3-4386-ae52-336add35fb89', '00000000-0000-0000-0000-000000000001', '96a4e854-8b25-4028-a303-9072f0d33709', 'bbc869b9-b509-4e76-ad51-96058fe54a60', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('cf3c9205-8be8-4503-a975-48fe8f7ecce7', '00000000-0000-0000-0000-000000000001', '2e137f76-5122-4620-a17a-32af2b627f4a', 'bbc869b9-b509-4e76-ad51-96058fe54a60', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('40af3bd8-146f-4670-ae99-13df0cbd231a', '00000000-0000-0000-0000-000000000001', 'da197e61-83ce-40b7-a186-1aa48ebc0712', 'bbc869b9-b509-4e76-ad51-96058fe54a60', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('a2879ae3-9d20-4a1f-a7e4-48772117cd29', '00000000-0000-0000-0000-000000000001', '550d6269-c40f-4459-a667-0663c516c441', 'bbc869b9-b509-4e76-ad51-96058fe54a60', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('f909420e-d7ec-4026-a275-572577f498b7', '00000000-0000-0000-0000-000000000001', 'f9203c32-829d-4f9d-aa2c-44f558908c7b', 'bbc869b9-b509-4e76-ad51-96058fe54a60', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('2d64e04b-2663-473e-a35f-e3cae808c695', '00000000-0000-0000-0000-000000000001', '7e9b202a-bf41-4652-af75-72d33bc6ce56', 'bbc869b9-b509-4e76-ad51-96058fe54a60', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('80ea7bbb-cdef-40e2-a266-a88be03d8a07', '00000000-0000-0000-0000-000000000001', '6d31ddfc-67bb-4d8d-abd4-48eb1fc56935', 'bbc869b9-b509-4e76-ad51-96058fe54a60', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('d4b16fd1-f905-4a9e-a64a-18fbee9b3fe8', '00000000-0000-0000-0000-000000000001', 'a0adb89e-47da-484c-a282-88d087d0de4a', 'd6cb69e7-09bb-499d-a0ad-9340312bec9e', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('594daa9a-98e9-4ea6-a1cf-fa30c253d7fa', '00000000-0000-0000-0000-000000000001', 'eb1b75b1-6c14-461e-af2b-9e60e6b4ff91', 'd6cb69e7-09bb-499d-a0ad-9340312bec9e', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('19cf7de8-bfad-4851-ad64-71225bc03496', '00000000-0000-0000-0000-000000000001', 'c75532c3-7e7c-400d-a05b-74a432518cc0', 'd6cb69e7-09bb-499d-a0ad-9340312bec9e', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('1fa27d56-0de2-4c27-a531-6c5b8746d94c', '00000000-0000-0000-0000-000000000001', '5aec9439-149b-415d-af46-bfd682d6e569', 'd6cb69e7-09bb-499d-a0ad-9340312bec9e', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('c7aefdf1-2e03-4312-a20c-c4a395586ae7', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000063', 'd6cb69e7-09bb-499d-a0ad-9340312bec9e', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('fe4e81ff-bcf4-4498-a36b-e2165f77249b', '00000000-0000-0000-0000-000000000001', '255b20af-4b99-40af-a884-13a9cf2b8ab9', '7a7e2092-1e15-4c12-afe5-7d2117cc2d1d', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('2dccb140-2d46-4b31-a182-ed93151d7085', '00000000-0000-0000-0000-000000000001', 'aed831b6-506f-4e22-a027-bfdb98005a8e', '7a7e2092-1e15-4c12-afe5-7d2117cc2d1d', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('f3563063-d78c-400e-a12f-212242cd33d7', '00000000-0000-0000-0000-000000000001', 'b6bc06f8-7fb4-4853-aa3b-be749ff4cfe9', '7a7e2092-1e15-4c12-afe5-7d2117cc2d1d', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('013e158a-92df-4da2-a7e9-72c73c5fc2ea', '00000000-0000-0000-0000-000000000001', '115c7465-9b9a-4de8-a730-634007b36ce7', '7a7e2092-1e15-4c12-afe5-7d2117cc2d1d', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('83b19fe4-ee41-4d43-aa74-96ffd2ea5e44', '00000000-0000-0000-0000-000000000001', 'b9fade0d-66dd-413c-a21e-b1ac6628e91c', '7a7e2092-1e15-4c12-afe5-7d2117cc2d1d', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('6e198cc2-28e3-4a1d-a786-d1bca8665887', '00000000-0000-0000-0000-000000000001', '3678299a-ed01-44aa-a196-ce7f72f4e786', '7a7e2092-1e15-4c12-afe5-7d2117cc2d1d', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('e37fa7b0-c0c9-4511-ad3b-60406f63cd81', '00000000-0000-0000-0000-000000000001', '43ba40f1-58d3-4131-a12c-9b2670361690', '7a7e2092-1e15-4c12-afe5-7d2117cc2d1d', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('b00ac984-e71b-4efe-ad58-95241d38d722', '00000000-0000-0000-0000-000000000001', '09e4c84f-8955-4ec5-ab62-7de71f6f8363', '7a7e2092-1e15-4c12-afe5-7d2117cc2d1d', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('50ed2d38-9493-4db4-acc9-54ea8af51740', '00000000-0000-0000-0000-000000000001', '37360d1e-5e4e-41f4-a122-f168a6d2cdb9', '7a7e2092-1e15-4c12-afe5-7d2117cc2d1d', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('9c7fae74-297c-446b-ab21-0289eb58cec5', '00000000-0000-0000-0000-000000000001', 'b7d04436-1d04-44d4-a8ef-b73421da3ff1', '7a7e2092-1e15-4c12-afe5-7d2117cc2d1d', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('ccdddc60-8511-49ee-a122-ffab601e3095', '00000000-0000-0000-0000-000000000001', '67907694-a04c-406b-a82c-898da0647bdf', 'a4da4c63-8e22-4b79-a235-faa05ae65834', '00000000-0000-0000-0000-000000000003', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;

-- 6. Relasi Santri & Wali
INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('7ce7e28a-0d42-4cd0-a6cf-2d5598c5fac0', '00000000-0000-0000-0000-000000000001', 'ddea6d44-adce-444d-a17c-3b06cbf191cf', '126b739c-54ea-4b2a-a977-90d5c5e88650', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('3c786a04-1891-4dee-a8f1-e64fa04e3d8c', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000064', 'af5aa734-d254-4333-a413-bf45e4df1eca', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('40efc409-92cc-4def-a9e4-fa559239a5a3', '00000000-0000-0000-0000-000000000001', '6444d129-ef4e-4c63-a5c7-59612f20a7c4', 'f5a6c79d-00ec-49f9-a716-7f7a325cd80b', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('9c3e43a5-2845-40dc-a006-73a7f77178bd', '00000000-0000-0000-0000-000000000001', '5c769a7e-a283-4850-aada-7d87286b80c8', '9ec1332f-5e71-483d-a532-6b5f3424acb0', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('6b4906b1-1bdc-4345-a8fa-d104adba5605', '00000000-0000-0000-0000-000000000001', '722da3e1-3ca5-4754-a607-63c6ff54ec0f', '6c433fc8-03ac-465a-af45-53fe91b0ffc0', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('d8d46b84-47ab-41be-a1b3-df991856857a', '00000000-0000-0000-0000-000000000001', 'fa3afb46-248b-45f4-ad86-645b0be32b3d', '126b739c-54ea-4b2a-a977-90d5c5e88650', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('3c687515-770e-47dc-a3c2-9ca180f1941b', '00000000-0000-0000-0000-000000000001', '1649fc19-272d-4f5e-a655-6a97e7bec33d', '01dcb67f-36e5-426c-ac33-97cc9f8ba479', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('c9ca5dec-530b-4494-a1fc-9b6fee193730', '00000000-0000-0000-0000-000000000001', 'fd22be18-8fbc-4534-a36d-2389e7bf825e', '33321384-2cef-4476-a35a-945e2c3fe122', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('0ea6bd9c-bd5a-47af-a889-b6a60f9f9933', '00000000-0000-0000-0000-000000000001', '1074135e-bbd0-42ad-ab12-2bc7645054c2', '965f4c3b-3091-4f85-a7cd-b4a13f90e994', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('20087895-651f-4886-a2e7-8c0750fad78e', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000061', '692a68b2-2b34-40a7-a702-daaa3cd8bc91', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('01f615eb-4d33-46fe-aa48-dcdaeb18eb12', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000062', '57e909eb-e186-49e6-a2ab-22fd5dd50398', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('84feaba3-3536-4f80-a33e-347895ffd2d5', '00000000-0000-0000-0000-000000000001', 'fd2a8a26-432d-4e58-ab9c-c2060d9ed49f', 'd52685fd-29ad-4aaa-af7a-642a4681f269', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('3078fe85-880a-43a8-a268-f5b07ef00434', '00000000-0000-0000-0000-000000000001', 'bb04c81f-bac1-476d-ad9d-6ff49d7710d6', 'd9114995-cd2c-4e4d-a40d-4f5e105ed11e', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('b8c30ce4-6492-474c-a1f7-4a63b7228bf7', '00000000-0000-0000-0000-000000000001', 'df0c0f08-0346-481d-a325-86fccbb6207b', 'ed346f02-78d3-4094-ad83-7c74814063f4', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('427af711-8e7c-4b9b-a161-8438a0d7f2d7', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000060', '2a73b11d-5b46-476b-a3e8-d06d8bc8a6f8', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('8b499db0-1685-4633-ad40-cc3cab42e50c', '00000000-0000-0000-0000-000000000001', 'c5b89a4c-187b-45db-ace6-c2d6609776f1', '4a2408e0-3092-4c08-a9ec-e76aae15627f', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('a76962f5-7aad-413f-a416-ddb24d621f8c', '00000000-0000-0000-0000-000000000001', '62508563-0790-4dc0-a79f-086e299d7e1d', 'cf4d1def-eddf-4683-aa60-f93616003aac', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('6885b646-1939-4b35-aa44-04f9bd03133c', '00000000-0000-0000-0000-000000000001', '4a844992-ebba-484f-aecc-6f7c6a242fbb', 'bc81512c-dca4-4f6b-a0a2-13cd914e676b', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('68e44622-79a3-4c07-a05c-28eb41c76c25', '00000000-0000-0000-0000-000000000001', 'e601a197-3cc5-46c0-a686-52fe32f53cfa', 'b091c190-e75b-4649-ae0c-38ada7d5440a', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('6393b81a-56f8-4b3b-a75c-e55ce1e007b2', '00000000-0000-0000-0000-000000000001', 'f0e58d5c-d9fd-4f57-ad26-717e7ef26372', '38f03d53-148f-4db9-a10e-7b99e5c78ad1', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('f056b4b0-d765-4a4b-a040-5fed44c3e772', '00000000-0000-0000-0000-000000000001', '96a4e854-8b25-4028-a303-9072f0d33709', 'e89c5ff6-208f-4041-af6b-e95dd636754e', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('e83fe12a-bdc6-4111-a842-240f96ad4a92', '00000000-0000-0000-0000-000000000001', '2e137f76-5122-4620-a17a-32af2b627f4a', 'ecf88626-97a1-4a35-a49c-b52c58681b22', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('769c8f95-331d-451b-ab2d-75318ccef21e', '00000000-0000-0000-0000-000000000001', 'da197e61-83ce-40b7-a186-1aa48ebc0712', '510bca3c-7184-4ebe-a98c-0169cc47a0e1', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('5a36e504-2b28-4e04-a316-e5387a8266eb', '00000000-0000-0000-0000-000000000001', '550d6269-c40f-4459-a667-0663c516c441', '96f4010c-732e-41f8-a4b7-80d7a814580e', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('6ee7dec7-56ba-48bb-a6c3-5a3ec09033be', '00000000-0000-0000-0000-000000000001', 'f9203c32-829d-4f9d-aa2c-44f558908c7b', '4fb4ac2f-dd0d-41e5-a4d6-f95986aadfe8', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('073825ef-8607-4f8b-ab69-831185e7ef37', '00000000-0000-0000-0000-000000000001', '7e9b202a-bf41-4652-af75-72d33bc6ce56', '8416bf80-3b63-4d5f-a524-103d279cee70', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('82d052d0-98a9-4160-a9ff-5cf9fbcfd3ac', '00000000-0000-0000-0000-000000000001', '6d31ddfc-67bb-4d8d-abd4-48eb1fc56935', 'ee4ff773-94b0-4477-a879-b24b2801aa29', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('1e9490a7-effe-4146-a7b5-5ef9d551df29', '00000000-0000-0000-0000-000000000001', 'a0adb89e-47da-484c-a282-88d087d0de4a', 'be808927-2df3-456d-a0a0-788a935f71ce', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('3fde21cf-42e4-4bf9-ab77-601bd532eca6', '00000000-0000-0000-0000-000000000001', 'eb1b75b1-6c14-461e-af2b-9e60e6b4ff91', '555bc7ed-989e-419a-a85e-ae5eee1e3632', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('873348b3-22ac-43ae-a82f-3fa75286dcc8', '00000000-0000-0000-0000-000000000001', 'c75532c3-7e7c-400d-a05b-74a432518cc0', '0d1e6ff3-b0ce-49be-a5cf-0da92ac33dc4', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('52f5a793-8e15-42ab-a105-d806401ae9dd', '00000000-0000-0000-0000-000000000001', '5aec9439-149b-415d-af46-bfd682d6e569', 'eb83b2d3-bf87-4781-a391-ad72d7e6440d', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('1a5f792e-cadf-4103-a922-86a8de239f69', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000063', '3d06bbe7-7828-4749-a536-c266a8977128', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('534b93c5-2895-46fe-a08e-39b1f45ec921', '00000000-0000-0000-0000-000000000001', '255b20af-4b99-40af-a884-13a9cf2b8ab9', '48ee1fd0-49a3-462d-a366-35511d4121a9', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('44f9d542-7b39-4c36-ae19-42f513378d70', '00000000-0000-0000-0000-000000000001', 'aed831b6-506f-4e22-a027-bfdb98005a8e', '9202cf77-c9f5-49a7-a663-3ef41e797617', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('ebc6abf4-c449-4682-ac74-370897851979', '00000000-0000-0000-0000-000000000001', 'b6bc06f8-7fb4-4853-aa3b-be749ff4cfe9', 'a900607c-d71b-47c1-a6a2-6f1ea526182d', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('4c3be055-0c07-4d5b-aae9-4e466c401193', '00000000-0000-0000-0000-000000000001', '115c7465-9b9a-4de8-a730-634007b36ce7', 'f9502655-8e21-4f98-ae53-1cf8b69a718e', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('9b4daa57-e674-48ae-a05f-585c8c7eae5b', '00000000-0000-0000-0000-000000000001', 'b9fade0d-66dd-413c-a21e-b1ac6628e91c', '5e94a243-85ef-470f-ab69-fdccde7ee928', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('d0c746a0-297d-4447-a50a-316a366181f5', '00000000-0000-0000-0000-000000000001', '3678299a-ed01-44aa-a196-ce7f72f4e786', '4f0e26c6-73a1-41ba-a6ed-75e8ce7e1422', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('36d015f7-0253-4ac0-a901-c0bdd1429d4d', '00000000-0000-0000-0000-000000000001', '43ba40f1-58d3-4131-a12c-9b2670361690', 'a4290950-3f90-4287-a210-d3c33625e4d4', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('77cc6561-bd18-4460-a162-6d2224010935', '00000000-0000-0000-0000-000000000001', '09e4c84f-8955-4ec5-ab62-7de71f6f8363', 'e0e6bf7f-a16a-47e0-a18c-7f828da9030c', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('86053ae7-1701-4a20-a065-56330ad47b26', '00000000-0000-0000-0000-000000000001', '37360d1e-5e4e-41f4-a122-f168a6d2cdb9', '5f352e89-0164-4153-a38d-31c43603aa53', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('6107eef3-92f2-4d86-aa26-ace450a93b4b', '00000000-0000-0000-0000-000000000001', 'b7d04436-1d04-44d4-a8ef-b73421da3ff1', '47005334-0c18-4a82-a496-1c89b08f5fc6', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('02b951ba-b8ec-4faf-a502-7843f6e485dc', '00000000-0000-0000-0000-000000000001', '67907694-a04c-406b-a82c-898da0647bdf', 'a94a4fab-90c3-42b2-a332-d4871ac227ae', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;
