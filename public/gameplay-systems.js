(function installPokemonGameplaySystems() {
  'use strict';

  const STORAGE_PREFIX = 'pokemon-matte-gameplay-v1:';
  const GAMEPLAY_GAMES = [
    { key: 'wheel', title: 'Lucky Wheel', icon: '🎡', odds: '20 % chans på 8 PokéCoins, 15 % chans på 3, annars 0. 1 % chans på 30.' },
    { key: 'dice', title: 'Dice Roll', icon: '🎲', odds: '1 på 6 ger 15 PokéCoins, 2 på 6 ger 5, annars 0.' },
    { key: 'coinflip', title: 'Coin Flip', icon: '🪙', odds: '50 % chans på 4 PokéCoins, annars 0.' },
    { key: 'mystery-card', title: 'Mystery Card', icon: '🃏', odds: '10 % chans på 20 PokéCoins, 30 % chans på 5, annars 0.' },
    { key: 'mystery-egg', title: 'Mystery Egg', icon: '🥚', odds: '5 % chans på 30 PokéCoins, 20 % chans på 8, annars 0.' },
    { key: 'mystery-capsule', title: 'Mystery Capsule', icon: '🧪', odds: '2 % chans på 25 PokéCoins, 20 % chans på 6, annars 0.' },
    { key: 'random-encounter', title: 'Random Encounter', icon: '✨', odds: 'Möt en slumpmässig Pokémon bland 1 025 arter. 1 % chans att den är shiny.' }
  ];

  const STORY = [
    {
      title: 'Kapitel 1 – Den försvunna signalen',
      pages: [
        { speaker: 'Professor Ek', text: 'Välkommen, tränare! En märklig signal kommer från skogen. Flera Pokémon har lämnat sina vanliga platser. Kan du hjälpa mig undersöka saken?', options: ['Jag undersöker skogen.', 'Jag frågar byborna först.'] },
        { speaker: 'Goomy', text: 'Goo! Jag hittade ett gammalt märke nära stigen. Det verkar visa vägen till ett övergivet laboratorium.', options: ['Följ märket.', 'Leta efter fler ledtrådar.'] },
        { speaker: 'Rival Nova', text: 'Du är inte ensam om att leta efter signalen. Vi borde samarbeta innan vi går vidare.', options: ['Samarbeta med Nova.', 'Fortsätt försiktigt på egen hand.'] }
      ]
    },
    {
      title: 'Kapitel 2 – Det gamla laboratoriet',
      pages: [
        { speaker: 'Professor Ek', text: 'Laboratoriets dörr är låst. En anteckning säger att tre energiceller saknas.', options: ['Leta i förrådet.', 'Undersök kontrollpanelen.'] },
        { speaker: 'Rotom', text: 'Bzzzt! Jag kan starta en reservgenerator, men först måste vi återställa strömmen.', options: ['Hjälp Rotom.', 'Leta efter en annan väg in.'] },
        { speaker: 'Nova', text: 'Vi hittade signalens källa. Den verkar vara en gammal sändare som skickar ut en locksignal.', options: ['Stäng av sändaren.', 'Spara informationen och ta med den till professorn.'] }
      ]
    },
    {
      title: 'Kapitel 3 – Genom Johtos dimma',
      pages: [
        { speaker: 'Vägvisaren', text: 'Signalen leder mot Johto. Dimman gör det svårt att se stigen, men Pokémonen verkar känna igen ljudet.', options: ['Följ Pokémonens spår.', 'Använd kartan och markeringarna.'] },
        { speaker: 'Eldvaktaren', text: 'En gammal bro blockerar vägen. För att passera behöver vi återställa de två brospakarna.', options: ['Dela upp arbetet.', 'Undersök bron tillsammans.'] },
        { speaker: 'Goomy', text: 'Goo! Signalen blir svagare. Någon försöker stoppa den från att nå nästa region.', options: ['Fortsätt till tornet.', 'Stanna och kontrollera utrustningen.'] }
      ]
    },
    {
      title: 'Kapitel 4 – Tornets hemlighet',
      pages: [
        { speaker: 'Nova', text: 'Här är sändaren. Den verkar ha styrts av en gammal forskningsdator.', options: ['Öppna datorns logg.', 'Stäng av huvudpanelen.'] },
        { speaker: 'Rotom', text: 'Bzzzt! Loggen visar att signalen var tänkt att hjälpa vilsekomna Pokémon att hitta hem.', options: ['Återställ signalen till rätt frekvens.', 'Stäng av den tills professorn har undersökt den.'] },
        { speaker: 'Professor Ek', text: 'Bra jobbat! Vi har lärt oss varför Pokémonen samlades. Fler regioner väntar och nästa kapitel börjar snart.', options: ['Fortsätt utforska.', 'Fira tillsammans med teamet.'] }
      ]
    }
  ];

  let extra = { story: { chapter: 0, page: 0, choices: {} } };
  let arcadeStatus = null;
  let arcadeBusy = false;

  function userId() {
    return String(window.supabaseGameUserId || window.__supabaseUserId || '');
  }

  function accountStorageKey() {
    return STORAGE_PREFIX + (userId() || 'guest');
  }

  function saveLocal() {
    try { localStorage.setItem(accountStorageKey(), JSON.stringify(extra)); } catch (error) {
      console.warn('Spelhistoriken kunde inte sparas lokalt:', error);
    }
    if (typeof window.scheduleGameSaveSync === 'function') window.scheduleGameSaveSync();
  }

  function loadExtraState(value) {
    let source = value && typeof value === 'object' ? value : null;
    if (!source) {
      try { source = JSON.parse(localStorage.getItem(accountStorageKey()) || 'null'); } catch (error) { source = null; }
    }
    const story = source && source.story && typeof source.story === 'object' ? source.story : {};
    extra = {
      story: {
        chapter: Math.max(0, Math.min(STORY.length, Number(story.chapter) || 0)),
        page: Math.max(0, Number(story.page) || 0),
        choices: story.choices && typeof story.choices === 'object' ? story.choices : {}
      }
    };
    saveLocal();
    renderStory();
  }

  window.getGameplayExtensions = function getGameplayExtensions() {
    return JSON.parse(JSON.stringify(extra));
  };
  window.loadGameplayExtensions = loadExtraState;

  function makeSection(id, title, description) {
    let section = document.getElementById(id);
    if (section) return section;
    section = document.createElement('section');
    section.className = 'section';
    section.id = id;
    const heading = document.createElement('h2');
    heading.textContent = title;
    const intro = document.createElement('p');
    intro.className = 'sub';
    intro.textContent = description;
    section.append(heading, intro);
    const anchor = document.getElementById('regionalEventsSection') || document.getElementById('onlineTradeSection');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(section, anchor);
    else document.querySelector('.wrap')?.appendChild(section);
    return section;
  }

  function renderStory() {
    const section = makeSection('storyAdventureSection', '📖 Pokémonäventyret', 'Följ berättelsen genom regionerna. Dina val sparas på ditt konto.');
    let body = section.querySelector('.story-adventure-body');
    if (!body) {
      body = document.createElement('div');
      body.className = 'story-adventure-body';
      section.appendChild(body);
    }
    body.replaceChildren();
    const chapterIndex = extra.story.chapter;
    if (chapterIndex >= STORY.length) {
      const completed = document.createElement('div');
      completed.className = 'story-line';
      completed.textContent = '🎉 Alla tillgängliga kapitel är klara. Fler kapitel kan läggas till senare!';
      body.appendChild(completed);
      return;
    }
    const chapter = STORY[chapterIndex];
    const pageIndex = extra.story.page;
    const title = document.createElement('h3');
    title.textContent = chapter.title;
    const progress = document.createElement('p');
    progress.textContent = 'Kapitel ' + (chapterIndex + 1) + ' av ' + STORY.length + ' · Scen ' + Math.min(pageIndex + 1, chapter.pages.length) + ' av ' + chapter.pages.length;
    const bar = document.createElement('progress');
    bar.max = chapter.pages.length;
    bar.value = Math.min(pageIndex, chapter.pages.length);
    bar.style.width = '100%';
    body.append(title, progress, bar);

    if (pageIndex >= chapter.pages.length) {
      const done = document.createElement('p');
      done.className = 'story-line';
      done.textContent = 'Kapitel klart! Ditt val har sparats.';
      const next = document.createElement('button');
      next.type = 'button';
      next.className = 'btn blue';
      next.textContent = chapterIndex + 1 >= STORY.length ? 'Avsluta berättelsen' : 'Starta nästa kapitel';
      next.addEventListener('click', () => {
        extra.story.chapter = Math.min(STORY.length, chapterIndex + 1);
        extra.story.page = 0;
        saveLocal();
        renderStory();
      });
      body.append(done, next);
      return;
    }

    const page = chapter.pages[pageIndex];
    const speaker = document.createElement('strong');
    speaker.textContent = page.speaker;
    const dialogue = document.createElement('p');
    dialogue.textContent = page.text;
    body.append(speaker, dialogue);
    const choices = document.createElement('div');
    choices.className = 'controls';
    page.options.forEach((choice, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn ' + (index === 0 ? 'blue' : 'secondary');
      button.textContent = choice;
      button.addEventListener('click', () => {
        if (!window.supabaseGameUserId) {
          const status = document.createElement('p');
          status.textContent = 'Logga in för att spara berättelseframsteg.';
          body.appendChild(status);
          return;
        }
        extra.story.choices[chapterIndex + ':' + pageIndex] = index;
        extra.story.page += 1;
        saveLocal();
        renderStory();
      });
      choices.appendChild(button);
    });
    body.appendChild(choices);
  }

  function renderArcade() {
    const section = makeSection('freeArcadeSection', '🎮 Gratisarkad', 'Spela gratis slumpminispel. Du satsar aldrig dina PokéCoins och kan aldrig förlora dem.');
    let status = section.querySelector('#freeArcadeStatus');
    if (!status) {
      status = document.createElement('div');
      status.id = 'freeArcadeStatus';
      status.className = 'story-line';
      section.appendChild(status);
    }
    status.textContent = arcadeStatus
      ? 'PokéCoins: ' + arcadeStatus.balance + ' · Gratis försök kvar idag: ' + arcadeStatus.plays_remaining + '/5'
      : 'Logga in för att se dina gratisförsök och PokéCoins.';
    let games = section.querySelector('#freeArcadeGames');
    if (!games) {
      games = document.createElement('div');
      games.id = 'freeArcadeGames';
      games.className = 'game-event-grid';
      section.appendChild(games);
    }
    games.replaceChildren();
    GAMEPLAY_GAMES.forEach((game) => {
      const card = document.createElement('article');
      card.className = 'game-event-card';
      const title = document.createElement('h3');
      title.textContent = game.icon + ' ' + game.title;
      const odds = document.createElement('p');
      odds.textContent = game.odds;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn blue';
      button.textContent = 'Spela gratis';
      button.disabled = arcadeBusy || !window.supabaseGameUserId || (arcadeStatus && Number(arcadeStatus.plays_remaining) <= 0);
      button.addEventListener('click', () => { void playArcade(game.key); });
      card.append(title, odds, button);
      games.appendChild(card);
    });
    let history = section.querySelector('#freeArcadeHistory');
    if (!history) {
      const heading = document.createElement('h3');
      heading.textContent = 'Senaste arkadresultat';
      history = document.createElement('div');
      history.id = 'freeArcadeHistory';
      history.className = 'list-block';
      section.append(heading, history);
    }
    history.replaceChildren();
    (arcadeStatus?.history || []).forEach((entry) => {
      const row = document.createElement('div');
      row.className = 'row-item';
      row.textContent = entry.game_key + ' · ' + entry.result_text + ' · +' + entry.reward + ' PokéCoins';
      history.appendChild(row);
    });
    if (!history.children.length) history.textContent = 'Dina senaste resultat visas här.';
  }

  async function refreshArcade() {
    const database = window.supabaseGameClient;
    if (!database || !userId()) {
      arcadeStatus = null;
      renderArcade();
      return;
    }
    const { data, error } = await database.rpc('get_my_arcade_status');
    if (error) {
      console.error('Arkadstatus kunde inte hämtas:', error);
      const section = document.getElementById('freeArcadeSection');
      if (section) {
        const status = section.querySelector('#freeArcadeStatus');
        if (status) status.textContent = 'Kör supabase/gameplay-systems.sql för att aktivera gratisarkaden.';
      }
      return;
    }
    arcadeStatus = data || { balance: 0, plays_remaining: 5, history: [] };
    renderArcade();
  }

  async function playArcade(gameKey) {
    const database = window.supabaseGameClient;
    if (!database || !userId() || arcadeBusy) return;
    arcadeBusy = true;
    renderArcade();
    const { data, error } = await database.rpc('play_free_arcade_game', { p_game_key: gameKey });
    arcadeBusy = false;
    if (error) {
      console.error('Gratisminispelet kunde inte spelas:', error);
      const section = document.getElementById('freeArcadeSection');
      const status = section?.querySelector('#freeArcadeStatus');
      if (status) status.textContent = 'Spelet kunde inte starta. Kontrollera att gameplay-systems.sql är installerad.';
      renderArcade();
      return;
    }
    if (!data?.ok) {
      arcadeStatus = data?.state || arcadeStatus;
      renderArcade();
      return;
    }
    arcadeStatus = data.state;
    let resultText = data.result_text + ' Du fick +' + data.reward + ' PokéCoins. Saldo: ' + data.state.balance + '.';
    if (Number.isInteger(Number(data.pokemon_id)) && Number(data.pokemon_id) > 0) {
      const pokemonName = window.getPokemonName ? window.getPokemonName(data.pokemon_id) : 'Pokémon #' + data.pokemon_id;
      resultText = 'Du fick ' + (data.is_shiny ? '✨ Shiny ' : '') + pokemonName + '! ' + resultText;
      if (typeof window.refreshSupabasePokemonInventory === 'function') {
        try { await window.refreshSupabasePokemonInventory(); }
        catch (refreshError) { console.error('Arkadens Pokémonbelöning kunde inte synkas:', refreshError); }
      }
    }
    const section = document.getElementById('freeArcadeSection');
    const status = section?.querySelector('#freeArcadeStatus');
    if (status) status.textContent = resultText;
    renderArcade();
  }

  window.addEventListener('game:account-ready', (event) => {
    const cloud = event.detail && event.detail.save ? event.detail.save : null;
    loadExtraState(cloud && cloud.extensions ? cloud.extensions.gameplay : null);
    void refreshArcade();
  });

  window.addEventListener('game:account-logout', () => {
    extra = { story: { chapter: 0, page: 0, choices: {} } };
    arcadeStatus = null;
    renderStory();
    renderArcade();
  });

  renderStory();
  renderArcade();
})();
