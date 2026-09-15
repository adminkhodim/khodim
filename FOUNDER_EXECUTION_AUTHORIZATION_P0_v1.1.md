# FOUNDER EXECUTION AUTHORIZATION — P0 SECURITY HARDENING
**Document ID:** FOUNDER_EXECUTION_AUTHORIZATION_P0_v1.1  
**Phase:** Security Hardening (P0)  
**Status:** DRAFT — READY FOR FOUNDER SIGN-OFF  
**Execution Authority:** Founder / Project Owner  
**Date:** 2026-09-15  

---

> [!IMPORTANT]
> **DRAFT NOTICE:**
> Dokumen ini adalah **DRAFT OTORISASI EKSEKUSI v1.1** yang telah diselaraskan 100% dengan file migrasi kanonikal `supabase/migrations/20260914000001_khodim_security_remediation_p0.sql`.
> Dokumen ini **BELUM MERUPAKAN OTORISASI AKTIF** dan **TIDAK MENGIZINKAN EKSEKUSI APA PUN** ke Supabase Cloud sampai ditandatangani/disetujui secara eksplisit oleh Founder.

---

## 1. GOVERNANCE BASELINE & PREREQUISITES

Draft otorisasi ini didasarkan pada dokumen audit dan evaluasi teknis berikut:

1. **Remediation Plan v1.0.2** (SEC-01 s/d SEC-05).
2. **Gate 1 P0 Execution Readiness Review v1.0** (Status: **PASS** — Dry-Run 7/7 Verification Tasks Selesai).
3. **FDR-G3-GB-01 Option B** (Snapshot Baseline terverifikasi dan terisolasi di Private Secure Archive `C:\Users\pc\Documents\KHODIM_SECURE_ARCHIVES\snapshots\snapshot_1789443146426\`).
4. **Git Commit Baseline:** Commit `3cf3c5d` (*chore(snapshot): archive sensitive cloud snapshot off-git*).
5. **Execution Protocol:** `KHODIM_P0_CLOUD_EXECUTION_PROTOCOL_v1.1.md`.
6. **Forensic Alignment Audit:** `KHODIM_P0_EXECUTION_DOCUMENT_CORRECTION_REVIEW_v1.0.md` (**PASS**).

---

## 2. TARGET SPECIFICATION & ENVIRONMENT DESIGNATION

| Parameter | Target Spesifikasi |
|---|---|
| **Supabase Project Ref** | `kdrfolnhbpnlptrrcpki` |
| **Supabase Project URL** | `https://kdrfolnhbpnlptrrcpki.supabase.co` |
| **Database Engine / Schema** | PostgreSQL 15+ / `public` |
| **Target SQL File** | `supabase/migrations/20260914000001_khodim_security_remediation_p0.sql` |
| **Environment Designation** | *Technical Sandbox/Staging-like* — Menunggu penegasan formal Founder |

---

## 3. AUTHORIZATION SCOPE (EXACT 23 STATEMENTS & OBJECTS)

Jika ditandatangani, otorisasi ini **HANYA BERLAKU UNTUK 23 STATEMENT SQL** dalam file migrasi P0:

### 3.1 Statement & Object Matrix (Canonical Identifiers)

| No | Kategori | Target Object (Identifier Kanonikal) | Perubahan Spesifik |
|---|---|---|---|
| **1** | Function Replace | `public.current_tenant_id()` | Fail-Closed: Mengembalikan `NULL` jika anonymous / non-member |
| **2–10** | Policy Drop (9 Tables) | `p_students_select_transition`<br/>`p_student_attendances_select_transition`<br/>`p_tahfidz_recordings_select_transition`<br/>`p_tahfidz_halaqahs_select_transition`<br/>`p_rooms_select_transition`<br/>`p_buildings_select_transition`<br/>`p_employees_select_transition`<br/>`p_roles_select_transition`<br/>`p_user_accounts_select_transition` | Menghapus 9 kebijakan akses SELECT transisi anonim |
| **11–22** | Policy Replace (3 Tables × 2) | `p_employees_select` & `p_employees_manage`<br/>`p_student_attendances_select` & `p_student_attendances_manage`<br/>`p_tahfidz_halaqahs_select` & `p_tahfidz_halaqahs_manage` | Memasang policy `_select` dan `_manage` terisolasi tenant dan diverifikasi permission: `'employee:manage'`, `'attendance:manage'`, `'tahfidz:manage'` |
| **23** | Schema Consistency | `public.guardians.phone_wa` | `ALTER COLUMN phone_wa DROP NOT NULL` (konsistensi Canonical DDL v1.1 dan FDR-G2A-04) |

---

## 4. STRICT EXCLUSIONS — WHAT IS NOT AUTHORIZED

Otorisasi ini secara tegas **TIDAK MENCAKUP**:

- ❌ Eksekusi migrasi v2 (Data Pipeline / Rebuild).
- ❌ Mutasi data existing (`INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`).
- ❌ Penambahan atau perubahan default roles / user memberships.
- ❌ Modifikasi tabel atau relasi di luar `guardians.phone_wa`.
- ❌ Automated CI/CD deployment tanpa konfirmasi manual.
- ❌ Git push ke remote repository.

---

## 5. FOUNDER REVIEW & SIGN-OFF CHECKLIST

Founder diminta untuk memverifikasi dan menyetujui butir-butir berikut sebelum memberikan otorisasi eksekusi:

```markdown
[ ] 1. Memverifikasi bahwa Target Project Ref adalah benar: kdrfolnhbpnlptrrcpki
[ ] 2. Menyetujui penutupan 9 anonymous transition policies (p_*_select_transition) pada 9 tabel inti.
[ ] 3. Menyetujui perubahan public.current_tenant_id() menjadi strict fail-closed (mengembalikan NULL untuk pemanggil non-auth).
[ ] 4. Menyetujui standardisasi 6 authenticated policies (p_*_select & p_*_manage) pada employees, student_attendances, dan tahfidz_halaqahs.
[ ] 5. Menyetujui pelonggaran nullability kolom guardians.phone_wa (DROP NOT NULL).
[ ] 6. Memverifikasi ketersediaan Disaster Recovery Baseline di Private Secure Archive (snapshot_1789443146426).
[ ] 7. Menyetujui prosedur Single-Transaction Execution (BEGIN ... COMMIT) dengan Automatic Rollback jika terjadi kegagalan.
```

---

## 6. FORMAL AUTHORIZATION STATUS

```
================================================================================
FINAL AUTHORIZATION STATUS:
READY FOR FOUNDER SIGN-OFF — NOT AUTHORIZED FOR CLOUD EXECUTION UNTIL SIGNED
================================================================================

Authorized by Founder: _________________________
Date:                  _________________________
Notes:                 _________________________
```

---
*End of FOUNDER_EXECUTION_AUTHORIZATION_P0_v1.1.md*
