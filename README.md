# NIGHTFALL RP — Regolamento Scolastico

Sito: https://razor5489.github.io/Regolamento-scolastico/

Contiene il Regolamento Scolastico, il Regolamento Professori di Hogwarts (1890).

## Gestione con password

Il pulsante "Gestisci regolamento" utilizza la password ADMIN_PASSWORD configurata come segreto Vercel. Le modifiche vengono pubblicate nell'archivio privato Vercel Blob, non tramite un token GitHub.

Per leggere i contenuti aggiornati il sito chiama /api/document-public. La modifica avviene tramite /api/document, protetta dalla password. Il servizio conserva le revisioni e verifica che nessuno abbia modificato contemporaneamente il documento.

Il contenuto iniziale è importato una sola volta dal file regolamento.json del repository. Quel file rimane una copia pubblica di recupero, non la fonte dei salvataggi quotidiani. Dopo ogni salvataggio online basta ricaricare il sito per vedere gli aggiornamenti, senza attendere GitHub Pages.

## Configurazione Vercel

Variabili di ambiente richieste: ADMIN_PASSWORD e BLOB_READ_WRITE_TOKEN, mantenute private nelle impostazioni di Vercel.

GITHUB_TOKEN non è più utilizzato dall'editor del regolamento.

Il progetto Vercel ospita anche gli endpoint di Club e Orari: conservarli in ogni successiva pubblicazione.

Backend: https://nightfall-regolamento-professori.vercel.app/

*Creato per NightFall da Razor.*

## Interfaccia aggiornata

- `theme.css`: veste grafica responsive, contrasto di lettura, pulsanti e form più chiari.
- `ux.js`: articoli espandibili, apertura/chiusura di tutte le voci, ricerca rapida negli articoli del pannello, duplicazione e riordino, anteprima della bozza, protezione contro la perdita di testi non salvati, stampa con tutte le voci aperte.
- `index.html`: struttura del portale, delle schede, dei moduli e dei controlli.

Per le distribuzioni manuali Vercel includere **tutti** i file sopra indicati, il percorso `club-scolastici/` e gli endpoint `api/` del repository, evitando di perdere le funzioni di Club e Orari. Nessuna modifica dell'interfaccia deve riscrivere il contenuto live del registro conservato in Vercel Blob.

## Contatore visitatori

Il riquadro «Visitatori» nel footer mostra un conteggio indicativo dei browser distinti che hanno aperto il sito **dall'attivazione del contatore**. Non ricostruisce le visite precedenti. Il frontend (`visitors.js`) genera e memorizza localmente un identificatore casuale per distinguere le visite dello stesso browser. Il backend (`api/visitors.js`) conserva nel Blob Store privato solo un hash SHA-256 dell'identificatore e il totale. Non salva nomi, account o indirizzi IP nel registro del contatore. Il conteggio è indicativo: cancellare i dati del browser o cambiare dispositivo può aumentarlo.

Il contatore condivide il Blob Store già configurato in Vercel e non richiede token né password aggiuntive.

## Visitatori online (aggiornamento automatico)

Il sito mostra anche «Visitatori online» accanto al totale. Il browser invia un segnale di attività ogni **25 secondi** se la scheda è visibile. Il server considera online i browser attivi negli ultimi **90 secondi** (stima: il conteggio può impiegare fino a 90 secondi per scendere dopo che una persona lascia la pagina). Più schede dello stesso browser vengono contate come un solo visitatore; non sono identificati utenti connessi.

Il backend `api/visitors.js` utilizza il medesimo archivio Vercel Blob del totale esistente, mantenendo una lista temporanea degli hash pseudonimi e delle ultime attività, con scadenza automatica al successivo aggiornamento. Il sito `visitors.js` mostra entrambi i numeri e si aggiorna senza ricaricare la pagina. Nessuna password aggiuntiva richiesta.
