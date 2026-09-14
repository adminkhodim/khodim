const { execSync } = require('child_process');
const token = execSync('powershell -ExecutionPolicy Bypass -File tools/get_token.ps1').toString().trim();
const https = require('https');

const sql = `
-- Tambahkan policy SELECT transition untuk anon pada employees, roles, dan user_accounts
DROP POLICY IF EXISTS p_employees_select_transition ON public.employees;
CREATE POLICY p_employees_select_transition ON public.employees
    FOR SELECT TO anon
    USING (tenant_id = public.current_tenant_id());

DROP POLICY IF EXISTS p_roles_select_transition ON public.roles;
CREATE POLICY p_roles_select_transition ON public.roles
    FOR SELECT TO anon
    USING (tenant_id IS NULL OR tenant_id = public.current_tenant_id());

DROP POLICY IF EXISTS p_user_accounts_select_transition ON public.user_accounts;
CREATE POLICY p_user_accounts_select_transition ON public.user_accounts
    FOR SELECT TO anon
    USING (tenant_id = public.current_tenant_id());
`;

const data = JSON.stringify({ query: sql });
const req = https.request({
  hostname: 'api.supabase.com',
  port: 443,
  path: '/v1/projects/kdrfolnhbpnlptrrcpki/database/query',
  method: 'POST',
  headers: {
    'Authorization': 'Bearer ' + token,
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(data)
  }
}, (res) => {
  let body = '';
  res.on('data', c => body += c);
  res.on('end', () => console.log('Policy creation result:', body || 'SUCCESS (Empty Response = OK)'));
});
req.write(data);
req.end();
