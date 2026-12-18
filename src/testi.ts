// Modifica solo il testo fra le virgolette. Lascia le virgole e i nomi dei campi.
// Usa gli apostrofi liberamente. Per le citazioni usa « ».
// Nei titoli e nei paragrafi della Home scrivi \n per andare a capo.

export const testi = {
  admin: {
    torna:"Torna alle partite", garaAssente:"Partita non trovata.", daVotare:"Pagelle da compilare",
    marcatore:"Marcatore", assistFacoltativo:"Assist (facoltativo)", senzaAssist:"Nessun assist",
    golStorici:"Per le gare archiviate prima di questo aggiornamento, verifica l’ordine dei gol e completa gli eventuali assist mancanti.",
    suggerimenti:"Giocatori della rosa",
    modifica:"Modifica partita", rimuovi:"Rimuovi partita", rimossa:"Partita rimossa dallo storico.",
    confermaRimozione:"Vuoi rimuovere questa partita? Anche le pagelle e l’MVP della gara verranno eliminati. La rimozione è definitiva.",
    zero:"Le caselle vuote di gol e assist valgono 0.",
    salvaMvp:"Salva MVP", nessunMvp:"Da assegnare",
    titolo:"Pannello amministratori", gara:"Partita", nuova:"Nuova partita", data:"Data", avversario:"Avversario",
    otto:"Otto partecipanti", nomi:"Digita alcune lettere per cercare un giocatore già salvato, oppure scrivi un nome nuovo.",
    salva:"Salva partita", votante:"Simula il voto di", vota:"Invia i voti", pagelle:"Pagelle",
    chiudi:"Chiudi pagelle", riapri:"Riapri pagelle", conferma:"Chiudere le pagelle e pubblicare le medie dei voti ricevuti? Potrai riaprire la votazione per chi deve ancora votare.",
    collegaAssist:"Assist per gol", salvaAssist:"Salva abbinamenti", assistVuoto:"Seleziona assistman",
    guidaAssist:"Scegli l’assistman di ogni gol quando lo conosci. Puoi usare gli assist registrati nel tabellino.",
    erroreAssist:"Gli abbinamenti superano gli assist registrati per uno o più giocatori. Controlla il tabellino.",
    ok:"Modifiche salvate.", errore:"Controlla i dati e gli otto nomi distinti. Gol e assist attribuiti devono rientrare nel risultato.",
    blocco:"A votazioni avviate puoi correggere il tabellino mantenendo gli stessi partecipanti.",
    indisponibile:"Per usare il pannello accedi con un indirizzo autorizzato.",
    voti:"Voti ricevuti", media:"Media", scegli:"Seleziona un partecipante", scegliVoto:"Scegli un voto per questo giocatore.", prova:"Tocca o trascina ogni barra per scegliere un voto da 4 a 10, anche a mezzi punti.",
  },
  // 1. SCHEDA DEL BROWSER E DESCRIZIONE PER I MOTORI DI RICERCA
  sito: {
    nome: "Atletico Corbara", // Anche nel footer e sopra Squadra e Merchandising
    descrizione: "Atletico Corbara, squadra amatoriale di calciotto. La storia, la rosa e le partite dei biancoverdi.",
  },

  // 2. MENU E TITOLI DELLE PAGINE
  menu: {
    home: "Home",
    partite: "Partite",
    squadra: "Squadra",
    merchandising: "Merchandising",
    musica: "ATC Radio",
  },

  // 3. HOME
  copertina: {
    occhiello: "Calciotto",
    titolo: "Atletico\nCorbara",
    motto: "Il Bianco dell’animo. Il Verde della terra.",
    pulsante: "La nostra storia",
  },

  storia: {
    occhiello: "Le origini",
    titolo: "La nostra\nstoria",
    testo: "Siamo l’Atletico Corbara, una squadra di calciotto amatoriale. Portiamo in campo i colori di casa, tra i boschi e le acque del lago di Corbara.",
  },

  maglia: {
    occhiello: "La maglia",
    titolo: "Bianco\ne verde",
    testo: "Il bianco per la purezza dell’animo. Il verde per la natura rigogliosa di Corbara.",
  },

  stemma: {
    occhiello: "Lo stemma",
    titolo: "Il cervo",
    testo: "Un cervo in corsa, tra i prati della nostra Corbara. Un pezzo dei nostri boschi che ci accompagna a ogni partita.",
  },

  territorio: {
    occhiello: "Le nostre radici",
    titolo: "Corbara",
    luogo: "Orvieto · Terni · Umbria",
    testo: "Corbara è una frazione di Orvieto. È sulle rive del suo lago che è nata l’idea dell’Atletico. Da lì abbiamo seguito il corso del Tevere fino a Roma.\n\nÈ il viaggio che racconta la nostra storia, dal bordo piscina affacciato sulle colline di Corbara, al campo sul Lungotevere\u00a0Flaminio.",
    panorami: ["Corbara · La piscina", "Roma · Lungotevere Flaminio"],
  },

  // 4. PARTITE
  partite: {
    forma:"Forma recente", ordineForma:"Più recente a destra", esiti:{win:"Vittoria",draw:"Pareggio",loss:"Sconfitta"},
    sigle:{win:"V",draw:"P",loss:"S"},
    mvp:"MVP della partita", inCorso:"Votazioni ancora aperte", voto:"Voto", marcatori:"Goal", votiTitolo:"Voti", nessunGol:"Nessun gol dell’Atletico", altriAssist:"Assist da abbinare", senzaMarcatore:"Marcatore da registrare",
    occhiello: "Archivio",
    titoloVuoto: "Nessuna partita in archivio",
    testoVuoto: "Qui troverai i risultati, i marcatori e gli assist dell’Atletico.",
    ultime: "Ultime cinque partite",
    storico: "Storico completo",
    torna: "Torna alle ultime cinque",
    statistiche: "Statistiche della squadra",
    giocate: "Giocate",
    vinte: "Vittorie",
    pari: "Pareggi",
    perse: "Sconfitte",
    fatti: "Gol fatti",
    subiti: "Gol subiti",
    bomber: "All-Time Top Scorer",
    leaderAssist: "All-Time Top Assist",
    leaderMvp: "All-Time MVP Leader",
    gol: "Gol",
    assist: "Assist",
    giocatore: "Giocatore",
    precedente: "Precedente",
    successiva: "Successiva",
    pagina: "Pagina",
    carica: "Caricamento delle partite…",
    errore: "Lo storico è temporaneamente indisponibile.",
    riprova: "Riprova",
  },

  // 5. SQUADRA
  squadra: {
    formazioniTitolo: "Formazioni",
    medie:"Media Voto all-time", pagelle:"Pagelle", legenda:"La media è calcolata sullo storico dei voti delle partite per ogni giocatore.",
    vuoto:"Le medie compariranno qui quando inizierà lo storico delle partite.",
    precedente: "Formazione precedente",
    successiva: "Formazione successiva",
    legendaRuoli: "",
    // Per correggere un nome, modificalo sulla sua riga. L’ordine collega i nomi ai volti.
    giocatori: [
      "Portiere",         // 0 · senza foto
      "Leone Bulgari",    // 1
      "Romeo Capponi",    // 2
      "Tommaso Politanò", // 3
      "Riccardo Vallese", // 4
      "Andrea Barbaresi", // 5
      "Nico Bulgari",     // 6
      "Riccardo Novelli", // 7
      "Flavio Sabattini", // 8
    ] as const,
    // Le linee vanno dall’attacco alla porta. Esempio: ["ES", 1, 8] mostra
    // Leone come esterno sinistro e Flavio sotto di lui come alternativa.
    formazioni: [
      { nome: "Formazione Classica", modulo: "3-3-1", linee: [
        [["ATT", 3]],
        [["ES", 1, 8], ["CC", 2], ["ED", 6, 1]],
        [["DS", 7, 8], ["DC", 4], ["DD", 5, 7]],
        [["POR", 0]],
      ] },
      { nome: "Formazione Alternativa", modulo: "3-2-2", linee: [
        [["ATT", 1], ["ATT", 3]],
        [["CC", 2], ["CC", 6]],
        [["DS", 7, 8], ["DC", 4], ["DD", 5, 7]],
        [["POR", 0]],
      ] },
    ] as const,
  },

  // 6. MERCHANDISING
  merchandising: {
    prodotto: "Tote bag ATC",
    descrizione: "Il cervo in corsa, il nome della squadra e l’anno di fondazione. La borsa dell’Atletico è bianca con stampa verde.",
    testo: "Prossimamente",
    ingrandisci: "Ingrandisci la borsa",
  },

  // 6a. MUSICA — Ogni riga della scaletta contiene titolo e artista.
  musica: {
    titolo: "ATC Radio",
    episodi: ["Episodio I", "Episodio II"],
    descrizione: "Una selezione musicale a cura di Ovunque.",
    annuncio: "Prossimamente",
    scaletta: "Scaletta",
    apriPlaylist: "Apri la playlist su Spotify",
    apriLettore: "Apri il lettore Spotify",
    chiudiLettore: "Chiudi il lettore e interrompi l’ascolto",
    brani: "brani",
    cerca: "Cerca i brani su",
    servizi: ["Spotify", "Apple Music"],
    tracce: [
      ["Mountain Top", "Rio Kosta"],
      ["Tribe", "Bas & J. Cole"],
      ["Uyuni", "Rels B"],
      ["seaside_demo", "SEB"],
      ["The Mission", "Bakar"],
      ["Helpline", "Mura Masa & Tom Tripp"],
      ["Samba de Rua", "Pastel"],
      ["It Makes You Forget (Itgehane)", "Peggy Gou"],
      ["Is It True", "Tame Impala"],
      ["Water", "Kojey Radical & Mahalia"],
      ["Window", "Still Woozy"],
      ["Phone Numbers", "Dominic Fike"],
      ["Big Talk", "SOFY"],
      ["Erase", "Cautious Clay"],
      ["Feels Like Summer", "Childish Gambino"],
    ],
  },

  // 7. ACCESSO
  accesso: {
    google:"Accedi con Google", googleConfig:"Accesso Google in attesa di configurazione.", googleErrore:"Accesso Google non completato. Puoi riprovare.",
    user:"User", admin:"Administrator", nome:"Nome", email:"Email",
    userInfo:"Inserisci nome ed email per creare il tuo profilo o accedere.",
    adminInfo:"Accedi con l’email autorizzata dalla squadra.",
    richiedi:"Ricevi il link di accesso", conferma:"Conferma accesso su questo dispositivo",
    inviato:"Se l’indirizzo è abilitato, riceverai un link valido per 15 minuti.",
    esci:"Esci dal dispositivo", errore:"Accesso non riuscito. Richiedi un nuovo link.",
    anteprima:"Apri il link di prova locale",
    https:"Per accedere usa HTTPS oppure apri il sito sul PC da localhost.",
    config:"Invio email da configurare. Sul PC puoi provare l’accesso da localhost con un indirizzo @example.test.",
    indisponibile:"Il servizio di accesso è temporaneamente indisponibile.",
    limite:"Troppe richieste. Riprova più tardi.",
    pulsante: "Accedi",
    titolo: "Area riservata",
    testo: "L’accesso per gli amministratori sarà disponibile prossimamente. Puoi già esplorare il sito senza registrarti.",
    continua: "Continua come visitatore",
  },

  // 8. DESCRIZIONI DELLE IMMAGINI E DEI COMANDI PER I LETTORI DI SCHERMO
  immagini: {
    logo: "Stemma ATC",
    campo: "Il campo da calcio tra gli alberi visto dall’alto",
    cerchio: "I biancoverdi raccolti in cerchio sul campo",
    rosa: "Gli otto giocatori in posa prima della partita",
    storia: "Il cerchio dell’Atletico Corbara sul campo",
    maglia: "Le strisce biancoverdi della divisa e lo stemma sul cuore",
    stemma: "Il cervo nello stemma dell’Atletico",
    formazione: "La formazione biancoverde sul campo",
    tribune: "The Corbara Tribune, numero 01, a cura di Ovunque. La piscina con vista sul lago e sulle colline.",
    corbara: "Corbara, frazione di Orvieto in Umbria. La scheda del club riporta lo stemma di Orvieto, 123 abitanti e il viaggio dal lago a Roma lungo il Tevere.",
    piscina: "Gli alberi e il portico riflessi nell’acqua della piscina al tramonto.",
    tevere: "Il campo Knights of Columbus e la riva del Tevere a Roma.",
    borsa: "Borsa bianca con il cervo verde sopra il pallone, la scritta Atletico Corbara e l’anno 2023.",
    radio: ["Copertina di ATC Radio I con la stella e il logo EA Music su fondo salvia", "Copertina di ATC Radio II con il logo The Vie su verde bosco"],
  },

  comandi: {
    navigazione: "Principale",
    menu: "Menu",
    chiudi: "Chiudi",
    galleria: "Galleria Atletico Corbara",
    tipoGalleria: "carosello",
    foto: "Foto",
    di: "di",
    precedente: "Foto precedente",
    successiva: "Foto successiva",
    campo: "Campo con otto posizioni",
    tornaSu: "Torna in alto",
  },
}
