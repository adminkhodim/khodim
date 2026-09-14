# KHODIM.id — WRITTEN EXECUTION MANDATE v1.0
## FOUNDER / CEO FORMAL AUTHORIZATION TO BEGIN SUPABASE IMPLEMENTATION WORKSTREAM

**Document Reference:** KHODIM-SUPABASE-MANDATE-v1.0  
**Status:** 🔒 OFFICIALLY ISSUED & ACTIVE  
**Issuing Authority:** Founder / CEO KHODIM.id  
**Date of Issuance:** September 2026  
**Execution Lead:** Senior Production Engineer & Supabase Platform Implementation Architect  

---

## 1. Executive Mandate & Basis of Authority

Dengan ini **FOUNDER / CEO KHODIM.id** secara resmi menerbitkan **MANDAT EKSEKUSI TERTULIS (*WRITTEN EXECUTION MANDATE*)** untuk memulai pelaksanaan teknis implementasi platform Supabase KHODIM.id.

Mandat ini didasarkan pada penyelesaian dan pengesahan berjenjang atas 12 (dua belas) artefak otoritas arsitektur:
1. \`KHODIM.id ARCHITECTURE BASELINE v1.0.1\` — 🔒 LOCKED & APPROVED
2. \`KHODIM.id IMPLEMENTATION PLAN v1.0.1\` — 🔒 LOCKED & APPROVED
3. \`KHODIM.id POSTGRESQL LOGICAL DATA MODEL v1.0.1\` — 🔒 LOCKED & APPROVED
4. \`KHODIM.id POSTGRESQL PHYSICAL DATABASE DESIGN v1.0.4\` — 🔒 LOCKED & APPROVED
5. \`KHODIM.id POSTGRESQL PRODUCTION DDL v1.0\` — 🔒 LOCKED & APPROVED
6. \`KHODIM.id POSTGRESQL DDL VALIDATION REPORT v1.0.1\` — 🔒 LOCKED & APPROVED
7. \`KHODIM.id DDL FINAL AUTHORIZATION AUDIT v1.0.2\` — 🔒 LOCKED & APPROVED
8. \`KHODIM_SUPABASE_FOUNDATION_DESIGN_v1.0.1.md\` — 🔒 LOCKED & APPROVED
9. \`KHODIM_SUPABASE_FOUNDATION_FINAL_FORENSIC_AUDIT_v1.0.md\` — 🟢 PASS
10. \`KHODIM_SUPABASE_IMPLEMENTATION_DESIGN_v1.0.md\` — 🔒 LOCKED & APPROVED
11. \`KHODIM_SUPABASE_IMPLEMENTATION_DESIGN_FORENSIC_AUDIT_v1.0.md\` — 🟡 PASS WITH NON-BLOCKING NOTES
12. \`KHODIM_SUPABASE_EXECUTION_PREFLIGHT_v1.0.md\` — 🟡 READY WITH PREPARATION REQUIRED

---

## 2. Authorized Scope of Implementation

Mandat ini memberikan wewenang resmi untuk mengeksekusi tahapan implementasi teknis berikut sesuai dengan spesifikasi yang telah disahkan pada *Implementation Design v1.0*:
- Persiapan struktur dan konfigurasi proyek Supabase lokal.
- Pengemasan naskah migrasi DDL kanonikal (\`supabase/migrations/\`).
- Penerapan pengecualian stub kompatibilitas \`auth.users\` mandiri.
- Penyusunan skrip migrasi fungsi pembantu RLS dan kebijakan keamanan baris deklaratif.
- Persiapan berkas konfigurasi rahasia lingkungan lokal (\`.env.local\`).
- Eksekusi pengujian verifikasi struktural dan isolasi multi-tenant pada lingkungan lokal/staging.
- Penyusunan pipeline migrasi data deterministik (*Zero Guessing Rule*).

---

## 3. Strict Execution Guardrails & Principles

Pelaksanaan implementasi wajib beroperasi di bawah 8 batasan pengawal ketat:
1. **Eksekusi Bertahap (Incremental Execution):** Eksekusi dilakukan per fase terkontrol, tidak sekaligus.
2. **Pencatatan Log Transparan:** Setiap tindakan, berkas yang dibuat/diubah, dan perintah CLI wajib dicatat dalam log eksekusi.
3. **Preservasi Artefak Terkunci:** Dilarang mengubah naskah arsitektur baseline terkunci, DDL kanonikal v1.0, PDD v1.0.4, maupun LDM v1.0.1.
4. **Ketiadaan Keputusan Siluman:** Dilarang memasukkan keputusan arsitektur baru di luar dokumen *Implementation Design v1.0*.
5. **Penghentian Instan (Immediate Stop Condition):** Jika ditemukan anomali atau kontradiksi arsitektur, proses wajib dihentikan seketika untuk peninjauan Founder.
6. **Perlindungan Terhadap Operasi Destruktif:** Dilarang menjalankan operasi *drop* atau *truncate* pada data operasional.
7. **Pemisahan Kredensial:** Kredensial produksi tidak boleh digunakan pada lingkungan lokal.
8. **Diktum Hak Akses Istimewa Mutlak:**
   $$\\textbf{RLS BYPASS} \\neq \\textbf{FK BYPASS} \\neq \\textbf{CHECK BYPASS} \\neq \\textbf{APPLICATION INVARIANT BYPASS}$$

---

## 4. Manual Owner Checkpoints (Titik Kendali Manual Founder)

Tindakan-tindakan berikut **DILARANG DIJALANKAN SECARA OTOMATIS** dan **MEMERLUKAN KONFIRMASI / PERSETUJUAN MANUAL LANGSUNG DARI FOUNDER / CEO** tepat sebelum eksekusi:
- Koneksi ke basis data cloud produksi.
- Eksekusi DDL / migrasi ke basis data produksi.
- Migrasi data produksi dari Google Sheets ke PostgreSQL produksi.
- Konfigurasi penyedia Auth produksi dan aktivasi RLS produksi.
- Operasi destruktif apa pun pada skema produksi.
- Cutover domain operasional dan pengalihan sumber kebenaran tunggal (*source of truth transition*).

---

## 5. First Execution Phase: Safe Preparation & Packaging

Mandat awal ini membatasi eksekusi HANYA pada **Fase Pertama (Persiapan Aman & Pengemasan Migrasi)**:
1. Verifikasi kesiapan runtime Docker & Supabase CLI.
2. Inisialisasi struktur direktori proyek Supabase lokal (\`supabase init\`).
3. Pengemasan berkas migrasi inti (\`20260910000000_khodim_core_schema.sql\`) dari \`KHODIM_POSTGRESQL_PRODUCTION_DDL_v1.0.sql\`.
4. Penerapan aturan pengecualian (*exclusion boundary*) terhadap stub kompatibilitas \`auth.users\` mandiri.
5. Pengemasan berkas migrasi fungsi pembantu dan kebijakan RLS (\`20260910000001_khodim_rls_policies.sql\`).
6. Validasi integritas struktural berkas migrasi hasil pengemasan.
7. Penyediaan template konfigurasi lingkungan lokal (\`.env.example\`).
8. Pelaporan hasil eksekusi fase pertama kepada Founder / CEO.

---

## 6. Legacy System Protection Mandate

Sistem legacy Google Apps Script + Spreadsheet Asnawiyyah / KHODIM tetap menjadi **Operational Source of Truth** yang dilindungi penuh.
- Dilarang memodifikasi perilaku operasional harian sistem legacy.
- Dilarang memindahkan data produksi secara prematur.
- Dilarang menerapkan arsitektur *permanent dual-write*.

---

## 7. Sign-Off & Governance Declaration

Mandat ini menandai transisi resmi dari tahap **Perancangan (Design Gate)** menuju tahap **Eksekusi Terkendali (Controlled Execution Gate)**.

**Ditetapkan Oleh:**  
*Founder / CEO KHODIM.id*  
**Tanggal:** September 2026  
**Status:** DIBERLAKUKAN SECARA RESMI / ACTIVE MANDATE  
