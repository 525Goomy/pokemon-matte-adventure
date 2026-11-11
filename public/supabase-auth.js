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
      const profile = await getProfile(user.id);
      authRole = profile && ['player', 'admin', 'owner'].includes(profile.role) ? profile.role : 'player';
      authUsername = profile && profile.username ? profile.username : normalizeUsername((byId('username') && byId('username').value) || '');
      window.supabaseGameUserId = user.id;
      window.__supabaseUserId = user.id;
      if (typeof window.loginUser === 'function') window.loginUser(authUsername, '', authRole);
      const toggle = byId('adminToggle');
      if (toggle) toggle.style.display = authRole === 'admin' || authRole === 'owner' ? 'inline-block' : 'none';
      message(`Inloggad som ${authUsername}${authRole === 'player' ? '' : ` (${authRole})`}.`, 'good');
      await window.renderLeaderBoard();
      if (typeof window.updateLeaderboardFromCurrent === 'function') window.updateLeaderboardFromCurrent();
    }

    replaceButton('createAccount', async () => {
      const username = normalizeUsername((byId('username') && byId('username').value) || '');
      const password = (byId('password') && byId('password').value) || '';
      if (!username) return window.alert('Skriv in ett tränarnamn.');
      if (password.length < 6) return window.alert('Lösenordet måste vara minst 6 tecken.');
      const { data, error } = await client.auth.signUp({ email: hiddenEmailFor(username), password });
      if (error) return window.alert(`Kunde inte skapa konto: ${error.message}`);
      if (data.user) {
        await client.from('profiles').upsert({ id: data.user.id, username, role: 'player' }, { onConflict: 'id', ignoreDuplicates: true });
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
      await client.auth.signOut();
      authUser = null;
      authRole = 'player';
      authUsername = '';
      window.supabaseGameUserId = null;
      if (typeof window.logoutUser === 'function') window.logoutUser();
    });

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
    }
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
