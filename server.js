const express = require('express');
const path = require('node:path');
const fs = require('node:fs');

const app = express();
const port = Number(process.env.PORT) || 3000;
const publicDirectory = path.join(__dirname, 'public');

app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Supabase's publishable/anon key is intended for browser use. Never expose a
// service_role or secret key here; database access must be protected by RLS.
app.get('/api/config', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({
    supabaseUrl: process.env.SUPABASE_URL || '',
    supabaseKey: process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || ''
  });
});

app.use(express.static(publicDirectory, { index: false }));

app.get('*', (_req, res) => {
  const htmlPath = path.join(publicDirectory, 'index.html');
  const scripts = [
    '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>',
    '<script src="/supabase-auth.js"></script>'
  ].join('\n');
  const html = fs.readFileSync(htmlPath, 'utf8').replace('</body>', `${scripts}\n</body>`);
  res.type('html').send(html);
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Server listening on port ${port}`);
});
