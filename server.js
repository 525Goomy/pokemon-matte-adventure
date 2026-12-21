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

  // Store the active trainer's game save under that authenticated user's ID,
  // rather than one shared browser key that leaks progress between accounts.
  html = html.replace(
    'const shiny = Math.random() < 0.12;',
    'const shiny = Math.random() < (Number.isFinite(Number(window.__pokemonShinyChance)) ? Number(window.__pokemonShinyChance) : 0.12);'
  );

  const adminFeaturesScript = `
    (function installAdminFeatures() {
      const panel = document.getElementById('adminPanel');
      if (!panel || typeof EVENT_CONFIG === 'undefined') return;

      const isPrivileged = () => ['admin', 'owner'].includes(currentRole);
      const accountSaveKey = (name) => {
        const identity = window.supabaseGameUserId || window.__supabaseUserId || String(name || '').trim().toLowerCase();
        return 'pokemon_matte_adventure_save_v2_user_' + identity;
      };
      const freshState = (name, role) => ({
        username: name, password: null, score: 0, level: 1, streak: 0, caught: 0,
        qCount: 0, coins: 0, money: 0, playSeconds: 0, mode: 'mixed', subject: String(subject || 'math'),
        inventory: {}, shinyInventory: {}, favouritePokemon: [], pokemonTeam: [], captureHistory: [], adventClaims: {}, redeemedCodes: {}, christmasQuestClaims: {},
        holidayMilestones: {}, holidayClaimedYear: null, newYearClaimedYear: null,
        regionalEventProgress: {}, regionalEventClaims: {}, regionalUnlocks: ['kanto'], gradeLevel: String(gradeLevel || 'F'),
        currentRole: role || 'player', wins: 0, losses: 0
      });
      const originalSaveProgress = saveProgress;
      const originalLoginUser = loginUser;
      const originalLogoutUser = logoutUser;

      saveProgress = function saveProgressPerAccount() {
        if (!currentUser) return;
        originalSaveProgress();
        try {
          const save = localStorage.getItem(STORAGE_KEY);
          if (save) localStorage.setItem(accountSaveKey(currentUser), save);
          if (typeof window.scheduleGameSaveSync === 'function') window.scheduleGameSaveSync();
        } catch (error) { console.error('Kontosparning misslyckades:', error); }
      };

      loginUser = function loginWithIsolatedSave(name, pass, role = 'player') {
        if (typeof setAfkMode === 'function') setAfkMode(false);
        let saved = null;
        const userKey = accountSaveKey(name);
        try {
          const cloudSave = window.__cloudPlayerSave && String(window.__cloudPlayerSave.username || '').toLowerCase() === String(name || '').toLowerCase()
            ? window.__cloudPlayerSave : null;
          saved = cloudSave || JSON.parse(localStorage.getItem(userKey) || 'null');
          // Migrate old single-account saves only when the username matches;
          // never carry another trainer's old shared save into this account.
          if (!saved) {
            const legacy = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
            if (legacy && String(legacy.username || '').toLowerCase() === String(name || '').toLowerCase()) {
              saved = legacy;
              localStorage.setItem(userKey, JSON.stringify(legacy));
            }
          }
          localStorage.setItem(STORAGE_KEY, JSON.stringify(saved || freshState(name, role)));
        } catch (error) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(freshState(name, role)));
        }
        // Clear all in-memory values before the game's loader reads the new
        // account's data, so stats/inventory from the previous trainer vanish.
        score = 0; level = 1; streak = 0; caught = 0; qCount = 0;
        coins = 0; money = 0; playSeconds = 0; mode = 'mixed'; subject = 'math';
        inventory = {}; shinyInventory = {}; redeemedCodes = {};
        favouritePokemon = []; pokemonTeam = []; captureHistory = [];
        adventClaims = {};
        christmasQuestClaims = {}; holidayMilestones = {};
        holidayClaimedYear = null; newYearClaimedYear = null;
        regionalEventProgress = {}; regionalEventClaims = {}; regionalUnlocks = ['kanto'];
        if (typeof updateGradeDifficulty === 'function') updateGradeDifficulty();
        if (typeof loadProgress === 'function') loadProgress();
        originalLoginUser(name, pass, role);
        const activeSave = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        window.dispatchEvent(new CustomEvent('game:account-ready', { detail: { userId: window.supabaseGameUserId || null, save: activeSave } }));
        window.__cloudPlayerSave = null;
        if (typeof renderAdventCalendar === 'function') renderAdventCalendar();
        if (typeof renderChristmasQuests === 'function') renderChristmasQuests();
        if (typeof renderGrinchStatus === 'function') renderGrinchStatus();
        try {
          const currentSave = localStorage.getItem(STORAGE_KEY);
          if (currentSave) localStorage.setItem(userKey, currentSave);
        } catch (error) { console.error('Kontosparning misslyckades:', error); }
      };

      logoutUser = function logoutAndSaveAccount() {
        if (currentUser) saveProgress();
        originalLogoutUser();
        score = 0; level = 1; streak = 0; caught = 0; qCount = 0;
        coins = 0; money = 0; playSeconds = 0; mode = 'mixed';
        inventory = {}; shinyInventory = {};
        favouritePokemon = []; pokemonTeam = []; captureHistory = [];
        adventClaims = {};
        christmasQuestClaims = {}; holidayMilestones = {};
        holidayClaimedYear = null; newYearClaimedYear = null;
        regionalEventProgress = {}; regionalEventClaims = {}; regionalUnlocks = ['kanto']; gradeLevel = 'F';
        if (typeof updateGradeDifficulty === 'function') updateGradeDifficulty();
        try { localStorage.removeItem(STORAGE_KEY); } catch (error) {}
        window.dispatchEvent(new CustomEvent('game:account-logout'));
        renderInventory();
        renderDex();
        if (typeof renderAdventCalendar === 'function') renderAdventCalendar();
        if (typeof renderChristmasQuests === 'function') renderChristmasQuests();
        if (typeof renderGrinchStatus === 'function') renderGrinchStatus();
      };

      if (!SPECIAL_MONSTERS.some((monster) => monster.id === 'vida')) {
        SPECIAL_MONSTERS.push({ id: 'vida', n: 'Vida', event: 'vida', rarity: '🌸 Vida Event', value: 1500 });
      }
      if (!SPECIAL_MONSTERS.some((monster) => monster.id === 'jul-pikachu')) {
        SPECIAL_MONSTERS.push({ id: 'jul-pikachu', n: 'Jul-Pikachu', event: 'christmas', eventSpawnOnly: true, rarity: '🎄 Jul-Event', value: 2500 });
      }
      const christmasEventMonsters = [
        { id: 'present-delibird', n: 'Paket-Delibird', value: 3200 },
        { id: 'winter-snover', n: 'Vinter-Snover', value: 2800 },
        { id: 'mistletoe-eevee', n: 'Mistel-Eevee', value: 4000 }
      ];
      christmasEventMonsters.forEach((monster) => {
        if (!SPECIAL_MONSTERS.some((existing) => existing.id === monster.id)) {
          SPECIAL_MONSTERS.push({ ...monster, event: 'christmas', eventSpawnOnly: true, rarity: '🎄 Jul-Event' });
        }
      });
      const adventRewards = [
        ['gingerbread-goomy', 'Pepparkaka-Goomy', 2800],
        ['santa-snorlax', 'Tomte-Snorlax', 4200],
        ['christmas-elf', 'Julalv-Pikachu', 3000],
        ['muchlanx-santa', 'Tomte-Muchlanx', 3600],
        ['star-boy-squirtle', 'Stjärngosse-Squirtle', 3400],
        ['olle-bulle-fuecoco', 'Olle-Bulle-Fuecoco', 3800],
        ['santa-hat-pikachu', 'Pikachu med tomteluva', 4500],
        ['rudolph-eevee', 'Ren-Eevee', 3900],
        ['snow-jigglypuff', 'Snö-Jigglypuff', 3300],
        ['frost-king-glaceon', 'Frostkung-Glaceon', 5200],
        ['christmas-teddiursa', 'Julnalle-Teddiursa', 3100],
        ['gingerbread-meowth', 'Pepparkaka-Meowth', 3500],
        ['yule-goat-abra', 'Julbock-Abra', 4100],
        ['snowflake-vulpix', 'Snöflinga-Vulpix', 4800],
        ['tomtenisse-ditto', 'Tomtenisse-Ditto', 4300],
        ['christmas-bellsprout', 'Julklocka-Bellsprout', 3200],
        ['christmas-tree-magikarp', 'Julgran-Magikarp', 2900],
        ['yuletide-chandelure', 'Mörka-Julmagin-Chandelure', 5600],
        ['snowball-wooper', 'Snöboll-Wooper', 3700],
        ['christmas-light-lampent', 'Julljus-Lampent', 4400],
        ['candy-cane-gengar', 'Godisklubba-Gengar', 6000],
        ['christmas-star-comfey', 'Julstjärna-Comfey', 5800],
        ['royal-reindeer-charizard', 'Kunglig-Ren-Charizard', 7500],
        ['arctic-santa-arceus', 'Jultomte-Arceus', 100000]
      ];
      adventRewards.forEach(([id, name, value]) => {
        if (!SPECIAL_MONSTERS.some((monster) => monster.id === id)) {
          SPECIAL_MONSTERS.push({ id, n: name, calendarOnly: true, rarity: '🎄 Julkalender', value });
        }
      });
      EVENT_CONFIG.vida = { label: 'Vida Event', active: false, rate: 2, rewards: [{ id: 'vida', name: 'Vida', chance: 100 }] };
      EVENT_CONFIG.christmas = { label: 'Jul-Event', active: false, rate: 2, rewards: [
        { id: 'jul-pikachu', name: 'Jul-Pikachu', chance: 45 },
        { id: 'present-delibird', name: 'Paket-Delibird', chance: 25 },
        { id: 'winter-snover', name: 'Vinter-Snover', chance: 20 },
        { id: 'mistletoe-eevee', name: 'Mistel-Eevee', chance: 10 }
      ] };
      const addVidaToDex = () => {
        if (!mons.some((monster) => monster.id === 'vida')) mons.push({ id: 'vida', n: 'Vida', custom: true, event: 'vida', rarity: '🌸 Vida Event' });
        if (typeof fillSpawnSuggestions === 'function') fillSpawnSuggestions();
      };
      addVidaToDex();
      window.refreshDexIndex?.();

      // Create a visible tabbed admin UI directly in the existing admin panel.
      const existingBoxes = [...panel.querySelectorAll(':scope > .admin-box')];
      const announcementBox = existingBoxes.find((box) => box.querySelector('#adminMessage'));
      const spawnBox = existingBoxes.find((box) => box.querySelector('#spawnPokemon'));
      if (!announcementBox || !spawnBox) {
        console.error('Adminpanelen saknar meddelande eller spawn-sektion.');
        return;
      }
      const tabBar = document.createElement('div');
      tabBar.className = 'tabs';
      tabBar.setAttribute('role', 'tablist');
      panel.querySelector('h2')?.after(tabBar);
      const eventsBox = document.createElement('div');
      eventsBox.id = 'eventsTabPanel';
      eventsBox.className = 'admin-box';
      eventsBox.innerHTML = '<h3>🎉 Globala eventinställningar</h3><p>Starta eller pausa kampanjer för alla spelare och justera sannolikheten för eventfångst per Pokémon-rullning. Ändringar sparas i Supabase.</p><div id="eventControls" class="list-block"></div><hr><label for="shinyBoost">✨ Shiny-chans: <strong id="shinyBoostValue">12%</strong></label><input id="shinyBoost" type="range" min="0" max="100" step="1" value="12" style="width:100%"><small>Välj 0–100 %. Standard är 12 %. Ändringen gäller alla spelare när den sparats.</small><hr><label for="afkMultiplier">⚡ AFK-hastighet: <strong id="afkMultiplierValue">2×</strong></label><input id="afkMultiplier" type="range" min="1" max="3" step="0.5" value="2" style="width:100%"><small>1×–3× snabbare automatisk frågecykel. Standard är 2×.</small>';
      panel.appendChild(eventsBox);
      const campaignBox = document.createElement('div');
      campaignBox.id = 'campaignsTabPanel';
      campaignBox.className = 'admin-box';
      campaignBox.innerHTML = '<h3>📚 Kampanjtexter</h3><p>Skriv och spara egna eventtitlar, berättelsetexter och belöningsnamn. Texten delas med alla spelare. Kör <code>supabase/event-campaign-texts.sql</code> i Supabase först.</p><div id="campaignEditorHost" class="campaign-grid"></div><h4>Förhandsvisning</h4><div id="adminCampaignCards" class="campaign-grid"></div><div class="story-line">Aktivera kampanjer och ändra spawnchans under fliken Events.</div>';
      panel.appendChild(campaignBox);
      const tabs = [
        { id: 'messages', label: '📢 Meddelande', element: announcementBox },
        { id: 'pokemon', label: '🌟 Pokémon', element: spawnBox },
        { id: 'events', label: '🎉 Events', element: eventsBox },
        { id: 'campaigns', label: '📚 Kampanjer', element: campaignBox }
      ];
      function selectTab(id) {
        tabs.forEach((tab) => {
          const active = tab.id === id;
          tab.element.hidden = !active;
          const button = tabBar.querySelector('[data-admin-tab="' + tab.id + '"]');
          if (button) {
            button.classList.toggle('active', active);
            button.setAttribute('aria-selected', String(active));
          }
        });
      }
      tabs.forEach((tab) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'tab';
        button.textContent = tab.label;
        button.dataset.adminTab = tab.id;
        button.setAttribute('role', 'tab');
        button.addEventListener('click', () => selectTab(tab.id));
        tabBar.appendChild(button);
      });
      selectTab('events');

      const globalBanner = document.createElement('div');
      globalBanner.id = 'globalAnnouncement';
      globalBanner.setAttribute('role', 'status');
      globalBanner.style.cssText = 'display:none;position:sticky;top:8px;z-index:100;background:#fff7d6;border:2px solid #f0b429;border-radius:14px;padding:12px 16px;margin:12px auto;font-weight:800;text-align:center;max-width:1160px;box-shadow:0 6px 20px rgba(0,0,0,.12)';
      document.querySelector('.wrap')?.prepend(globalBanner);

      async function persistEvent(key) {
        if (!isPrivileged()) return false;
        const config = EVENT_CONFIG[key];
        const client = window.supabaseGameClient;
        if (!config || !client) { alert('Supabase är inte anslutet. Eventet sparades inte.'); return false; }
        const row = { event_key: key, label: config.label, active: !!config.active, rate: Number(config.rate), starts_at: config.startsAt || null, ends_at: config.endsAt || null, updated_at: new Date().toISOString() };
        if (config.eventData) row.event_data = config.eventData;
        const { data, error } = await client
          .from('game_events')
          .upsert(row, { onConflict: 'event_key' })
          .select('event_key')
          .maybeSingle();
        if (error) { console.error(error); alert('Kunde inte spara event. Kontrollera game-events SQL och adminrollen.'); return false; }
        if (!data) { alert('Eventet uppdaterades inte. Kontrollera att ditt konto har admin/owner-roll i Supabase.'); return false; }
        return true;
      }

      function renderEventControls() {
        const host = document.getElementById('eventControls');
        if (!host) return;
        host.replaceChildren();
        const activeRateTotal = () => Object.values(EVENT_CONFIG)
          .filter((event) => event.active)
          .reduce((sum, event) => sum + Math.max(0, Math.min(100, Number(event.rate) || 0)), 0);
        Object.entries(EVENT_CONFIG).forEach(([key, config]) => {
          const isRegionEvent = REGION_EVENTS.some((region) => region.key === key);
          if (isRegionEvent) config.rate = 100;
          const row = document.createElement('div');
          row.className = 'row-item';
          const label = document.createElement('div');
          const title = document.createElement('strong');
          title.textContent = config.label;
          const detail = document.createElement('small');
          detail.textContent = isRegionEvent
            ? 'Alla Pokémon-spawns från regionen: 100%'
            : 'Event-Pokémon per Pokémon-rullning: ' + config.rate + '%';
          label.append(title, detail);
          const rate = document.createElement('input');
          rate.type = 'number'; rate.min = '0'; rate.max = '100'; rate.step = '0.1'; rate.value = String(config.rate);
          rate.setAttribute('aria-label', 'Sannolikhet för event-Pokémon i ' + config.label + ' per Pokémon-rullning');
          rate.style.width = '88px';
          rate.disabled = isRegionEvent;
          rate.addEventListener('change', async () => {
            if (!isPrivileged()) return alert('Endast admin/owner får ändra events.');
            const next = Number(rate.value);
            if (!Number.isFinite(next) || next < 0 || next > 100) return alert('Ange en chans mellan 0 och 100 %.');
            const nextTotal = activeRateTotal() + (config.active ? next - Number(config.rate) : 0);
            if (nextTotal > 100 && next > Number(config.rate)) {
              rate.value = String(config.rate);
              return alert('Aktiva event kan tillsammans ha högst 100 % spawnchans.');
            }
            const before = config.rate; config.rate = next;
            if (!(await persistEvent(key))) config.rate = before;
            renderEventControls();
          });
          const toggle = document.createElement('button');
          toggle.type = 'button'; toggle.className = 'btn ' + (config.active ? 'blue' : 'secondary');
          toggle.textContent = config.active ? 'Stäng av' : 'Starta';
          toggle.addEventListener('click', async () => {
            if (!isPrivileged()) return alert('Endast admin/owner får ändra events.');
            const nextTotal = activeRateTotal() + (config.active ? -Number(config.rate) : Number(config.rate));
            if (!config.active && nextTotal > 100) {
              return alert('Aktiva event kan tillsammans ha högst 100 % spawnchans. Sänk en annan aktiv chans först.');
            }
            const before = config.active; config.active = !before;
            const beforeStartsAt = config.startsAt;
            const beforeEndsAt = config.endsAt;
            config.startsAt = null;
            config.endsAt = null;
            if (!(await persistEvent(key))) {
              config.active = before;
              config.startsAt = beforeStartsAt;
              config.endsAt = beforeEndsAt;
            } else {
              pushEvent(config.label + (config.active ? ' startat globalt.' : ' avstängt globalt.'), config.active ? 'good' : 'info');
            }
            renderEventControls();
          });
          row.append(label, rate, toggle);
          host.appendChild(row);
        });
        const total = document.createElement('small');
        total.textContent = 'Aktiv sammanlagd spawnchans: ' + activeRateTotal().toFixed(1) + '% av 100%';
        total.style.fontWeight = '700';
        total.style.color = activeRateTotal() > 100 ? '#b52e2e' : '';
        host.appendChild(total);
        if (typeof window.renderEventCampaigns === 'function') {
          window.renderEventCampaigns(document.getElementById('adminCampaignCards'), true);
          window.renderEventCampaigns(document.getElementById('eventCampaignCards'));
        }
        window.dispatchEvent(new Event('game:events-updated'));
      }

      const campaignTextSignatures = new Map();
      function campaignEditorFor(key) {
        return document.querySelector('[data-campaign-editor="' + key + '"]');
      }
      function fillCampaignEditor(campaign, title, story, names) {
        const editor = campaignEditorFor(campaign.key);
        if (!editor || editor.dataset.dirty === 'true') return;
        editor.querySelector('h4').textContent = title;
        editor.querySelector('[data-campaign-title]').value = title;
        editor.querySelector('[data-campaign-story]').value = story;
        editor.querySelector('[data-campaign-names]').value = names.join('\\n');
      }
      function renderCampaignEditors() {
        const host = document.getElementById('campaignEditorHost');
        if (!host || typeof EVENT_CAMPAIGNS === 'undefined') return;
        host.replaceChildren();
        EVENT_CAMPAIGNS.forEach((campaign) => {
          const card = document.createElement('div');
          card.className = 'campaign-card';
          card.dataset.campaignEditor = campaign.key;
          const heading = document.createElement('h4');
          heading.textContent = campaign.title;
          const titleLabel = document.createElement('label');
          titleLabel.textContent = 'Eventtitel';
          const title = document.createElement('input');
          title.type = 'text';
          title.maxLength = 100;
          title.value = campaign.title;
          title.dataset.campaignTitle = '';
          title.style.width = '100%';
          titleLabel.appendChild(title);
          const storyLabel = document.createElement('label');
          storyLabel.textContent = 'Berättelsetext (max 8 000 tecken)';
          const story = document.createElement('textarea');
          story.rows = 7;
          story.maxLength = 8000;
          story.value = campaign.body;
          story.dataset.campaignStory = '';
          story.style.cssText = 'width:100%;resize:vertical;';
          storyLabel.appendChild(story);
          const namesLabel = document.createElement('label');
          namesLabel.textContent = campaign.cast.length + ' belöningsnamn, ett per rad';
          const names = document.createElement('textarea');
          names.rows = campaign.cast.length;
          names.maxLength = campaign.cast.length * 65;
          names.value = campaign.cast.map(([, name]) => name).join('\\n');
          names.dataset.campaignNames = '';
          names.style.cssText = 'width:100%;resize:vertical;';
          namesLabel.appendChild(names);
          const status = document.createElement('div');
          status.className = 'campaign-save-status';
          status.setAttribute('role', 'status');
          const save = document.createElement('button');
          save.type = 'button';
          save.className = 'btn blue';
          save.textContent = 'Spara text';
          [title, story, names].forEach((input) => input.addEventListener('input', () => { card.dataset.dirty = 'true'; }));
          save.addEventListener('click', async () => {
            if (!isPrivileged()) { status.textContent = 'Endast admin/owner får ändra kampanjtext.'; return; }
            const campaignTitle = title.value.trim();
            const storyText = story.value.trim();
            const characterNames = names.value.split('\\n').map((name) => name.trim());
            if (!campaignTitle || campaignTitle.length > 100 || storyText.length > 8000
                || characterNames.length !== campaign.cast.length || characterNames.some((name) => !name || name.length > 60)) {
              status.textContent = 'Ange en titel och exakt ' + campaign.cast.length + ' belöningsnamn (max 60 tecken vardera).';
              return;
            }
            const client = window.supabaseGameClient;
            if (!client) { status.textContent = 'Supabase är inte anslutet. Texten sparades inte.'; return; }
            save.disabled = true;
            status.textContent = 'Sparar kampanjtext…';
            const row = {
              campaign_key: campaign.key,
              title: campaignTitle,
              story_text: storyText,
              character_names: characterNames,
              updated_at: new Date().toISOString()
            };
            const { error } = await client.from('event_campaign_texts').upsert(row, { onConflict: 'campaign_key' });
            save.disabled = false;
            if (error) {
              console.error('Kampanjtext kunde inte sparas:', error);
              status.textContent = 'Texten sparades inte: ' + error.message + '. Kontrollera event-campaign-texts.sql och adminrollen.';
              return;
            }
            window.applyEventCampaignText(row);
            campaignTextSignatures.set(campaign.key, JSON.stringify(row));
            card.dataset.dirty = 'false';
            status.textContent = 'Kampanjtexten sparades och delas nu med alla spelare.';
            heading.textContent = campaignTitle;
          });
          card.append(heading, titleLabel, storyLabel, namesLabel, save, status);
          host.appendChild(card);
        });
      }
      async function loadCampaignTexts() {
        const client = window.supabaseGameClient;
        if (!client) return;
        const { data, error } = await client.from('event_campaign_texts')
          .select('campaign_key, title, story_text, character_names')
          .limit(10);
        if (error) {
          console.error('Eventtexter kunde inte hämtas:', error.message);
          document.querySelectorAll('.campaign-save-status').forEach((status) => {
            if (!status.textContent) status.textContent = 'Kör supabase/event-campaign-texts.sql för att aktivera delade eventtexter.';
          });
          return;
        }
        (data || []).forEach((row) => {
          const signature = JSON.stringify(row);
          if (campaignTextSignatures.get(row.campaign_key) === signature) return;
          if (typeof window.applyEventCampaignText === 'function') window.applyEventCampaignText(row);
          campaignTextSignatures.set(row.campaign_key, signature);
          const campaign = EVENT_CAMPAIGNS.find((item) => item.key === row.campaign_key);
          if (campaign) fillCampaignEditor(campaign, row.title, row.story_text || '', Array.isArray(row.character_names) ? row.character_names : []);
        });
      }

      async function loadEvents() {
        const client = window.supabaseGameClient;
        if (!client) return;
        const { data, error } = await client.from('game_events').select('event_key, active, rate, starts_at, ends_at').limit(300);
        if (error) { console.error('Events kunde inte läsas:', error.message); return; }
        let changed = false;
        (data || []).forEach((event) => {
          const config = EVENT_CONFIG[event.event_key];
          if (!config) return;
          const now = Date.now();
          const start = event.starts_at ? Date.parse(event.starts_at) : null;
          const end = event.ends_at ? Date.parse(event.ends_at) : null;
          const scheduled = Number.isFinite(start) || Number.isFinite(end);
          const active = scheduled
            ? (start === null || !Number.isFinite(start) || now >= start) && (end === null || !Number.isFinite(end) || now < end)
            : !!event.active;
          const rate = REGION_EVENTS.some((region) => region.key === event.event_key)
            ? 100
            : Number(event.rate);
          if (config.active !== active || Number(config.rate) !== rate) changed = true;
          config.active = active;
          config.startsAt = event.starts_at || null;
          config.endsAt = event.ends_at || null;
          if (Number.isFinite(rate)) config.rate = rate;
        });
        if (changed) renderEventControls();
      }

      const shinySlider = document.getElementById('shinyBoost');
      const shinyValue = document.getElementById('shinyBoostValue');
      const afkSlider = document.getElementById('afkMultiplier');
      const afkValue = document.getElementById('afkMultiplierValue');
      window.__pokemonShinyChance = 0.12;
      window.__pokemonAfkMultiplier = 2;
      async function saveShinyBoost(value) {
        if (!isPrivileged()) return alert('Endast admin/owner får ändra shiny boost.');
        const client = window.supabaseGameClient;
        if (!client) return alert('Supabase är inte anslutet. Shiny boost sparades inte.');
        const { error } = await client.from('game_settings').upsert({ setting_key: 'shiny_chance', setting_value: Number(value), updated_at: new Date().toISOString() }, { onConflict: 'setting_key' });
        if (error) { console.error(error); alert('Kunde inte spara shiny boost. Kör game-events SQL igen.'); return; }
        window.__pokemonShinyChance = Number(value) / 100;
        if (shinyValue) shinyValue.textContent = Number(value) + '%';
        pushEvent('Global shiny-chans ändrad till ' + value + '%.', 'good');
      }
      shinySlider.addEventListener('input', () => { shinyValue.textContent = shinySlider.value + '%'; });
      shinySlider.addEventListener('change', () => { void saveShinyBoost(shinySlider.value); });
      async function loadShinyBoost() {
        const client = window.supabaseGameClient;
        if (!client) return;
        const { data, error } = await client.from('game_settings').select('setting_value').eq('setting_key', 'shiny_chance').maybeSingle();
        if (error) { console.error('Shiny boost kunde inte läsas:', error.message); return; }
        const value = Number(data?.setting_value);
        if (Number.isFinite(value) && value >= 0 && value <= 100) {
          window.__pokemonShinyChance = value / 100;
          shinySlider.value = String(value);
          shinyValue.textContent = value + '%';
        }
      }

      async function saveAfkMultiplier(value) {
        if (!isPrivileged()) return alert('Endast admin/owner får ändra AFK-hastigheten.');
        const multiplier = Math.max(1, Math.min(3, Number(value) || 2));
        const client = window.supabaseGameClient;
        if (!client) return alert('Supabase är inte anslutet. AFK-hastigheten sparades inte.');
        const { error } = await client.from('game_settings').upsert({ setting_key: 'afk_multiplier', setting_value: multiplier, updated_at: new Date().toISOString() }, { onConflict: 'setting_key' });
        if (error) { console.error(error); alert('Kunde inte spara AFK-hastigheten. Kör supabase/gameplay-systems.sql.'); return; }
        window.__pokemonAfkMultiplier = multiplier;
        if (afkValue) afkValue.textContent = multiplier + '×';
        pushEvent('AFK-hastigheten ändrades till ' + multiplier + '×.', 'good');
      }
      afkSlider.addEventListener('input', () => { if (afkValue) afkValue.textContent = afkSlider.value + '×'; });
      afkSlider.addEventListener('change', () => { void saveAfkMultiplier(afkSlider.value); });
      async function loadAfkMultiplier() {
        const client = window.supabaseGameClient;
        if (!client) return;
        const { data, error } = await client.from('game_settings').select('setting_value').eq('setting_key', 'afk_multiplier').maybeSingle();
        if (error) { console.error('AFK-hastigheten kunde inte läsas:', error.message); return; }
        const value = Number(data?.setting_value);
        if (Number.isFinite(value) && value >= 1 && value <= 3) {
          window.__pokemonAfkMultiplier = value;
          if (afkSlider) afkSlider.value = String(value);
          if (afkValue) afkValue.textContent = value + '×';
        }
      }

      async function saveAnnouncement(value) {
        if (!isPrivileged()) return alert('Endast admin/owner kan skicka globalt meddelande.');
        const client = window.supabaseGameClient;
        if (!client) return alert('Supabase är inte anslutet. Meddelandet skickades inte.');
        const message = String(value || '').trim().slice(0, 500);
        const author = String(currentUser || 'Admin').trim().slice(0, 40);
        const { error } = await client.from('game_announcements').upsert({ id: 1, message, author_username: message ? author : '', updated_at: new Date().toISOString() }, { onConflict: 'id' });
        if (error) { console.error(error); alert('Meddelandet skickades inte. Kontrollera game_announcements-tabellen/RLS.'); return; }
        await loadAnnouncement();
      }
      async function loadAnnouncement() {
        const client = window.supabaseGameClient;
        if (!client) return;
        const { data, error } = await client.from('game_announcements').select('message, author_username').eq('id', 1).maybeSingle();
        if (error) { console.error('Globalt meddelande kunde inte hämtas:', error.message); return; }
        const text = String(data?.message || '').trim();
        const author = String(data?.author_username || 'Admin').trim();
        globalBanner.textContent = text ? '📢 ' + author + ': ' + text : '';
        globalBanner.style.display = text ? 'block' : 'none';
        const input = document.getElementById('adminMessage');
        if (input && document.activeElement !== input) input.value = text;
      }
      document.addEventListener('click', (event) => {
        const button = event.target.closest('#sendMessage, #clearMessage');
        if (!button) return;
        event.preventDefault(); event.stopImmediatePropagation();
        const input = document.getElementById('adminMessage');
        if (button.id === 'clearMessage') { if (input) input.value = ''; void saveAnnouncement(''); }
        else void saveAnnouncement(input?.value || '');
      }, true);

      // Event-only creatures are not permitted through the manual admin spawn
      // control unless the corresponding event is active.
      document.addEventListener('click', (event) => {
        const button = event.target.closest('#spawnPokemon');
        if (!button) return;
        if (!currentUser) { event.preventDefault(); event.stopImmediatePropagation(); alert('Logga in på kontot som ska få Pokémonen först.'); return; }
        if (!isPrivileged()) { event.preventDefault(); event.stopImmediatePropagation(); alert('Endast admin/owner kan spawna Pokémon.'); return; }
        const amount = Number(document.getElementById('spawnCount')?.value || 1);
        if (!Number.isInteger(amount) || amount < 1 || amount > 100) {
          event.preventDefault(); event.stopImmediatePropagation(); alert('Ange ett heltal mellan 1 och 100 Pokémon.');
          return;
        }
        const query = String(document.getElementById('spawnSearch')?.value || '').trim().toLowerCase();
        const chosen = mons.find((monster) => monster.n.toLowerCase() === query || String(monster.id).toLowerCase() === query);
        if (chosen?.eventSpawnOnly && !EVENT_CONFIG[chosen.event]?.active) {
          event.preventDefault(); event.stopImmediatePropagation(); alert('Starta ' + EVENT_CONFIG[chosen.event].label + ' först.');
          return;
        }
        if (chosen?.event && EVENT_CONFIG[chosen.event] && !EVENT_CONFIG[chosen.event].active) {
          event.preventDefault(); event.stopImmediatePropagation(); alert('Starta ' + EVENT_CONFIG[chosen.event].label + ' först.');
        }
      }, true);

      renderEventControls();
      renderCampaignEditors();
      let loaded = false;
      setInterval(() => {
        if (!window.supabaseGameClient) return;
        if (!loaded) { loaded = true; void loadEvents(); void loadAnnouncement(); void loadShinyBoost(); void loadAfkMultiplier(); void loadCampaignTexts(); }
      }, 400);
      setInterval(() => { if (loaded) { void loadEvents(); void loadAnnouncement(); void loadCampaignTexts(); } }, 5000);
    })();
  `;

  const scriptClose = html.lastIndexOf('</script>');
  if (scriptClose !== -1 && !html.includes('installAdminFeatures')) {
    html = html.slice(0, scriptClose) + adminFeaturesScript + '\n' + html.slice(scriptClose);
  }

  if (!html.includes('supabase-auth.js')) {
    html = html.replace('</body>', '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>\n<script src="/supabase-auth.js"></script>\n</body>');
  }
  res.set('Cache-Control', 'no-store');
  res.type('html').send(html);
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Server listening on port ${port}`);
});
