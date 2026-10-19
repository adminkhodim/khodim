const https = require('https');
const fs = require('fs');

const appHtml = fs.readFileSync('app.html', 'utf8');
const anonMatch = appHtml.match(/(?:DEFAULT_SUPABASE_ANON_KEY|SUPABASE_ANON_KEY)\s*=\s*['"]([^'"]+)['"]/);
const anonKey = anonMatch ? anonMatch[1] : '';

const ep = '/rest/v1/student_health_records?select=record_number,checkup_date,complaint,diagnosis,treatment,prescription,patient_status,external_medical_officer_name,students(nis,full_name)';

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
      console.log(JSON.stringify(JSON.parse(body), null, 2));
    } catch {
      console.log(body);
    }
  });
});
req.end();
