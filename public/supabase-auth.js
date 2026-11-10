(async function connectSupabaseAuth() {
  const byId = (id) => document.getElementById(id);
  const message = (text, type = 'info') => {
    if (typeof window.pushEvent === 'function') window.pushEvent(text, type);
    else window.alert(text);
  };
  const roleFor = (user) => {
    const role = user && user.app_metadata && user.app_metadata.role;
    return role === 'owner' || role === 'admin' ? role : 'player';
  };

  function replaceButton(id, handler) {
    const oldButton = byId(id);
    if (!oldButton || !oldButton.parentNode) return;
    const newButton = oldButton.cloneNode(true);
    oldButton.parentNode.replaceChild(newButton, oldButton);
    newButton.addEventListener('click', handler);
  }

  try {
    const configResponse = await fetch('/api/config', { cache: 'no-store' });
    if (!configResponse.ok) throw new Error('Render-kunde inte läsa konfigurationen.');
    const config = await configResponse.json();
    if (!config.supabaseUrl || !config.supabaseKey) {
      throw new Error('Supabase saknar konfiguration. Kontrollera SUPABASE_URL och SUPABASE_ANON_KEY i Render.');
    }
    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      throw new Error('Supabase-biblioteket kunde inte laddas. Kontrollera internetanslutningen och försök igen.');
    }

    const client = window.supabase.createClient(config.supabaseUrl, config.supabaseKey);
    let authUser = null;
    let authRole = 'player';
    const usernameInput = byId('username');
    const passwordInput = byId('password');
    if (usernameInput) {
      usernameInput.type = 'email';
      usernameInput.autocomplete = 'email';
      usernameInput.placeholder = 'E-postadress';
      usernameInput.removeAttribute('maxlength');
    }
    if (passwordInput) {
      passwordInput.autocomplete = 'current-password';
      passwordInput.removeAttribute('maxlength');
    }

    // Roles are taken only from Supabase app_metadata, which users cannot edit
    // through the public client. Never trust a role stored in localStorage.
    window.getPlayerSave = function getPlayerSaveWithoutSecrets() {
      return {
        score: window.score,
        level: window.level,
        streak: window.streak,
        caught: window.caught,
        qCount: window.qCount,
        coins: window.coins,
        money: window.money,
        playSeconds: window.playSeconds,
        mode: window.mode,
        inventory: window.inventory || {},
        shinyInventory: window.shinyInventory || {},
        wins: 0,
        losses: 0,
        username: authUser ? authUser.email : null,
        currentRole: authRole
      };
    };

    window.saveProgress = function saveProgressToSupabase() {
      if (!authUser) return;
      const save = window.getPlayerSave();
      localStorage.setItem('pokemon_matte_adventure_save_v2', JSON.stringify(save));
      if (typeof window.updateLeaderboardFromCurrent === 'function') window.updateLeaderboardFromCurrent();
      if (typeof window.updateStats === 'function') window.updateStats();
      if (typeof window.renderInventory === 'function') window.renderInventory();

      client.from('game_saves').upsert({
        user_id: authUser.id,
        game_data: save,
        updated_at: new Date().toISOString()
      }, { onConflict: 'user_id' }).then(({ error }) => {
        if (error) console.error('Kunde inte spara speldata i Supabase:', error.message);
      });
    };

    async function enterGame(user) {
      authUser = user;
      authRole = roleFor(user);
      const { data, error } = await client
        .from('game_saves')
        .select('game_data')
        .eq('user_id', user.id)
        .maybeSingle();
      if (error) throw error;

      if (data && data.game_data) {
        const save = { ...data.game_data, username: user.email, currentRole: authRole };
        delete save.password;
        localStorage.setItem('pokemon_matte_adventure_save_v2', JSON.stringify(save));
      } else {
        localStorage.removeItem('pokemon_matte_adventure_save_v2');
      }

      if (typeof window.loadProgress === 'function') window.loadProgress();
      if (typeof window.loginUser === 'function') window.loginUser(user.email, '', authRole);
      const toggle = byId('adminToggle');
      if (toggle) toggle.style.display = authRole === 'admin' || authRole === 'owner' ? 'inline-block' : 'none';
      message(`Inloggad som ${user.email}${authRole === 'player' ? '' : ` (${authRole})`}. Speldata sparas i Supabase.`, 'good');
    }

    replaceButton('createAccount', async () => {
      const email = (usernameInput && usernameInput.value || '').trim().toLowerCase();
      const password = passwordInput && passwordInput.value || '';
      if (!email || !email.includes('@') || !password || password.length < 6) {
        return window.alert('Ange en giltig e-postadress och ett lösenord på minst 6 tecken.');
      }
      const { data, error } = await client.auth.signUp({ email, password });
      if (error) return window.alert(`Kunde inte skapa konto: ${error.message}`);
      if (data.session && data.user) {
        try { await enterGame(data.user); } catch (saveError) {
          window.alert(`Kontot skapades, men speldata kunde inte hämtas. Kontrollera att tabellen game_saves finns och att RLS är aktiverat. ${saveError.message}`);
        }
      } else {
        window.alert('Kontot skapades. Bekräfta e-postadressen via länken från Supabase och logga sedan in.');
      }
    });

    replaceButton('loginAccount', async () => {
      const email = (usernameInput && usernameInput.value || '').trim().toLowerCase();
      const password = passwordInput && passwordInput.value || '';
      if (!email || !password) return window.alert('Skriv in e-postadress och lösenord.');
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) return window.alert(`Kunde inte logga in: ${error.message}`);
      try { await enterGame(data.user); } catch (saveError) {
        window.alert(`Inloggningen lyckades, men speldata kunde inte hämtas. Kontrollera att tabellen game_saves finns och att RLS är aktiverat. ${saveError.message}`);
      }
    });

    replaceButton('logout', async () => {
      await client.auth.signOut();
      authUser = null;
      authRole = 'player';
      if (typeof window.logoutUser === 'function') window.logoutUser();
    });

    // Remove legacy local-only role/password data. Admin/owner status must be
    // assigned to the matching Supabase account through a trusted admin path.
    try {
      const oldSave = JSON.parse(localStorage.getItem('pokemon_matte_adventure_save_v2') || 'null');
      if (oldSave) {
        delete oldSave.password;
        oldSave.currentRole = 'player';
        localStorage.setItem('pokemon_matte_adventure_save_v2', JSON.stringify(oldSave));
      }
    } catch (_) {
      localStorage.removeItem('pokemon_matte_adventure_save_v2');
    }

    const { data: sessionData, error: sessionError } = await client.auth.getSession();
    if (sessionError) throw sessionError;
    if (sessionData.session && sessionData.session.user) {
      try { await enterGame(sessionData.session.user); } catch (saveError) {
        authUser = null;
        authRole = 'player';
        window.alert(`Du är inloggad, men kunde inte hämta sparningen. Kontrollera tabellen game_saves och dess RLS-policyer. ${saveError.message}`);
      }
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
