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

  // Install the admin tabs in the game's script scope, alongside the existing
  // game functions and EVENT_CONFIG. This avoids a separate, out-of-scope script.
  const adminFeaturesScript = `
    (function installAdminTabsAndSharedEvents() {
      const panel = document.getElementById('adminPanel');
      if (!panel || typeof EVENT_CONFIG === 'undefined') return;

      if (!SPECIAL_MONSTERS.some((monster) => monster.id === 'vida')) {
        SPECIAL_MONSTERS.push({ id: 'vida', n: 'Vida', event: 'vida', rarity: '🌸 Vida Event', value: 1500 });
      }
      if (!mons.some((monster) => monster.id === 'vida')) {
        mons.push({ id: 'vida', n: 'Vida', custom: true, event: 'vida', rarity: '🌸 Vida Event' });
      }
      EVENT_CONFIG.vida = {
        label: 'Vida Event', active: false, rate: 2,
        rewards: [{ id: 'vida', name: 'Vida', chance: 100 }]
      };
      if (typeof fillSpawnSuggestions === 'function') fillSpawnSuggestions();

      const boxes = [...panel.querySelectorAll(':scope > .admin-box')];
      const announcementBox = boxes.find((box) => box.querySelector('#adminMessage'));
      const spawnBox = boxes.find((box) => box.querySelector('#spawnPokemon'));
      if (!announcementBox || !spawnBox) return;

      const tabBar = document.createElement('div');
      tabBar.className = 'tabs admin-tabs';
      tabBar.setAttribute('role', 'tablist');
      tabBar.style.margin = '14px 0';
      panel.querySelector('h2')?.after(tabBar);

      const eventsBox = document.createElement('div');
      eventsBox.id = 'eventsTabPanel';
      eventsBox.className = 'admin-box';
      eventsBox.innerHTML = '<h3>🎉 Globala events</h3><p>Eventen gäller alla spelare. Vida har 2 % chans att dyka upp när Vida-eventet är aktivt.</p><div id="eventControls"></div>';
      panel.appendChild(eventsBox);

      const tabPanels = [
        { id: 'announcements', label: '📢 Meddelande', element: announcementBox },
        { id: 'spawns', label: '🌟 Pokémon', element: spawnBox },
        { id: 'events', label: '🎉 Events', element: eventsBox }
      ];
      let activeTab = 'events';
      function renderTabs() {
        tabBar.replaceChildren();
        tabPanels.forEach((tab) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'tab' + (activeTab === tab.id ? ' active' : '');
          button.setAttribute('role', 'tab');
          button.setAttribute('aria-selected', String(activeTab === tab.id));
          button.textContent = tab.label;
          button.addEventListener('click', () => {
            activeTab = tab.id;
            renderTabs();
          });
          tabBar.appendChild(button);
          tab.element.hidden = activeTab !== tab.id;
        });
      }
      renderTabs();

      const announcementBanner = document.createElement('div');
      announcementBanner.id = 'globalAnnouncement';
      announcementBanner.setAttribute('role', 'status');
      announcementBanner.style.cssText = 'display:none;position:sticky;top:8px;z-index:100;background:#fff7d6;border:2px solid #f0b429;border-radius:14px;padding:12px 16px;margin:12px auto;font-weight:800;text-align:center;max-width:1160px;box-shadow:0 6px 20px rgba(0,0,0,.12)';
      document.querySelector('.wrap')?.prepend(announcementBanner);

      const originalRenderEventControls = renderEventControls;
      renderEventControls = function renderControlsWithRates() {
        originalRenderEventControls();
        const controls = document.getElementById('eventControls');
        if (!controls) return;
        const rows = controls.querySelectorAll('.row-item');
        Object.entries(EVENT_CONFIG).forEach(([key, config], index) => {
          const row = rows[index];
          if (!row || row.querySelector('input')) return;
          const rateInput = document.createElement('input');
          rateInput.type = 'number';
          rateInput.min = '0';
          rateInput.max = '100';
          rateInput.step = '0.1';
          rateInput.value = String(config.rate);
          rateInput.title = 'Spawnchans i procent';
          rateInput.setAttribute('aria-label', 'Spawnchans för ' + config.label);
          rateInput.style.width = '95px';
          rateInput.addEventListener('change', async () => {
            if (!['admin', 'owner'].includes(currentRole)) return;
            const nextRate = Number(rateInput.value);
            if (!Number.isFinite(nextRate) || nextRate < 0 || nextRate > 100) {
              rateInput.value = String(config.rate);
              alert('Spawnchansen måste vara mellan 0 och 100 %.');
              return;
            }
            const oldRate = config.rate;
            config.rate = nextRate;
            if (!(await persistEvent(key))) config.rate = oldRate;
            renderEventControls();
          });
          row.insertBefore(rateInput, row.lastElementChild);
        });
      };

      async function persistEvent(eventKey) {
        if (!['admin', 'owner'].includes(currentRole)) {
          alert('Endast admin eller owner kan ändra events.');
          return false;
        }
        const client = window.supabaseGameClient;
        const config = EVENT_CONFIG[eventKey];
        if (!client || !config) {
          alert('Supabase är inte anslutet. Eventändringen sparades inte.');
          return false;
        }
        const { error } = await client.from('game_events').upsert({
          event_key: eventKey,
          label: config.label,
          active: Boolean(config.active),
          rate: Number(config.rate),
          updated_at: new Date().toISOString()
        }, { onConflict: 'event_key' });
        if (error) {
          console.error('Event kunde inte sparas:', error.message);
          pushEvent('Eventändringen kunde inte sparas. Kontrollera game_events-tabellen och RLS.', 'bad');
          return false;
        }
        return true;
      }

      const originalToggleEvent = toggleEvent;
      toggleEvent = async function toggleSharedEvent(eventKey) {
        if (!['admin', 'owner'].includes(currentRole)) {
          alert('Endast admin eller owner kan starta eller stoppa events.');
          return;
        }
        const config = EVENT_CONFIG[eventKey];
        if (!config) return;
        const oldActive = config.active;
        originalToggleEvent(eventKey);
        if (!(await persistEvent(eventKey))) {
          config.active = oldActive;
          pushEvent('Eventstatus sparades inte; tidigare status behålls.', 'bad');
        }
        renderEventControls();
      };

      async function loadEvents() {
        const client = window.supabaseGameClient;
        if (!client) return;
        const { data, error } = await client.from('game_events')
          .select('event_key, active, rate').limit(100);
        if (error) {
          console.error('Events kunde inte laddas:', error.message);
          return;
        }
        let changed = false;
        (data || []).forEach((event) => {
          const config = EVENT_CONFIG[event.event_key];
          if (!config) return;
          const rate = Number(event.rate);
          if (config.active !== Boolean(event.active) || (Number.isFinite(rate) && config.rate !== rate)) changed = true;
          config.active = Boolean(event.active);
          if (Number.isFinite(rate) && rate >= 0 && rate <= 100) config.rate = rate;
        });
        if (changed) renderEventControls();
      }

      async function saveAnnouncement(value) {
        if (!['admin', 'owner'].includes(currentRole)) {
          alert('Endast admin eller owner kan skicka globala meddelanden.');
          return;
        }
        const client = window.supabaseGameClient;
        if (!client) return alert('Supabase är inte anslutet. Meddelandet skickades inte.');
        const message = String(value || '').trim().slice(0, 500);
        const author = String(currentUser || document.getElementById('currentUser')?.textContent || 'Admin').trim().slice(0, 40);
        const { error } = await client.from('game_announcements').upsert({
          id: 1, message, author_username: message ? author : '', updated_at: new Date().toISOString()
        }, { onConflict: 'id' });
        if (error) {
          console.error('Globalt meddelande kunde inte sparas:', error.message);
          alert('Meddelandet skickades inte. Kontrollera game_announcements-tabellen och RLS.');
          return;
        }
        await loadAnnouncement();
        pushEvent(message ? 'Globalt meddelande skickat till alla.' : 'Globalt meddelande rensat.', 'good');
      }

      async function loadAnnouncement() {
        const client = window.supabaseGameClient;
        if (!client) return;
        const { data, error } = await client.from('game_announcements')
          .select('message, author_username').eq('id', 1).maybeSingle();
        if (error) {
          console.error('Globalt meddelande kunde inte läsas:', error.message);
          return;
        }
        const text = data && typeof data.message === 'string' ? data.message.trim() : '';
        const author = data && typeof data.author_username === 'string' ? data.author_username.trim() : '';
        announcementBanner.textContent = text ? '📢 ' + (author || 'Admin') + ': ' + text : '';
        announcementBanner.style.display = text ? 'block' : 'none';
        const input = document.getElementById('adminMessage');
        if (input && document.activeElement !== input) input.value = text;
      }

      // Route existing admin message buttons to the global database-backed
      // handler before the game's original local-only click listeners run.
      document.addEventListener('click', (event) => {
        const button = event.target.closest('#sendMessage, #clearMessage');
        if (!button) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!['admin', 'owner'].includes(currentRole)) return alert('Endast admin eller owner kan hantera globala meddelanden.');
        const input = document.getElementById('adminMessage');
        if (button.id === 'clearMessage') {
          if (input) input.value = '';
          void saveAnnouncement('');
        } else {
          void saveAnnouncement(input ? input.value : '');
        }
      }, true);

      // Restrict manual spawn and prevent spawning event-only Pokémon unless
      // their corresponding shared event is enabled.
      document.addEventListener('click', (event) => {
        const button = event.target.closest('#spawnPokemon');
        if (!button) return;
        if (!['admin', 'owner'].includes(currentRole)) {
          event.preventDefault();
          event.stopImmediatePropagation();
          alert('Endast admin eller owner kan spawna Pokémon.');
          return;
        }
        const query = String(document.getElementById('spawnSearch')?.value || '').trim().toLowerCase();
        const selected = mons.find((monster) => monster.n.toLowerCase() === query || String(monster.id).toLowerCase() === query);
        const eventKey = selected && selected.event;
        if (eventKey && EVENT_CONFIG[eventKey] && !EVENT_CONFIG[eventKey].active) {
          event.preventDefault();
          event.stopImmediatePropagation();
          alert('Den här event-Pokémonen kan bara spawna när ' + EVENT_CONFIG[eventKey].label + ' är aktivt.');
        }
      }, true);

      renderEventControls();
      let ready = false;
      setInterval(() => {
        if (!window.supabaseGameClient) return;
        if (!ready) {
          ready = true;
          void loadEvents();
          void loadAnnouncement();
        }
      }, 500);
      setInterval(() => {
        if (!ready) return;
        void loadEvents();
        void loadAnnouncement();
      }, 5000);
    })();
  `;

  const scriptClose = html.lastIndexOf('</script>');
  if (scriptClose !== -1 && !html.includes('installAdminTabsAndSharedEvents')) {
    html = html.slice(0, scriptClose) + adminFeaturesScript + '\n' + html.slice(scriptClose);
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
