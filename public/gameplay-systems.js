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

  const REGIONAL_NPC_TRADES = [
    { key: 'kanto-pidgey-eevee', region: 'kanto', npc: 'Kanto-samlare', offeredId: 16, receivedId: 133 },
    { key: 'kanto-meowth-growlithe', region: 'kanto', npc: 'Kanto-samlare', offeredId: 52, receivedId: 58 },
    { key: 'kanto-sandshrew-vulpix', region: 'kanto', npc: 'Kanto-samlare', offeredId: 27, receivedId: 37 },
    { key: 'johto-hoothoot-togepi', region: 'johto', npc: 'Johto-vägvisare', offeredId: 163, receivedId: 175 },
    { key: 'johto-mareep-heracross', region: 'johto', npc: 'Johto-vägvisare', offeredId: 179, receivedId: 214 },
    { key: 'johto-wooper-houndour', region: 'johto', npc: 'Johto-vägvisare', offeredId: 194, receivedId: 228 },
    { key: 'hoenn-seedot-lotad', region: 'hoenn', npc: 'Hoenn-forskare', offeredId: 273, receivedId: 270 },
    { key: 'hoenn-surskit-ralts', region: 'hoenn', npc: 'Hoenn-forskare', offeredId: 283, receivedId: 280 },
    { key: 'hoenn-skitty-duskull', region: 'hoenn', npc: 'Hoenn-forskare', offeredId: 300, receivedId: 355 },
    { key: 'sinnoh-bidoof-pachirisu', region: 'sinnoh', npc: 'Sinnoh-samlare', offeredId: 399, receivedId: 417 },
    { key: 'sinnoh-shinx-riolu', region: 'sinnoh', npc: 'Sinnoh-samlare', offeredId: 403, receivedId: 447 },
    { key: 'sinnoh-buizel-gible', region: 'sinnoh', npc: 'Sinnoh-samlare', offeredId: 418, receivedId: 443 },
    { key: 'unova-patrat-zorua', region: 'unova', npc: 'Unova-resenär', offeredId: 504, receivedId: 570 },
    { key: 'unova-pidove-axew', region: 'unova', npc: 'Unova-resenär', offeredId: 519, receivedId: 610 },
    { key: 'unova-minccino-litwick', region: 'unova', npc: 'Unova-resenär', offeredId: 572, receivedId: 607 },
    { key: 'kalos-bunnelby-fletchling', region: 'kalos', npc: 'Kalos-tränare', offeredId: 659, receivedId: 661 },
    { key: 'kalos-scatterbug-honedge', region: 'kalos', npc: 'Kalos-tränare', offeredId: 664, receivedId: 679 },
    { key: 'kalos-skiddo-goomy', region: 'kalos', npc: 'Kalos-tränare', offeredId: 672, receivedId: 704 },
    { key: 'alola-grubbin-rockruff', region: 'alola', npc: 'Alola-öbo', offeredId: 736, receivedId: 744 },
    { key: 'alola-yungoos-mimikyu', region: 'alola', npc: 'Alola-öbo', offeredId: 734, receivedId: 778 },
    { key: 'alola-mudbray-mareanie', region: 'alola', npc: 'Alola-öbo', offeredId: 749, receivedId: 747 },
    { key: 'galar-rookidee-yamper', region: 'galar', npc: 'Galar-handlare', offeredId: 821, receivedId: 835 },
    { key: 'galar-wooloo-dreepy', region: 'galar', npc: 'Galar-handlare', offeredId: 831, receivedId: 885 },
    { key: 'galar-nickit-applin', region: 'galar', npc: 'Galar-handlare', offeredId: 827, receivedId: 840 },
    { key: 'paldea-lechonk-pawmi', region: 'paldea', npc: 'Paldea-upptäckare', offeredId: 915, receivedId: 921 },
    { key: 'paldea-tarountula-charcadet', region: 'paldea', npc: 'Paldea-upptäckare', offeredId: 917, receivedId: 935 },
    { key: 'paldea-nacli-tinkatink', region: 'paldea', npc: 'Paldea-upptäckare', offeredId: 932, receivedId: 957 }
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

  const SIDE_QUESTS = [
    { key: 'professor-catch', title: 'Professor Eks fältanteckningar', description: 'Fånga 5 Pokémon.', target: 5, metric: 'caught' },
    { key: 'rotom-research', title: 'Rotoms frågeprotokoll', description: 'Svara på 20 frågor.', target: 20, metric: 'qCount' },
    { key: 'nova-rival', title: 'Novas rivalutmaning', description: 'Nå en följd av 5 rätt.', target: 5, metric: 'streak' }
  ];

  let extra = { story: { chapter: 0, page: 0, choices: {} }, sideQuests: {} };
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
      },
      sideQuests: source && source.sideQuests && typeof source.sideQuests === 'object' ? source.sideQuests : {}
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

  function renderSideQuests() {
    const section = document.getElementById('storyAdventureSection');
    if (!section) return;
    let host = document.getElementById('storySideQuests');
    if (!host) {
      host = document.createElement('div');
      host.id = 'storySideQuests';
      const heading = document.createElement('h3');
      heading.textContent = '🧭 Sidouppdrag';
      host.appendChild(heading);
      section.appendChild(host);
    }
    [...host.querySelectorAll('.side-quest-item')].forEach((item) => item.remove());
    const save = window.getPlayerSave?.() || {};
    SIDE_QUESTS.forEach((quest) => {
      const progress = Math.min(quest.target, Math.max(0, Number(save[quest.metric] || 0)));
      const completed = !!extra.sideQuests[quest.key];
      if (!completed && progress >= quest.target) {
        extra.sideQuests[quest.key] = true;
        saveLocal();
      }
      const card = document.createElement('article');
      card.className = 'story-line side-quest-item';
      const title = document.createElement('strong');
      title.textContent = (extra.sideQuests[quest.key] ? '✓ ' : '🧭 ') + quest.title;
      const detail = document.createElement('p');
      detail.textContent = quest.description + ' · ' + (extra.sideQuests[quest.key] ? 'Klart!' : `${progress}/${quest.target}`);
      card.append(title, detail);
      host.appendChild(card);
    });
  }

  function ownedRegularPokemon(pokemonId) {
    const save = window.getPlayerSave?.() || {};
    return Number(save.inventory?.[pokemonId] || 0) > 0;
  }

  async function performRegionalNpcTrade(trade) {
    const database = window.supabaseGameClient;
    const status = document.getElementById('regionalNpcTradeStatus');
    if (!database || !userId()) {
      if (status) status.textContent = 'Logga in för att göra NPC-byten.';
      return;
    }
    if (!window.EVENT_CONFIG?.[trade.region]?.active) {
      if (status) status.textContent = 'Det här region-eventet är inte aktivt.';
      return;
    }
    const save = window.getPlayerSave?.() || {};
    if (!(save.regionalUnlocks || ['kanto']).includes(trade.region)) {
      if (status) status.textContent = 'Lås upp regionen först.';
      return;
    }
    const offeredName = window.getPokemonName ? window.getPokemonName(trade.offeredId) : 'Pokémon #' + trade.offeredId;
    const receivedName = window.getPokemonName ? window.getPokemonName(trade.receivedId) : 'Pokémon #' + trade.receivedId;
    if (!ownedRegularPokemon(trade.offeredId)) {
      if (status) status.textContent = 'Du behöver en vanlig ' + offeredName + ' i ditt lager.';
      return;
    }
    if (!window.confirm(`${trade.npc} erbjuder ${receivedName} i utbyte mot ${offeredName}. Bekräfta exakt detta byte?`)) return;
    const saveSynced = await window.syncGameSaveNow?.();
    if (saveSynced === false) {
      if (status) status.textContent = 'Dina regionsparning kunde inte synkas. Försök igen.';
      return;
    }
    const inventorySynced = await window.syncPokemonInventoryNow?.();
    if (inventorySynced === false) {
      if (status) status.textContent = 'Pokémonlagret kunde inte synkas. Försök igen innan bytet.';
      return;
    }
    const { data, error } = await database.rpc('perform_region_npc_trade', { p_offer_key: trade.key });
    if (error || !data?.ok) {
      console.error('NPC-traden misslyckades:', error || data);
      if (status) status.textContent = error?.message || 'NPC-bytet kunde inte genomföras.';
      return;
    }
    if (typeof window.bumpRegionalTradeProgress === 'function') window.bumpRegionalTradeProgress(trade.region);
    let syncFailed = false;
    try {
      await window.refreshSupabasePokemonInventory?.();
    } catch (syncError) {
      syncFailed = true;
      console.error('NPC-bytet gick igenom men lagret kunde inte synkas:', syncError);
    }
    renderRegionalNpcTrades();
    const latestStatus = document.getElementById('regionalNpcTradeStatus');
    if (latestStatus) latestStatus.textContent = syncFailed
      ? 'Bytet genomfördes, men Pokémonlagret kunde inte uppdateras. Ladda om sidan för att synka.'
      : `Byte klart! Du lämnade ${offeredName} och fick ${receivedName}.`;
  }

  function renderRegionalNpcTrades() {
    const tradeSection = document.getElementById('onlineTradeSection');
    if (!tradeSection) return;
    let panel = document.getElementById('regionalNpcTradePanel');
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'regionalNpcTradePanel';
      panel.className = 'trade-card';
      const filterRow = document.getElementById('regionTradeFilterRow');
      if (filterRow?.parentNode) filterRow.parentNode.insertBefore(panel, filterRow.nextSibling);
      else tradeSection.appendChild(panel);
    }
    panel.replaceChildren();
    const heading = document.createElement('h4');
    heading.textContent = '🤝 NPC-byten i region-event';
    const intro = document.createElement('p');
    intro.textContent = 'Varje NPC visar ett bestämt byte. Du ser båda Pokémonen innan du bekräftar.';
    const status = document.createElement('div');
    status.id = 'regionalNpcTradeStatus';
    status.setAttribute('role', 'status');
    status.className = 'campaign-save-status';
    const cards = document.createElement('div');
    const selectedRegion = document.getElementById('regionTradeFilter')?.value || 'all';
    const save = window.getPlayerSave?.() || {};
    const unlocked = new Set(save.regionalUnlocks || ['kanto']);
    const offers = REGIONAL_NPC_TRADES.filter((trade) => selectedRegion === 'all' || trade.region === selectedRegion);
    const grouped = new Map();
    offers.forEach((trade) => {
      if (!grouped.has(trade.region)) grouped.set(trade.region, []);
      grouped.get(trade.region).push(trade);
    });
    grouped.forEach((regionOffers, regionKey) => {
      const details = document.createElement('details');
      details.open = selectedRegion === regionKey;
      const summary = document.createElement('summary');
      summary.textContent = regionKey.charAt(0).toUpperCase() + regionKey.slice(1) + ' · ' + regionOffers.length + ' NPC-byten';
      const regionCards = document.createElement('div');
      regionCards.className = 'game-event-grid';
      regionOffers.forEach((trade) => {
        const active = !!window.EVENT_CONFIG?.[trade.region]?.active;
        const regionUnlocked = unlocked.has(trade.region);
        const owned = ownedRegularPokemon(trade.offeredId);
        const card = document.createElement('article');
        card.className = 'game-event-card';
        const title = document.createElement('strong');
        title.textContent = trade.npc;
        const offer = document.createElement('p');
        const offeredName = window.getPokemonName ? window.getPokemonName(trade.offeredId) : 'Pokémon #' + trade.offeredId;
        const receivedName = window.getPokemonName ? window.getPokemonName(trade.receivedId) : 'Pokémon #' + trade.receivedId;
        offer.textContent = `Du lämnar: ${offeredName} · Du får: ${receivedName}`;
        const detail = document.createElement('small');
        detail.textContent = !active ? 'Pausat region-event' : !regionUnlocked ? 'Lås upp regionen först' : !owned ? 'Du saknar Pokémonen som behövs' : 'Tillgängligt';
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn blue';
        button.textContent = 'Bekräfta NPC-byte';
        button.disabled = !userId() || !active || !regionUnlocked || !owned;
        button.addEventListener('click', () => { void performRegionalNpcTrade(trade); });
        card.append(title, offer, detail, button);
        regionCards.appendChild(card);
      });
      details.append(summary, regionCards);
      cards.appendChild(details);
    });
    if (!offers.length) cards.textContent = 'Välj en region för att se NPC-byten.';
    panel.append(heading, intro, status, cards);
  }

  window.renderRegionalNpcTrades = renderRegionalNpcTrades;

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

  document.getElementById('regionTradeFilter')?.addEventListener('change', renderRegionalNpcTrades);
  window.addEventListener('game:progress-updated', renderSideQuests);
  window.addEventListener('game:inventory-updated', renderSideQuests);
  window.addEventListener('game:events-updated', renderRegionalNpcTrades);
  window.addEventListener('game:inventory-updated', renderRegionalNpcTrades);

  window.addEventListener('game:account-ready', (event) => {
    const cloud = event.detail && event.detail.save ? event.detail.save : null;
    loadExtraState(cloud && cloud.extensions ? cloud.extensions.gameplay : null);
    renderRegionalNpcTrades();
    renderSideQuests();
    void refreshArcade();
  });

  window.addEventListener('game:account-logout', () => {
    extra = { story: { chapter: 0, page: 0, choices: {} }, sideQuests: {} };
    arcadeStatus = null;
    renderStory();
    renderSideQuests();
    renderArcade();
    renderRegionalNpcTrades();
  });

  window.addEventListener('game:player-reset', () => {
    extra = { story: { chapter: 0, page: 0, choices: {} }, sideQuests: {} };
    saveLocal();
    renderStory();
    renderSideQuests();
  });

  renderStory();
  renderSideQuests();
  renderArcade();
  renderRegionalNpcTrades();
})();
