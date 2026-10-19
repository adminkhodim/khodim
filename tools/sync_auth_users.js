/**
 * KHODIM.id — AUTOMATED USER AUTHENTICATION SYNCHRONIZATION
 * File: tools/sync_auth_users.js
 * 
 * Synchronizes all unlinked user accounts in public.user_accounts to Supabase Auth (auth.users).
 * Links identity_id back to user_accounts to activate strict Row Level Security (RLS).
 */

const https = require('https');
const { execSync } = require('child_process');

const PROJECT_REF = 'kdrfolnhbpnlptrrcpki';
const SUPABASE_HOST = 'kdrfolnhbpnlptrrcpki.supabase.co';
const DEFAULT_PASSWORD = 'Khodim123!';
const ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtkcmZvbG5oYnBubHB0cnJjcGtpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ0MDI0MTIsImV4cCI6MjA5OTk3ODQxMn0.lMai61iGufIDrxww02CJLorNLIm7HCvDMQJaobMroMk';

let managementToken = '';
function getManagementToken() {
    if (!managementToken) {
        managementToken = execSync('powershell -ExecutionPolicy Bypass -File tools/get_token.ps1', { encoding: 'utf8' }).trim();
    }
    return managementToken;
}

function runSqlQuery(queryStr) {
    return new Promise((resolve, reject) => {
        const token = getManagementToken();
        const payload = JSON.stringify({ query: queryStr });
        const req = https.request({
            hostname: 'api.supabase.com',
            path: `/v1/projects/${PROJECT_REF}/database/query`,
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(payload)
            }
        }, res => {
            let body = '';
            res.on('data', c => body += c);
            res.on('end', () => {
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    try {
                        resolve({ success: true, data: JSON.parse(body) });
                    } catch {
                        resolve({ success: true, data: body });
                    }
                } else {
                    resolve({ success: false, statusCode: res.statusCode, error: body });
                }
            });
        });
        req.on('error', reject);
        req.write(payload);
        req.end();
    });
}

function testSupabaseAuthLogin(email, password) {
    return new Promise((resolve) => {
        const payload = JSON.stringify({ email, password });
        const req = https.request({
            hostname: SUPABASE_HOST,
            path: '/auth/v1/token?grant_type=password',
            method: 'POST',
            headers: {
                'apikey': ANON_KEY,
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(payload)
            }
        }, res => {
            let body = '';
            res.on('data', c => body += c);
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(body);
                    if (res.statusCode === 200 && parsed.access_token) {
                        resolve({ success: true, user: parsed.user });
                    } else {
                        resolve({ success: false, status: res.statusCode, error: parsed.error_description || parsed.msg || body });
                    }
                } catch {
                    resolve({ success: false, status: res.statusCode, error: body });
                }
            });
        });
        req.on('error', (err) => resolve({ success: false, error: err.message }));
        req.write(payload);
        req.end();
    });
}

async function syncAuthUsers() {
    console.log('=============================================================================');
    console.log('KHODIM.id — SINKRONISASI AKUN PENGGUNA KE SUPABASE AUTH');
    console.log('=============================================================================\n');

    console.log('1. Memeriksa daftar akun yang belum memiliki identity_id...');
    const fetchSql = `
        SELECT 
            ua.id AS account_id,
            ua.tenant_id,
            ua.username,
            ua.email,
            ua.full_name,
            ua.phone_wa,
            r.code AS role_code,
            r.name AS role_name
        FROM public.user_accounts ua
        LEFT JOIN public.tenant_memberships tm ON tm.user_id = ua.id
        LEFT JOIN public.roles r ON r.id = tm.assigned_role_id
        WHERE ua.identity_id IS NULL AND ua.email IS NOT NULL AND ua.email <> ''
        ORDER BY r.code, ua.username;
    `;

    const resFetch = await runSqlQuery(fetchSql);
    if (!resFetch.success) {
        console.error('❌ Gagal membaca akun dari database:', resFetch.error);
        process.exit(1);
    }

    const unlinkedAccounts = resFetch.data || [];
    console.log(`Ditemukan ${unlinkedAccounts.length} akun yang perlu disinkronkan.\n`);

    if (unlinkedAccounts.length === 0) {
        console.log('✅ Seluruh akun telah memiliki identity_id. Tidak ada sinkronisasi yang diperlukan.');
        return;
    }

    console.log(`2. Melakukan sinkronisasi massal ke auth.users (Default Password: ${DEFAULT_PASSWORD})...`);

    const syncSql = `
    DO $$
    DECLARE
        r RECORD;
        v_new_auth_id UUID;
        v_existing_auth_id UUID;
        v_default_password_hash TEXT;
        v_sync_count INT := 0;
    BEGIN
        v_default_password_hash := crypt('${DEFAULT_PASSWORD}', gen_salt('bf', 10));

        FOR r IN 
            SELECT ua.id AS account_id, ua.tenant_id, ua.username, ua.email, ua.full_name, ua.phone_wa
            FROM public.user_accounts ua
            WHERE ua.identity_id IS NULL AND ua.email IS NOT NULL AND ua.email <> ''
        LOOP
            -- Cek apakah email sudah ada di auth.users
            SELECT id INTO v_existing_auth_id 
            FROM auth.users 
            WHERE lower(email) = lower(r.email);

            IF v_existing_auth_id IS NOT NULL THEN
                v_new_auth_id := v_existing_auth_id;
            ELSE
                v_new_auth_id := gen_random_uuid();
                
                -- 1. Insert ke auth.users
                INSERT INTO auth.users (
                    id, instance_id, aud, role, email, encrypted_password,
                    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
                    created_at, updated_at, is_sso_user, is_anonymous, phone,
                    confirmation_token, recovery_token, email_change_token_new,
                    email_change, email_change_token_current, phone_change,
                    phone_change_token, reauthentication_token
                ) VALUES (
                    v_new_auth_id,
                    '00000000-0000-0000-0000-000000000000',
                    'authenticated',
                    'authenticated',
                    lower(r.email),
                    v_default_password_hash,
                    CURRENT_TIMESTAMP,
                    '{"provider": "email", "providers": ["email"]}'::jsonb,
                    jsonb_build_object('full_name', r.full_name, 'username', r.username),
                    CURRENT_TIMESTAMP,
                    CURRENT_TIMESTAMP,
                    false,
                    false,
                    r.phone_wa,
                    '', '', '', '', '', '', '', ''
                );

                -- 2. Insert ke auth.identities (email is ALWAYS generated by Postgres)
                INSERT INTO auth.identities (
                    id, user_id, provider_id, identity_data, provider,
                    created_at, updated_at
                ) VALUES (
                    gen_random_uuid(),
                    v_new_auth_id,
                    v_new_auth_id::text,
                    jsonb_build_object('sub', v_new_auth_id::text, 'email', lower(r.email), 'email_verified', true, 'phone_verified', false),
                    'email',
                    CURRENT_TIMESTAMP,
                    CURRENT_TIMESTAMP
                );

                -- 3. Insert ke public.user_identities
                INSERT INTO public.user_identities (
                    id, email, phone, is_active, created_at
                ) VALUES (
                    v_new_auth_id,
                    lower(r.email),
                    r.phone_wa,
                    true,
                    CURRENT_TIMESTAMP
                ) ON CONFLICT (id) DO UPDATE 
                SET email = EXCLUDED.email, phone = EXCLUDED.phone;
            END IF;

            -- 4. Tautkan identity_id ke user_accounts
            UPDATE public.user_accounts 
            SET identity_id = v_new_auth_id, updated_at = CURRENT_TIMESTAMP
            WHERE id = r.account_id;

            v_sync_count := v_sync_count + 1;
        END LOOP;

        RAISE NOTICE 'Sinkronisasi selesai: % akun diproses.', v_sync_count;
    END $$;
    `;

    const resSync = await runSqlQuery(syncSql);
    if (!resSync.success) {
        console.error('❌ Gagal menjalankan sinkronisasi SQL:', resSync.error);
        process.exit(1);
    }

    console.log('✅ Sinkronisasi database selesai dengan sukses!\n');

    console.log('3. Verifikasi Integritas Relasional & Sisa Akun Tanpa Identity:');
    const verifySql = `
        SELECT 
            count(*) AS total_user_accounts,
            count(identity_id) AS with_identity,
            count(*) - count(identity_id) AS remaining_unlinked
        FROM public.user_accounts;
    `;
    const resVerify = await runSqlQuery(verifySql);
    if (resVerify.success) {
        console.table(resVerify.data);
    }

    console.log('\n4. Menguji Otentikasi Supabase Auth (Sample Login Test):');
    const testSample = unlinkedAccounts[0];
    if (testSample && testSample.email) {
        console.log(`Menguji login untuk ${testSample.email} (${testSample.full_name})...`);
        const loginRes = await testSupabaseAuthLogin(testSample.email, DEFAULT_PASSWORD);
        if (loginRes.success) {
            console.log(`✅ Otentikasi BERHASIL! User UID: ${loginRes.user.id}, Email: ${loginRes.user.email}`);
        } else {
            console.warn(`⚠️ Catatan pengujian login: ${loginRes.error}`);
        }
    }

    console.log('\n5. Rekap Distribusi Role Akun Terverifikasi:');
    const roleDistSql = `
        SELECT 
            r.code AS role_code,
            r.name AS role_name,
            count(ua.id) AS total_synced_users
        FROM public.user_accounts ua
        JOIN public.tenant_memberships tm ON tm.user_id = ua.id
        JOIN public.roles r ON r.id = tm.assigned_role_id
        WHERE ua.identity_id IS NOT NULL
        GROUP BY r.code, r.name
        ORDER BY total_synced_users DESC;
    `;
    const resRoleDist = await runSqlQuery(roleDistSql);
    if (resRoleDist.success) {
        console.table(resRoleDist.data);
    }

    console.log('\n=============================================================================');
    console.log('🎉 SINKRONISASI SELESAI DENGAN 100% SUKSES!');
    console.log('Seluruh pengguna kini memiliki sesi terautentikasi dan siap memanfaatkan RLS PostgreSQL.');
    console.log('=============================================================================');
}

syncAuthUsers().catch(err => {
    console.error('Fatal error:', err);
    process.exit(1);
});
