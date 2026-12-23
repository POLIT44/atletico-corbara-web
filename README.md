# Atletico Corbara

Prima versione locale del sito in React, TypeScript e Vite. Servono Node.js 24 e npm. Le dipendenze sono già installate in questa cartella. Per una copia nuova eseguire `npm.cmd ci`.

## Avvio in Windows

Aprire **Avvia Atletico Corbara.cmd** con un doppio clic oppure eseguire `npm.cmd run dev` nella cartella del progetto. Visitare [l’anteprima locale](http://127.0.0.1:5174/). Se il server è già attivo, basta aprire il link. Per arrestarlo premere Ctrl+C nel terminale del server.

## Accesso e permessi

Le pagine sono pubbliche. Il pulsante Accedi con Google apre il selettore di Google e crea una sessione personale sul browser per 30 giorni. Esci revoca quella sessione.

Sul PC usare **http://localhost:5174**. In Google Auth Platform configurare il consenso, poi creare un client OAuth di tipo **Applicazione web**. Registrare come URI di reindirizzamento esatto **http://localhost:5174/api/access?callback=1**. Se il progetto è in Testing aggiungere gli account di prova nell’Audience. Inserire in `.env.local` le variabili `ATC_GOOGLE_CLIENT_ID` e `ATC_GOOGLE_CLIENT_SECRET`. Riavviare Vite. Con il server legato al solo 127.0.0.1 è possibile usare quell’indirizzo registrando anche l’URI corrispondente. Sul telefono l’anteprima HTTP in Wi-Fi è pubblica, per accedere usare un’origine HTTPS registrata.

Su Pages registrare anche l’URI HTTPS del sito seguito da `/api/access?callback=1`. Impostare le due credenziali lato Functions e `ATC_PUBLIC_ORIGIN` con l’origine pubblica senza slash finale. Applicare gli script SQL 001 e 002 su Neon, anche se la versione precedente dello schema era già installata. Usare `DATABASE_URL` per lo storico pubblico e `ATC_WRITE_DATABASE_URL` per sessioni e pannello con permessi sulle tabelle ATC, sulle sequenze e sulla funzione di chiusura pagelle. Per gli amministratori usare indirizzi Gmail o Google Workspace verificati.

- `ATC_ADMIN_EMAILS` con indirizzi separati da virgola. Finché è vuota, tutti hanno accesso di sola lettura. Per i voti impostare `ATC_ADMIN_PLAYERS` a un oggetto JSON che associa ogni email minuscola all’ID numerico del giocatore in `atc_players`. Un admin senza associazione può gestire partite ma non votare. La rimozione di un indirizzo dalla lista toglie i privilegi alle successive richieste.

Per test automatici delle sessioni e delle autorizzazioni eseguire `node tests/access.mjs`, che usa un database temporaneo in memoria.

## Verifiche

- `npm.cmd run build` controlla TypeScript e genera il sito statico in `dist`.
- `npm.cmd test` con il server locale attivo e Microsoft Edge installato verifica la navigazione a cinque risoluzioni e salva le anteprime in `.verifica`.

## Contenuti

### Archivio delle partite

Con `npm.cmd run dev`, Vite espone `GET /api/partite`. In assenza di una connessione Neon usa PostgreSQL locale tramite PGlite. I dati persistono nella cartella privata `.atc-data`. La vista iniziale restituisce cinque gare; `?view=archive&page=1` restituisce dieci gare per pagina. Le statistiche comprendono l'intero archivio. `node tests/archive.mjs` verifica il calcolo su dati separati in memoria.

Per collegare un progetto Neon Free, applicare `db/001_partite.sql` nell'editor SQL di Neon e impostare `DATABASE_URL` come segreto server (in locale, nel file `.env.local`; su Cloudflare Pages, nei secret delle Functions). Per l'API pubblica usare un ruolo PostgreSQL di sola lettura su `atc_players`, `atc_matches` e `atc_appearances`. Non usare il prefisso `VITE_` per le credenziali. Il cambio di connessione seleziona un database distinto. Per trasferire eventuali gare locali occorre migrarne i dati.

La pubblicazione dello storico richiede anche `functions/api/partite.js` tramite una distribuzione Pages con Functions (per esempio da Git o con Wrangler dalla radice del progetto). Il solo caricamento manuale di `dist` pubblica l'interfaccia.

Nel pannello locale si assegna l’MVP e si possono abbinare gli assist ai singoli gol. Gli assist già registrati senza abbinamento compaiono separatamente nel tabellino. Gli amministratori possono chiudere le pagelle in anticipo e pubblicare le medie disponibili. I voti restano nel database durante la chiusura anticipata. Alla riapertura le medie della partita vengono ritirate e possono votare solo i partecipanti mancanti. L’ottavo invio rende definitive le medie ed elimina i voti individuali. Le gare chiuse con la versione precedente restano definitive. In Squadra ogni gara chiusa e valutata ha lo stesso peso nella media storica. Il backend identifica il votante dalla sessione.

- Per cambiare le scritte aprire `src/testi.ts`, modificare le parole tra virgolette e salvare con Ctrl+S. Per esempio, sostituire "Calciotto amatoriale" con "Dal 2023". Nei titoli e paragrafi della Home usare `\n` per andare a capo. Le voci del menu danno il titolo alle rispettive pagine interne.
- Vite inserisce il nome e la descrizione nell’HTML. La struttura è in `src/main.tsx` e gli stili in `src/style.css`. Le modifiche locali saranno visibili online dopo una nuova pubblicazione.
- Per le immagini usare i materiali autentici della squadra. Il [profilo Instagram ufficiale](https://www.instagram.com/atletico.corbara/) è il riferimento visivo. Preferire i file forniti direttamente e conservare le copie per il sito in `public`.
- `materiali/atc` raccoglie i 19 JPEG dei tre archivi WhatsApp del 15 dicembre 2026. La copertina `public/campo.jpg` è una copia di `WhatsApp Image 2026-12-15 at 22.57.54 (5).jpeg`. Il ritaglio è solo CSS.
- `public/stemma-atc-1089.png` è lo stemma ad alta risoluzione fornito dalla squadra. Le fotografie della maglia, del cerchio e della formazione sono della squadra.
- La Home include il capitolo [Corbara](http://127.0.0.1:5174/#corbara). Le grafiche panoramiche, la borsa e la copertina del secondo episodio sono ricomposte affiancando i quadrati originali in `src/sezioni.tsx`. Le scritte incorporate nei JPEG fanno parte delle immagini.
- In `src/testi.ts` i campi `territorio`, `merchandising` e `musica` gestiscono i contenuti delle nuove sezioni. La scaletta dell’episodio I segue la grafica di Ovunque. Ogni brano apre la ricerca sulla piattaforma selezionata. L’episodio II e la borsa sono annunciati come prossime uscite.
