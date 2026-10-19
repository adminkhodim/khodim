const https = require('https');
const fs = require('fs');

const appHtml = fs.readFileSync('app.html', 'utf8');
const anonMatch = appHtml.match(/(?:DEFAULT_SUPABASE_ANON_KEY|SUPABASE_ANON_KEY)\s*=\s*['"]([^'"]+)['"]/);
const anonKey = anonMatch ? anonMatch[1] : '';

const endpoints = [
  '/rest/v1/attendance_policies?select=policy_code,policy_name,category,start_time,late_threshold,end_time,status',
  '/rest/v1/student_attendances?select=attendance_date,attendance_time,status,notes,students(nis,full_name),attendance_policies(policy_name)'
];

async function testEndpoints() {
  console.log('Testing Attendance PostgREST Endpoints with Anon Key:');
  for (const ep of endpoints) {
    await new Promise((resolve) => {
      const req = https.request({
        hostname: 'kdrfolnhbpnlptrrcpki.supabase.co',
        port: 443,
        path: ep,
        method: 'GET',
        headers: {
          'apikey': anonKey,
          'Authorization': 'Bearer ' + anonKey,
          'x-khodim-tenant-id': '00000000-0000-0000-0000-000000000001'
        }
      }, res => {
        let body = '';
        res.on('data', c => body += c);
        res.on('end', () => {
          console.log(`[STATUS ${res.statusCode}] ${ep}`);
          try {
            const data = JSON.parse(body);
            console.log(`Returned ${data.length} records. Sample:`, JSON.stringify(data.slice(0, 2), null, 2));
          } catch {
            console.log('Response:', body);
          }
          console.log('');
          resolve();
        });
      });
      req.end();
    });
  }
}
testEndpoints();
