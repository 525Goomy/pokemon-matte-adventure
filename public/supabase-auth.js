(async function connectSupabaseAuth() {
  const byId = (id) => document.getElementById(id);
  const message = (text, type = 'info') => {
    if (typeof window.pushEvent === 'function') window.pushEvent(text, type);
    else window.alert(text);
  };
  const normalizeUsername = (value = '') =>
    String(value).trim().replace(/\s+/g, ' ').replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 24);
  const hiddenEmailFor = (username) => `${normalizeUsername(username).toLowerCase()}@pokemonmatte.local`;

  function replaceButton(id, handler) {
    const oldButton = byId(id);
    if (!oldButton || !oldButton.parentNode) return;
    const newButton = oldButton.cloneNode(true);
    oldButton.parentNode.replaceChild(newButton, oldButton);
    newButton.addEventListener('click', handler);
  }

  function fallbackLeaderboardRows() {
    try {
      return JSON.parse(localStorage.getItem('pokemon_matte_world_board_v1') || '[]');
    } catch (error) {
      return [];
    }
  }

  function leaderboardComparator(a, b) {
    if (Number(b.money || 0) !== Number(a.money || 0)) return Number(b.money || 0) - Number(a.money || 0);
    if (Number(b.playSeconds || 0) !== Number(a.playSeconds || 0)) return Number(b.playSeconds || 0) - Number(a.playSeconds || 0);
    return Number(b.caught || 0) - Number(a.caught || 0);
  }

  function setLeaderboardCache(rows) {
    window.__pokemonLeaderboardCache = Array.isArray(rows) ? rows : [];
    try {
      localStorage.setItem('pokemon_matte_world_board_v1', JSON.stringify(window.__pokemonLeaderboardCache));
    } catch (error) {}
  }

  function getLeaderboardCache() {
    if (Array.isArray(window.__pokemonLeaderboardCache) && window.__pokemonLeaderboardCache.length) {
      return window.__pokemonLeaderboardCache.slice();
    }
    const fallback = fallbackLeaderboardRows();
    window.__pokemonLeaderboardCache = fallback;
    return fallback.slice();
  }

  function hydrateLeaderboardRows(rows) {
    return (rows || []).map((entry) => ({
      name: entry.username || entry.name || 'Spelare',
      userId: entry.user_id || entry.userId || null,
      money: Number(entry.money || 0),
      playSeconds: Number(entry.play_seconds || entry.playSeconds || 0),
      caught: Number(entry.caught || 0)
    })).sort(leaderboardComparator);
  }

  window.getLeaderboardRows = function getLeaderboardRows() {
    return getLeaderboardCache().slice().sort(leaderboardComparator);
  };

  window.renderLeaderBoard = async function renderLeaderBoard() {
    const client = window.supabaseGameClient;
    const list = byId('leaderboardList');
    if (!list) return;

    if (client) {
      try {
        const { data, error } = await client.from('leaderboard').select('user_id, username, money, play_seconds, caught').limit(1000);
        if (!error && Array.isArray(data)) {
          const rows = hydrateLeaderboardRows(data);
          setLeaderboardCache(rows);
          const activeTab = document.querySelector('.leaderboard-tab.active');
          const board = activeTab ? activeTab.dataset.board : 'money';
          const theList = rows.slice(0, 10);
          list.innerHTML = theList.map((entry, index) => {
            const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`;
            const currentName = (byId('currentUser') && byId('currentUser').textContent || '').trim();
            const selected = currentName && entry.name === currentName ? ' top' : '';
            const value = board === 'money'
              ? `${entry.money} 💰`
              : board === 'time'
                ? `${Math.floor((entry.playSeconds || 0) / 60)}m`
                : `${entry.caught} Poké`;
            return `
              <div class="leaderboard-row${selected}">
                <div>${medal}</div>
                <div>${entry.name}</div>
                <div>${value}</div>
              </div>
            `;
          }).join('');
          return;
        }
      } catch (error) {
        console.error('Kunde inte läsa leaderboard från Supabase:', error);
      }
    }

    const rows = getLeaderboardCache();
    const theList = rows.slice(0, 10);
    list.innerHTML = theList.map((entry, index) => {
      const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`;
      const currentName = (byId('currentUser') && byId('currentUser').textContent || '').trim();
      const selected = currentName && entry.name === currentName ? ' top' : '';
      const value = `${Number(entry.money || 0)} 💰`;
      return `
        <div class="leaderboard-row${selected}">
          <div>${medal}</div>
          <div>${entry.name}</div>
          <div>${value}</div>
        </div>
      `;
    }).join('');
  };

  window.updateLeaderboardFromCurrent = function updateLeaderboardFromCurrent() {
    const client = window.supabaseGameClient;
    const currentName = (byId('currentUser') && byId('currentUser').textContent || '').trim();
    if (!client || !currentName || typeof window.getPlayerSave !== 'function') return;

    const save = window.getPlayerSave();
    const payload = {
      user_id: window.supabaseGameUserId || window.__supabaseUserId || null,
      username: currentName,
      money: Math.max(0, Math.floor(Number(save.money) || 0)),
      play_seconds: Math.max(0, Math.floor(Number(save.playSeconds) || 0)),
      caught: Math.max(0, Math.floor(Number(save.caught) || 0)),
      updated_at: new Date().toISOString()
    };
    if (!payload.user_id) return;

    client.from('leaderboard').upsert(payload, { onConflict: 'user_id' }).then(({ error }) => {
      if (error) {
        console.error('Kunde inte spara leaderboard:', error.message);
        return;
      }
      window.renderLeaderBoard();
    }).catch((error) => {
      console.error('Kunde inte uppdatera leaderboard:', error);
    });
  };

  window.seedWorldBoard = function seedWorldBoard() {
    if (window.supabaseGameClient) return;
    const existing = fallbackLeaderboardRows();
    if (existing.length) return;
    const seeds = [
      { name: 'Nora', money: 22000, playSeconds: 7200, caught: 318 },
      { name: 'Kai', money: 19000, playSeconds: 5800, caught: 280 },
      { name: 'Ava', money: 18000, playSeconds: 5400, caught: 265 },
      { name: 'Leo', money: 16000, playSeconds: 4900, caught: 242 },
      { name: 'Milo', money: 14500, playSeconds: 4700, caught: 210 }
    ];
    setLeaderboardCache(seeds);
  };

  window.refreshSharedLeaderboard = async function refreshSharedLeaderboard() {
    await window.renderLeaderBoard();
  };

  try {
    const configResponse = await fetch('/api/config', { cache: 'no-store' });
    if (!configResponse.ok) throw new Error('Render kunde inte läsa Supabase-konfigurationen.');
    const config = await configResponse.json();
    if (!config.supabaseUrl || !config.supabaseKey) {
      throw new Error('Supabase saknar konfiguration. Kontrollera SUPABASE_URL och SUPABASE_ANON_KEY i Render.');
    }
    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      throw new Error('Supabase-biblioteket kunde inte laddas.');
    }

    const client = window.supabase.createClient(config.supabaseUrl, config.supabaseKey);
    window.supabaseGameClient = client;
    let authUser = null;
    let authRole = 'player';
    let authUsername = '';
    let inventoryRevision = 0;
    let inventoryFingerprint = null;
    let syncedInventorySnapshot = { regular: {}, shiny: {} };
    let inventorySyncTimer = null;
    let inventorySyncPromise = null;
    let gameSaveSyncTimer = null;
    let gameSaveSyncPromise = null;
    let gameSaveSyncAgain = false;
    let lastSurpriseTradeResult = '';
    let surpriseTradeQueueActive = false;
    const cloneInventory = (value) => Object.fromEntries(
      Object.entries(value || {}).map(([id, count]) => [id, Math.max(0, Number(count) || 0)]).filter(([, count]) => count > 0)
    );
    const inventoryFingerprintOf = (regular, shiny) => JSON.stringify([
      Object.entries(regular || {}).sort(([a], [b]) => a.localeCompare(b)),
      Object.entries(shiny || {}).sort(([a], [b]) => a.localeCompare(b))
    ]);
    function rebaseInventory(remote, local, base) {
      const merged = { regular: cloneInventory(remote.regular), shiny: cloneInventory(remote.shiny) };
      ['regular', 'shiny'].forEach((kind) => {
        const ids = new Set([
          ...Object.keys(base[kind] || {}),
          ...Object.keys(local[kind] || {})
        ]);
        ids.forEach((id) => {
          const delta = Number(local[kind]?.[id] || 0) - Number(base[kind]?.[id] || 0);
          const next = Number(merged[kind][id] || 0) + delta;
          if (next > 0) merged[kind][id] = next;
          else delete merged[kind][id];
        });
      });
      return merged;
    }

    async function syncPokemonInventoryNow() {
      if (window.__suppressPokemonInventorySync || !authUser || !window.getPlayerSave) return false;
      if (inventorySyncTimer) {
        clearTimeout(inventorySyncTimer);
        inventorySyncTimer = null;
      }
      if (inventorySyncPromise) {
        const synced = await inventorySyncPromise;
        if (!synced) return false;
        const current = window.getPlayerSave();
        if (inventoryFingerprintOf(current.inventory, current.shinyInventory) !== inventoryFingerprint) {
          return syncPokemonInventoryNow();
        }
        return true;
      }

      const save = window.getPlayerSave();
      const localInventory = {
        regular: cloneInventory(save.inventory),
        shiny: cloneInventory(save.shinyInventory)
      };
      const baseInventory = syncedInventorySnapshot;
      inventorySyncPromise = client.rpc('save_my_pokemon_inventory', {
        p_regular: localInventory.regular,
        p_shiny: localInventory.shiny,
        p_expected_revision: inventoryRevision
      }).then(({ data, error }) => {
        if (error) throw error;
        if (!data || !Number.isFinite(Number(data.revision))) throw new Error('Supabase returnerade ingen inventeringsversion.');
        inventoryRevision = Number(data.revision);
        syncedInventorySnapshot = {
          regular: cloneInventory(data.regular),
          shiny: cloneInventory(data.shiny)
        };
        inventoryFingerprint = inventoryFingerprintOf(syncedInventorySnapshot.regular, syncedInventorySnapshot.shiny);
        if (data.conflict && typeof window.replacePlayerInventory === 'function') {
          const current = window.getPlayerSave();
          const currentInventory = {
            regular: cloneInventory(current.inventory),
            shiny: cloneInventory(current.shinyInventory)
          };
          const rebased = rebaseInventory(syncedInventorySnapshot, currentInventory, baseInventory);
          window.__suppressPokemonInventorySync = true;
          window.replacePlayerInventory(rebased.regular, rebased.shiny);
          window.__suppressPokemonInventorySync = false;
          window.schedulePokemonInventorySync();
        }
        return true;
      }).catch((error) => {
        window.__suppressPokemonInventorySync = false;
        console.error('Kunde inte synka Pokémon-lagret:', error);
        const status = byId('onlineTradeStatus');
        if (status) status.textContent = `Onlinebyten är inte redo: ${error.message}. Kör supabase/christmas-trades.sql.`;
        return false;
      }).finally(() => {
        inventorySyncPromise = null;
        if (authUser && !window.__suppressPokemonInventorySync && window.getPlayerSave) {
          const current = window.getPlayerSave();
          if (inventoryFingerprintOf(current.inventory, current.shinyInventory) !== inventoryFingerprint) {
            window.schedulePokemonInventorySync();
          }
        }
      });
      return inventorySyncPromise;
    }

    window.syncPokemonInventoryNow = syncPokemonInventoryNow;

    async function syncGameSaveNow() {
      if (!authUser || !window.getPlayerSave) return false;
      if (gameSaveSyncPromise) {
        gameSaveSyncAgain = true;
        return gameSaveSyncPromise;
      }
      gameSaveSyncPromise = (async () => {
        let saved = false;
        do {
          gameSaveSyncAgain = false;
          const save = window.getPlayerSave() || {};
          const payload = JSON.parse(JSON.stringify(save));
          delete payload.password;
          payload.extensions = { ...(payload.extensions || {}), gameplay: window.getGameplayExtensions?.() || {} };
          const { error } = await client.from('player_game_saves').upsert({
            user_id: authUser.id,
            save_data: payload,
            updated_at: new Date().toISOString()
          }, { onConflict: 'user_id' });
          if (error) {
            console.error('Speldata kunde inte sparas i molnet:', error);
            return false;
          }
          saved = true;
        } while (gameSaveSyncAgain && authUser);
        return saved;
      })().finally(() => { gameSaveSyncPromise = null; });
      return gameSaveSyncPromise;
    }

    window.syncGameSaveNow = syncGameSaveNow;
    window.scheduleGameSaveSync = function scheduleGameSaveSync() {
      if (!authUser || window.__suppressPokemonInventorySync || gameSaveSyncTimer) return;
      gameSaveSyncTimer = setTimeout(() => {
        gameSaveSyncTimer = null;
        void syncGameSaveNow();
      }, 5000);
    };

    window.schedulePokemonInventorySync = function schedulePokemonInventorySync() {
      if (window.__suppressPokemonInventorySync || !authUser) return;
      if (!window.getPlayerSave) return;
      const save = window.getPlayerSave();
      const currentFingerprint = inventoryFingerprintOf(save.inventory, save.shinyInventory);
      if (currentFingerprint === inventoryFingerprint || inventorySyncTimer) return;
      inventorySyncTimer = setTimeout(() => { void syncPokemonInventoryNow(); }, 500);
    };

    async function refreshPokemonInventory() {
      const { data, error } = await client.rpc('load_my_pokemon_inventory');
      if (error) throw error;
      if (!data || !Number.isFinite(Number(data.revision))) throw new Error('Supabase returnerade inget Pokémon-lager.');
      inventoryRevision = Number(data.revision);
      if (!data.has_inventory) {
        const save = window.getPlayerSave ? window.getPlayerSave() : {};
        const { data: initialized, error: initError } = await client.rpc('save_my_pokemon_inventory', {
          p_regular: save.inventory || {},
          p_shiny: save.shinyInventory || {},
          p_expected_revision: inventoryRevision
        });
        if (initError) throw initError;
        inventoryRevision = Number(initialized.revision);
        data.regular = initialized.regular;
        data.shiny = initialized.shiny;
      }
      syncedInventorySnapshot = {
        regular: cloneInventory(data.regular),
        shiny: cloneInventory(data.shiny)
      };
      inventoryFingerprint = inventoryFingerprintOf(syncedInventorySnapshot.regular, syncedInventorySnapshot.shiny);
      window.__suppressPokemonInventorySync = true;
      if (typeof window.replacePlayerInventory === 'function') {
        window.replacePlayerInventory(data.regular, data.shiny);
      }
      window.__suppressPokemonInventorySync = false;
      return true;
    }
    window.refreshSupabasePokemonInventory = refreshPokemonInventory;

    async function pollPokemonInventory() {
      if (!authUser || !window.getPlayerSave) return;
      const save = window.getPlayerSave();
      const observedFingerprint = inventoryFingerprintOf(save.inventory, save.shinyInventory);
      if (observedFingerprint !== inventoryFingerprint) return;
      const { data, error } = await client.rpc('load_my_pokemon_inventory');
      if (error) {
        console.error('Kunde inte uppdatera Pokémon-lagret:', error.message);
        return;
      }
      const current = window.getPlayerSave();
      if (inventoryFingerprintOf(current.inventory, current.shinyInventory) !== observedFingerprint) return;
      if (!data || Number(data.revision) <= inventoryRevision) return;
      inventoryRevision = Number(data.revision);
      syncedInventorySnapshot = {
        regular: cloneInventory(data.regular),
        shiny: cloneInventory(data.shiny)
      };
      inventoryFingerprint = inventoryFingerprintOf(syncedInventorySnapshot.regular, syncedInventorySnapshot.shiny);
      window.__suppressPokemonInventorySync = true;
      if (typeof window.replacePlayerInventory === 'function') {
        window.replacePlayerInventory(syncedInventorySnapshot.regular, syncedInventorySnapshot.shiny);
      }
      window.__suppressPokemonInventorySync = false;
    }

    function renderSurpriseTradeState(offer) {
      const status = byId('surpriseTradeStatus');
      const cancel = byId('cancelSurpriseTrade');
      if (!status || !cancel) return;
      surpriseTradeQueueActive = Boolean(offer && offer.status === 'waiting');
      const join = byId('joinSurpriseTrade');
      if (join) join.disabled = !authUser || surpriseTradeQueueActive;

      if (!offer) {
        status.textContent = authUser ? 'Välj en Pokémon och sök en Surprise Trade.' : 'Logga in för att köa till en Surprise Trade.';
        cancel.disabled = true;
      } else if (offer.status === 'waiting') {
        const name = window.getPokemonName ? window.getPokemonName(offer.offered_pokemon_id) : offer.offered_pokemon_id;
        status.textContent = `Söker en tränare… ${offer.offered_shiny ? '✨ Shiny ' : ''}${name} är reserverad. Du kan avbryta när som helst.`;
        cancel.disabled = false;
      } else if (offer.status === 'matched') {
        const name = window.getPokemonName ? window.getPokemonName(offer.received_pokemon_id) : offer.received_pokemon_id;
        status.textContent = `🎉 Surprise Trade klar med ${offer.partner_username}! Du fick ${offer.received_shiny ? '✨ Shiny ' : ''}${name}.`;
        cancel.disabled = true;
      } else {
        status.textContent = 'Sökningen avbröts. Din Pokémon har lagts tillbaka i inventory.';
        cancel.disabled = true;
      }
    }

    async function refreshSurpriseTradeStatus() {
      if (!authUser) {
        renderSurpriseTradeState(null);
        return;
      }
      const { data, error } = await client.from('surprise_trade_queue')
        .select('id, offered_pokemon_id, offered_shiny, received_pokemon_id, received_shiny, partner_username, status')
        .eq('user_id', authUser.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) {
        console.error('Surprise Trade-status kunde inte hämtas:', error);
        const status = byId('surpriseTradeStatus');
        if (status) status.textContent = `Surprise Trade är inte aktiverad. Kör supabase/surprise-trade.sql efter christmas-trades.sql.`;
        return;
      }
      const key = data ? `${data.id}:${data.status}` : '';
      if (data && data.status === 'matched' && key !== lastSurpriseTradeResult) {
        try {
          await refreshPokemonInventory();
          lastSurpriseTradeResult = key;
        } catch (refreshError) {
          console.error('Pokémon-lagret kunde inte uppdateras efter Surprise Trade:', refreshError);
        }
      }
      renderSurpriseTradeState(data);
    }

    async function joinSurpriseTrade() {
      const status = byId('surpriseTradeStatus');
      if (!authUser) {
        if (status) status.textContent = 'Logga in först för att söka en Surprise Trade.';
        return;
      }
      const selected = (byId('onlineTradeGive') && byId('onlineTradeGive').value || '').split('|');
      if (!selected[0]) {
        if (status) status.textContent = 'Välj först en Pokémon i listan under Surprise Trade.';
        return;
      }
      const button = byId('joinSurpriseTrade');
      if (button) button.disabled = true;
      if (status) status.textContent = 'Kontrollerar och reserverar din Pokémon…';
      try {
        if (!await syncPokemonInventoryNow()) return;
        const { data, error } = await client.rpc('join_surprise_trade', {
          p_pokemon_id: selected[0],
          p_is_shiny: selected[1] === '1'
        });
        if (error) throw error;
        await refreshPokemonInventory();
        if (data && data.status === 'matched') {
          lastSurpriseTradeResult = `${data.queue_id}:matched`;
          renderSurpriseTradeState({
            id: data.queue_id,
            status: data.status,
            received_pokemon_id: data.received_pokemon_id,
            received_shiny: data.received_shiny,
            partner_username: data.partner_username
          });
        } else {
          await refreshSurpriseTradeStatus();
        }
      } catch (error) {
        console.error('Surprise Trade misslyckades:', error);
        if (status) status.textContent = `Kunde inte starta Surprise Trade: ${error.message}`;
      } finally {
        if (button) button.disabled = !authUser || surpriseTradeQueueActive;
      }
    }

    async function cancelSurpriseTrade() {
      const status = byId('surpriseTradeStatus');
      if (!authUser) return;
      const button = byId('cancelSurpriseTrade');
      if (button) button.disabled = true;
      try {
        const { data, error } = await client.rpc('cancel_surprise_trade');
        if (error) throw error;
        if (data && data.status === 'cancelled') await refreshPokemonInventory();
        await refreshSurpriseTradeStatus();
      } catch (error) {
        console.error('Surprise Trade kunde inte avbrytas:', error);
        if (status) status.textContent = `Kunde inte avbryta sökningen: ${error.message}`;
        if (button) button.disabled = false;
      }
    }

    function claimRegionalTradeProgress(tradeId, receivedPokemonId) {
      if (!authUser || !window.REGION_EVENTS?.length || typeof window.bumpRegionalTradeProgress !== 'function') return;
      const id = String(tradeId);
      const storageKey = 'pokemon-region-trade-claims:' + authUser.id;
      let seen = [];
      try { seen = JSON.parse(localStorage.getItem(storageKey) || '[]'); } catch (error) { seen = []; }
      if (!Array.isArray(seen) || seen.includes(id)) return;
      const numericId = Number(receivedPokemonId);
      const region = window.REGION_EVENTS.find((item) => Number.isFinite(numericId) && numericId >= item.min && numericId <= item.max);
      if (!region) return;
      seen.push(id);
      try { localStorage.setItem(storageKey, JSON.stringify(seen.slice(-500))); } catch (error) { console.warn('Tradehistoriken kunde inte sparas lokalt:', error); }
      window.bumpRegionalTradeProgress(region.key);
    }

    async function loadTradeInbox() {
      if (!authUser) return;
      const host = byId('onlineTradeInbox');
      const outbox = byId('onlineTradeOutbox');
      if (!host || !outbox) return;
      const { data, error } = await client.from('christmas_trades')
        .select('id, sender_name, offered_pokemon_id, offered_shiny, requested_pokemon_id, requested_shiny, status, created_at')
        .eq('recipient_id', authUser.id)
        .order('created_at', { ascending: false })
        .limit(30);
      if (error) {
        console.error('Bytesförslag kunde inte hämtas:', error);
        host.textContent = `Kunde inte läsa bytesförslag: ${error.message}. Kör supabase/christmas-trades.sql.`;
        return;
      }
      host.replaceChildren();
      (data || []).forEach((offer) => {
        const row = document.createElement('div');
        row.className = 'trade-offer';
        const description = document.createElement('div');
        const offered = `${offer.offered_shiny ? '✨ Shiny ' : ''}${window.getPokemonName ? window.getPokemonName(offer.offered_pokemon_id) : offer.offered_pokemon_id}`;
        const requested = `${offer.requested_shiny ? '✨ Shiny ' : ''}${window.getPokemonName ? window.getPokemonName(offer.requested_pokemon_id) : offer.requested_pokemon_id}`;
        const statusLabels = { pending: 'Väntar på ditt svar', accepted: 'Genomfört', declined: 'Avböjt', cancelled: 'Avbrutet' };
        description.textContent = `${offer.sender_name}: du får ${offered}, du lämnar ${requested} · ${statusLabels[offer.status] || offer.status}.`;
        row.appendChild(description);
        if (offer.status === 'accepted') claimRegionalTradeProgress(offer.id, offer.offered_pokemon_id);
        if (offer.status === 'pending') {
          const accept = document.createElement('button');
          accept.type = 'button';
          accept.className = 'btn blue';
          accept.textContent = 'Bekräfta och byt';
          accept.addEventListener('click', () => {
            const confirmed = window.confirm(`Bekräfta samma bytesförslag? Du får ${offered} och lämnar ${requested}.`);
            if (confirmed) void respondToTrade(offer.id, 'accept', offer.offered_pokemon_id);
          });
          const decline = document.createElement('button');
          decline.type = 'button';
          decline.className = 'btn secondary';
          decline.textContent = 'Tacka nej';
          decline.addEventListener('click', () => { void respondToTrade(offer.id, 'decline'); });
          row.append(accept, decline);
        }
        host.appendChild(row);
      });
      if (!data || !data.length) host.textContent = 'Ingen tradehistorik ännu.';

      const { data: sent, error: sentError } = await client.from('christmas_trades')
        .select('id, recipient_name, offered_pokemon_id, offered_shiny, requested_pokemon_id, requested_shiny, status, created_at')
        .eq('sender_id', authUser.id)
        .order('created_at', { ascending: false })
        .limit(30);
      if (sentError) {
        console.error('Skickade bytesförslag kunde inte hämtas:', sentError);
        outbox.textContent = `Kunde inte läsa skickade byten: ${sentError.message}`;
        return;
      }
      outbox.replaceChildren();
      (sent || []).forEach((offer) => {
        const row = document.createElement('div');
        row.className = 'trade-offer';
        const offered = `${offer.offered_shiny ? '✨ Shiny ' : ''}${window.getPokemonName ? window.getPokemonName(offer.offered_pokemon_id) : offer.offered_pokemon_id}`;
        const requested = `${offer.requested_shiny ? '✨ Shiny ' : ''}${window.getPokemonName ? window.getPokemonName(offer.requested_pokemon_id) : offer.requested_pokemon_id}`;
        const label = document.createElement('span');
        label.textContent = `Till ${offer.recipient_name}: du erbjuder ${offered}, du får ${requested} · ${offer.status}`;
        if (offer.status === 'accepted') claimRegionalTradeProgress(offer.id, offer.requested_pokemon_id);
        row.appendChild(label);
        if (offer.status === 'pending') {
          const cancel = document.createElement('button');
          cancel.type = 'button';
          cancel.className = 'btn secondary';
          cancel.textContent = 'Avbryt';
          cancel.addEventListener('click', () => { void respondToTrade(offer.id, 'cancel'); });
          row.appendChild(cancel);
        }
        outbox.appendChild(row);
      });
      if (!sent || !sent.length) outbox.textContent = 'Du har inte skickat några bytesförslag.';
    }

    async function respondToTrade(tradeId, action, receivedPokemonId = null) {
      const status = byId('onlineTradeStatus');
      if (!authUser) {
        if (status) status.textContent = 'Logga in för att hantera byten.';
        return;
      }
      const synced = await syncPokemonInventoryNow();
      if (!synced) return;
      const { error } = await client.rpc('respond_to_christmas_trade', {
        p_trade_id: tradeId,
        p_action: action
      });
      if (error) {
        if (status) status.textContent = `Bytet misslyckades: ${error.message}`;
        return;
      }
      if (action === 'accept' || action === 'cancel') await refreshPokemonInventory();
      if (action === 'accept') claimRegionalTradeProgress(tradeId, receivedPokemonId);
      if (status) status.textContent = action === 'accept'
        ? 'Bytet genomfört!'
        : action === 'cancel' ? 'Bytesförslaget avbröts och Pokémonen återlämnades.' : 'Bytesförslaget avböjt.';
      await loadTradeInbox();
    }

    async function sendChristmasTrade() {
      const status = byId('onlineTradeStatus');
      if (!authUser) {
        if (status) status.textContent = 'Logga in för att skicka bytesförslag.';
        return;
      }
      const selected = (byId('onlineTradeGive') && byId('onlineTradeGive').value || '').split('|');
      const recipient = (byId('onlineTradeUser') && byId('onlineTradeUser').value || '').trim();
      const requestedText = (byId('onlineTradeWant') && byId('onlineTradeWant').value || '').trim();
      const requestedId = window.resolvePokemonId ? window.resolvePokemonId(requestedText) : null;
      if (!selected[0] || !recipient || !requestedId) {
        if (status) status.textContent = 'Välj Pokémon att erbjuda, skriv mottagarens tränarnamn och välj en önskad Pokémon ur listan.';
        return;
      }
      const offeredName = (window.getPokemonName ? window.getPokemonName(selected[0]) : selected[0]) + (selected[1] === '1' ? ' (Shiny)' : '');
      const requestedName = (window.getPokemonName ? window.getPokemonName(requestedId) : requestedId) + (byId('onlineTradeWantShiny')?.checked ? ' (Shiny)' : '');
      if (!window.confirm(`Skicka samma bytesförslag till ${recipient}? Du erbjuder ${offeredName} och vill få ${requestedName}. Pokémonen reserveras medan förslaget väntar.`)) return;
      if (!await syncPokemonInventoryNow()) return;
      const { data, error } = await client.rpc('send_christmas_trade', {
        p_recipient_username: recipient,
        p_offered_pokemon_id: selected[0],
        p_offered_shiny: selected[1] === '1',
        p_requested_pokemon_id: requestedId,
        p_requested_shiny: !!(byId('onlineTradeWantShiny') && byId('onlineTradeWantShiny').checked)
      });
      if (error) {
        if (status) status.textContent = `Bytesförslaget skickades inte: ${error.message}`;
        return;
      }
      try {
        await refreshPokemonInventory();
      } catch (refreshError) {
        console.error('Pokémon-lagret kunde inte uppdateras efter bytesförslaget:', refreshError);
        if (status) status.textContent = `Bytesförslaget skickades, men lagret kunde inte uppdateras: ${refreshError.message}`;
        return;
      }
      if (status) status.textContent = `Bytesförslag #${data} skickat till ${recipient}. Pokémonen är reserverad tills svaret kommer.`;
      if (byId('onlineTradeUser')) byId('onlineTradeUser').value = '';
      if (byId('onlineTradeWant')) byId('onlineTradeWant').value = '';
      if (byId('onlineTradeWantShiny')) byId('onlineTradeWantShiny').checked = false;
      await loadTradeInbox();
    }

    async function getProfile(userId) {
      const { data, error } = await client
        .from('profiles')
        .select('role, username')
        .eq('id', userId)
        .maybeSingle();

      if (error) throw error;
      return data;
    }

    async function applySignedInUser(user) {
      authUser = user;
      lastSurpriseTradeResult = '';
      surpriseTradeQueueActive = false;
      const profile = await getProfile(user.id);
      authRole = profile && ['player', 'admin', 'owner'].includes(profile.role) ? profile.role : 'player';
      authUsername = profile && profile.username ? profile.username : normalizeUsername((byId('username') && byId('username').value) || '');
      window.supabaseGameUserId = user.id;
      window.__supabaseUserId = user.id;
      window.__cloudPlayerSave = null;
      const { data: cloudSaveRow, error: cloudSaveError } = await client
        .from('player_game_saves')
        .select('save_data')
        .eq('user_id', user.id)
        .maybeSingle();
      if (cloudSaveError) {
        console.warn('Molnsparning kunde inte läsas. Lokalt kontospar används:', cloudSaveError.message);
      } else {
        window.__cloudPlayerSave = cloudSaveRow?.save_data || null;
      }
      window.__suppressPokemonInventorySync = true;
      if (typeof window.loginUser === 'function') window.loginUser(authUsername, '', authRole);
      window.__suppressPokemonInventorySync = false;
      const tradeStatus = byId('onlineTradeStatus');
      try {
        await refreshPokemonInventory();
        await syncGameSaveNow();
        if (tradeStatus) tradeStatus.textContent = 'Ditt Pokémon-lager och din speldata synkas säkert mellan dina enheter.';
        await loadTradeInbox();
        await refreshSurpriseTradeStatus();
      } catch (error) {
        window.__suppressPokemonInventorySync = false;
        console.error('Kunde inte läsa online-lagret:', error);
        if (tradeStatus) tradeStatus.textContent = `Onlinebyten är inte redo: ${error.message}. Kör supabase/christmas-trades.sql.`;
      }
      const toggle = byId('adminToggle');
      if (toggle) toggle.style.display = authRole === 'admin' || authRole === 'owner' ? 'inline-block' : 'none';
      message(`Inloggad som ${authUsername}${authRole === 'player' ? '' : ` (${authRole})`}.`, 'good');
      await window.renderLeaderBoard();
      if (typeof window.updateLeaderboardFromCurrent === 'function') window.updateLeaderboardFromCurrent();
      if (typeof window.refreshLiveGameEvents === 'function') void window.refreshLiveGameEvents();
    }

    replaceButton('createAccount', async () => {
      const username = normalizeUsername((byId('username') && byId('username').value) || '');
      const password = (byId('password') && byId('password').value) || '';
      if (!username) return window.alert('Skriv in ett tränarnamn.');
      if (password.length < 6) return window.alert('Lösenordet måste vara minst 6 tecken.');
      const { data, error } = await client.auth.signUp({ email: hiddenEmailFor(username), password });
      if (error) return window.alert(`Kunde inte skapa konto: ${error.message}`);
      if (data.user) {
        const { error: profileError } = await client
          .from('profiles')
          .upsert({ id: data.user.id, username, role: 'player' }, { onConflict: 'id', ignoreDuplicates: true });
        if (profileError) {
          console.error('Kontot skapades men profilen kunde inte sparas:', profileError);
          return window.alert(`Kontot skapades, men spelarprofilen kunde inte sparas: ${profileError.message}. Be ägaren kontrollera profiles-tabellen och dess RLS-policy.`);
        }
      }
      if (data.session && data.user) {
        await applySignedInUser(data.user);
      } else {
        window.alert('Kontot skapades. Bekräfta e-postadressen i Supabase och logga sedan in.');
      }
    });

    replaceButton('loginAccount', async () => {
      const username = normalizeUsername((byId('username') && byId('username').value) || '');
      const password = (byId('password') && byId('password').value) || '';
      if (!username || !password) return window.alert('Skriv in tränarnamn och lösenord.');
      const { data, error } = await client.auth.signInWithPassword({ email: hiddenEmailFor(username), password });
      if (error) return window.alert(`Kunde inte logga in: ${error.message}`);
      await applySignedInUser(data.user);
    });

    replaceButton('logout', async () => {
      const afkToggle = byId('afkToggle');
      if (afkToggle && afkToggle.getAttribute('aria-pressed') === 'true') afkToggle.click();
      if (gameSaveSyncTimer) { clearTimeout(gameSaveSyncTimer); gameSaveSyncTimer = null; }
      await syncGameSaveNow();
      await client.auth.signOut();
      authUser = null;
      authRole = 'player';
      authUsername = '';
      inventoryRevision = 0;
      inventoryFingerprint = null;
      syncedInventorySnapshot = { regular: {}, shiny: {} };
      lastSurpriseTradeResult = '';
      surpriseTradeQueueActive = false;
      window.supabaseGameUserId = null;
      window.__supabaseUserId = null;
      window.__cloudPlayerSave = null;
      const inbox = byId('onlineTradeInbox');
      if (inbox) inbox.textContent = 'Logga in för att se bytesförslag.';
      renderSurpriseTradeState(null);
      if (typeof window.logoutUser === 'function') window.logoutUser();
      if (typeof window.refreshLiveGameEvents === 'function') void window.refreshLiveGameEvents();
    });
    replaceButton('sendOnlineTrade', sendChristmasTrade);
    replaceButton('joinSurpriseTrade', joinSurpriseTrade);
    replaceButton('cancelSurpriseTrade', cancelSurpriseTrade);

    document.querySelectorAll('.leaderboard-tab').forEach((tab) => {
      tab.addEventListener('click', () => setTimeout(window.renderLeaderBoard, 0));
    });

    const { data: sessionData, error: sessionError } = await client.auth.getSession();
    if (sessionError) throw sessionError;
    if (sessionData.session && sessionData.session.user) {
      await applySignedInUser(sessionData.session.user);
    } else {
      if (typeof window.logoutUser === 'function') window.logoutUser();
      await window.renderLeaderBoard();
      const tradeStatus = byId('onlineTradeStatus');
      if (tradeStatus) tradeStatus.textContent = 'Logga in och kör supabase/christmas-trades.sql för onlinebyten.';
      renderSurpriseTradeState(null);
    }
    setInterval(() => {
      if (authUser) void loadTradeInbox();
    }, 10000);
    setInterval(() => {
      if (authUser) void pollPokemonInventory();
    }, 5000);
    setInterval(() => {
      if (authUser) void refreshSurpriseTradeStatus();
    }, 5000);
  } catch (error) {
    console.error('Supabase kunde inte starta:', error);
    const login = byId('loginAccount');
    const create = byId('createAccount');
    if (login) login.disabled = true;
    if (create) create.disabled = true;
    const msg = byId('msg');
    if (msg) {
      msg.textContent = error.message || 'Kunde inte ansluta till Supabase.';
      msg.className = 'msg bad';
    }
  }
})();
