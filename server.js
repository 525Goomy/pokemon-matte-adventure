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
  let html = fs.readFileSync(htmlPath, 'utf8');

  // Add shared event controls inside the game's existing script scope so they
  // can safely work with EVENT_CONFIG and the game's existing event functions.
  const eventsScript = `
    (function installGlobalAdminEvents() {
      const panel = document.getElementById('adminPanel');
      if (!panel || typeof EVENT_CONFIG === 'undefined') return;

      // Vida is a unique event reward: it can only be rolled while its event is active.
      if (!SPECIAL_MONSTERS.some((monster) => monster.id === 'vida')) {
        SPECIAL_MONSTERS.push({ id: 'vida', n: 'Vida', event: 'vida', rarity: '🌸 Vida Event', value: 1500 });
      }
      if (!mons.some((monster) => monster.id === 'vida')) {
        mons.push({ id: 'vida', n: 'Vida', custom: true, event: 'vida', rarity: '🌸 Vida Event' });
      }
      EVENT_CONFIG.vida = {
        label: 'Vida Event',
        active: false,
        rate: 2,
        rewards: [{ id: 'vida', name: 'Vida', chance: 100 }]
      };

      const title = document.createElement('h3');
      title.textContent = '🎉 Globala events';
      const box = document.createElement('div');
      box.id = 'eventControls';
      box.className = 'admin-box';
      panel.append(title, box);

      const originalToggleEvent = toggleEvent;
      toggleEvent = function toggleAndPersistEvent(eventKey) {
        if (!['admin', 'owner'].includes(currentRole)) return alert('Endast admin/owner kan ändra events.');
        originalToggleEvent(eventKey);
        void persistEvent(eventKey);
        renderEventControls();
      };

      const originalRenderEventControls = renderEventControls;
      renderEventControls = function renderControlsWithRate() {
        originalRenderEventControls();
        const rows = box.querySelectorAll('.row-item');
        Object.entries(EVENT_CONFIG).forEach(([key, config], index) => {
          const row = rows[index];
          if (!row || row.querySelector('input')) return;
          const rate = document.createElement('input');
          rate.type = 'number';
          rate.min = '0';
          rate.max = '100';
          rate.step = '0.1';
          rate.value = String(config.rate);
          rate.setAttribute('aria-label', 'Drop rate för ' + config.label);
          rate.style.width = '95px';
          rate.addEventListener('change', () => {
            if (!['admin', 'owner'].includes(currentRole)) return;
            const nextRate = Number(rate.value);
            if (!Number.isFinite(nextRate) || nextRate < 0 || nextRate > 100) {
              rate.value = String(config.rate);
              return alert('Drop rate måste vara mellan 0 och 100.');
            }
            config.rate = nextRate;
            void persistEvent(key);
            renderEventControls();
          });
          row.insertBefore(rate, row.lastElementChild);
        });
      };

      async function persistEvent(eventKey) {
        const client = window.supabaseGameClient;
        const config = EVENT_CONFIG[eventKey];
        if (!client || !config) return;
        const { error } = await client.from('game_events').upsert({
          event_key: eventKey,
          label: config.label,
          active: Boolean(config.active),
          rate: Number(config.rate),
          updated_at: new Date().toISOString()
        }, { onConflict: 'event_key' });
        if (error) {
          console.error('Event kunde inte sparas:', error.message);
          pushEvent('Eventändringen kunde inte sparas. Kontrollera SQL/RLS och att du är admin.', 'bad');
        }
      }

      async function loadEvents() {
        const client = window.supabaseGameClient;
        if (!client) return;
        const { data, error } = await client.from('game_events')
          .select('event_key, active, rate').limit(100);
        if (error) {
          console.error('Globala events kunde inte laddas:', error.message);
          return;
        }
        (data || []).forEach((event) => {
          const config = EVENT_CONFIG[event.event_key];
          if (!config) return;
          config.active = Boolean(event.active);
          const rate = Number(event.rate);
          if (Number.isFinite(rate) && rate >= 0 && rate <= 100) config.rate = rate;
        });
        renderEventControls();
      }

      renderEventControls();
      let clientSeen = false;
      setInterval(() => {
        if (!window.supabaseGameClient) return;
        if (!clientSeen) {
          clientSeen = true;
          void loadEvents();
        }
      }, 500);
      setInterval(() => { if (clientSeen) void loadEvents(); }, 15000);
    })();
  `;

  const scriptClose = html.lastIndexOf('</script>');
  if (scriptClose !== -1 && !html.includes('installGlobalAdminEvents')) {
    html = html.slice(0, scriptClose) + eventsScript + '\n' + html.slice(scriptClose);
  }

  if (!html.includes('supabase-auth.js')) {
    html = html.replace(
      '</body>',
      '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>\n<script src="/supabase-auth.js"></script>\n</body>'
    );
  }

  res.type('html').send(html);
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Server listening on port ${port}`);
});
