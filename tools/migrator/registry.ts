/**
 * KHODIM.id - Migration ID Translation & State Registry
 * File: tools/migrator/registry.ts
 */

import * as crypto from 'crypto';

export class MigrationIdRegistry {
    private tenantId: string;
    private registry: Map<string, string>;

    constructor(tenantId: string) {
        this.tenantId = tenantId;
        this.registry = new Map<string, string>();
    }

    /**
     * Membuat UUID v4 acak atau deterministic jika diperlukan
     */
    generateUuid(): string {
        return crypto.randomUUID();
    }

    /**
     * Daftarkan pemetaan ID lama ke UUID baru
     */
    register(entityType: string, oldId: string | number, specificUuid?: string): string {
        const key = `${entityType}:${String(oldId).trim().toUpperCase()}`;
        if (this.registry.has(key)) {
            return this.registry.get(key)!;
        }

        const newUuid = specificUuid || this.generateUuid();
        this.registry.set(key, newUuid);
        return newUuid;
    }

    /**
     * Dapatkan UUID baru dari ID lama
     */
    resolve(entityType: string, oldId: string | number): string | null {
        if (oldId === null || oldId === undefined) return null;
        const key = `${entityType}:${String(oldId).trim().toUpperCase()}`;
        return this.registry.get(key) || null;
    }

    /**
     * Dapatkan atau generate baru jika belum terdaftar
     */
    resolveOrRegister(entityType: string, oldId: string | number): string {
        const existing = this.resolve(entityType, oldId);
        if (existing) return existing;
        return this.register(entityType, oldId);
    }

    /**
     * Cek apakah ID lama sudah terdaftar
     */
    has(entityType: string, oldId: string | number): boolean {
        const key = `${entityType}:${String(oldId).trim().toUpperCase()}`;
        return this.registry.has(key);
    }

    /**
     * Menghitung statistik ID terdaftar per tipe entitas
     */
    getStats(): { [entityType: string]: number } {
        const stats: { [entityType: string]: number } = {};
        for (const key of this.registry.keys()) {
            const type = key.split(':')[0];
            stats[type] = (stats[type] || 0) + 1;
        }
        return stats;
    }

    /**
     * Ekspor seluruh tabel konversi ke bentuk objek
     */
    exportMap(): { [key: string]: string } {
        const out: { [key: string]: string } = {};
        for (const [k, v] of this.registry.entries()) {
            out[k] = v;
        }
        return out;
    }
}
