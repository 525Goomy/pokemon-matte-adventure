(function installGameEventSystem() {
  const EVENT_CATALOG = [
    { key: 'simpsons-pibby-2', label: 'Simpsons Pibby FNF Event 2', description: 'Nya rytmutmaningar, eventpoäng och exklusiva Pokémon-belöningar.', category: 'FNF', pokemon_ids: [25, 133, 94, 150, 151] },
    { key: 'family-guy-pibby-2', label: 'Family Guy Pibby FNF Event 2', description: 'Nya rytmutmaningar, special-Pokémon och unika eventmärken.', category: 'FNF', pokemon_ids: [39, 63, 52, 133, 150] },
    { key: 'sonic-fnf', label: 'Sonic FNF Event', description: 'Snabba rytmutmaningar och samlarbelöningar.', category: 'FNF', pokemon_ids: [25, 135, 26, 100, 101] },
    { key: 'indie-cross', label: 'Indie Cross Event', description: 'Utmaningar inspirerade av indiespel och unika eventföremål.', category: 'Special', pokemon_ids: [94, 133, 150, 282, 448] },
    { key: 'minecraft', label: 'Minecraft Event', description: 'Utforska, samla poäng och hitta Pokémon med sten- och grotttema.', category: 'Special', pokemon_ids: [74, 95, 76, 299, 476] },
    { key: 'fortnite-battle-royale', label: 'Fortnite: Battle Royale Event', description: 'Hoppa in i arenan, samla Battle Stars, klara uppdrag och lås upp exklusiva Pokémon-belöningar.', category: 'Gaming', rate: 5, currency_name: 'Battle Stars', pokemon_ids: [25, 56, 94, 133, 150, 448, 487], xp_multiplier: 1.25, reward_multiplier: 1.25, community_goal: 5000,
      quests: [
        { id: 'fortnite-drop-zone', title: 'Drop Zone: fånga 10 Pokémon', action: 'catch', target: 10, reward_pokemon_id: 56, badge: 'Drop Zone' },
        { id: 'fortnite-victory', title: 'Victory Royale: svara rätt 25 gånger', action: 'correct', target: 25, reward_pokemon_id: 25, badge: 'Victory Royale' },
        { id: 'fortnite-arena', title: 'Arena: genomför 5 tränarstrider', action: 'battle', target: 5, reward_pokemon_id: 448, badge: 'Arena Champion' },
        { id: 'fortnite-loot-hunt', title: 'Loot Hunt: hitta 2 shiny-Pokémon', action: 'shiny', target: 2, reward_pokemon_id: 150, badge: 'Legendary Loot' }
      ],
      shop_items: [
        { id: 'fortnite-shop-mankey', pokemon_id: 56, cost: 50 },
        { id: 'fortnite-shop-eevee', pokemon_id: 133, cost: 100 },
        { id: 'fortnite-shop-gengar', pokemon_id: 94, cost: 175 },
        { id: 'fortnite-shop-lucario', pokemon_id: 448, cost: 250 },
        { id: 'fortnite-shop-giratina', pokemon_id: 487, cost: 400 }
      ]
    },
    { key: 'halloween', label: 'Halloween Event', description: 'Spöktema, kvällsuppdrag och kusliga Pokédex-belöningar.', category: 'Säsong', pokemon_ids: [92, 93, 94, 200, 442] },
    { key: 'christmas-event', label: 'Christmas Event', description: 'Vinteruppdrag, julklappar och Pokémon från Pokédexet.', category: 'Säsong', pokemon_ids: [25, 133, 225, 471, 582] },
    { key: 'easter', label: 'Easter Event', description: 'Äggjakt, vårutmaningar och samlarbelöningar.', category: 'Säsong', pokemon_ids: [172, 175, 113, 183, 440] },
    { key: 'summer', label: 'Summer Event', description: 'Sommaruppdrag och Pokémon med strand- och havstema.', category: 'Säsong', pokemon_ids: [118, 120, 131, 134, 320] },
    { key: 'winter', label: 'Winter Event', description: 'Isutmaningar och snöiga Pokédex-belöningar.', category: 'Säsong', pokemon_ids: [220, 221, 225, 215, 471] },
    { key: 'valentines', label: "Valentine's Event", description: 'Hjärtuppdrag och vänskapsbelöningar.', category: 'Säsong', pokemon_ids: [35, 39, 176, 183, 440] },
    { key: 'april-fools', label: 'April Fools Event', description: 'Tokiga uppdrag och överraskningar från Pokédexet.', category: 'Säsong', pokemon_ids: [54, 83, 132, 201, 202] },
    { key: 'new-year', label: 'New Year Event', description: 'Fyrverkeriutmaningar och årsskiftesbelöningar.', category: 'Säsong', pokemon_ids: [25, 202, 385, 487, 570] },
    { key: 'shiny-weekend', label: 'Shiny Weekend', description: 'Ökad shiny-chans och shiny-samlarmål.', category: 'Pokémon', pokemon_ids: [25, 133, 150, 249, 385], shiny_multiplier: 2 },
    { key: 'legendary-weekend', label: 'Legendary Weekend', description: 'Sällsynta möten och legendariska Pokédex-belöningar.', category: 'Pokémon', pokemon_ids: [150, 151, 249, 250, 384, 483, 493] },
    { key: 'eevee-festival', label: 'Eevee Festival', description: 'Eevee-familjen och utvecklingsutmaningar.', category: 'Pokémon', pokemon_ids: [133, 134, 135, 136, 196, 197, 470, 471] },
    { key: 'fossil-festival', label: 'Fossil Festival', description: 'Fossilfynd, urtidsuppdrag och samlarbelöningar.', category: 'Pokémon', pokemon_ids: [138, 140, 142, 345, 347, 408, 410, 696, 698] },
    { key: 'starter-festival', label: 'Starter Festival', description: 'Start-Pokémon från många generationer.', category: 'Pokémon', pokemon_ids: [1, 4, 7, 152, 155, 158, 252, 255, 258, 906] },
    { key: 'regional-forms', label: 'Regional Forms Event', description: 'Upptäck regionala Pokémon och klara formutmaningar.', category: 'Pokémon', pokemon_ids: [26, 27, 37, 50, 52, 77, 83, 100, 128, 222] },
    { key: 'global-catch', label: 'Global Catch Challenge', description: 'Alla tränare hjälps åt att samla eventpoäng.', category: 'Globalt', pokemon_ids: [25, 133, 150, 385], community_goal: 10000 },
    { key: 'shiny-hunt', label: 'Shiny Hunt Competition', description: 'Samla shiny-Pokémon och jämför eventpoäng.', category: 'Globalt', pokemon_ids: [25, 133, 172, 201, 385] },
    { key: 'math-marathon', label: 'Math Marathon', description: 'Svara rätt på mattefrågor för att samla eventpoäng.', category: 'Globalt', pokemon_ids: [25, 63, 96, 151] },
    { key: 'battle-cup', label: 'Pokémon Battle Cup', description: 'Klara stridsutmaningar och samla turneringsbelöningar.', category: 'Globalt', pokemon_ids: [68, 94, 150, 448] },
    { key: 'weekend-xp', label: 'Weekend XP Boost', description: 'Samla extra poäng under helgeventet.', category: 'Globalt', pokemon_ids: [25, 133, 385], xp_multiplier: 2 },
    { key: 'mystery-pokemon', label: 'Mystery Pokémon', description: 'Ett hemligt Pokémon-urval väntar under eventet.', category: 'Globalt', pokemon_ids: [132, 201, 351, 570] },
    { key: 'community-goal', label: 'Community Goal', description: 'Bidra med eventpoäng till tränarnas gemensamma mål.', category: 'Globalt', pokemon_ids: [25, 133, 150, 151], community_goal: 10000 },
    { key: 'daily-login', label: 'Daily Login Event', description: 'Samla eventpoäng genom dagliga matteutmaningar.', category: 'Globalt', pokemon_ids: [172, 175, 133, 385] },
    { key: 'random-pokemon', label: 'Random Pokémon Event', description: 'En slumpmässig Pokémon från eventpoolen dyker upp.', category: 'Special', pokemon_ids: [25, 54, 83, 133, 201, 151] },
    { key: 'tiny-pokemon', label: 'Tiny Pokémon Event', description: 'Möt små Pokémon och klara storleksutmaningar.', category: 'Special', pokemon_ids: [172, 173, 174, 280, 298, 353], size_mode: 'tiny' },
    { key: 'giant-pokemon', label: 'Giant Pokémon Event', description: 'Möt stora Pokémon och klara styrkeutmaningar.', category: 'Special', pokemon_ids: [143, 149, 321, 376, 445, 800], size_mode: 'giant' },
    { key: 'inverted-types', label: 'Inverted Types Event', description: 'Klara omvända typ- och Pokédexutmaningar.', category: 'Special', pokemon_ids: [6, 9, 3, 150, 149] },
    { key: 'mystery-box', label: 'Mystery Box Event', description: 'Samla eventpoäng och lås upp slumpmässiga Pokémonbelöningar.', category: 'Special', pokemon_ids: [132, 201, 386] },
    { key: 'double-rewards', label: 'Double Rewards Event', description: 'Dubbla belöningar när du svarar rätt.', category: 'Special', pokemon_ids: [25, 133, 385], reward_multiplier: 2 },
    { key: 'pokemon-takeover', label: 'Pokémon Takeover', description: 'En utvald grupp Pokémon tar över eventmötena.', category: 'Special', pokemon_ids: [10, 13, 16, 19, 21, 25] },
    { key: 'rare-spawn', label: 'Rare Spawn Event', description: 'Sällsynta Pokémon dyker upp oftare.', category: 'Special', pokemon_ids: [147, 150, 151, 249, 250, 385, 905] },
    { key: 'all-generations', label: 'All Generations Event', description: 'Pokémon från många generationer möts i samma event.', category: 'Special', pokemon_ids: [1, 152, 252, 387, 494, 650, 722, 810, 906] },
    { key: 'chaos-event', label: 'Chaos Event', description: 'Eventpoolen och utmaningarna ändras när eventet körs om.', category: 'Special', pokemon_ids: [25, 54, 132, 201, 570] }
  ];
  const EXTRA_EVENT_CATALOG = [
    ['Pokémon Mutation Lab', 'Experiment och mysterium', [132, 201, 351, 386, 772]],
    ['Professor\'s Secret Formula', 'Experiment och mysterium', [25, 54, 63, 96, 132]],
    ['The Missing Pokémon Files', 'Experiment och mysterium', [201, 202, 374, 772, 773]],
    ['Clone Laboratory', 'Experiment och mysterium', [132, 137, 151, 773, 1025]],
    ['The Forgotten Laboratory', 'Experiment och mysterium', [81, 82, 137, 474, 849]],
    ['DNA Discovery', 'Experiment och mysterium', [133, 134, 135, 136, 196, 197]],
    ['Pokémon X-Ray Event', 'Experiment och mysterium', [95, 366, 374, 375, 376]],
    ['The Unknown Signal', 'Experiment och mysterium', [100, 101, 337, 338, 800]],
    ['Secret Specimen Collection', 'Experiment och mysterium', [147, 148, 149, 249, 250]],
    ['Professor\'s Experiment Gone Wrong', 'Experiment och mysterium', [132, 201, 386, 772, 773]],
    ['Pokémon Carnival', 'Festival', [25, 39, 52, 133, 175]],
    ['Pokémon Circus', 'Festival', [122, 209, 308, 676, 855]],
    ['Talent Show Festival', 'Festival', [63, 122, 179, 300, 669]],
    ['Pokémon Fashion Week', 'Festival', [300, 301, 676, 682, 683]],
    ['Pokémon Cooking Contest', 'Festival', [4, 7, 104, 440, 511]],
    ['Pokémon Music Festival', 'Festival', [39, 40, 176, 700, 743]],
    ['Pokémon Art Exhibition', 'Festival', [150, 151, 385, 483, 484]],
    ['Pokémon Toy Festival', 'Festival', [137, 185, 371, 372, 778]],
    ['Pokémon Parade', 'Festival', [25, 133, 143, 448, 700]],
    ['Grand Pokémon Auction', 'Festival', [37, 38, 52, 53, 131]],
    ['Lost Island Expedition', 'Äventyr', [116, 117, 118, 119, 131]],
    ['The Underground Kingdom', 'Äventyr', [95, 207, 208, 438, 476]],
    ['Crystal Cavern Festival', 'Äventyr', [74, 75, 76, 303, 703]],
    ['The Abandoned Railway', 'Äventyr', [81, 82, 436, 437, 529]],
    ['Sky Castle Expedition', 'Äventyr', [16, 17, 18, 373, 714]],
    ['The Hidden Garden', 'Äventyr', [1, 2, 3, 102, 103]],
    ['Jungle Research Event', 'Äventyr', [114, 331, 357, 511, 735]],
    ['The Frozen Ship', 'Äventyr', [221, 225, 361, 613, 614]],
    ['Treasure Map Event', 'Äventyr', [52, 53, 427, 428, 777]],
    ['The Haunted Hotel Mystery', 'Äventyr', [92, 93, 94, 200, 769]],
    ['Robot Pokémon Takeover', 'Teknik', [81, 82, 137, 474, 599]],
    ['Mecha Festival', 'Teknik', [374, 375, 376, 808, 809]],
    ['Cyber Trainer Event', 'Teknik', [68, 94, 150, 448, 800]],
    ['Pokémon Factory', 'Teknik', [81, 82, 100, 101, 599]],
    ['Electric Grid Challenge', 'Teknik', [25, 26, 125, 135, 179]],
    ['Hologram Pokémon Event', 'Teknik', [137, 474, 772, 773, 800]],
    ['AI Pokémon Tournament', 'Teknik', [150, 448, 637, 773, 888]],
    ['The Broken Pokédex', 'Teknik', [137, 399, 474, 772, 773]],
    ['Rocket Engineering Festival', 'Teknik', [81, 82, 299, 436, 437]],
    ['Virtual Reality Event', 'Teknik', [132, 137, 201, 474, 773]],
    ['Pokémon Memory Masters', 'Minispel', [201, 359, 385, 708, 710]],
    ['Hidden Object Challenge', 'Minispel', [10, 11, 12, 167, 168]],
    ['Pokémon Jigsaw Festival', 'Minispel', [132, 201, 333, 352, 778]],
    ['The Great Maze', 'Minispel', [52, 53, 87, 88, 353]],
    ['Pokémon Color Match', 'Minispel', [120, 121, 302, 370, 717]],
    ['Number Combination Event', 'Minispel', [63, 65, 96, 102, 151]],
    ['Pokémon Spot the Difference', 'Minispel', [132, 201, 352, 778, 1017]],
    ['The Ultimate Sorting Game', 'Minispel', [27, 28, 50, 51, 52]],
    ['Pokémon Trivia Show', 'Minispel', [63, 65, 96, 122, 151]],
    ['The Perfect Pattern', 'Minispel', [201, 352, 774, 778, 1017]],
    ['Enchanted Forest Festival', 'Magiskt', [1, 43, 44, 45, 275]],
    ['The Wizarding Academy', 'Magiskt', [63, 65, 122, 196, 700]],
    ['Potion Master Event', 'Magiskt', [92, 93, 94, 280, 281]],
    ['The Magic Mirror', 'Magiskt', [132, 351, 352, 773, 778]],
    ['Fairy Tale Festival', 'Magiskt', [35, 36, 39, 40, 669]],
    ['The Lost Spellbook', 'Magiskt', [79, 80, 122, 605, 606]],
    ['Enchanted Castle', 'Magiskt', [94, 282, 354, 563, 681]],
    ['Magic Showdown', 'Magiskt', [63, 65, 79, 80, 700]],
    ['The Golden Wand', 'Magiskt', [25, 26, 135, 181, 385]],
    ['Dream World Carnival', 'Magiskt', [79, 80, 132, 200, 282]],
    ['Pokémon City Builder', 'Byggande', [95, 111, 112, 208, 476]],
    ['Build a Pokémon Center', 'Byggande', [52, 53, 113, 202, 531]],
    ['Pokémon Theme Park', 'Byggande', [25, 133, 143, 300, 676]],
    ['The Great Bridge Project', 'Byggande', [95, 112, 208, 410, 618]],
    ['Pokémon Aquarium Builder', 'Byggande', [7, 8, 9, 130, 131]],
    ['Pokémon Museum Builder', 'Byggande', [138, 139, 142, 345, 347]],
    ['Habitat Restoration', 'Byggande', [1, 43, 69, 101, 276]],
    ['The Great Decoration Contest', 'Byggande', [35, 39, 133, 300, 676]],
    ['Pokémon Village Festival', 'Byggande', [133, 172, 173, 174, 175]],
    ['Community Monument', 'Byggande', [95, 374, 375, 376, 483]],
    ['The 100 Trainer Challenge', 'Utmaning', [68, 106, 107, 448, 499]],
    ['Mirror Match Event', 'Utmaning', [25, 133, 150, 448, 800]],
    ['The Impossible Quiz', 'Utmaning', [65, 96, 151, 249, 250]],
    ['No Item Challenge', 'Utmaning', [68, 94, 150, 448, 800]],
    ['One Pokémon Cup', 'Utmaning', [25, 133, 143, 150, 448]],
    ['The Endless Arena', 'Utmaning', [68, 94, 150, 448, 800]],
    ['The Randomizer Cup', 'Utmaning', [132, 201, 351, 386, 773]],
    ['The Elemental Trials', 'Utmaning', [6, 9, 181, 260, 382]],
    ['The Grand Puzzle Boss', 'Utmaning', [65, 96, 201, 376, 800]],
    ['The Champion\'s Challenge', 'Utmaning', [149, 150, 248, 450, 721]],
    ['Pokémon Postcard Festival', 'Samlarevent', [25, 133, 175, 183, 700]],
    ['The Great Stamp Collection', 'Samlarevent', [83, 84, 85, 398, 628]],
    ['Pokémon Photography Contest', 'Samlarevent', [25, 39, 133, 700, 743]],
    ['The Collector\'s Museum', 'Samlarevent', [138, 142, 345, 408, 696]],
    ['Pokémon Trading Card Event', 'Samlarevent', [25, 133, 150, 384, 493]],
    ['The Golden Ticket Hunt', 'Samlarevent', [25, 52, 83, 385, 649]],
    ['Pokémon Restaurant Week', 'Samlarevent', [113, 441, 511, 573, 829]],
    ['The Great Delivery Event', 'Samlarevent', [83, 84, 85, 427, 428]],
    ['Pokémon Fashion Designer', 'Samlarevent', [300, 301, 676, 683, 832]],
    ['The Lost Post Office', 'Samlarevent', [83, 85, 201, 427, 428]],
    ['Pokémon Multiverse Expo', 'Megaevent', [25, 133, 150, 151, 493]],
    ['The Grand Collection Festival', 'Megaevent', [133, 135, 196, 197, 470, 471]],
    ['Pokémon World Records', 'Megaevent', [143, 149, 150, 249, 250]],
    ['The Ultimate Treasure Hunt', 'Megaevent', [52, 53, 83, 385, 777]],
    ['Pokémon Creator Festival', 'Megaevent', [25, 133, 151, 385, 493]],
    ['The Great Pokémon Exchange', 'Megaevent', [132, 133, 201, 700, 773]],
    ['The 24-Hour Challenge', 'Megaevent', [25, 133, 150, 249, 250]],
    ['Pokémon Hall of Fame', 'Megaevent', [150, 249, 250, 384, 483]],
    ['The Golden Celebration', 'Megaevent', [25, 52, 83, 385, 493]],
    ['The Ultimate Collector\'s Event', 'Megaevent', [25, 133, 150, 151, 249, 250, 384, 385, 483, 493]]
  ].map(([label, category, pokemonIds]) => {
    const key = label
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return {
      key,
      label,
      description: `${label}: kompletta uppdrag, samlingar och Pokémon-belöningar.`,
      category,
      pokemon_ids: pokemonIds
    };
  });
  const ALL_EVENT_CATALOG = [...EVENT_CATALOG, ...EXTRA_EVENT_CATALOG];
  window.GAME_EVENT_CATALOG_KEYS = new Set(ALL_EVENT_CATALOG.map((event) => event.key));
  const LEGACY_EVENT_SEEDS = [
    ['christmas', 'Jul-Event', 'Jul-Event med exklusiva Pokémon och julklappar.', [25, 133, 225, 471, 582]],
    ['olle', 'Olle Event', 'Olle-eventets egna belöningar och uppdrag.', [25]],
    ['lucas', 'Lucas Event', 'Lucas-eventets egna belöningar och uppdrag.', [25]],
    ['william', 'William Event', 'William-eventets egna belöningar och uppdrag.', [25]],
    ['linnea', 'Linnea Event', 'Linnea-eventets egna belöningar och uppdrag.', [25]],
    ['theo', 'Theo Event', 'Theo-eventets egna belöningar och uppdrag.', [25]],
    ['dumpling', 'Dumpling Event', 'Dumpling-eventets egna belöningar och uppdrag.', [25]],
    ['manna', 'Manna Event', 'Manna-eventets egna belöningar och uppdrag.', [25]],
    ['tilda', 'Tilda Event', 'Tilda-eventets egna belöningar och uppdrag.', [25]],
    ['bob', 'Bob Event', 'Bob-eventets egna belöningar och uppdrag.', [25]],
    ['glitchfall', 'Simpsons: Pibby-katastrofen', 'Springfield är infekterat!', [25, 94, 133, 150, 151]],
    ['rhythmrush', 'Family Guy: Quahogs undergång', 'Quahog är under attack!', [39, 63, 52, 133, 150]],
    ['vida', 'Vida Event', 'Vida-eventets egna belöningar och uppdrag.', [25]],
    ['kanto', 'Kanto Region-event', 'Samla Kantos Pokémon för att låsa upp nästa region.', [1, 2, 3, 25, 150]],
    ['johto', 'Johto Region-event', 'Samla Johotos Pokémon för att låsa upp nästa region.', [152, 153, 154, 249, 250]],
    ['hoenn', 'Hoenn Region-event', 'Samla Hoenns Pokémon för att låsa upp nästa region.', [252, 253, 254, 382, 383]],
    ['sinnoh', 'Sinnoh Region-event', 'Samla Sinnohs Pokémon för att låsa upp nästa region.', [387, 388, 389, 483, 484]],
    ['unova', 'Unova Region-event', 'Samla Unovas Pokémon för att låsa upp nästa region.', [494, 495, 496, 643, 644]],
    ['kalos', 'Kalos Region-event', 'Samla Kalos Pokémon för att låsa upp nästa region.', [650, 651, 652, 716, 717]],
    ['alola', 'Alola Region-event', 'Samla Alolas Pokémon för att låsa upp nästa region.', [722, 723, 724, 785, 786]],
    ['galar', 'Galar Region-event', 'Samla Galars Pokémon för att låsa upp nästa region.', [810, 811, 812, 888, 889]],
    ['paldea', 'Paldea Region-event', 'Samla Paldeas Pokémon för att låsa upp nästa region.', [906, 907, 908, 1007, 1008]]
  ].map(([key, label, description, pokemonIds]) => ({
    key, label, description, category: 'Klassiskt', pokemon_ids: pokemonIds
  }));

  const ACTIONS = new Set(['question', 'correct', 'catch', 'shiny', 'battle']);
  const grid = document.getElementById('gameEventGrid');
  const statusHost = document.getElementById('gameEventStatus');
  const progressByEvent = new Map();
  const leaderboardByEvent = new Map();
  const communityTotalByEvent = new Map();
  const dailyLoginByEvent = new Map();
  let eventRows = [];
  let loadedUserId = null;
  let dailyLoginAttemptKey = '';
  let adminMounted = false;
  let lastLoadAt = 0;

  function client() {
    return window.supabaseGameClient || null;
  }

  function isAdmin() {
    const role = String(document.getElementById('currentRole')?.textContent || '').toLowerCase();
    return ['admin', 'owner'].includes(role);
  }

  async function setEventActive(row, active) {
    const database = client();
    if (!isAdmin() || !database) {
      if (statusHost) statusHost.textContent = 'Logga in med ett admin-/owner-konto för att starta event.';
      return;
    }
    const config = window.EVENT_CONFIG[row.event_key];
    const payload = {
      event_key: row.event_key,
      label: row.label,
      active,
      rate: Number(row.rate) || 2,
      starts_at: null,
      ends_at: null,
      event_data: config?.eventData || row.event_data || {},
      updated_at: new Date().toISOString()
    };
    const { error } = await database.from('game_events').upsert(payload, { onConflict: 'event_key' });
    if (error) {
      console.error('Eventet kunde inte startas:', error);
      if (statusHost) statusHost.textContent = `Eventet kunde inte ${active ? 'startas' : 'stoppas'}: ${error.message}`;
      return;
    }
    Object.assign(row, payload, { _synthetic: false });
    if (config) {
      config.active = active;
      config.startsAt = null;
      config.endsAt = null;
    }
    if (statusHost) statusHost.textContent = `${row.label} ${active ? 'startat' : 'stoppat'}.`;
    await fetchEvents();
  }

  function defaultEventData(key, label, supplied = {}) {
    const seed = [...ALL_EVENT_CATALOG, ...LEGACY_EVENT_SEEDS].find((event) => event.key === key);
    const config = window.EVENT_CONFIG?.[key];
    const pool = Array.isArray(supplied.pokemon_ids) && supplied.pokemon_ids.length
      ? supplied.pokemon_ids.map(Number)
      : seed?.pokemon_ids || (config?.rewards || []).map((reward) => Number(reward.id)).filter(Number.isInteger).filter((id) => id > 0) || [25];
    const ids = [...new Set(pool.filter((id) => Number.isInteger(id) && id >= 1 && id <= 1025))];
    const pokemonIds = ids.length ? ids : [25];
    const makeQuest = (id, title, action, target, pokemonId) => ({
      id: `${key}-${id}`,
      title,
      action,
      target,
      reward_pokemon_id: pokemonId,
      badge: `${label} ${id}`
    });
    const defaultQuests = [
      makeQuest('catch', 'Fånga 5 eventmöten', 'catch', 5, pokemonIds[0]),
      makeQuest('correct', 'Svara rätt 10 gånger', 'correct', 10, pokemonIds[Math.min(1, pokemonIds.length - 1)]),
      makeQuest('shiny', 'Hitta 1 shiny-Pokémon', 'shiny', 1, pokemonIds[Math.min(2, pokemonIds.length - 1)])
    ];
    const defaultShop = pokemonIds.slice(0, 3).map((pokemonId, index) => ({
      id: `${key}-shop-${pokemonId}`,
      pokemon_id: pokemonId,
      cost: (index + 1) * 10
    }));
    return {
      description: seed?.description || supplied.description || `${label}: samla eventpoäng och klara uppdrag.`,
      category: seed?.category || supplied.category || 'Special',
      currency_name: seed?.currency_name || 'Eventpoäng',
      pokemon_ids: pokemonIds,
      quests: seed?.quests || defaultQuests,
      shop_items: seed?.shop_items || defaultShop,
      xp_multiplier: 1,
      reward_multiplier: 1,
      ...(seed?.xp_multiplier ? { xp_multiplier: seed.xp_multiplier } : {}),
      ...(seed?.reward_multiplier ? { reward_multiplier: seed.reward_multiplier } : {}),
      ...(seed?.shiny_multiplier ? { shiny_multiplier: seed.shiny_multiplier } : {}),
      ...(seed?.size_mode ? { size_mode: seed.size_mode } : {}),
      ...(seed?.community_goal ? { community_goal: seed.community_goal } : {}),
      ...supplied
    };
  }

  function applyEventRow(row) {
    if (!window.EVENT_CONFIG) return;
    const key = String(row.event_key || '');
    if (!key) return;
    const config = window.EVENT_CONFIG[key] || { label: row.label || key, active: false, rate: 1, rewards: [] };
    config.usesPokedexPool = window.GAME_EVENT_CATALOG_KEYS.has(key) || !config.rewards?.length;
    config.label = String(row.label || config.label || key);
    config.rate = Number.isFinite(Number(row.rate)) ? Number(row.rate) : Number(config.rate || 1);
    config.eventData = defaultEventData(key, config.label, row.event_data || config.eventData || {});
    config.startsAt = row.starts_at || null;
    config.endsAt = row.ends_at || null;
    const start = config.startsAt ? Date.parse(config.startsAt) : null;
    const end = config.endsAt ? Date.parse(config.endsAt) : null;
    if (Number.isFinite(start) || Number.isFinite(end)) {
      const now = Date.now();
      config.active = (start === null || !Number.isFinite(start) || now >= start)
        && (end === null || !Number.isFinite(end) || now < end);
    } else {
      config.active = !!row.active;
    }
    config.updatedAt = row.updated_at || null;
    window.EVENT_CONFIG[key] = config;
  }

  function isEventActive(row) {
    return !!window.EVENT_CONFIG?.[row.event_key]?.active;
  }

  function localDateTime(value) {
    if (!value) return '';
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return '';
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 16);
  }

  function remainingTime(value) {
    const end = Date.parse(value || '');
    if (!Number.isFinite(end)) return '';
    const seconds = Math.max(0, Math.floor((end - Date.now()) / 1000));
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return days ? `${days} d ${hours} h kvar` : `${hours} h ${minutes} min kvar`;
  }

  function currentProgress(key) {
    return progressByEvent.get(key) || { points: 0, action_counts: {}, claimed_quests: {} };
  }

  async function loadProgress() {
    const database = client();
    const userId = window.supabaseGameUserId || window.__supabaseUserId || null;
    if (loadedUserId !== userId) {
      progressByEvent.clear();
      dailyLoginByEvent.clear();
      dailyLoginAttemptKey = '';
    }
    if (!database || !userId) {
      loadedUserId = userId;
      progressByEvent.clear();
      return;
    }
    if (loadedUserId === userId && Date.now() - lastLoadAt < 10000) return;
    const { data, error } = await database.from('game_event_players')
      .select('event_key, points, action_counts, claimed_quests')
      .eq('user_id', userId);
    if (error) {
      console.error('Eventframsteg kunde inte hämtas:', error);
      if (statusHost) statusHost.textContent = `Eventdata kunde inte hämtas: ${error.message}. Kör supabase/game-events.sql.`;
      return;
    }
    progressByEvent.clear();
    (data || []).forEach((row) => progressByEvent.set(row.event_key, {
      points: Number(row.points || 0),
      action_counts: row.action_counts || {},
      claimed_quests: row.claimed_quests || {}
    }));
    loadedUserId = userId;
    lastLoadAt = Date.now();
  }

  async function claimDailyLogin(row) {
    const database = client();
    const userId = window.supabaseGameUserId || window.__supabaseUserId;
    if (!database || !userId) return;
    const attemptKey = `${userId}:${new Date().toISOString().slice(0, 10)}`;
    if (dailyLoginAttemptKey === attemptKey) return;
    dailyLoginAttemptKey = attemptKey;
    const { data, error } = await database.rpc('claim_game_event_daily_login', {
      p_event_key: row.event_key
    });
    if (error || !data?.ok) {
      dailyLoginAttemptKey = '';
      console.error('Daglig eventbonus kunde inte hämtas:', error || data);
      return;
    }
    dailyLoginByEvent.set(row.event_key, data);
    progressByEvent.set(row.event_key, {
      points: Number(data.points || 0),
      action_counts: data.action_counts || {},
      claimed_quests: data.claimed_quests || {}
    });
  }

  async function refreshInventoryAfterReward() {
    if (typeof window.refreshSupabasePokemonInventory === 'function') {
      await window.refreshSupabasePokemonInventory();
    }
  }

  async function claimQuest(eventRow, quest) {
    const database = client();
    if (!database || !window.supabaseGameUserId) {
      if (statusHost) statusHost.textContent = 'Logga in och anslut Supabase för att hämta eventbelöningar.';
      return;
    }
    const { data, error } = await database.rpc('claim_game_event_quest', {
      p_event_key: eventRow.event_key,
      p_quest_id: quest.id
    });
    if (error || !data?.ok) {
      console.error('Eventuppdrag kunde inte hämtas:', error || data);
      if (statusHost) statusHost.textContent = `Uppdragsbelöningen kunde inte hämtas: ${error?.message || data?.reason || 'okänt fel'}.`;
      return;
    }
    await refreshInventoryAfterReward();
    await loadProgress();
    await renderEvents();
  }

  async function buyShopItem(eventRow, item) {
    const database = client();
    if (!database || !window.supabaseGameUserId) {
      if (statusHost) statusHost.textContent = 'Logga in och anslut Supabase för att handla.';
      return;
    }
    const { data, error } = await database.rpc('purchase_game_event_reward', {
      p_event_key: eventRow.event_key,
      p_item_id: item.id
    });
    if (error || !data?.ok) {
      console.error('Eventbutiken kunde inte genomföra köpet:', error || data);
      if (statusHost) statusHost.textContent = `Köpet misslyckades: ${error?.message || data?.reason || 'okänt fel'}.`;
      return;
    }
    await refreshInventoryAfterReward();
    await loadProgress();
    await renderEvents();
  }

  function renderQuests(card, row, config) {
    const data = config.eventData;
    const progress = currentProgress(row.event_key);
    const heading = document.createElement('h4');
    heading.textContent = 'Eventuppdrag';
    card.appendChild(heading);
    (data.quests || []).forEach((quest) => {
      const actionCount = Number(progress.action_counts?.[quest.action] || 0);
      const claimed = !!progress.claimed_quests?.[quest.id];
      const item = document.createElement('div');
      item.className = 'event-quest';
      const description = document.createElement('span');
      const rewardName = window.getPokemonName ? window.getPokemonName(quest.reward_pokemon_id) : `Pokémon #${quest.reward_pokemon_id}`;
      description.textContent = `${quest.title} (${Math.min(actionCount, quest.target)}/${quest.target}) — ${claimed ? '✓ ' : ''}${rewardName}${quest.badge ? ` · Märke: ${quest.badge}` : ''}`;
      item.appendChild(description);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn gold';
      button.textContent = claimed ? 'Hämtad' : 'Hämta';
      button.disabled = claimed || actionCount < Number(quest.target) || !window.supabaseGameUserId;
      button.addEventListener('click', () => { void claimQuest(row, quest); });
      item.appendChild(button);
      card.appendChild(item);
    });
  }

  function renderShop(card, row, config) {
    const heading = document.createElement('h4');
    heading.textContent = 'Eventbutik';
    card.appendChild(heading);
    const points = currentProgress(row.event_key).points;
    (config.eventData.shop_items || []).forEach((item) => {
      const name = window.getPokemonName ? window.getPokemonName(item.pokemon_id) : `Pokémon #${item.pokemon_id}`;
      const rowNode = document.createElement('div');
      rowNode.className = 'event-shop-item';
      const label = document.createElement('span');
      label.textContent = `${name} — ${item.cost} ${config.eventData.currency_name || 'Eventpoäng'}`;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn blue';
      button.textContent = 'Köp';
      button.disabled = points < Number(item.cost) || !window.supabaseGameUserId;
      button.addEventListener('click', () => { void buyShopItem(row, item); });
      rowNode.append(label, button);
      card.appendChild(rowNode);
    });
  }

  async function loadLeaderboards() {
    const database = client();
    const activeRows = eventRows.filter(isEventActive);
    if (!database || !activeRows.length) return;
    await Promise.all(activeRows.map(async (row) => {
      const cached = leaderboardByEvent.get(row.event_key);
      if (cached && Date.now() - cached.loadedAt < 30000) return;
      const { data, error } = await database.rpc('get_game_event_leaderboard', {
        p_event_key: row.event_key,
        p_limit: 10
      });
      if (error) {
        console.error('Eventtopplistan kunde inte hämtas:', error);
        return;
      }
      leaderboardByEvent.set(row.event_key, { data: data || [], loadedAt: Date.now() });
      if (Number(window.EVENT_CONFIG[row.event_key]?.eventData?.community_goal) > 0) {
        const { data: total, error: totalError } = await database.rpc('get_game_event_total_points', {
          p_event_key: row.event_key
        });
        if (totalError) {
          console.error('Gemensamma eventpoäng kunde inte hämtas:', totalError);
        } else {
          communityTotalByEvent.set(row.event_key, Number(total || 0));
        }
      }
    }));
  }

  function renderLeaderboard(card, row) {
    const heading = document.createElement('h4');
    heading.textContent = 'Eventtopplista';
    card.appendChild(heading);
    const cache = leaderboardByEvent.get(row.event_key);
    if (!cache?.data?.length) {
      const message = document.createElement('p');
      message.textContent = 'Bli först med att samla eventpoäng!';
      card.appendChild(message);
      return;
    }
    cache.data.forEach((entry, index) => {
      const line = document.createElement('p');
      line.textContent = `${index + 1}. ${entry.username} — ${entry.points} poäng`;
      card.appendChild(line);
    });
  }

  function showGlobalPopup(row) {
    if (!isEventActive(row)) return;
    const config = window.EVENT_CONFIG[row.event_key];
    const marker = `${row.event_key}:${row.starts_at || row.updated_at || ''}`;
    try {
      if (sessionStorage.getItem('game-event-popup:' + marker)) return;
      sessionStorage.setItem('game-event-popup:' + marker, 'shown');
    } catch (error) {
      console.error('Event-popupens visningsstatus kunde inte sparas:', error);
    }
    const backdrop = document.createElement('div');
    backdrop.className = 'event-popup-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    const panel = document.createElement('article');
    panel.className = 'event-popup-card';
    const title = document.createElement('h2');
    title.textContent = `🎉 ${config.label} har startat!`;
    const description = document.createElement('p');
    description.textContent = config.eventData.description || 'Eventet är live. Samla eventpoäng och klara uppdrag!';
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'btn blue';
    close.textContent = 'Till eventet';
    close.addEventListener('click', () => {
      backdrop.remove();
      document.getElementById('gameEventsSection')?.scrollIntoView({ behavior: 'smooth' });
    });
    panel.append(title, description, close);
    backdrop.appendChild(panel);
    document.body.appendChild(backdrop);
  }

  async function renderEvents() {
    if (!grid) return;
    const upcoming = eventRows.filter((row) => {
      const start = Date.parse(row.starts_at || '');
      return Number.isFinite(start) && start > Date.now();
    });
    grid.replaceChildren();
    eventRows.forEach((row) => {
      const config = window.EVENT_CONFIG?.[row.event_key];
      if (!config) return;
      const active = isEventActive(row);
      const card = document.createElement('article');
      card.className = `game-event-card${active ? ' active' : ''}`;
      if (config.eventData.image_url) {
        const image = document.createElement('img');
        image.src = config.eventData.image_url;
        image.alt = `${config.label} eventbild`;
        image.loading = 'lazy';
        card.appendChild(image);
      }
      const title = document.createElement('h3');
      title.textContent = config.label;
      const state = document.createElement('p');
      state.className = `event-status${active ? ' active' : ''}`;
      const countdown = active && row.ends_at ? remainingTime(row.ends_at) : !active && row.starts_at ? remainingTime(row.starts_at) : '';
      state.textContent = active ? `Pågår nu${countdown ? ` · ${countdown}` : ''}` : upcoming.some((event) => event.event_key === row.event_key) ? `Startar snart · ${countdown}` : 'Pausat';
      const description = document.createElement('p');
      description.textContent = config.eventData.description || '';
      const pool = document.createElement('p');
      const poolNames = config.usesPokedexPool
        ? (config.eventData.pokemon_ids || []).slice(0, 5).map((id) => window.getPokemonName ? window.getPokemonName(id) : `#${id}`)
        : (config.rewards || []).slice(0, 5).map((reward) => reward.name);
      pool.textContent = `Event-Pokémon: ${poolNames.join(', ') || 'Inga belöningar konfigurerade'}`;
      card.append(title, state, description, pool);
      if (isAdmin()) {
        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = `btn ${active ? 'red' : 'blue'}`;
        toggle.textContent = active ? 'Stoppa event' : 'Starta event';
        toggle.addEventListener('click', () => {
          toggle.disabled = true;
          void setEventActive(row, !active).finally(() => { toggle.disabled = false; });
        });
        card.appendChild(toggle);
      }
      if (active) {
        const progress = currentProgress(row.event_key);
        const points = document.createElement('strong');
        points.textContent = `Dina ${config.eventData.currency_name || 'Eventpoäng'}: ${progress.points || 0}`;
        card.appendChild(points);
        const level = Math.min(50, 1 + Math.floor(Number(progress.points || 0) / 25));
        const levelText = document.createElement('p');
        levelText.textContent = `Eventnivå ${level}/50 · Nästa nivå vid ${Math.min(1250, level * 25)} poäng`;
        card.appendChild(levelText);
        const collection = document.createElement('p');
        collection.textContent = `Samling: ${(config.eventData.pokemon_ids || []).map((id) => window.getPokemonName ? window.getPokemonName(id) : `#${id}`).join(', ')}`;
        card.appendChild(collection);
        if (level >= 10) {
          const secret = document.createElement('p');
          secret.textContent = `Hemlig belöning: nivå ${level >= 25 ? '25' : '10'}-överraskningen är upplåst`;
          card.appendChild(secret);
        }
        if (row.event_key === 'daily-login') {
          const dailyStatus = document.createElement('p');
          dailyStatus.textContent = dailyLoginByEvent.get(row.event_key)?.claimed
            ? 'Dagens inloggningsbonus: +1 eventpoäng!'
            : 'Dagens inloggningsbonus är redan hämtad.';
          card.appendChild(dailyStatus);
        }
        renderQuests(card, row, config);
        renderShop(card, row, config);
        renderLeaderboard(card, row);
        if (Number(config.eventData.community_goal) > 0) {
          const shared = document.createElement('p');
          const contribution = communityTotalByEvent.get(row.event_key) || 0;
          shared.textContent = `Gemensamt mål: ${contribution}/${config.eventData.community_goal} poäng`;
          card.appendChild(shared);
        }
        showGlobalPopup(row);
      }
      grid.appendChild(card);
    });
    const archive = document.createElement('section');
    archive.className = 'admin-box';
    const archiveTitle = document.createElement('h3');
    archiveTitle.textContent = 'Eventförråd och samlingar';
    archive.appendChild(archiveTitle);
    const inactiveRows = eventRows.filter((row) => !isEventActive(row));
    const archiveText = document.createElement('p');
    archiveText.textContent = inactiveRows.length
      ? `Tidigare och kommande event: ${inactiveRows.map((row) => window.EVENT_CONFIG[row.event_key]?.label || row.label).join(', ')}`
      : 'Alla event i katalogen finns i eventförrådet.';
    archive.appendChild(archiveText);
    grid.appendChild(archive);
    const voting = document.createElement('section');
    voting.className = 'admin-box';
    const votingTitle = document.createElement('h3');
    votingTitle.textContent = 'Rösta på nästa event';
    voting.appendChild(votingTitle);
    const voteChoices = eventRows.filter((row) => !isEventActive(row)).slice(0, 5);
    if (!voteChoices.length) {
      const noVotes = document.createElement('p');
      noVotes.textContent = 'Inga kommande event att rösta på ännu.';
      voting.appendChild(noVotes);
    } else {
      voteChoices.forEach((row) => {
        const choice = document.createElement('button');
        choice.type = 'button';
        choice.className = 'btn gold';
        choice.textContent = `Rösta: ${row.label}`;
        choice.addEventListener('click', () => {
          const voteKey = `pokemon-event-vote:${window.supabaseGameUserId || 'guest'}`;
          localStorage.setItem(voteKey, row.event_key);
          choice.textContent = `Din röst: ${row.label}`;
        });
        voting.appendChild(choice);
      });
    }
    grid.appendChild(voting);
    if (statusHost && !statusHost.textContent.startsWith('Eventdata kunde inte') && !statusHost.textContent.startsWith('Köpet') && !statusHost.textContent.startsWith('Uppdrags')) {
      statusHost.textContent = eventRows.length ? `${eventRows.length} event i katalogen${activeEventsCount() ? ` · ${activeEventsCount()} aktiva` : ''}.` : 'Eventkatalogen väntar på Supabase.';
    }
  }

  function activeEventsCount() {
    return eventRows.filter(isEventActive).length;
  }

  window.recordGameEventActions = async function recordGameEventActions(actions) {
    const database = client();
    if (!database || !window.supabaseGameUserId) return;
    const validActions = [...new Set((actions || []).filter((action) => ACTIONS.has(action)))];
    if (!validActions.length) return;
    const activeRows = eventRows.filter(isEventActive);
    for (const row of activeRows) {
      const { data, error } = await database.rpc('award_game_event_actions', {
        p_event_key: row.event_key,
        p_actions: validActions
      });
      if (error) {
        console.error(`Eventpoäng kunde inte sparas för ${row.event_key}:`, error);
        if (statusHost) statusHost.textContent = `Eventpoäng kunde inte sparas: ${error.message}. Kör supabase/game-events.sql.`;
        continue;
      }
      if (data?.ok) {
        progressByEvent.set(row.event_key, {
          points: Number(data.points || 0),
          action_counts: data.action_counts || {},
          claimed_quests: data.claimed_quests || {}
        });
      }
    }
    await renderEvents();
  };

  async function fetchEvents() {
    const database = client();
    if (!database) return;
    const { data, error } = await database.from('game_events').select('*').order('label');
    if (error) {
      console.error('Eventkatalogen kunde inte hämtas:', error);
      if (statusHost) statusHost.textContent = `Eventkatalog kunde inte läsas: ${error.message}. Kör supabase/game-events.sql.`;
      return;
    }
    eventRows = data || [];
    const existingKeys = new Set(eventRows.map((row) => String(row.event_key)));
    const allSeeds = [...LEGACY_EVENT_SEEDS, ...ALL_EVENT_CATALOG];
    allSeeds.forEach((seed) => {
      if (existingKeys.has(seed.key)) return;
      const syntheticConfig = window.EVENT_CONFIG[seed.key] || {
        label: seed.label,
        active: false,
        rate: Number(seed.rate) || 2,
        rewards: []
      };
      syntheticConfig.rate = Number(seed.rate) || syntheticConfig.rate || 2;
      syntheticConfig.label = seed.label;
      syntheticConfig.eventData = defaultEventData(seed.key, seed.label, {
        description: seed.description,
        category: seed.category,
        pokemon_ids: seed.pokemon_ids
      });
      window.EVENT_CONFIG[seed.key] = syntheticConfig;
      eventRows.push({
        event_key: seed.key,
        label: seed.label,
        active: false,
        rate: Number(seed.rate) || 2,
        starts_at: null,
        ends_at: null,
        event_data: syntheticConfig.eventData,
        updated_at: null,
        _synthetic: true
      });
    });
    eventRows.forEach(applyEventRow);
    window.refreshDexIndex?.();
    await loadProgress();
    const dailyLoginEvent = eventRows.find((row) => row.event_key === 'daily-login' && isEventActive(row));
    if (dailyLoginEvent) await claimDailyLogin(dailyLoginEvent);
    await loadLeaderboards();
    await renderEvents();
    window.renderEventAdminList?.();
  }

  window.renderLiveGameEvents = renderEvents;
  window.refreshLiveGameEvents = fetchEvents;

  function slugify(value) {
    return String(value || '').toLowerCase().trim()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  }

  function makeField(parent, labelText, name, type = 'text') {
    const label = document.createElement('label');
    label.style.cssText = 'display:grid;gap:4px;margin:8px 0;font-weight:700;';
    label.textContent = labelText;
    const input = document.createElement(type === 'textarea' ? 'textarea' : 'input');
    input.name = name;
    if (type !== 'textarea') input.type = type;
    else input.rows = 3;
    input.style.cssText = 'width:100%;';
    label.appendChild(input);
    parent.appendChild(label);
    return input;
  }

  function mountAdminManager() {
    if (adminMounted || !isAdmin()) return;
    const panel = document.getElementById('eventsTabPanel');
    if (!panel) return;
    const box = document.createElement('section');
    box.id = 'eventManager';
    box.className = 'admin-box';
    const heading = document.createElement('h3');
    heading.textContent = '🧰 Eventverkstad';
    const intro = document.createElement('p');
    intro.textContent = 'Skapa, schemalägg, redigera, kör om och ta bort events. Belöningar väljs från det riktiga Pokédexet.';
    const form = document.createElement('form');
    form.id = 'eventEditorForm';
    form.className = 'campaign-card';
    const keyField = makeField(form, 'Event-ID (små bokstäver och bindestreck)', 'event_key');
    const titleField = makeField(form, 'Eventnamn', 'label');
    const descriptionField = makeField(form, 'Beskrivning', 'description', 'textarea');
    const rateField = makeField(form, 'Möteschans (%)', 'rate', 'number');
    rateField.min = '0';
    rateField.max = '100';
    rateField.step = '0.1';
    const startsField = makeField(form, 'Starttid (valfri)', 'starts_at', 'datetime-local');
    const endsField = makeField(form, 'Sluttid (valfri)', 'ends_at', 'datetime-local');
    const currencyField = makeField(form, 'Eventvalutans namn', 'currency_name');
    const poolField = makeField(form, 'Pokémonpool (namn eller Pokédexnummer, kommaseparerade)', 'pokemon_ids');
    const xpField = makeField(form, 'Poängmultiplikator', 'xp_multiplier', 'number');
    xpField.min = '1';
    xpField.max = '5';
    xpField.step = '0.1';
    const rewardField = makeField(form, 'Belöningsmultiplikator', 'reward_multiplier', 'number');
    rewardField.min = '1';
    rewardField.max = '5';
    rewardField.step = '0.1';
    const questsField = makeField(form, 'Eventuppdrag (JSON)', 'quests', 'textarea');
    questsField.rows = 6;
    const shopField = makeField(form, 'Eventbutik (JSON)', 'shop_items', 'textarea');
    shopField.rows = 5;
    const imageField = makeField(form, 'Eventbild (PNG, JPG, WEBP eller GIF; max 5 MB)', 'image', 'file');
    imageField.accept = 'image/png,image/jpeg,image/webp,image/gif';
    const formStatus = document.createElement('p');
    formStatus.setAttribute('role', 'status');
    const saveButton = document.createElement('button');
    saveButton.type = 'submit';
    saveButton.className = 'btn blue';
    saveButton.textContent = 'Skapa event';
    const resetButton = document.createElement('button');
    resetButton.type = 'button';
    resetButton.className = 'btn secondary';
    resetButton.textContent = 'Nytt event';
    resetButton.addEventListener('click', () => {
      form.reset();
      keyField.readOnly = false;
      rateField.value = '2';
      currencyField.value = 'Eventpoäng';
      xpField.value = '1';
      rewardField.value = '1';
      questsField.value = '';
      shopField.value = '';
      saveButton.textContent = 'Skapa event';
      formStatus.textContent = '';
    });
    form.append(saveButton, resetButton, formStatus);
    const listHeading = document.createElement('h4');
    listHeading.textContent = 'Eventkatalog och schemaläggning';
    const list = document.createElement('div');
    list.id = 'eventManagerList';
    box.append(heading, intro, form, listHeading, list);
    panel.appendChild(box);
    adminMounted = true;

    function edit(row) {
      const config = window.EVENT_CONFIG[row.event_key];
      const data = config.eventData;
      keyField.value = row.event_key;
      keyField.readOnly = true;
      titleField.value = row.label;
      descriptionField.value = data.description || '';
      rateField.value = String(row.rate);
      startsField.value = localDateTime(row.starts_at);
      endsField.value = localDateTime(row.ends_at);
      currencyField.value = data.currency_name || 'Eventpoäng';
      poolField.value = (data.pokemon_ids || []).map((id) => window.getPokemonName ? window.getPokemonName(id) : String(id)).join(', ');
      xpField.value = String(data.xp_multiplier || 1);
      rewardField.value = String(data.reward_multiplier || 1);
      questsField.value = JSON.stringify(data.quests || [], null, 2);
      shopField.value = JSON.stringify(data.shop_items || [], null, 2);
      saveButton.textContent = 'Spara ändringar';
      formStatus.textContent = `Redigerar ${row.label}.`;
      form.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    async function uploadImage(file, eventKey) {
      if (!file) return null;
      if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type) || file.size > 5 * 1024 * 1024) {
        throw new Error('Välj en PNG-, JPG-, WEBP- eller GIF-bild på högst 5 MB.');
      }
      const storage = client()?.storage?.from('game-event-images');
      if (!storage) throw new Error('Supabase Storage saknas.');
      const extension = file.type === 'image/jpeg' ? 'jpg' : file.type.split('/')[1];
      const nonce = window.crypto?.randomUUID ? window.crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const path = `${eventKey}/${nonce}.${extension}`;
      const { error } = await storage.upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw error;
      return storage.getPublicUrl(path).data.publicUrl;
    }

    function parseJson(field, label, fallback) {
      if (!field.value.trim()) return fallback;
      let parsed;
      try {
        parsed = JSON.parse(field.value);
      } catch (error) {
        throw new Error(`${label} måste vara giltig JSON.`);
      }
      if (!Array.isArray(parsed)) throw new Error(`${label} måste vara en JSON-lista.`);
      return parsed;
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!isAdmin()) return;
      const database = client();
      if (!database) {
        formStatus.textContent = 'Supabase är inte anslutet.';
        return;
      }
      const label = titleField.value.trim();
      const key = slugify(keyField.value || label);
      const rate = Number(rateField.value);
      const xpMultiplier = Number(xpField.value);
      const rewardMultiplier = Number(rewardField.value);
      if (!label || !key || !Number.isFinite(rate) || rate < 0 || rate > 100) {
        formStatus.textContent = 'Ange eventnamn, giltigt ID och möteschans mellan 0 och 100.';
        return;
      }
      const pokemonIds = poolField.value.split(',').map((token) => {
        const value = token.trim();
        return window.resolvePokemonId?.(value) || (/^\d+$/.test(value) ? value : null);
      }).filter(Boolean).map(Number);
      if (!pokemonIds.length || pokemonIds.some((id) => !Number.isInteger(id) || id < 1 || id > 1025)) {
        formStatus.textContent = 'Välj minst en riktig Pokémon från Pokédexet.';
        return;
      }
      const startsAt = startsField.value ? new Date(startsField.value) : null;
      const endsAt = endsField.value ? new Date(endsField.value) : null;
      if ((startsAt && !Number.isFinite(startsAt.getTime())) || (endsAt && !Number.isFinite(endsAt.getTime()))
          || (startsAt && endsAt && endsAt <= startsAt)) {
        formStatus.textContent = 'Sluttiden måste vara efter starttiden.';
        return;
      }
      if (!Number.isFinite(xpMultiplier) || xpMultiplier < 1 || xpMultiplier > 5
          || !Number.isFinite(rewardMultiplier) || rewardMultiplier < 1 || rewardMultiplier > 5) {
        formStatus.textContent = 'Multiplikatorerna måste vara mellan 1 och 5.';
        return;
      }
      const uniqueIds = [...new Set(pokemonIds)];
      const defaultData = defaultEventData(key, label, {
        description: descriptionField.value.trim(),
        category: 'Custom',
        currency_name: currencyField.value.trim() || 'Eventpoäng',
        pokemon_ids: uniqueIds,
        xp_multiplier: xpMultiplier,
        reward_multiplier: rewardMultiplier
      });
      let eventData;
      try {
        eventData = {
          ...defaultData,
          quests: parseJson(questsField, 'Eventuppdrag', defaultData.quests),
          shop_items: parseJson(shopField, 'Eventbutik', defaultData.shop_items)
        };
        eventData.quests.forEach((quest) => {
          if (!/^[a-z0-9][a-z0-9-]{0,59}$/.test(String(quest.id || ''))
              || !quest.title || !ACTIONS.has(quest.action) || !Number.isInteger(Number(quest.target)) || Number(quest.target) < 1
              || !Number.isInteger(Number(quest.reward_pokemon_id)) || Number(quest.reward_pokemon_id) < 1 || Number(quest.reward_pokemon_id) > 1025) {
            throw new Error('Varje uppdrag behöver id, titel, giltig handling, mål och Pokémonbelöning.');
          }
        });
        eventData.shop_items.forEach((item) => {
          if (!/^[a-z0-9][a-z0-9-]{0,59}$/.test(String(item.id || ''))
              || !Number.isInteger(Number(item.pokemon_id)) || Number(item.pokemon_id) < 1 || Number(item.pokemon_id) > 1025
              || !Number.isInteger(Number(item.cost)) || Number(item.cost) < 1) {
            throw new Error('Varje butiksvara behöver id, Pokédexnummer och ett pris över 0.');
          }
        });
      } catch (error) {
        formStatus.textContent = error.message;
        return;
      }
      const oldRow = eventRows.find((row) => row.event_key === key);
      const oldImage = window.EVENT_CONFIG[key]?.eventData?.image_url;
      saveButton.disabled = true;
      formStatus.textContent = 'Sparar event…';
      try {
        eventData.image_url = await uploadImage(imageField.files?.[0], key) || oldImage || '';
        const row = {
          event_key: key,
          label: label.slice(0, 100),
          active: oldRow?.active || false,
          rate,
          starts_at: startsAt?.toISOString() || null,
          ends_at: endsAt?.toISOString() || null,
          event_data: eventData,
          updated_at: new Date().toISOString()
        };
        const { error } = await database.from('game_events').upsert(row, { onConflict: 'event_key' });
        if (error) throw error;
        formStatus.textContent = 'Eventet sparades.';
        form.reset();
        keyField.readOnly = false;
        saveButton.textContent = 'Skapa event';
        await fetchEvents();
        renderAdminList();
      } catch (error) {
        console.error('Eventet kunde inte sparas:', error);
        formStatus.textContent = `Eventet sparades inte: ${error.message}. Kör supabase/game-events.sql och kontrollera adminrollen.`;
      } finally {
        saveButton.disabled = false;
      }
    });

    async function updateRow(row, values) {
      const database = client();
      if (!isAdmin() || !database) return;
      const eventConfig = window.EVENT_CONFIG[row.event_key];
      const payload = {
        event_key: row.event_key,
        label: row.label,
        rate: Number(row.rate),
        event_data: eventConfig?.eventData || row.event_data || {},
        ...values,
        updated_at: new Date().toISOString()
      };
      const { data, error } = await database
        .from('game_events')
        .upsert(payload, { onConflict: 'event_key' })
        .select('event_key')
        .maybeSingle();
      if (error) {
        console.error('Eventuppdateringen misslyckades:', error);
        alert(`Eventet kunde inte startas eller stoppas: ${error.message}`);
        return;
      }
      if (!data) {
        alert('Eventet uppdaterades inte. Kontrollera att ditt konto har admin/owner-roll i Supabase.');
        return;
      }
      Object.assign(row, payload);
      const activeConfig = window.EVENT_CONFIG[row.event_key];
      if (activeConfig) {
        activeConfig.active = !!row.active;
        activeConfig.startsAt = row.starts_at || null;
        activeConfig.endsAt = row.ends_at || null;
      }
      await fetchEvents();
      renderAdminList();
    }

    async function rerun(row) {
      const database = client();
      if (!database) return;
      const suffix = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 12);
      const key = `${slugify(row.event_key).slice(0, 25)}-rerun-${suffix}`;
      const copy = {
        event_key: key,
        label: `${row.label} – omgång`,
        active: false,
        rate: Number(row.rate),
        starts_at: null,
        ends_at: null,
        event_data: window.EVENT_CONFIG[row.event_key].eventData,
        updated_at: new Date().toISOString()
      };
      const { error } = await database.from('game_events').insert(copy);
      if (error) {
        console.error('Eventet kunde inte startas om:', error);
        alert(`Ny eventomgång kunde inte skapas: ${error.message}`);
        return;
      }
      await fetchEvents();
      renderAdminList();
    }

    async function remove(row) {
      if (!window.confirm(`Ta bort eventet "${row.label}" och dess eventresultat?`)) return;
      const { error } = await client().from('game_events').delete().eq('event_key', row.event_key);
      if (error) {
        console.error('Eventet kunde inte tas bort:', error);
        alert(`Eventet kunde inte tas bort: ${error.message}`);
        return;
      }
      await fetchEvents();
      renderAdminList();
    }

    function renderAdminList() {
      list.replaceChildren();
      eventRows.forEach((row) => {
        const config = window.EVENT_CONFIG[row.event_key];
        const item = document.createElement('div');
        item.className = 'row-item';
        const text = document.createElement('div');
        const name = document.createElement('strong');
        name.textContent = row.label;
        const detail = document.createElement('small');
        detail.textContent = `${isEventActive(row) ? 'Aktivt' : 'Pausat'} · ${config.eventData.currency_name || 'Eventpoäng'} · ${config.eventData.pokemon_ids.length} Pokémon · ${row.starts_at ? `Start ${new Date(row.starts_at).toLocaleString()}` : 'Manuell start'}`;
        text.append(name, detail);
        const buttons = document.createElement('div');
        buttons.className = 'controls';
        const editButton = document.createElement('button');
        editButton.type = 'button';
        editButton.className = 'btn secondary';
        editButton.textContent = 'Redigera';
        editButton.addEventListener('click', () => edit(row));
        const activeButton = document.createElement('button');
        activeButton.type = 'button';
        activeButton.className = `btn ${isEventActive(row) ? 'red' : 'blue'}`;
        activeButton.textContent = isEventActive(row) ? 'Stoppa' : 'Starta nu';
        activeButton.addEventListener('click', () => {
          if (isEventActive(row)) void updateRow(row, { active: false, starts_at: null, ends_at: null });
          else void updateRow(row, { active: true, starts_at: null, ends_at: null });
        });
        const rerunButton = document.createElement('button');
        rerunButton.type = 'button';
        rerunButton.className = 'btn gold';
        rerunButton.textContent = 'Kör om';
        rerunButton.addEventListener('click', () => { void rerun(row); });
        const deleteButton = document.createElement('button');
        deleteButton.type = 'button';
        deleteButton.className = 'btn red';
        deleteButton.textContent = 'Ta bort';
        deleteButton.addEventListener('click', () => { void remove(row); });
        buttons.append(editButton, activeButton, rerunButton, deleteButton);
        item.append(text, buttons);
        list.appendChild(item);
      });
    }

    window.renderEventAdminList = renderAdminList;
    renderAdminList();
  }

  function install() {
    mountAdminManager();
    if (client()) void fetchEvents();
  }

  install();
  setInterval(install, 1000);
  setInterval(() => {
    if (client()) void fetchEvents();
  }, 10000);
})();
