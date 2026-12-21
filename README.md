# 🃏 Tavolo Verde – giochi di carte online

Sito per giocare a carte con amici e parenti, in italiano o inglese (pulsanti **IT / EN** in alto).
Stanze con codice di accesso, chat, computer per i posti liberi, musica personale divisa in categorie.

| Gruppo | Giochi | Giocatori |
|---|---|---|
| Classici napoletani | Briscola, **Tressette**, Scopa | 2 oppure 4 a coppie |
| Carte francesi | Hearts (4, oppure **1 contro 1**), **Scala 40**, **Burraco** | Hearts 2/4 · Scala 40 2–6 · Burraco 2 o 4 a coppie |
| Party & strategia | **UNO!**, **Lost Cities** | UNO 2–8 · Lost Cities 2 |

Nessuna dipendenza esterna: basta Node.js 18 o più recente.

## Struttura
```
server.js            server (stanze, chat, computer, musica)
package.json
games/               regole dei giochi, un file per gioco
public/              pagine del sito
  index.html  style.css  app.js  i18n.js  cards.js  games-ui.js  games-ui2.js  melds-shared.js  musica.js
  music/             la tua musica: ogni sottocartella è una categoria
```

## Provarlo sul PC
```
node server.js
```
poi apri http://localhost:3000

## Aggiornare GitHub e Render
1. Su GitHub apri il repository → **Add file → Upload files**.
2. Trascina **tutto il contenuto** della cartella estratta dallo zip: `server.js`, `package.json`, `README.md` e le cartelle `games` e `public`.
   I file con lo stesso nome vengono sostituiti. Funziona con Chrome ed Edge.
3. **Commit changes**. Render ripubblica da solo in 1–3 minuti; se non succede: Render → servizio → **Manual Deploy → Deploy latest commit**.
4. Su Render restano valide le impostazioni attuali: Build command `npm install`, Start command `npm start` (oppure `node server.js`).

## Musica a categorie
Su GitHub entra in `public/music`, poi **Add file → Upload files** e trascina una cartella, ad esempio `Musica classica` con dentro gli MP3.
Ogni cartella compare come categoria nel player 🎵 (in basso a sinistra). I file sciolti in `public/music` finiscono in "Varie".

## Note
- Le stanze vivono nella memoria del server: se Render riavvia il servizio o lo mette in pausa (piano gratuito), le partite in corso si perdono.
- Se qualcuno si disconnette durante la partita, l'host può far giocare il computer al suo posto; uno spettatore può prendere il posto di un computer.
- UNO! e Lost Cities sono marchi dei rispettivi proprietari; qui sono implementate solo le regole, per uso privato.
