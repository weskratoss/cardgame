/* Traduzioni italiano / inglese. Aggiungere una lingua = aggiungere un blocco con le stesse chiavi. */
(function () {
  const IT = {
    title: 'Tavolo Verde', subtitle: 'Giochi di carte online con amici e parenti',
    yourName: 'Il tuo nome', create: 'Crea una stanza', or: 'oppure', codePh: 'CODICE', join: 'Entra', gamesAvail: 'I giochi del tavolo',
    players: 'giocatori', room: 'Stanza', copy: 'Copia invito', copied: 'Invito copiato!', leave: 'Esci', game: 'Gioco',
    numPlayers: 'Giocatori', seats: 'Posti al tavolo', free: 'posto libero', sit: 'Siediti', standUp: 'Alzati', addBot: '+ Computer',
    removeBot: 'Togli', fillBots: 'Riempi con computer', start: 'Inizia la partita', waitHost: 'In attesa che l\u2019host avvii la partita…',
    host: 'host', offline: 'offline', you: 'tu', team: 'Squadra', spectators: 'Spettatori', toLobby: 'Torna alla sala', chat: 'Chat',
    chatPh: 'Scrivi un messaggio…', send: 'Invia', wins: 'Vittorie', yourTurn: 'Tocca a te!', turnOf: 'Tocca a {n}', waitOthers: 'Aspetta gli altri…',
    continue: 'Mano successiva', newGame: 'Nuova partita', handOver: 'Fine mano', gameOver: 'Partita finita', total: 'Totale', points: 'Punti',
    deck: 'Mazzo', cards: 'carte', replaceBot: 'Fai giocare il computer', takeSeat: 'Prendi il posto', spectating: 'Stai guardando la partita',
    reconnect: 'Riconnessione…', rules: 'Regole', tapAgain: 'Tocca di nuovo per giocare', winner: 'Vince {w}!', tie: 'Pareggio!',
    'opt.target': 'Punti per vincere', 'opt.rounds': 'Round', 'opt.target.0': 'Una mano', soloHint: 'Puoi giocare anche da solo contro il computer.',
    'cat.it': 'Classici napoletani', 'cat.fr': 'Carte francesi', 'cat.fun': 'Party & strategia', close: 'Chiudi', sort: 'Ordina',
    lastTrick: 'Ultima presa', inviteText: 'Vieni a giocare a carte con me! Codice stanza: {c}', backHome: 'Esci dalla stanza?',
    'g.briscola': 'Briscola', 'g.tressette': 'Tressette', 'g.scopa': 'Scopa', 'g.hearts': 'Hearts', 'g.uno': 'UNO!', 'g.scala40': 'Scala 40',
    'g.burraco': 'Burraco', 'g.lostcities': 'Lost Cities',
    'd.briscola': 'Il classico: prese e briscola', 'd.tressette': 'Rispondi al seme, conta i terzi', 'd.scopa': 'Prendi, somma e fai scopa',
    'd.hearts': 'Evita cuori e Donna di picche', 'd.uno': 'Abbina colori e numeri, grida UNO!', 'd.scala40': 'Apri con 40 e chiudi per primo',
    'd.burraco': 'Pozzetti, matte e burrachi', 'd.lostcities': 'Spedizioni a 5 colori, solo in 2',
    'r.briscola': '<li>40 carte, 3 in mano. L\u2019ultima carta del mazzo indica il seme di briscola.</li><li>Non c\u2019è obbligo di rispondere al seme. Vince la presa la briscola più alta, altrimenti la carta più alta del seme di uscita.</li><li>Forza: A, 3, R, C, F, 7…2. Punti: A 11, 3 10, R 4, C 3, F 2. Vince chi supera 60.</li><li>In 4 si gioca a coppie (posti opposti).</li>',
    'r.tressette': '<li>40 carte, 10 in mano. Obbligo di rispondere al seme; non ci sono briscole.</li><li>Forza: 3, 2, A, R, C, F, 7, 6, 5, 4.</li><li>Punti: Asso 1, tre/due/figure 1/3 ciascuno, ultima presa 1. I terzi si arrotondano per difetto.</li><li>In 2 dopo ogni presa si pesca dal mazzo e le carte pescate vengono mostrate. In 4 a coppie.</li>',
    'r.scopa': '<li>4 carte in tavola, 3 in mano. Prendi la carta di pari valore o una somma di carte. Se c\u2019è una carta uguale, devi prendere quella.</li><li>Svuotare il tavolo è una scopa (+1).</li><li>A fine mano: carte, denari, settebello e primiera valgono 1 punto ciascuno.</li><li>In 4 a coppie.</li>',
    'r.hearts': '<li>52 carte. Prima di ogni mano si passano 3 carte. Esce il 2 di fiori; obbligo di rispondere al seme.</li><li>Ogni cuori vale 1 punto, la Donna di picche 13: chi ne ha meno vince. Chi prende tutti i 26 punti fa cappotto e li dà agli altri.</li><li><b>1 contro 1:</b> 13 carte a testa e 26 nel mazzo. Dopo ogni presa chi vince pesca per primo, poi l\u2019altro: si giocano tutte le 52 carte.</li>',
    'r.uno': '<li>7 carte a testa. Gioca una carta dello stesso colore, numero o simbolo; i jolly vanno sempre.</li><li>Stop salta il prossimo, Cambio giro inverte, +2 e +4 fanno pescare e saltare il turno.</li><li>Se non vuoi o non puoi giocare peschi una carta: se va bene puoi giocarla subito.</li><li>Quando ti resta una carta premi <b>UNO!</b>: chi ti pizzica prima ti fa pescare 2 carte.</li><li>Chi finisce le carte guadagna i punti delle carte rimaste agli altri (numeri = valore, azioni 20, jolly 50).</li>',
    'r.scala40': '<li>2 mazzi + 4 jolly, 13 carte. Pesca dal mazzo o dallo scarto, poi cala o attacca, infine scarta una carta.</li><li>Combinazioni: tris/poker di semi diversi o scale dello stesso seme (A-2-3 oppure Q-K-A). Massimo un jolly per combinazione.</li><li>Per aprire servono almeno <b>40 punti</b> (A 11 o 1 nella scala bassa, figure 10). Se prendi dallo scarto senza aver aperto, devi aprire usando quella carta.</li><li>Chiude chi scarta l\u2019ultima carta. Gli altri pagano i punti in mano (jolly 25), 100 se non hanno aperto. A 101 si è eliminati.</li>',
    'r.burraco': '<li>2 mazzi + 4 jolly; i 2 sono matte. 11 carte e 2 pozzetti da 11.</li><li>Pesca 1 carta dal mazzo oppure raccogli <b>tutti</b> gli scarti. Cala tris o scale (una matta per combinazione), poi scarta.</li><li>Quando finisci le carte prendi il pozzetto. Per chiudere servono pozzetto preso, almeno un burraco (7+ carte) e uno scarto finale.</li><li>Punti: jolly 30, 2 20, A 15, 8-K 10, 3-7 5; burraco pulito 200, sporco 100; chiusura 100; pozzetto non preso −100; carte in mano negative.</li>',
    'r.lostcities': '<li>Per 2 giocatori. 5 colori: per ognuno 3 scommesse e le carte da 2 a 10. 8 carte in mano.</li><li>Al tuo turno <b>gioca</b> una carta nella tua spedizione (sempre crescente, scommesse prima dei numeri) oppure <b>scartala</b> sul mucchio del suo colore.</li><li>Poi <b>pesca</b> dal mazzo o dalla cima di uno scarto (non quello appena scartato). Il round finisce quando il mazzo è vuoto.</li><li>Ogni spedizione iniziata vale (somma − 20) × (1 + scommesse); +20 se ha almeno 8 carte.</li>',
    trump: 'Briscola', onTable: 'Tavolo', chooseTake: 'Scegli cosa prendere:', scopaBang: 'SCOPA!', taken: 'prese',
    'sr.cards': 'Carte', 'sr.denari': 'Denari', 'sr.sette': 'Settebello', 'sr.prim': 'Primiera', 'sr.scope': 'Scope', 'sr.hand': 'Punti mano',
    drew: '{n} pesca', thirds: 'terzi', lastPt: 'Ultima presa +1',
    'pass.left': 'Passa 3 carte a sinistra ({n})', 'pass.right': 'Passa 3 carte a destra ({n})', 'pass.across': 'Passa 3 carte a {n}',
    passBtn: 'Passa queste 3', passWait: 'Carte passate. Aspetta gli altri…', received: 'Hai ricevuto:', broken: 'Cuori rotti',
    noPass: 'Questa mano niente passaggio', stockLeft: 'Mazzo: {k}', duelInfo: '1 contro 1: dopo ogni presa si pesca',
    draw: 'Pesca', pass: 'Passa', unoBtn: 'UNO!', catchBtn: 'Pizzica {n}!', chooseColor: 'Scegli il colore', drawnPlay: 'Puoi giocare la carta pescata oppure passare',
    'col.r': 'Rosso', 'col.y': 'Giallo', 'col.g': 'Verde', 'col.b': 'Blu', 'eff.skip': '{n} salta il turno', 'eff.d2': '{n} pesca 2 carte',
    'eff.d4': '{n} pesca 4 carte', 'eff.rev': 'Cambio giro!', playedBy: '{n} gioca', drewCard: '{n} pesca una carta', passed: '{n} passa', single: 'una mano',
    drawStock: 'Pesca dal mazzo', takeDiscard: 'Prendi lo scarto', takePile: 'Raccogli gli scarti ({k})', meldBtn: 'Cala', attachHint: 'Seleziona le carte e tocca una combinazione per attaccarle',
    discardBtn: 'Scarta', addOpen: 'Aggiungi all\u2019apertura', openBtn: 'Apri ({p} punti)', clear: 'Annulla', giveBack: 'Restituisci la carta',
    mustUse: 'Hai preso {c}: devi aprire usandola, oppure restituiscila', notOpenedYet: 'deve ancora aprire', openedTag: 'ha aperto', eliminated: 'eliminato',
    penalty: 'Penalità', table: 'In tavola', ourMelds: 'Le nostre combinazioni', theirMelds: 'Avversari', pozzetto: 'Pozzetti',
    tookPozz: 'pozzetto preso', clean: 'pulito', dirty: 'sporco', drawFirstHint: 'Prima pesca', selectHint: 'Seleziona le carte da calare o da scartare',
    'b.base': 'Carte calate', 'b.bur': 'Burrachi', 'b.close': 'Chiusura', 'b.hand': 'Carte in mano', 'b.pozz': 'Pozzetto non preso', meldPts: 'combinazione da {p} punti', invalidSel: 'non è una combinazione valida',
    expPlay: 'Gioca in spedizione', expDisc: 'Scarta', drawPhase: 'Ora pesca: dal mazzo o da uno scarto', round: 'Round {a}/{b}', wager: 'Scommessa',
    'lc.y': 'Deserto', 'lc.b': 'Oceano', 'lc.w': 'Montagne', 'lc.g': 'Giungla', 'lc.r': 'Vulcano', yours: 'Tu', opp: 'Avversario',
    'mus.title': 'Musica', 'mus.all': 'Tutte le categorie', 'mus.misc': 'Varie', 'mus.none': 'Nessun brano. Carica file MP3 in public/music/ (anche in sottocartelle: ogni cartella è una categoria).',
    'mus.shuffle': 'Casuale', 'mus.vol': 'Volume', 'mus.cat': 'Categoria',
    'e.name': 'Inserisci il tuo nome', 'e.code': 'Codice stanza non valido', 'e.full': 'Stanza piena', 'e.room': 'Stanza non trovata (forse il server si è riavviato)',
    'e.host': 'Solo l\u2019host può farlo', 'e.inGame': 'C\u2019è una partita in corso', 'e.seat': 'Posto non valido', 'e.taken': 'Posto occupato',
    'e.fill': 'Riempi tutti i posti (anche con il computer)', 'e.noGame': 'Nessuna partita in corso', 'e.wait': 'Un attimo…', 'e.spect': 'Stai guardando la partita',
    'e.turn': 'Non è il tuo turno', 'e.card': 'Carta non valida', 'e.slow': 'Piano, piano!', 'e.online': 'Quel giocatore è collegato', 'e.notNow': 'Non ora',
    'e.req': 'Richiesta non valida', 'e.unknown': 'Mossa non valida', 'e.server': 'Errore del server', 'e.net': 'Connessione assente',
    'e.follow': 'Devi rispondere al seme', 'e.c2': 'Si esce con il 2 di fiori', 'e.broken': 'I cuori non sono ancora rotti', 'e.firstPts': 'Al primo giro niente punti',
    'e.pass3': 'Scegli 3 carte', 'e.passed': 'Hai già passato', 'e.noMatch': 'Questa carta non si può giocare', 'e.color': 'Scegli un colore',
    'e.drawFirst': 'Prima devi pescare', 'e.drawn': 'Hai già pescato', 'e.onlyDrawn': 'Puoi giocare solo la carta pescata o passare', 'e.noCatch': 'Nessuno da pizzicare',
    'e.meld': 'Combinazione non valida', 'e.open40': 'Per aprire servono almeno 40 punti', 'e.notOpened': 'Devi prima aprire (40 punti)',
    'e.keepOne': 'Devi tenere almeno una carta da scartare', 'e.mustOpenDiscard': 'Con la carta presa dallo scarto devi aprire, oppure restituiscila',
    'e.attach': 'Non si può attaccare lì', 'e.needBurraco': 'Per chiudere serve un burraco: tieni almeno 2 carte', 'e.sameCard': 'Non puoi scartare la carta appena raccolta',
    'e.lcOrder': 'Le carte vanno giocate in ordine crescente', 'e.lcSame': 'Non puoi riprendere la carta appena scartata', 'e.emptyPile': 'Mucchio vuoto',
    'e.drawNow': 'Ora devi pescare', 'e.playFirst': 'Prima gioca o scarta una carta', 'e.bot': 'Errore del computer', 'e.selectOne': 'Seleziona una sola carta',
    'l.created': '{n} ha creato la stanza', 'l.joined': '{n} è entrato', 'l.left': '{n} è uscito', 'l.start': 'Si gioca a {g}!', 'l.interrupted': 'Partita interrotta: {n} è uscito',
    'l.lobby': 'Si torna alla sala', 'l.newHand': 'Nuova mano', 'l.newGame': 'Nuova partita!', 'l.winBy': '🏆 Vince {w}: {a} a {b}', 'l.tie60': 'Pareggio 60 a 60!',
    'l.tie': 'Pareggio!', 'l.handScore': 'Punteggio: {s}', 'l.moon': '🌙 {n} ha fatto cappotto!', 'l.winHearts': '🏆 Vince {w} con {p} punti',
    'l.uno': '📣 {n}: UNO!', 'l.caught': '🫵 {a} ha pizzicato {b}: +2 carte', 'l.unoWin': '🏆 {n} vince la partita con {p} punti',
    'l.unoRound': '{n} chiude la mano e prende {p} punti', 'l.elim': '❌ {n} è eliminato', 'l.champ': '🏆 {n} vince la partita!', 'l.closed': '{n} chiude!',
    'l.opened': '{n} ha aperto', 'l.pozz': '{n} prende il pozzetto'
  };
  const EN = {
    title: 'Green Table', subtitle: 'Online card games with friends & family',
    yourName: 'Your name', create: 'Create a room', or: 'or', codePh: 'CODE', join: 'Join', gamesAvail: 'Games on the table',
    players: 'players', room: 'Room', copy: 'Copy invite', copied: 'Invite copied!', leave: 'Leave', game: 'Game',
    numPlayers: 'Players', seats: 'Seats', free: 'empty seat', sit: 'Sit here', standUp: 'Stand up', addBot: '+ Computer',
    removeBot: 'Remove', fillBots: 'Fill with computers', start: 'Start game', waitHost: 'Waiting for the host to start…',
    host: 'host', offline: 'offline', you: 'you', team: 'Team', spectators: 'Spectators', toLobby: 'Back to lobby', chat: 'Chat',
    chatPh: 'Type a message…', send: 'Send', wins: 'Wins', yourTurn: 'Your turn!', turnOf: '{n}\u2019s turn', waitOthers: 'Waiting for the others…',
    continue: 'Next hand', newGame: 'New game', handOver: 'Hand over', gameOver: 'Game over', total: 'Total', points: 'Points',
    deck: 'Deck', cards: 'cards', replaceBot: 'Let the computer play', takeSeat: 'Take this seat', spectating: 'You are watching',
    reconnect: 'Reconnecting…', rules: 'Rules', tapAgain: 'Tap again to play', winner: '{w} wins!', tie: 'It\u2019s a draw!',
    'opt.target': 'Points to win', 'opt.rounds': 'Rounds', 'opt.target.0': 'Single hand', soloHint: 'You can also play alone against the computer.',
    'cat.it': 'Italian classics', 'cat.fr': 'French-deck games', 'cat.fun': 'Party & strategy', close: 'Close', sort: 'Sort',
    lastTrick: 'Last trick', inviteText: 'Come and play cards with me! Room code: {c}', backHome: 'Leave the room?',
    'g.briscola': 'Briscola', 'g.tressette': 'Tressette', 'g.scopa': 'Scopa', 'g.hearts': 'Hearts', 'g.uno': 'UNO!', 'g.scala40': 'Scala 40',
    'g.burraco': 'Burraco', 'g.lostcities': 'Lost Cities',
    'd.briscola': 'The Italian classic: tricks and trumps', 'd.tressette': 'Follow suit, count the thirds', 'd.scopa': 'Capture, add up and sweep',
    'd.hearts': 'Avoid hearts and the Queen of spades', 'd.uno': 'Match colours and numbers, shout UNO!', 'd.scala40': 'Open with 40, go out first',
    'd.burraco': 'Extra hands, wild cards and burracos', 'd.lostcities': '5-colour expeditions, 2 players only',
    'r.briscola': '<li>40 cards, 3 in hand. The last card of the deck sets the trump suit.</li><li>You do not have to follow suit. The highest trump wins the trick, otherwise the highest card of the suit led.</li><li>Order: A, 3, K, Knight, Jack, 7…2. Points: A 11, 3 10, K 4, Knight 3, Jack 2. Over 60 wins.</li><li>With 4 players, partners sit opposite.</li>',
    'r.tressette': '<li>40 cards, 10 in hand. You must follow suit; there are no trumps.</li><li>Order: 3, 2, A, K, Knight, Jack, 7, 6, 5, 4.</li><li>Points: Ace 1, threes/twos/court cards 1/3 each, last trick 1. Thirds are rounded down.</li><li>With 2 players you draw after each trick and drawn cards are shown. With 4, partners sit opposite.</li>',
    'r.scopa': '<li>4 cards on the table, 3 in hand. Capture a card of equal value or a set of cards adding up to it. If an equal card is there, you must take it.</li><li>Clearing the table is a sweep (scopa, +1).</li><li>At the end: most cards, most coins, the 7 of coins and the primiera are worth 1 point each.</li><li>With 4 players, in pairs.</li>',
    'r.hearts': '<li>52 cards. Before each hand you pass 3 cards. The 2 of clubs leads; you must follow suit.</li><li>Each heart is 1 point, the Queen of spades 13: fewest points wins. Taking all 26 points is shooting the moon: everyone else gets them.</li><li><b>1 vs 1:</b> 13 cards each and 26 in the stock. After each trick the winner draws first, then the other player: all 52 cards are played.</li>',
    'r.uno': '<li>7 cards each. Play a card matching the colour, number or symbol; wild cards can always be played.</li><li>Skip skips the next player, Reverse changes direction, +2 and +4 make the next player draw and lose their turn.</li><li>If you cannot or do not want to play, draw one card: if it fits you may play it at once.</li><li>When you have one card left press <b>UNO!</b>: anyone who catches you first makes you draw 2.</li><li>Whoever runs out scores the cards left in the others\u2019 hands (numbers = face value, actions 20, wilds 50).</li>',
    'r.scala40': '<li>2 decks + 4 jokers, 13 cards. Draw from the stock or the discard pile, meld or lay off, then discard one card.</li><li>Melds: sets of different suits or runs of the same suit (A-2-3 or Q-K-A). At most one joker per meld.</li><li>To open you need at least <b>40 points</b> (A 11, or 1 in a low run, court cards 10). If you take the discard before opening, you must open with that card.</li><li>You go out by discarding your last card. The others pay their hand (joker 25), or 100 if they have not opened. At 101 you are out.</li>',
    'r.burraco': '<li>2 decks + 4 jokers; twos are wild. 11 cards plus two 11-card extra hands (pozzetti).</li><li>Draw 1 card from the stock or pick up the <b>whole</b> discard pile. Meld sets or runs (one wild card per meld), then discard.</li><li>When your hand is empty you take a pozzetto. To go out you need your pozzetto, at least one burraco (7+ cards) and a final discard.</li><li>Points: joker 30, 2 20, A 15, 8-K 10, 3-7 5; clean burraco 200, dirty 100; going out 100; pozzetto not taken −100; cards in hand count against you.</li>',
    'r.lostcities': '<li>For 2 players. 5 colours, each with 3 wagers and cards 2 to 10. 8 cards in hand.</li><li>On your turn <b>play</b> a card to your expedition (always ascending, wagers before numbers) or <b>discard</b> it on that colour\u2019s pile.</li><li>Then <b>draw</b> from the deck or the top of a discard pile (not the one you just discarded). The round ends when the deck is empty.</li><li>Each started expedition scores (sum − 20) × (1 + wagers); +20 with 8 or more cards.</li>',
    trump: 'Trump', onTable: 'Table', chooseTake: 'Choose what to capture:', scopaBang: 'SCOPA!', taken: 'taken',
    'sr.cards': 'Cards', 'sr.denari': 'Coins', 'sr.sette': '7 of coins', 'sr.prim': 'Primiera', 'sr.scope': 'Sweeps', 'sr.hand': 'Hand points',
    drew: '{n} draws', thirds: 'thirds', lastPt: 'Last trick +1',
    'pass.left': 'Pass 3 cards left ({n})', 'pass.right': 'Pass 3 cards right ({n})', 'pass.across': 'Pass 3 cards to {n}',
    passBtn: 'Pass these 3', passWait: 'Cards passed. Waiting for the others…', received: 'You received:', broken: 'Hearts broken',
    noPass: 'No passing this hand', stockLeft: 'Stock: {k}', duelInfo: '1 vs 1: draw after every trick',
    draw: 'Draw', pass: 'Pass', unoBtn: 'UNO!', catchBtn: 'Catch {n}!', chooseColor: 'Choose a colour', drawnPlay: 'You can play the card you drew or pass',
    'col.r': 'Red', 'col.y': 'Yellow', 'col.g': 'Green', 'col.b': 'Blue', 'eff.skip': '{n} loses a turn', 'eff.d2': '{n} draws 2 cards',
    'eff.d4': '{n} draws 4 cards', 'eff.rev': 'Reverse!', playedBy: '{n} plays', drewCard: '{n} draws a card', passed: '{n} passes', single: 'one hand',
    drawStock: 'Draw from stock', takeDiscard: 'Take the discard', takePile: 'Pick up discards ({k})', meldBtn: 'Meld', attachHint: 'Select cards and tap a meld to lay them off',
    discardBtn: 'Discard', addOpen: 'Add to opening', openBtn: 'Open ({p} points)', clear: 'Cancel', giveBack: 'Put the card back',
    mustUse: 'You took {c}: open using it, or put it back', notOpenedYet: 'has not opened', openedTag: 'opened', eliminated: 'out',
    penalty: 'Penalty', table: 'On the table', ourMelds: 'Our melds', theirMelds: 'Opponents', pozzetto: 'Pozzetti',
    tookPozz: 'pozzetto taken', clean: 'clean', dirty: 'dirty', drawFirstHint: 'Draw first', selectHint: 'Select cards to meld or discard',
    'b.base': 'Melded cards', 'b.bur': 'Burracos', 'b.close': 'Going out', 'b.hand': 'Cards in hand', 'b.pozz': 'Pozzetto not taken', meldPts: 'meld worth {p} points', invalidSel: 'is not a valid meld',
    expPlay: 'Play to expedition', expDisc: 'Discard', drawPhase: 'Now draw: from the deck or a discard pile', round: 'Round {a}/{b}', wager: 'Wager',
    'lc.y': 'Desert', 'lc.b': 'Ocean', 'lc.w': 'Mountains', 'lc.g': 'Jungle', 'lc.r': 'Volcano', yours: 'You', opp: 'Opponent',
    'mus.title': 'Music', 'mus.all': 'All categories', 'mus.misc': 'Misc', 'mus.none': 'No tracks yet. Upload MP3 files to public/music/ (subfolders too: each folder is a category).',
    'mus.shuffle': 'Shuffle', 'mus.vol': 'Volume', 'mus.cat': 'Category',
    'e.name': 'Enter your name', 'e.code': 'Invalid room code', 'e.full': 'Room is full', 'e.room': 'Room not found (the server may have restarted)',
    'e.host': 'Only the host can do that', 'e.inGame': 'A game is in progress', 'e.seat': 'Invalid seat', 'e.taken': 'Seat taken',
    'e.fill': 'Fill every seat (computers are fine)', 'e.noGame': 'No game in progress', 'e.wait': 'One moment…', 'e.spect': 'You are watching',
    'e.turn': 'It is not your turn', 'e.card': 'Invalid card', 'e.slow': 'Slow down!', 'e.online': 'That player is online', 'e.notNow': 'Not now',
    'e.req': 'Invalid request', 'e.unknown': 'Invalid move', 'e.server': 'Server error', 'e.net': 'No connection',
    'e.follow': 'You must follow suit', 'e.c2': 'The 2 of clubs leads', 'e.broken': 'Hearts are not broken yet', 'e.firstPts': 'No points on the first trick',
    'e.pass3': 'Choose 3 cards', 'e.passed': 'You already passed', 'e.noMatch': 'That card cannot be played', 'e.color': 'Choose a colour',
    'e.drawFirst': 'Draw first', 'e.drawn': 'You already drew', 'e.onlyDrawn': 'You can only play the card you drew, or pass', 'e.noCatch': 'Nobody to catch',
    'e.meld': 'Invalid meld', 'e.open40': 'You need at least 40 points to open', 'e.notOpened': 'You must open first (40 points)',
    'e.keepOne': 'Keep at least one card to discard', 'e.mustOpenDiscard': 'Open using the card from the discard pile, or put it back',
    'e.attach': 'Cannot lay off there', 'e.needBurraco': 'You need a burraco to go out: keep at least 2 cards', 'e.sameCard': 'You cannot discard the card you just picked up',
    'e.lcOrder': 'Cards must be played in ascending order', 'e.lcSame': 'You cannot take back the card you just discarded', 'e.emptyPile': 'Empty pile',
    'e.drawNow': 'Now you must draw', 'e.playFirst': 'Play or discard a card first', 'e.bot': 'Computer error', 'e.selectOne': 'Select exactly one card',
    'l.created': '{n} created the room', 'l.joined': '{n} joined', 'l.left': '{n} left', 'l.start': 'Let\u2019s play {g}!', 'l.interrupted': 'Game stopped: {n} left',
    'l.lobby': 'Back to the lobby', 'l.newHand': 'New hand', 'l.newGame': 'New game!', 'l.winBy': '🏆 {w} wins {a} to {b}', 'l.tie60': '60–60 draw!',
    'l.tie': 'Draw!', 'l.handScore': 'Score: {s}', 'l.moon': '🌙 {n} shot the moon!', 'l.winHearts': '🏆 {w} wins with {p} points',
    'l.uno': '📣 {n}: UNO!', 'l.caught': '🫵 {a} caught {b}: +2 cards', 'l.unoWin': '🏆 {n} wins the game with {p} points',
    'l.unoRound': '{n} goes out and scores {p} points', 'l.elim': '❌ {n} is out', 'l.champ': '🏆 {n} wins the game!', 'l.closed': '{n} goes out!',
    'l.opened': '{n} opened', 'l.pozz': '{n} takes a pozzetto'
  };
  Object.assign(IT, { namePh: 'Come ti chiamano a tavola?', haveCode: 'Hai un codice? Entra nella stanza', foot1: '8 giochi di carte', foot2: 'Stanze private', foot3: 'Chat e musica',
    'mus.repeat': 'Ripeti tutto', 'mus.repeatOne': 'Ripeti il brano', 'mus.pick': 'Scegli un brano', notLegal: 'Questa carta ora non si può giocare', notTurn: 'Aspetta il tuo turno', 'fig.8': 'Fante', 'fig.9': 'Cavallo', 'fig.10': 'Re', allGames: 'Tutti', tabIt: 'Napoletane', tabFr: 'Francesi', tabFun: 'Party', pickGame: 'Scegli il gioco', teamsTag: 'a coppie', settings: 'Impostazioni', tableTitle: 'Il tavolo', ready: 'Tutti seduti: si può iniziare!', missing: 'Mancano {k} giocatori', sitHere: 'Siediti qui', sfx: 'Effetti sonori', seatsN: '{n} posti', hostTag: 'host', youTag: 'tu', you2: 'Tu' });
  Object.assign(EN, { namePh: 'What do they call you at the table?', haveCode: 'Got a code? Join the room', foot1: '8 card games', foot2: 'Private rooms', foot3: 'Chat & music',
    'mus.repeat': 'Repeat all', 'mus.repeatOne': 'Repeat track', 'mus.pick': 'Pick a track', notLegal: 'You cannot play this card now', notTurn: 'Wait for your turn', 'fig.8': 'Jack', 'fig.9': 'Knight', 'fig.10': 'King', allGames: 'All', tabIt: 'Italian', tabFr: 'French', tabFun: 'Party', pickGame: 'Pick a game', teamsTag: 'in pairs', settings: 'Settings', tableTitle: 'The table', ready: 'Everyone is seated: ready to start!', missing: '{k} players missing', sitHere: 'Sit here', sfx: 'Sound effects', seatsN: '{n} seats', hostTag: 'host', youTag: 'you', you2: 'You' });
  Object.assign(IT, {
    playBtn: 'Gioca', tapAgain: 'Tocca di nuovo la carta (o ▶ Gioca) per giocarla', takesN: 'Prende {n}', myCaps: 'Le mie prese', capsEmpty: 'Nessuna presa per ora.',
    lastCardTrump: 'Ultima carta: la briscola', drawnBox: 'Pescate',
    suggest: 'Suggerimenti:', noTake: 'Nessuna presa: la carta andrà in tavola. Tocca di nuovo per giocarla', willTake: 'Prendi {x}. Tocca di nuovo per giocare',
    pickTable: 'Tocca in tavola le carte da prendere, poi tocca di nuovo la tua carta', badTake: 'Scegli carte in tavola che valgano in tutto {v}',
    pickHandFirst: 'Prima scegli una carta dalla tua mano', cantTakeThis: 'Con questa carta non puoi prendere quella', playsTakes: 'gioca {c} e prende {x}',
    'opt.bg': 'Buon gioco (accusi)', 'opt.bg.0': 'No', 'opt.bg.1': 'Sì', bg: 'Buon gioco',
    'acc.nap.D': 'Napoletana a Denari', 'acc.nap.C': 'Napoletana a Coppe', 'acc.nap.S': 'Napoletana a Spade', 'acc.nap.B': 'Napoletana a Bastoni',
    'acc.tris.1': 'Tre Assi', 'acc.tris.2': 'Tre Due', 'acc.tris.3': 'Tre Tre', 'acc.poker.1': 'Quattro Assi', 'acc.poker.2': 'Quattro Due', 'acc.poker.3': 'Quattro Tre',
    'l.accuso': '🎺 {n} accusa {a} (+{p})', 'l.unoForgot': '😬 {n} non ha detto UNO!: pesca 2 carte',
    unoHint: 'Ti resta una carta: premi subito UNO! o peschi 2 carte', unoTwo: 'Ti restano 2 carte: ricordati di premere UNO!',
    unoForgotMe: 'Niente UNO! +2', unoCaughtMe: 'Pizzicato da {n}! +2', unoForgotOther: '{n}: niente UNO! +2',
    'r.uno': '<li>7 carte a testa. Gioca una carta dello stesso colore, numero o simbolo; i jolly vanno sempre.</li><li>Stop salta il prossimo, Cambio giro inverte, +2 e +4 fanno pescare e saltare il turno.</li><li>Se non vuoi o non puoi giocare peschi una carta: se va bene puoi giocarla subito.</li><li>Quando ti restano 2 carte premi <b>UNO!</b> (prima o subito dopo aver giocato). Se non lo fai entro pochi secondi peschi 2 carte; gli altri possono anche pizzicarti prima.</li><li>Chi finisce le carte guadagna i punti delle carte rimaste agli altri (numeri = valore, azioni 20, jolly 50).</li>',
    'r.tressette': '<li>40 carte, 10 in mano. Obbligo di rispondere al seme; non ci sono briscole. Le carte che non puoi giocare sono in ombra.</li><li>Forza: 3, 2, A, R, C, F, 7, 6, 5, 4. La mano è ordinata per seme e forza.</li><li>Punti: Asso 1, tre/due/figure 1/3 ciascuno, ultima presa 1. I terzi si arrotondano per difetto.</li><li><b>Buon gioco</b> (se attivo, dichiarato in automatico a inizio mano): napoletana A-2-3 dello stesso seme 3 punti; tre Assi, tre Due o tre Tre 3 punti; quattro 4 punti.</li><li>In 2 dopo ogni presa si pesca dal mazzo e le carte pescate vengono mostrate. In 4 a coppie. Con 📚 rivedi le tue prese in ordine.</li>',
    'r.scopa': '<li>4 carte in tavola, 3 in mano. Prendi la carta di pari valore o una somma di carte. Se c\u2019è una carta uguale, devi prendere quella.</li><li>Tocca una tua carta: vedi le prese possibili e puoi scegliere in tavola cosa prendere. Tocca di nuovo la carta per giocarla.</li><li>Svuotare il tavolo è una scopa (+1).</li><li>A fine mano: carte, denari, settebello e primiera valgono 1 punto ciascuno. In 4 a coppie.</li>'
  });
  Object.assign(EN, {
    playBtn: 'Play', tapAgain: 'Tap the card again (or ▶ Play) to play it', takesN: '{n} takes it', myCaps: 'My tricks', capsEmpty: 'No tricks yet.',
    lastCardTrump: 'Last card: the trump', drawnBox: 'Drawn',
    suggest: 'Suggestions:', noTake: 'No capture: the card goes to the table. Tap again to play it', willTake: 'You take {x}. Tap again to play',
    pickTable: 'Tap the table cards to capture, then tap your card again', badTake: 'Pick table cards that add up to {v}',
    pickHandFirst: 'First pick a card from your hand', cantTakeThis: 'You cannot capture that card with this one', playsTakes: 'plays {c} and takes {x}',
    'opt.bg': 'Declarations (buon gioco)', 'opt.bg.0': 'No', 'opt.bg.1': 'Yes', bg: 'Declarations',
    'acc.nap.D': 'Napoletana in Coins', 'acc.nap.C': 'Napoletana in Cups', 'acc.nap.S': 'Napoletana in Swords', 'acc.nap.B': 'Napoletana in Clubs',
    'acc.tris.1': 'Three Aces', 'acc.tris.2': 'Three Twos', 'acc.tris.3': 'Three Threes', 'acc.poker.1': 'Four Aces', 'acc.poker.2': 'Four Twos', 'acc.poker.3': 'Four Threes',
    'l.accuso': '🎺 {n} declares {a} (+{p})', 'l.unoForgot': '😬 {n} forgot to say UNO!: draws 2 cards',
    unoHint: 'One card left: press UNO! now or draw 2 cards', unoTwo: 'Two cards left: remember to press UNO!',
    unoForgotMe: 'No UNO! +2', unoCaughtMe: 'Caught by {n}! +2', unoForgotOther: '{n}: no UNO! +2',
    'r.uno': '<li>7 cards each. Play a card of the same colour, number or symbol; wilds can always be played.</li><li>Skip skips the next player, Reverse changes direction, +2 and +4 make the next player draw and lose their turn.</li><li>If you cannot or do not want to play, draw one card: if it fits you may play it at once.</li><li>When you have 2 cards left press <b>UNO!</b> (before or right after playing). If you don\u2019t within a few seconds you draw 2 cards; others can also catch you sooner.</li><li>Whoever goes out scores the cards left in the other hands (numbers = face value, actions 20, wilds 50).</li>',
    'r.tressette': '<li>40 cards, 10 in hand. You must follow suit; there are no trumps. Cards you cannot play are shaded.</li><li>Rank: 3, 2, A, K, Knight, J, 7, 6, 5, 4. Your hand is sorted by suit and strength.</li><li>Points: Ace 1, threes/twos/face cards 1/3 each, last trick 1. Thirds are rounded down.</li><li><b>Declarations</b> (if enabled, declared automatically at the start of the hand): napoletana A-2-3 of one suit 3 points; three Aces, Twos or Threes 3 points; four of them 4 points.</li><li>With 2 players everyone draws after each trick and drawn cards are shown. With 4, pairs. Use 📚 to review your tricks in order.</li>',
    'r.scopa': '<li>4 cards on the table, 3 in hand. Capture a card of equal value or a set of cards that adds up to it. If an equal card is there, you must take it.</li><li>Tap one of your cards: you see the possible captures and can pick what to take on the table. Tap the card again to play it.</li><li>Clearing the table is a scopa (+1).</li><li>At the end: most cards, most coins, the 7 of coins and primiera are 1 point each. With 4, pairs.</li>'
  });
  const DICT = { it: IT, en: EN };
  let lang = localStorage.getItem('tv_lang') || ((navigator.language || 'it').toLowerCase().startsWith('it') ? 'it' : 'en');
  if (!DICT[lang]) lang = 'it';
  function t(k, p) {
    let s = (DICT[lang] && DICT[lang][k]) ?? IT[k] ?? k;
    if (p) s = s.replace(/\{(\w+)\}/g, (_, x) => {
      let v = p[x];
      if (x === 'g' && typeof v === 'string' && (IT['g.' + v])) v = t('g.' + v);
      else if (typeof v === 'string' && v[0] === '@' && IT[v.slice(1)]) v = t(v.slice(1));
      return v == null ? '' : v;
    });
    return s;
  }
  function setLang(l) {
    if (!DICT[l]) return; lang = l; localStorage.setItem('tv_lang', l);
    document.documentElement.lang = l; document.title = '🃏 ' + t('title');
    window.dispatchEvent(new CustomEvent('langchange', { detail: l }));
  }
  document.documentElement.lang = lang;
  window.TV = window.TV || {};
  Object.assign(window.TV, { t, setLang, getLang: () => lang, LANGS: Object.keys(DICT), _dict: DICT });
})();
