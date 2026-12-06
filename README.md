# NIGHTFALL RP — Regolamento Scolastico

Sito pubblico: https://razor5489.github.io/Regolamento-scolastico/

**Il Regolamento Scolastico ora utilizza esclusivamente GitHub per leggere e pubblicare gli articoli. Non utilizza Vercel per l'autenticazione, i salvataggi, il caricamento pubblico o la cronologia.**

## Contenuti recuperati

La copia pubblicata in `regolamento.json` proviene dal documento originale recuperato il 6 dicembre 2026 dall'archivio privato Vercel Blob. Contiene il Regolamento Professori (8 sezioni), il Regolamento Scolastico (30 sezioni) e i campi aggiuntivi originari, incluso `clubsPage`.

Backup originale verificato: https://github.com/Razor5489/Regolamento-scolastico/blob/salvataggio-recupero-2026-12-06/salvataggi/regolamento-originale-vercel-2026-12-05.json

## Accesso e salvataggio senza Vercel

Il sito è una pagina statica GitHub Pages; la lettura avviene via GitHub REST API, con ripiego su `regolamento.json` pubblicato da GitHub Pages.

Il pulsante **Gestisci regolamento** utilizza un personal access token GitHub **fine-grained**, creato su https://github.com/settings/personal-access-tokens/new con:

- Proprietario: account che dispone dell'accesso al repository;
- Repository access: **Only select repositories → Razor5489/Regolamento-scolastico**;
- Repository permissions: **Contents → Read and write**;
- Scadenza limitata e rotazione periodica.

Non utilizzare token già condivisi in chat; revocarli prima di crearne altri.

Il token viene usato dal browser per effettuare richieste a `https://api.github.com`, senza server intermedi. Non viene inserito nel repository, nei file HTML, nei parametri URL o nei log del sito.

Al primo accesso è possibile scegliere **Ricorda il token su questo dispositivo** e impostare una **password locale** di almeno 10 caratteri. Il token è cifrato nel browser con AES-GCM e chiave derivata tramite PBKDF2 (SHA-256, 280.000 iterazioni), poi memorizzato soltanto in locale. Alle visite successive, lo stesso dispositivo chiede quella password. Se questa opzione non viene scelta, il token rimane esclusivamente nella memoria della scheda e va reinserito dopo un aggiornamento o una nuova sessione.

**La vecchia password `ADMIN_PASSWORD` di Vercel non serve più.** Su un dispositivo nuovo bisogna configurare un token valido; il segreto cifrato non viene condiviso automaticamente tra dispositivi. La password locale non sostituisce le autorizzazioni GitHub.

Quando si preme **Pubblica online**, il sito legge la revisione GitHub attuale (SHA), rifiuta modifiche concorrenti e aggiorna direttamente `regolamento.json` sul ramo `main`. GitHub conserva la cronologia dei commit e GitHub Pages aggiorna il sito dopo la pubblicazione. Il file originale recuperato è stato mantenuto separatamente nel ramo di backup.

È possibile anche usare **Scarica backup** per esportare la bozza prima di pubblicare.

## Statistiche visitatori

Il contatore precedente dipendeva dal server Vercel e da scritture frequenti su Vercel Blob. È stato rimosso dalla pagina pubblica per rendere il Regolamento Scolastico interamente indipendente da Vercel. Il codice storico `visitors.js` e la directory `api/` possono restare nel repository come archivio ma **non vengono caricati dal sito GitHub Pages**.

I siti separati di Orari e Club possono ancora avere integrazioni Vercel proprie; **questa migrazione riguarda solo il Regolamento Scolastico** e non altera i loro sistemi.

## Manutenzione

- `index.html`: interfaccia di lettura e gestione.
- `github-storage.js`: accesso GitHub diretto, controllo revisioni, salvataggi e cifratura delle credenziali locali.
- `ux.js`: gestione delle sezioni e delle bozze.
- `rich-editor.js`: grassetto, corsivo, colori e formattazione.
- `theme.css`: grafica responsive.
- `regolamento.json`: **unica fonte ufficiale di contenuto**, pubblicata in GitHub.
- `config.json`: metadati pubblici senza credenziali.

Il sito richiede HTTPS, fornito da GitHub Pages, per la cifratura locale WebCrypto. Per verificare il corretto salvataggio è necessario effettuare un accesso con un token privato, provare una modifica e controllare il commit sul repository. Il collegamento GitHub API/browser e l'uso del token vanno testati nel browser reale dopo la pubblicazione.

## Accesso riservato al pannello

Il pulsante di gestione non compare nella navigazione pubblica. Chi deve amministrare apre il link diretto:

`https://razor5489.github.io/Regolamento-scolastico/#presidenza`

In alternativa, nella pagina del Regolamento, usa la scorciatoia `Ctrl+Alt+G` (non durante la digitazione in un campo).

L'accesso riservato è soltanto un modo per **non mostrare il pannello al pubblico**: non è una misura di autenticazione e l'indirizzo può essere scoperto leggendo il codice. Per entrare nella gestione e salvare è sempre necessario un token GitHub valido con autorizzazione di scrittura sul repository. La password locale sblocca soltanto il token cifrato di quel dispositivo.

Quando si chiude il pannello, il frammento `#presidenza` viene rimosso dalla barra degli indirizzi. Non divulgare il token e usa sempre un token con accesso al solo repository necessario.
