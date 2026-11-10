(async function connectSupabaseAuth() {
  const byId = (id) => document.getElementById(id);
  const message = (text, type = 'info') => {
    if (typeof window.pushEvent === 'function') window.pushEvent(text, type);
    else window.alert(text);
  };

  const normalizeUsername = (value = '') =>
    String(value).trim().replace(/\s+/g, ' ').replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 24) || '';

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
    let authUser = null;
    let authRole = 'player';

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

    async function getProfile(userId) {
      const { data, error } = await client
        .from('profiles')
        .select('role, username')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        console.error('Kunde inte läsa profil från Supabase:', error.message);
        return null;
      }
      return data;
    }

    async function ensureProfile(user, username) {
      const clean = normalizeUsername(username);
      if (!clean) return null;

      const { data, error } = await client
        .from('profiles')
        .upsert({
          id: user.id,
          username: clean,
          role: 'player',
          updated_at: new Date().toISOString()
        }, { onConflict: 'id' });

      if (error) {
        console.error('Kunde inte skapa/uppdatera profil:', error.message);
        return null;
      }
      return data && data[0] ? data[0] : null;
    }

    async function applySignedInUser(user) {
      authUser = user;
      const profile = await getProfile(user.id);
      authRole = profile && ['player', 'admin', 'owner'].includes(profile.role) ? profile.role : 'player';

      const displayName = profile && profile.username ? profile.username : normalizeUsername((usernameInput && usernameInput.value) || '');

      if (typeof window.loadProgress === 'function') window.loadProgress();
      if (typeof window.loginUser === 'function') window.loginUser(displayName, '', authRole);

      const toggle = byId('adminToggle');
      if (toggle) {
        toggle.style.display = authRole === 'admin' || authRole === 'owner' ? 'inline-block' : 'none';
      }

      message(`Inloggad som ${displayName}${authRole === 'player' ? '' : ` (${authRole})`}.`, 'good');
    }

    replaceButton('createAccount', async () => {
      const username = normalizeUsername((usernameInput && usernameInput.value) || '');
      const password = (passwordInput && passwordInput.value) || '';
      if (!username) return window.alert('Skriv in ett tränarnamn.');
      if (password.length < 6) return window.alert('Lösenordet måste vara minst 6 tecken.');

      const email = hiddenEmailFor(username);
      const { data, error } = await client.auth.signUp({ email, password });
      if (error) return window.alert(`Kunde inte skapa konto: ${error.message}`);

      if (data.user) {
        await ensureProfile(data.user, username);
      }

      if (data.session && data.user) {
        await applySignedInUser(data.user);
      } else {
        window.alert('Kontot skapades. Bekräfta e-postadressen via länken från Supabase och logga sedan in.');
      }
    });

    replaceButton('loginAccount', async () => {
      const username = normalizeUsername((usernameInput && usernameInput.value) || '');
      const password = (passwordInput && passwordInput.value) || '';
      if (!username || !password) return window.alert('Skriv in tränarnamn och lösenord.');

      const email = hiddenEmailFor(username);
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) return window.alert(`Kunde inte logga in: ${error.message}`);

      await applySignedInUser(data.user);
    });

    replaceButton('logout', async () => {
      await client.auth.signOut();
      authUser = null;
      authRole = 'player';
      if (typeof window.logoutUser === 'function') window.logoutUser();
    });

    const { data: sessionData, error: sessionError } = await client.auth.getSession();
    if (sessionError) throw sessionError;

    if (sessionData.session && sessionData.session.user) {
      await applySignedInUser(sessionData.session.user);
    } else if (typeof window.logoutUser === 'function') {
      window.logoutUser();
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
