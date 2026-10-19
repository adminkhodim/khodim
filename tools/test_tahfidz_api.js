const https = require('https');
const fs = require('fs');

const appHtml = fs.readFileSync('app.html', 'utf8');
const anonMatch = appHtml.match(/(?:DEFAULT_SUPABASE_ANON_KEY|SUPABASE_ANON_KEY)\s*=\s*['"]([^'"]+)['"]/);
const anonKey = anonMatch ? anonMatch[1] : '';

const endpoints = [
  '/rest/v1/tahfidz_session_configs?select=name,session_code,start_time,end_time',
  '/rest/v1/tahfidz_halaqahs?select=name,halaqah_code,target_program',
  '/rest/v1/tahfidz_halaqah_members?select=joined_date,is_active',
  '/rest/v1/tahfidz_targets?select=target_juz,target_surah,deadline_date',
  '/rest/v1/tahfidz_recordings?select=recording_date,recording_type,surah_name,fluency_status,tajweed_score'
];

async function testEndpoints() {
  console.log('Testing Tahfidz PostgREST Endpoints with Anon Key:');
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
            console.log(`Returned ${data.length} records. Sample:`, JSON.stringify(data.slice(0, 2)));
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
