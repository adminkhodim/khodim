/**
 * KHODIM.id - Migration Types Specification
 * File: tools/migrator/types.ts
 */

export interface SheetRow {
    [columnName: string]: any;
}

export interface TenantDataSnapshot {
    formatVersion: string;
    exportedAt: string;
    tenantId: string;
    tenantName: string;
    metadata: {
        [key: string]: any;
    };
    sheets: {
        users: SheetRow[];
        roles: SheetRow[];
        santri: SheetRow[];
        gedung: SheetRow[];
        kamar: SheetRow[];
        pegawai: SheetRow[];
        tahfidzSesi: SheetRow[];
        tahfidzHalaqah: SheetRow[];
        tahfidzTarget: SheetRow[];
        tahfidzRecords: SheetRow[];
        peraturan: SheetRow[];
        ambangSP: SheetRow[];
        pelanggaran: SheetRow[];
        perizinan: SheetRow[];
        kesehatan: SheetRow[];
        mutasi: SheetRow[];
        jadwalKegiatan: SheetRow[];
        masterAbsensi: SheetRow[];
        absensiSantri: SheetRow[];
        psbGelombang: SheetRow[];
        psbPendaftar: SheetRow[];
        alumni: SheetRow[];
        legalisirAlumni: SheetRow[];
        transaksiKas: SheetRow[];
        auditLogs: SheetRow[];
        securityAlerts: SheetRow[];
    };
    summary: {
        [sheetName: string]: number;
    };
}

export interface MigrationSummaryReport {
    timestamp: string;
    tenantId: string;
    dryRun: boolean;
    durationMs: number;
    tiers: {
        [tierName: string]: {
            table: string;
            extractedCount: number;
            transformedCount: number;
            insertedCount: number;
            skippedCount: number;
            errors: string[];
        }[];
    };
    idRegistryCounts: {
        [entityName: string]: number;
    };
    totalTransformed: number;
    totalInserted: number;
    totalErrors: number;
    status: 'SUCCESS' | 'FAILED';
}
