/**
 * KHODIM.id - Migration Data Normalizer & Cleanser
 * File: tools/migrator/normalizer.ts
 */

import * as crypto from 'crypto';

export class DataNormalizer {
    /**
     * Membersihkan teks umum: trim dan mengonversi representasi string kosong menjadi null
     */
    static cleanString(val: any): string | null {
        if (val === null || val === undefined) return null;
        const str = String(val).trim();
        if (str === '' || str === '-' || str === '--' || str.toLowerCase() === 'n/a' || str.toLowerCase() === 'null') {
            return null;
        }
        return str;
    }

    /**
     * Escape single quote untuk literal string SQL agar aman dari syntax error dan injection
     */
    static escapeSql(val: any): string {
        if (val === null || val === undefined) return '';
        return String(val).replace(/'/g, "''");
    }

    /**
     * Normalisasi Jenis Kelamin ke format Kanonikal ENUM ('MALE' / 'FEMALE')
     */
    static normalizeGender(val: any): 'MALE' | 'FEMALE' {
        const raw = String(val || '').trim().toUpperCase();
        if (raw === 'L' || raw === 'LAKI-LAKI' || raw === 'PRIA' || raw === 'IKHWAN' || raw === 'M' || raw === 'MALE') {
            return 'MALE';
        }
        if (raw === 'P' || raw === 'PEREMPUAN' || raw === 'WANITA' || raw === 'AKHWAT' || raw === 'F' || raw === 'FEMALE') {
            return 'FEMALE';
        }
        return 'MALE'; // Default fallback
    }

    /**
     * Normalisasi Nomor WhatsApp / Telepon ke standar E.164 baku (628xxxxxxxxxx)
     */
    static normalizePhoneNumber(val: any): string | null {
        const cleaned = this.cleanString(val);
        if (!cleaned) return null;

        // Ambil hanya angka numerik
        let digits = cleaned.replace(/\D/g, '');
        if (!digits) return null;

        if (digits.startsWith('0')) {
            digits = '62' + digits.substring(1);
        } else if (digits.startsWith('8')) {
            digits = '62' + digits;
        }

        return digits;
    }

    /**
     * Normalisasi Tanggal ke format ISO-8601 (YYYY-MM-DD)
     */
    static normalizeDate(val: any): string | null {
        const cleaned = this.cleanString(val);
        if (!cleaned) return null;

        // Cek jika sudah format YYYY-MM-DD
        if (/^\d{4}-\d{2}-\d{2}/.test(cleaned)) {
            return cleaned.substring(0, 10);
        }

        // Cek format DD/MM/YYYY atau DD-MM-YYYY
        const dmyMatch = cleaned.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
        if (dmyMatch) {
            const day = dmyMatch[1].padStart(2, '0');
            const month = dmyMatch[2].padStart(2, '0');
            const year = dmyMatch[3];
            return `${year}-${month}-${day}`;
        }

        // Coba parsing standar Date
        const parsed = new Date(cleaned);
        if (!isNaN(parsed.getTime())) {
            return parsed.toISOString().substring(0, 10);
        }

        return null;
    }

    /**
     * Normalisasi Timestamp Lengkap ke ISO-8601 (timestamptz)
     */
    static normalizeTimestamp(val: any): string {
        const cleaned = this.cleanString(val);
        if (!cleaned) return new Date().toISOString();

        const parsed = new Date(cleaned);
        if (!isNaN(parsed.getTime())) {
            return parsed.toISOString();
        }

        return new Date().toISOString();
    }

    /**
     * Normalisasi Nilai Uang / Mata Uang ke numeric(15,2)
     */
    static normalizeCurrency(val: any): number {
        if (typeof val === 'number') return isNaN(val) ? 0 : val;
        const cleaned = this.cleanString(val);
        if (!cleaned) return 0;

        // Hapus 'Rp', titik ribuan, spasi
        let numStr = cleaned.replace(/[Rp\s.]/gi, '').replace(/,/g, '.');
        const num = parseFloat(numStr);
        return isNaN(num) ? 0 : Math.round(num * 100) / 100;
    }

    /**
     * Normalisasi Angka Bulat (Integer)
     */
    static normalizeInteger(val: any, defaultVal = 0): number {
        if (typeof val === 'number') return Math.floor(val);
        const cleaned = this.cleanString(val);
        if (!cleaned) return defaultVal;

        const num = parseInt(cleaned.replace(/\D/g, ''), 10);
        return isNaN(num) ? defaultVal : num;
    }

    /**
     * Normalisasi Nilai Boolean
     */
    static normalizeBoolean(val: any, defaultVal = false): boolean {
        if (typeof val === 'boolean') return val;
        const cleaned = this.cleanString(val);
        if (!cleaned) return defaultVal;

        const low = cleaned.toLowerCase();
        return low === 'true' || low === '1' || low === 'ya' || low === 'yes' || low === 'aktif' || low === 'active';
    }

    /**
     * Normalisasi Password / Hash (SHA-256 fallback jika plain text)
     */
    static normalizePasswordHash(val: any): string {
        const raw = this.cleanString(val) || 'KhodimDefaultPass123!';
        // Jika sudah 64 karakter hex SHA-256
        if (/^[a-f0-9]{64}$/i.test(raw)) {
            return raw.toLowerCase();
        }
        return crypto.createHash('sha256').update(raw).digest('hex');
    }
}
