/**
 * KHODIM.id - Data Migration Engine: Exporter Layer
 * File: KhodimCore_Exporter.gs
 * Version: 1.0.0
 * 
 * Bertanggung jawab atas:
 * 1. Pengekstrakan seluruh sheet operasional tenant secara read-only (zero mutation).
 * 2. Transformasi struktur data 2D spreadsheet (header + baris) menjadi objek JSON terstruktur.
 * 3. Pembuatan `TenantDataSnapshot` yang siap dikonsumsi oleh Khodim Migrator Engine (Supabase v1.1).
 */

var KhodimExporter = (function () {
    'use strict';

    /**
     * Konversi rentang sheet menjadi array of objects berbasis baris header (baris 1)
     * @param {Sheet} sheet Google Sheets object
     * @return {Array<Object>} Array of row objects
     */
    function sheetToObjects(sheet) {
        if (!sheet) return [];
        var data = sheet.getDataRange().getValues();
        if (!data || data.length < 2) return [];

        var headers = data[0].map(function (h) {
            return String(h || '').trim();
        });

        var rows = [];
        for (var r = 1; r < data.length; r++) {
            var rowValues = data[r];
            var isRowEmpty = true;
            var obj = {};

            for (var c = 0; c < headers.length; c++) {
                var header = headers[c];
                if (!header) continue;
                var val = rowValues[c];
                if (val !== null && val !== undefined && String(val).trim() !== '') {
                    isRowEmpty = false;
                }
                obj[header] = val;
            }

            if (!isRowEmpty) {
                rows.push(obj);
            }
        }
        return rows;
    }

    /**
     * Ekstraksi metadata pasangan kunci-nilai (seperti pada DB_Data_Pesantren)
     * @param {Sheet} sheet 
     * @return {Object} Key-value map
     */
    function sheetToKeyValue(sheet) {
        if (!sheet) return {};
        var data = sheet.getDataRange().getValues();
        if (!data || data.length < 1) return {};

        var result = {};
        for (var r = 0; r < data.length; r++) {
            var key = String(data[r][0] || '').trim();
            var val = data[r][1];
            if (key && key.toLowerCase() !== 'kunci' && key.toLowerCase() !== 'key') {
                result[key] = val;
            }
        }
        return result;
    }

    /**
     * Mengekspor seluruh data tenant aktif menjadi satu dokumen snapshot utuh
     * @param {string} tenantId ID Lembaga / Tenant
     * @param {Object} options Opsi ekspor (misal: spreadsheetId eksplisit)
     * @return {Object} TenantDataSnapshot
     */
    function exportTenantSnapshot(tenantId, options) {
        var opts = options || {};
        var ss = null;

        if (opts.spreadsheet) {
            ss = opts.spreadsheet;
        } else if (opts.spreadsheetId) {
            ss = SpreadsheetApp.openById(opts.spreadsheetId);
        } else if (typeof KhodimTenant !== 'undefined' && KhodimTenant.TenantResolver) {
            var resolved = KhodimTenant.TenantResolver.resolveTenant(tenantId);
            if (resolved && resolved.spreadsheetId) {
                ss = SpreadsheetApp.openById(resolved.spreadsheetId);
            }
        }

        if (!ss) {
            // Fallback ke spreadsheet aktif jika berjalan dalam container
            try {
                ss = SpreadsheetApp.getActiveSpreadsheet();
            } catch (eActive) {
                throw new Error('Gagal membuka spreadsheet untuk tenant: ' + tenantId);
            }
        }

        var snapshotTimestamp = new Date().toISOString();
        var dataPesantrenSheet = ss.getSheetByName('DB_Data_Pesantren');
        var metadata = sheetToKeyValue(dataPesantrenSheet);

        var snapshot = {
            formatVersion: '1.1.0',
            exportedAt: snapshotTimestamp,
            tenantId: tenantId || metadata['ID_LEMBAGA'] || 'DEFAULT-TENANT',
            tenantName: metadata['NAMA_PESANTREN'] || ss.getName(),
            metadata: metadata,
            sheets: {
                // Identity & Core
                users: sheetToObjects(ss.getSheetByName('DB_USERS')),
                roles: sheetToObjects(ss.getSheetByName('DB_ROLES')),

                // Kesantrian Core
                santri: sheetToObjects(ss.getSheetByName('Data_Santri')),
                gedung: sheetToObjects(ss.getSheetByName('DB_Gedung')),
                kamar: sheetToObjects(ss.getSheetByName('DB_Kamar')),

                // Kepegawaian
                pegawai: sheetToObjects(ss.getSheetByName('DB_Pegawai')),

                // Akademik Tahfidz
                tahfidzSesi: sheetToObjects(ss.getSheetByName('DB_Tahfidz_Sesi')),
                tahfidzHalaqah: sheetToObjects(ss.getSheetByName('DB_Tahfidz_Halaqah')),
                tahfidzTarget: sheetToObjects(ss.getSheetByName('DB_Tahfidz_Target')),
                tahfidzRecords: sheetToObjects(ss.getSheetByName('DB_Tahfidz')),

                // Ketertiban & Disiplin
                peraturan: sheetToObjects(ss.getSheetByName('Master_Peraturan')),
                ambangSP: sheetToObjects(ss.getSheetByName('Master_Ambang_SP')),
                pelanggaran: sheetToObjects(ss.getSheetByName('DB_Pelanggaran_Santri')),
                perizinan: sheetToObjects(ss.getSheetByName('DB_Izin_Santri')),
                kesehatan: sheetToObjects(ss.getSheetByName('DB_Kesehatan_Santri')),
                mutasi: sheetToObjects(ss.getSheetByName('DB_Riwayat_Mutasi')),

                // Jadwal & Presensi
                jadwalKegiatan: sheetToObjects(ss.getSheetByName('DB_Jadwal')),
                masterAbsensi: sheetToObjects(ss.getSheetByName('Master_Absensi')),
                absensiSantri: sheetToObjects(ss.getSheetByName('Absensi')),

                // PSB & Penerimaan
                psbGelombang: sheetToObjects(ss.getSheetByName('DB_PSB_Gelombang')),
                psbPendaftar: sheetToObjects(ss.getSheetByName('DB_PSB_Pendaftar')),

                // Alumni
                alumni: sheetToObjects(ss.getSheetByName('DB_Alumni')),
                legalisirAlumni: sheetToObjects(ss.getSheetByName('DB_Legalisir_Alumni')),

                // Keuangan
                transaksiKas: sheetToObjects(ss.getSheetByName('DB_Transaksi_Kas')),

                // Audit & Security
                auditLogs: sheetToObjects(ss.getSheetByName('Log_Audit')),
                securityAlerts: sheetToObjects(ss.getSheetByName('Log_Security_Alerts'))
            },
            summary: {}
        };

        // Hitung ringkasan jumlah baris per kategori
        var totalRecords = 0;
        for (var sheetKey in snapshot.sheets) {
            if (Object.prototype.hasOwnProperty.call(snapshot.sheets, sheetKey)) {
                var count = snapshot.sheets[sheetKey].length;
                snapshot.summary[sheetKey] = count;
                totalRecords += count;
            }
        }
        snapshot.summary.totalRecords = totalRecords;

        return snapshot;
    }

    return {
        exportTenantSnapshot: exportTenantSnapshot,
        sheetToObjects: sheetToObjects,
        sheetToKeyValue: sheetToKeyValue
    };
})();
