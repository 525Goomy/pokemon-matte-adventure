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
    let leaderboardTimer = null;
    let leaderboardRequest = 0;

    const usernameInput = byId('username');
    const passwordInput = byId('password');
    if (usernameInput) {
      usernameInput.type = 'text';
      usernameInput.autocomplete = 'username';
      usernameInput.placeholder = 'Tränarnamn';
      usernameInput.setAttribute('maxlength', '24');
    }
    if (passwordInput) {
      passwordInput.autocomplete = 'current-password';
      passwordInput.setAttribute('maxlength', '50');
    }

    const originalGetPlayerSave = typeof window.getPlayerSave === 'function' ? window.getPlayerSave.bind(window) : null;
    window.getPlayerSave = function safePlayerSave() {
      const save = originalGetPlayerSave ? originalGetPlayerSave() : {};
      if (save && typeof save === 'object') {
        delete save.password;
        save.username = authUsername || save.username || null;
        save.currentRole = authRole;
      }
      return save;
    };

    async function getProfile(userId) {
      const { data, error } = await client.from('profiles')
        .select('role, username').eq('id', userId).maybeSingle();
      if (error) throw error;
      return data;
    }

    function setLeaderboardStatus(text, isError = false) {
      const list = byId('leaderboardList');
      if (!list) return;
      list.textContent = text;
      if (isError) list.style.color = '#d64545';
      else list.style.removeProperty('color');
    }

    async function refreshSharedLeaderboard() {
      const requestId = ++leaderboardRequest;
      const list = byId('leaderboardList');
      if (!list) return;
      const { data, error } = await client.from('leaderboard')
        .select('user_id, username, money, play_seconds, caught')
        .limit(1000);
      if (requestId !== leaderboardRequest) return;
      if (error) {
        console.error('Kunde inte läsa leaderboard från Supabase:', error.message);
        setLeaderboardStatus('Topplistan kunde inte laddas. Kontrollera leaderboard-tabellen och dess RLS-policyer.', true);
        return;
      }

      const activeTab = document.querySelector('.leaderboard-tab.active');
      const board = activeTab ? activeTab.dataset.board : 'money';
      const metric = board === 'time' ? 'play_seconds' : board === 'caught' ? 'caught' : 'money';
      const rows = [...(data || [])].sort((a, b) => Number(b[metric] || 0) - Number(a[metric] || 0));
      list.replaceChildren();
      rows.slice(0, 10).forEach((entry, index) => {
        const row = document.createElement('div');
        row.className = `leaderboard-row${authUser && entry.user_id === authUser.id ? ' top' : ''}`;
        const rank = document.createElement('div');
        rank.textContent = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`;
        const name = document.createElement('div');
        name.textContent = entry.username;
        const value = document.createElement('div');
        const score = Number(entry[metric] || 0);
        value.textContent = board === 'time' ? `${Math.floor(score / 60)}m` : board === 'caught' ? `${score} Poké` : `${score} 💰`;
        row.append(rank, name, value);
        list.appendChild(row);
      });
      if (!rows.length) setLeaderboardStatus('Inga spelare på topplistan ännu. Spela och spara för att hamna här.');
    }

    window.refreshSharedLeaderboard = refreshSharedLeaderboard;
    window.renderLeaderBoard = refreshSharedLeaderboard;

    window.updateLeaderboardFromCurrent = function updateSharedLeaderboard() {
      if (!authUser || !authUsername) return;
      clearTimeout(leaderboardTimer);
      leaderboardTimer = setTimeout(async () => {
        const save = window.getPlayerSave();
        const row = {
          user_id: authUser.id,
          username: authUsername,
          money: Math.max(0, Math.floor(Number(save.money) || 0)),
          play_seconds: Math.max(0, Math.floor(Number(save.playSeconds) || 0)),
          caught: Math.max(0, Math.floor(Number(save.caught) || 0)),
          updated_at: new Date().toISOString()
        };
        const { error } = await client.from('leaderboard').upsert(row, { onConflict: 'user_id' });
        if (error) {
          console.error('Kunde inte spara leaderboard:', error.message);
          setLeaderboardStatus('Topplistan kunde inte sparas. Kontrollera leaderboard-tabellens RLS-policyer.', true);
          return;
        }
        await refreshSharedLeaderboard();
      }, 700);
    };

    async function applySignedInUser(user) {
      authUser = user;
      const profile = await getProfile(user.id);
      authRole = profile && ['player', 'admin', 'owner'].includes(profile.role) ? profile.role : 'player';
      authUsername = profile && profile.username ? profile.username : normalizeUsername((usernameInput && usernameInput.value) || '');
      if (!authUsername) throw new Error('Kontot saknar tränarnamn i public.profiles.');

      if (typeof window.loadProgress === 'function') window.loadProgress();
      if (typeof window.loginUser === 'function') window.loginUser(authUsername, '', authRole);
      const toggle = byId('adminToggle');
      if (toggle) toggle.style.display = authRole === 'admin' || authRole === 'owner' ? 'inline-block' : 'none';
      message(`Inloggad som ${authUsername}${authRole === 'player' ? '' : ` (${authRole})`}.`, 'good');
      await refreshSharedLeaderboard();
      window.updateLeaderboardFromCurrent();
    }

    replaceButton('createAccount', async () => {
      const username = normalizeUsername((usernameInput && usernameInput.value) || '');
      const password = (passwordInput && passwordInput.value) || '';
      if (!username) return window.alert('Skriv in ett tränarnamn.');
      if (password.length < 6) return window.alert('Lösenordet måste vara minst 6 tecken.');
      const { data, error } = await client.auth.signUp({ email: hiddenEmailFor(username), password });
      if (error) return window.alert(`Kunde inte skapa konto: ${error.message}`);
      if (data.user) {
        const { error: profileError } = await client.from('profiles').upsert({
          id: data.user.id, username, role: 'player'
        }, { onConflict: 'id', ignoreDuplicates: true });
        if (profileError) console.error('Profil skapas av databastriggern; klientens profilskrivning nekades:', profileError.message);
      }
      if (data.session && data.user) {
        try { await applySignedInUser(data.user); }
        catch (error) { window.alert(`Kontot skapades men profilen kunde inte laddas: ${error.message}`); }
      } else {
        window.alert('Kontot skapades. Bekräfta det enligt Supabase-inställningarna och logga sedan in.');
      }
    });

    replaceButton('loginAccount', async () => {
      const username = normalizeUsername((usernameInput && usernameInput.value) || '');
      const password = (passwordInput && passwordInput.value) || '';
      if (!username || !password) return window.alert('Skriv in tränarnamn och lösenord.');
      const { data, error } = await client.auth.signInWithPassword({ email: hiddenEmailFor(username), password });
      if (error) return window.alert(`Kunde inte logga in: ${error.message}`);
      try { await applySignedInUser(data.user); }
      catch (profileError) { window.alert(`Inloggningen lyckades men profilen kunde inte laddas: ${profileError.message}`); }
    });

    replaceButton('logout', async () => {
      await client.auth.signOut();
      authUser = null;
      authRole = 'player';
      authUsername = '';
      if (typeof window.logoutUser === 'function') window.logoutUser();
      await refreshSharedLeaderboard();
    });

    document.querySelectorAll('.leaderboard-tab').forEach((tab) => {
      tab.addEventListener('click', () => setTimeout(refreshSharedLeaderboard, 0));
    });

    const { data: sessionData, error: sessionError } = await client.auth.getSession();
    if (sessionError) throw sessionError;
    if (sessionData.session && sessionData.session.user) {
      await applySignedInUser(sessionData.session.user);
    } else {
      if (typeof window.logoutUser === 'function') window.logoutUser();
      await refreshSharedLeaderboard();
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
