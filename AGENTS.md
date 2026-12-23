# AGENTS.md - [Atletico Corbara]

## 0. Istruzioni di Sistema per l'Agente
- **Navigazione:** Non scansionare l'intero progetto. Consulta prima la sezione "Mappa File" qui sotto per capire dove intervenire. Apri solo i file strettamente necessari al task.
- **Auto-aggiornamento:** Aggiorna questo file (`AGENTS.md`) **solo** al termine di una feature completata, un refactor importante o una modifica all'architettura/dipendenze. Non aggiornarlo per piccoli fix CSS, typo o prove temporanee.
- **Come aggiornare (Low-Token):** Fai modifiche chirurgiche (solo append o sostituzione delle 2-3 righe in "Stato Attuale", "Mappa File" o "Prossimi Passi"). Non riscrivere mai l'intero file. Non includere numeri di riga nella mappa file, solo percorso + responsabilità breve.

## 1. Panoramica & Obiettivo

Sito in italiano dell’Atletico Corbara, squadra amatoriale di calciotto senza lega. Mobile first da 320 px, sviluppo locale Windows, budget tassativo 0 €. Home narrativa, Partite, Squadra, Merchandising, ATC Radio in quest’ordine. Consultazione libera. Google facoltativo per il pubblico, obbligatorio per i circa 15 amministratori autorizzati. Obiettivo: gestire gare e pagelle dal telefono.

## 2. Stack Tecnologico & Struttura

Node 24, React 19, TypeScript, Vite 8, CSS per sezione, Lucide React, Fontsource. Backend JS ESM e SQL parametrizzato. PGlite locale, destinazione Neon Free + Cloudflare Pages Functions. Dalla root: `npm.cmd run dev` (5174), `npm.cmd run build` (tsc + Vite).

```text
src/main.tsx, sezioni.tsx           routing, header, Home, formazioni, merch, radio
src/partite.tsx, admin.tsx         archivio pubblico, moduli riservati, voto
src/accesso.tsx, medie.tsx, pagelle.tsx   sessione, medie, ritratti e fasce voto
src/testi.ts                      testi modificabili e configurazione formazioni
src/{style,sezioni,partite}.css    stili responsive
public/                           foto originali, stemma, icona pallone
server/{local,access,partite,admin}.mjs   middleware Vite, OAuth, letture e scritture
functions/api/{access,partite,admin}.js   endpoint Pages
db/{001_partite,002_accesso}.sql   schema e chiusura pagelle
tests/{archive,admin,access}.mjs   test Node con DB in memoria
tests/smoke.mjs                   Playwright/Edge, cinque viewport, server attivo
README.md, vite.config.ts         avvio, configurazione, pubblicazione
```

## 3. Decisioni di Design & Architettura

- Verde bosco `#0b2b1d`, salvia `#c3d3b4`, bianco `#faf9ef`. Anton per titoli, Manrope per il testo. Verde della natura, bianco della purezza, lago di Corbara e cervo. Usare materiali autentici. Foto del campo in apertura, piscina e territorio più in basso. Centralizzare le nuove scritte in `testi.ts`.
- SPA a hash con stato React, contesto sessione e player Spotify persistente. Comandi admin dentro Partite: `#partite?partita=0` crea, `?partita=ID` modifica, `?pagelle=ID` vota. In alto a destra nome breve, account e uscita. Campanella solo per pagelle personali pendenti.
- API `/api/partite` pubblica, `/api/access` per sessione e OAuth Google con PKCE, `/api/admin` per azioni autorizzate sul server. Cookie HttpOnly di 30 giorni. `ATC_ADMIN_EMAILS` controlla i privilegi, `ATC_ADMIN_PLAYERS` associa email minuscola all’ID DB del votante. Il server determina il votante dalla sessione. Segreti esclusivamente lato server in `.env.local`; preservare il DB persistente `.atc-data/`.
- Otto partecipanti, marcatori e assist dell’Atletico in ordine di gol, assist facoltativo, MVP scelto a fine gara. Ogni partecipante vota gli altri sette. La chiusura anticipata pubblica le medie disponibili e consente agli amministratori di riaprire per i soli votanti mancanti. All’ottavo invio la chiusura è automatica e definitiva: conservare solo il voto finale per giocatore/gara, eliminando voti individuali e senza conservare il loro conteggio. Media all-time a peso uguale tra gare valutate.

## 4. Stato Attuale (Fatto)

- Home con foto fissa del campo e scorrimento verticale verso la storia, borsa nel merch, playlist incorporata in ATC Radio. Squadra con foto ricavate da `rosa.jpg`, Classica 3-3-1 e Alternativa 3-2-2 scorribili, due ritratti per ruoli condivisi, portiere senza volto. Medie con foto a destra su desktop e selettore su mobile.
- Ultime 5 ordinate per data giocata, storico paginato, forma V/P/S con più recente a destra, indicatori cromatici laterali. Statistiche mobile su due righe (G/V/P/S, poi gol fatti/subiti centrati). Leader all-time gol, assist, MVP. Modifica e cancellazione con conferma; ricerca rosa con Tab per il primo suggerimento.
- Login Google reale confermato sul PC. Tommaso Politanò abilitato e associato all’ID locale 9 (in archivio `Tommaso Politano'`); verificare gli ID sul database di destinazione. Gli utenti di test Google e la lista admin dell’app sono distinti.
- Slider compatto a 13 scatti da 4 a 10, passo 0,5, cursore chiaro e riempimento per fascia: rosso <6, arancio da 6, giallo da 6,5, verde da 7, turchese da 8, blu da 9. Ogni voto richiede una scelta esplicita. Ultima modifica completata: dopo l’invio riuscito dei sette voti si torna a `#partite`; in caso di errore il modulo resta aperto.
- Ogni partecipante invia una sola pagella per gara. Dopo il voto il link diretto riporta a Partite e in Modifica partita la sezione Pagelle mostra «Votazioni ancora aperte» fino alla chiusura. Anche con invii simultanei il server conserva la prima pagella.
- In Modifica partita gli admin vedono quanti partecipanti devono ancora votare e i loro nomi; l'elenco si aggiorna alla riapertura della schermata e agli aggiornamenti delle pagelle.
- Deploy GitHub `main` → Cloudflare Pages (`atletico-corbara-web.pages.dev`), Functions con segreti server e Neon Free: migrati 17 giocatori, 4 partite, 32 presenze e 21 voti; API pubblica e login Google admin verificati online. La storia specifica «Squadra amatoriale di calciotto · Corbara, Orvieto (TR)».
- Sito temporaneamente in manutenzione tramite `functions/_middleware.js` e `public/_routes.json`; i vecchi URL di deploy sono protetti da Cloudflare Access. Ripristinare il sito allo stesso indirizzo dopo la decisione sul nome.

## 5. Prossimi Passi & Problemi Aperti

1. Attendere la risposta della LND Salerno sullo stato dell'omonima A.S.D. Atletico Corbara; poi decidere nome, dominio `.it` e riapertura. Se si acquista il `.it`, aggiungerlo a Cloudflare Pages, impostare presso il registrar i nameserver Cloudflare, scegliere la gestione di `www`, verificare entrambi gli indirizzi in HTTPS, aggiornare `ATC_PUBLIC_ORIGIN` e registrare il callback Google esatto `https://DOMINIO.it/api/access?callback=1`.
2. Rimuovere la manutenzione e verificare sul dominio definitivo home, foto, navigazione, Partite, login, creazione/modifica partita e invio pagelle con dati su Neon; controllare anche la protezione dei vecchi URL di deploy. Alla consegna delle altre email autorizzate, aggiungerle agli utenti di test OAuth Google e a `ATC_ADMIN_EMAILS` su Cloudflare; associare a `ATC_ADMIN_PLAYERS` solo i giocatori inequivocabili. Finché OAuth resta in modalità Test, l'accesso Google richiede l'iscrizione tra gli utenti di prova. Dopo la riapertura valutare l'indicizzazione Google. Formazioni in `testi.ts`: editing dal sito per admin ancora da implementare.
