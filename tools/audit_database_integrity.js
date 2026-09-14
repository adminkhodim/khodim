const https = require('https');
const { execSync } = require('child_process');

const TENANT_ID = '00000000-0000-0000-0000-000000000001';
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
            path: '/v1/projects/kdrfolnhbpnlptrrcpki/database/query',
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

async function auditDatabase() {
    console.log('=============================================================================');
    console.log('AUDIT INTEGRITAS DATABASE SUPABASE CLOUD (TENANT ALKHIDMAH-01)');
    console.log('=============================================================================\n');

    const queries = {
        'Rekap Tabel Utama': `
            SELECT 
                (SELECT count(*) FROM public.students WHERE tenant_id = '${TENANT_ID}') AS students,
                (SELECT count(*) FROM public.guardians WHERE tenant_id = '${TENANT_ID}') AS guardians,
                (SELECT count(*) FROM public.student_guardians WHERE tenant_id = '${TENANT_ID}') AS student_guardians,
                (SELECT count(*) FROM public.buildings WHERE tenant_id = '${TENANT_ID}') AS buildings,
                (SELECT count(*) FROM public.rooms WHERE tenant_id = '${TENANT_ID}') AS rooms,
                (SELECT count(*) FROM public.student_room_assignments WHERE tenant_id = '${TENANT_ID}') AS room_assignments,
                (SELECT count(*) FROM public.employees WHERE tenant_id = '${TENANT_ID}') AS employees,
                (SELECT count(*) FROM public.roles WHERE tenant_id = '${TENANT_ID}' OR tenant_id IS NULL) AS roles,
                (SELECT count(*) FROM public.user_accounts WHERE tenant_id = '${TENANT_ID}') AS user_accounts,
                (SELECT count(*) FROM public.tenant_memberships WHERE tenant_id = '${TENANT_ID}') AS tenant_memberships,
                (SELECT count(*) FROM public.employee_user_links WHERE tenant_id = '${TENANT_ID}') AS employee_user_links,
                (SELECT count(*) FROM public.guardian_user_links WHERE tenant_id = '${TENANT_ID}') AS guardian_user_links;
        `,
        'Integritas Orphan Check': `
            SELECT 
                (SELECT count(*) FROM public.students s LEFT JOIN public.tenants t ON t.id = s.tenant_id WHERE t.id IS NULL) AS orphan_students,
                (SELECT count(*) FROM public.student_room_assignments sra LEFT JOIN public.students s ON s.id = sra.student_id WHERE s.id IS NULL) AS orphan_room_assignments,
                (SELECT count(*) FROM public.student_guardians sg LEFT JOIN public.guardians g ON g.id = sg.guardian_id WHERE g.id IS NULL) AS orphan_student_guardians,
                (SELECT count(*) FROM public.employee_user_links eul LEFT JOIN public.employees e ON e.id = eul.employee_id WHERE e.id IS NULL) AS orphan_employee_links,
                (SELECT count(*) FROM public.guardian_user_links gul LEFT JOIN public.guardians g ON g.id = gul.guardian_id WHERE g.id IS NULL) AS orphan_guardian_links,
                (SELECT count(*) FROM public.tenant_memberships tm LEFT JOIN public.user_accounts ua ON ua.id = tm.user_id WHERE ua.id IS NULL) AS orphan_memberships;
        `,
        'Distribusi Peran User': `
            SELECT r.code AS role_code, r.name AS role_name, count(tm.id) AS total_users
            FROM public.tenant_memberships tm
            JOIN public.roles r ON r.id = tm.assigned_role_id
            WHERE tm.tenant_id = '${TENANT_ID}'
            GROUP BY r.code, r.name
            ORDER BY total_users DESC;
        `,
        'Sampel Pegawai & User Link': `
            SELECT e.full_name, e.primary_position, e.employment_status, ua.username, ua.email
            FROM public.employees e
            JOIN public.employee_user_links eul ON eul.employee_id = e.id
            JOIN public.user_accounts ua ON ua.id = eul.user_account_id
            WHERE e.tenant_id = '${TENANT_ID}'
            ORDER BY e.created_at ASC
            LIMIT 5;
        `
    };

    for (const [title, q] of Object.entries(queries)) {
        console.log(`--- [ ${title} ] ---`);
        const res = await runSqlQuery(q);
        if (res.success) {
            console.table(res.data);
        } else {
            console.error('Error:', res.error);
        }
        console.log('');
    }
}

auditDatabase().catch(console.error);
