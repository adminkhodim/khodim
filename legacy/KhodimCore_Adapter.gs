/**
 * KHODIM.id - Tenant Database Adapter & Infrastructure Services
 * File: KhodimCore_Adapter.gs
 * Version: 1.3.0
 * 
 * Bertanggung jawab atas:
 * 1. GoogleSpreadsheetAdapter: Abstraksi akses database-per-tenant ke Google Spreadsheet.
 * 2. ConcurrencyLockService: Primitive locking via LockService.getScriptLock() dengan timeout guard.
 * 3. TenantScopedCache: Tenant-namespaced caching menggunakan CacheService.
 * 4. StructuredLogger: Pencatatan audit trail dan anomali keamanan.
 */

var KhodimAdapter = (function () {
    'use strict';

    /**
     * 1. ConcurrencyLockService
     * Mengamankan critical section mutasi data menggunakan LockService.getScriptLock()
     */
    var ConcurrencyLockService = {
        DEFAULT_TIMEOUT_MS: 4000,

        /**
         * Menjalankan aksi di dalam critical section terkunci
         * @param {Function} actionFn Fungsi yang akan dieksekusi
         * @param {number} timeoutMs Batas waktu tunggu lock (default 4000ms)
         * @returns {*} Return value dari actionFn
         */
        withLock: function (actionFn, timeoutMs) {
            var lock = null;
            var acquired = false;
            var timeout = timeoutMs || this.DEFAULT_TIMEOUT_MS;

            try {
                lock = LockService.getScriptLock();
                acquired = lock.tryLock(timeout);

                if (!acquired) {
                    throw new Error("CONCURRENCY_TIMEOUT: Database is busy under concurrent mutation. Please retry in a moment.");
                }

                return actionFn();
            } finally {
                if (lock && acquired) {
                    try {
                        lock.releaseLock();
                    } catch (eRel) {}
                }
            }
        }
    };

    /**
     * 2. TenantScopedCache (Tenant-Namespaced Cache)
     * Memberikan isolasi partisi cache menggunakan key prefix discipline.
     */
    var TenantScopedCache = {
        /**
         * Menghasilkan cache key dengan namespace tenant
         */
        buildKey: function (tenantId, moduleName, key) {
            var t = String(tenantId || 'global').trim().toLowerCase();
            var m = String(moduleName || 'core').trim().toLowerCase();
            var k = String(key || 'default').trim().toLowerCase();
            return 'khodim:t:' + t + ':m:' + m + ':' + k;
        },

        get: function (tenantId, moduleName, key) {
            try {
                var fullKey = this.buildKey(tenantId, moduleName, key);
                var raw = CacheService.getScriptCache().get(fullKey);
                if (raw) {
                    return JSON.parse(raw);
                }
            } catch (e) {}
            return null;
        },

        put: function (tenantId, moduleName, key, valueObj, ttlSeconds) {
            try {
                var fullKey = this.buildKey(tenantId, moduleName, key);
                var ttl = ttlSeconds || 600; // 10 menit
                CacheService.getScriptCache().put(fullKey, JSON.stringify(valueObj), ttl);
            } catch (e) {}
        },

        remove: function (tenantId, moduleName, key) {
            try {
                var fullKey = this.buildKey(tenantId, moduleName, key);
                CacheService.getScriptCache().remove(fullKey);
            } catch (e) {}
        }
    };

    /**
     * 3. GoogleSpreadsheetAdapter
     * Concrete Adapter untuk Database-per-Tenant Google Spreadsheet.
     */
    function GoogleSpreadsheetAdapter(tenantContext) {
        if (!tenantContext || !tenantContext.spreadsheetId) {
            throw new Error("ADAPTER_INIT_ERROR: Valid TenantContext is required.");
        }

        this.tenantContext = tenantContext;
        this.spreadsheetId = tenantContext.spreadsheetId;
        this._memoizedSpreadsheet = null;
    }

    /**
     * Mengambil instance SpreadsheetApp dengan request memoization
     */
    GoogleSpreadsheetAdapter.prototype.getSpreadsheet = function () {
        if (!this._memoizedSpreadsheet) {
            this._memoizedSpreadsheet = SpreadsheetApp.openById(this.spreadsheetId);
        }
        return this._memoizedSpreadsheet;
    };

    /**
     * Mengambil sheet berdasarkan nama tabel
     * @param {string} tableName
     * @param {boolean} [isMutation=false] Hanya cek/perbaiki header jika operasi tulis (mutasi)
     */
    GoogleSpreadsheetAdapter.prototype.getSheet = function (tableName, isMutation) {
        var ss = this.getSpreadsheet();
        var sheet = ss.getSheetByName(tableName);
        if (isMutation === true) {
            if (sheet && tableName === 'Data_Santri' && typeof ensureSantriHeaders_ === 'function') {
                ensureSantriHeaders_(sheet);
            } else if (sheet && tableName === 'DB_Pegawai' && typeof ensurePegawaiHeaders_ === 'function') {
                ensurePegawaiHeaders_(sheet);
            }
        }
        return sheet;
    };

    /**
     * Membaca seluruh baris dari sheet dan mengembalikannya sebagai array objek (dengan Server Cache)
     */
    GoogleSpreadsheetAdapter.prototype.findAll = function (tableName, filterFn) {
        var tenantId = (this.tenantContext && this.tenantContext.tenantId) ? this.tenantContext.tenantId : 'default';
        var cachedRows = null;
        var isCacheable = (tableName === 'Data_Santri' || tableName === 'DB_Pegawai');

        if (isCacheable) {
            try {
                cachedRows = TenantScopedCache.get(tenantId, tableName, 'all_rows');
            } catch (eC) {}
        }

        var rowsToFilter = null;
        if (cachedRows && Array.isArray(cachedRows)) {
            rowsToFilter = cachedRows;
        } else {
            var sheet = this.getSheet(tableName, false);
            if (!sheet) return [];

            var values = sheet.getDataRange().getValues();
            if (values.length <= 1) return [];

            var headers = values[0];
            var rows = values.slice(1);
            var rawList = [];

            for (var i = 0; i < rows.length; i++) {
                var row = rows[i];
                // Abaikan baris kosong
                var isEmpty = row.every(function (cell) { return cell === '' || cell === null; });
                if (isEmpty) continue;

                var obj = { _rowIndex: i + 2 }; // baris pada sheet (1-indexed header + 1)
                for (var h = 0; h < headers.length; h++) {
                    var key = String(headers[h]).trim();
                    obj[key] = row[h];
                }
                rawList.push(obj);
            }

            rowsToFilter = rawList;

            // Simpan ke Cache jika kapasitas per item < 95KB (limit CacheService GAS adalah 100KB per item)
            if (isCacheable && rawList.length > 0) {
                try {
                    var serialized = JSON.stringify(rawList);
                    if (serialized.length < 95000) {
                        TenantScopedCache.put(tenantId, tableName, 'all_rows', rawList, 600); // 10 menit
                    }
                } catch (eCacheSave) {}
            }
        }

        if (!filterFn) return rowsToFilter;
        var results = [];
        for (var f = 0; f < rowsToFilter.length; f++) {
            if (filterFn(rowsToFilter[f])) {
                results.push(rowsToFilter[f]);
            }
        }
        return results;
    };

    /**
     * Mencari satu record berdasarkan kolom ID
     */
    GoogleSpreadsheetAdapter.prototype.findById = function (tableName, idColumnName, idValue) {
        var cleanId = String(idValue).trim().toLowerCase();
        var results = this.findAll(tableName, function (row) {
            return String(row[idColumnName] || '').trim().toLowerCase() === cleanId;
        });

        return results.length > 0 ? results[0] : null;
    };

    /**
     * Menambahkan baris baru ke tabel (dengan Concurrency Lock)
     */
    GoogleSpreadsheetAdapter.prototype.insert = function (tableName, rowData) {
        var self = this;
        return ConcurrencyLockService.withLock(function () {
            var sheet = self.getSheet(tableName);
            if (!sheet) {
                var ss = self.getSpreadsheet();
                sheet = ss.insertSheet(tableName);
            }

            var lastCol = sheet.getLastColumn();
            var headers = [];
            if (lastCol > 0) {
                headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
            }
            if (headers.length === 0 || !headers[0]) {
                headers = Object.keys(rowData);
                sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
            }

            function getFieldValue(data, headerName) {
                if (data[headerName] !== undefined) return data[headerName];
                var hUp = headerName.toUpperCase();
                if (data[hUp] !== undefined) return data[hUp];
                if ((hUp === 'STATUS_AKUN' || hUp === 'STATUS') && (data.STATUS !== undefined || data.STATUS_AKUN !== undefined || data.status !== undefined)) {
                    return data.STATUS || data.STATUS_AKUN || data.status || 'ACTIVE';
                }
                if ((hUp === 'USER_ID' || hUp === 'ID') && (data.USER_ID !== undefined || data.ID !== undefined || data.userId !== undefined || data.id !== undefined)) {
                    return data.USER_ID || data.ID || data.userId || data.id;
                }
                if ((hUp === 'NAMA_LENGKAP' || hUp === 'NAMA_PENGGUNA' || hUp === 'NAMA') && (data.NAMA_LENGKAP !== undefined || data.namaLengkap !== undefined)) {
                    return data.NAMA_LENGKAP || data.namaLengkap;
                }
                return '';
            }

            var newRow = headers.map(function (h) {
                var key = String(h).trim();
                return getFieldValue(rowData, key);
            });

            sheet.appendRow(newRow);
            try {
                var tId = (self.tenantContext && self.tenantContext.tenantId) ? self.tenantContext.tenantId : 'default';
                TenantScopedCache.remove(tId, tableName, 'all_rows');
            } catch (eInv) {}
            return rowData;
        });
    };

    /**
     * Memperbarui record yang ada berdasarkan ID (dengan Concurrency Lock)
     */
    GoogleSpreadsheetAdapter.prototype.update = function (tableName, idColumnName, idValue, updateData) {
        var self = this;
        return ConcurrencyLockService.withLock(function () {
            var sheet = self.getSheet(tableName, true);
            if (!sheet) {
                throw new Error("TABLE_NOT_FOUND: Sheet '" + tableName + "' does not exist.");
            }

            var values = sheet.getDataRange().getValues();
            if (values.length <= 1) {
                throw new Error("RECORD_NOT_FOUND: Table is empty.");
            }

            var headers = values[0].map(function (h) { return String(h).trim(); });
            var idColIdx = -1;
            for (var c = 0; c < headers.length; c++) {
                var hName = headers[c];
                if (hName === idColumnName || hName.toUpperCase() === String(idColumnName).toUpperCase()) {
                    idColIdx = c;
                    break;
                }
            }
            if (idColIdx < 0 && (idColumnName === 'USER_ID' || idColumnName === 'ID')) {
                for (var c2 = 0; c2 < headers.length; c2++) {
                    var hName2 = headers[c2].toUpperCase();
                    if (hName2 === 'USER_ID' || hName2 === 'ID' || hName2 === 'EMAIL') {
                        idColIdx = c2;
                        break;
                    }
                }
            }

            if (idColIdx < 0) {
                throw new Error("COLUMN_NOT_FOUND: Column '" + idColumnName + "' does not exist.");
            }

            var cleanId = String(idValue).trim().toLowerCase();
            var targetRowIdx = -1;

            for (var i = 1; i < values.length; i++) {
                if (String(values[i][idColIdx]).trim().toLowerCase() === cleanId) {
                    targetRowIdx = i + 1; // 1-indexed baris sheet
                    break;
                }
            }

            if (targetRowIdx < 0) {
                throw new Error("RECORD_NOT_FOUND: Record with " + idColumnName + " '" + idValue + "' not found.");
            }

            function getUpdateVal(data, headerName, existingVal) {
                if (data[headerName] !== undefined) return data[headerName];
                var hUp = headerName.toUpperCase();
                if (data[hUp] !== undefined) return data[hUp];
                if ((hUp === 'STATUS_AKUN' || hUp === 'STATUS') && (data.STATUS !== undefined || data.STATUS_AKUN !== undefined || data.status !== undefined)) {
                    return data.STATUS || data.STATUS_AKUN || data.status;
                }
                return existingVal;
            }

            var updatedRow = headers.map(function (h, colIdx) {
                return getUpdateVal(updateData, h, values[targetRowIdx - 1][colIdx]);
            });

            sheet.getRange(targetRowIdx, 1, 1, updatedRow.length).setValues([updatedRow]);
            try {
                var tId = (self.tenantContext && self.tenantContext.tenantId) ? self.tenantContext.tenantId : 'default';
                TenantScopedCache.remove(tId, tableName, 'all_rows');
            } catch (eInv) {}
            return updateData;
        });
    };

    /**
     * Menghapus baris berdasarkan ID
     */
    GoogleSpreadsheetAdapter.prototype.delete = function (tableName, idColumnName, idValue) {
        var self = this;
        return ConcurrencyLockService.withLock(function () {
            var sheet = self.getSheet(tableName, true);
            if (!sheet) return false;

            var values = sheet.getDataRange().getValues();
            if (values.length <= 1) return false;

            var headers = values[0].map(function (h) { return String(h).trim(); });
            var idColIdx = -1;
            for (var c = 0; c < headers.length; c++) {
                var hName = headers[c];
                if (hName === idColumnName || hName.toUpperCase() === String(idColumnName).toUpperCase()) {
                    idColIdx = c;
                    break;
                }
            }
            if (idColIdx < 0 && (idColumnName === 'USER_ID' || idColumnName === 'ID')) {
                for (var c2 = 0; c2 < headers.length; c2++) {
                    var hName2 = headers[c2].toUpperCase();
                    if (hName2 === 'USER_ID' || hName2 === 'ID' || hName2 === 'EMAIL') {
                        idColIdx = c2;
                        break;
                    }
                }
            }
            if (idColIdx < 0) return false;

            var cleanId = String(idValue).trim().toLowerCase();
            for (var i = 1; i < values.length; i++) {
                if (String(values[i][idColIdx] || '').trim().toLowerCase() === cleanId) {
                    sheet.deleteRow(i + 1);
                    try {
                        var tId = (self.tenantContext && self.tenantContext.tenantId) ? self.tenantContext.tenantId : 'default';
                        TenantScopedCache.remove(tId, tableName, 'all_rows');
                    } catch (eInv) {}
                    return true;
                }
            }

            return false;
        });
    };

    /**
     * Batch Insert (Single-call write dengan setValues)
     */
    GoogleSpreadsheetAdapter.prototype.batchInsert = function (tableName, rowsArray) {
        if (!rowsArray || rowsArray.length === 0) return { inserted: 0 };

        var self = this;
        return ConcurrencyLockService.withLock(function () {
            var sheet = self.getSheet(tableName, true);
            if (!sheet) {
                throw new Error("TABLE_NOT_FOUND: Sheet '" + tableName + "' does not exist.");
            }

            var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function (h) {
                return String(h).trim();
            });

            var matrix = rowsArray.map(function (rowObj) {
                return headers.map(function (h) {
                    return rowObj[h] !== undefined ? rowObj[h] : '';
                });
            });

            var startRow = sheet.getLastRow() + 1;
            sheet.getRange(startRow, 1, matrix.length, headers.length).setValues(matrix);

            try {
                var tId = (self.tenantContext && self.tenantContext.tenantId) ? self.tenantContext.tenantId : 'default';
                TenantScopedCache.remove(tId, tableName, 'all_rows');
            } catch (eInv) {}

            return {
                inserted: matrix.length,
                startRow: startRow
            };
        });
    };

    /**
     * 4. StructuredLogger
     * Pencatatan Audit Trail terstruktur
     */
    var StructuredLogger = {
        logAudit: function (tenantContext, action, resourceId, details) {
            try {
                if (!tenantContext || !tenantContext.spreadsheetId) return;
                var ss = SpreadsheetApp.openById(tenantContext.spreadsheetId);
                var logSheet = ss.getSheetByName('Log_Audit');
                if (!logSheet) {
                    logSheet = ss.insertSheet('Log_Audit');
                    logSheet.appendRow(['TIMESTAMP', 'USER_ID', 'USERNAME', 'ROLE', 'ACTION', 'RESOURCE_ID', 'DETAILS']);
                }

                logSheet.appendRow([
                    new Date().toISOString(),
                    tenantContext.userId || 'SYSTEM',
                    tenantContext.username || '',
                    tenantContext.role || '',
                    action || '',
                    resourceId || '',
                    typeof details === 'object' ? JSON.stringify(details) : String(details || '')
                ]);
            } catch (e) {}
        },

        logSecurityAnomaly: function (eventData) {
            try {
                var ss = KhodimTenant.MasterTenantsConfig.getMasterSpreadsheet();
                if (!ss) return;

                var alertSheet = ss.getSheetByName('Log_Security_Alerts');
                if (!alertSheet) {
                    alertSheet = ss.insertSheet('Log_Security_Alerts');
                    alertSheet.appendRow(['TIMESTAMP', 'SEVERITY', 'EVENT_TYPE', 'USER_ID', 'TENANT_HINT', 'ACTION', 'MESSAGE']);
                }

                alertSheet.appendRow([
                    new Date().toISOString(),
                    eventData.severity || 'WARN',
                    eventData.eventType || 'SECURITY_EVENT',
                    eventData.userId || 'UNKNOWN',
                    eventData.tenantHint || '',
                    eventData.action || '',
                    eventData.message || ''
                ]);
            } catch (e) {}
        }
    };

    return {
        ConcurrencyLockService: ConcurrencyLockService,
        TenantScopedCache: TenantScopedCache,
        GoogleSpreadsheetAdapter: GoogleSpreadsheetAdapter,
        StructuredLogger: StructuredLogger
    };
})();
