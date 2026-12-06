# Migrazione sicura — archivio regolamenti Nightfall

**Stato: IN ATTESA DEL RECUPERO DELLA VERSIONE PIÙ RECENTE. NON ATTIVARE LA MIGRAZIONE.**

Questa è una preparazione su un ramo separato: non sostituisce il sito pubblico e non importa automaticamente la vecchia copia GitHub.

## Documento originale da recuperare

- Archivio Vercel: `nightfall-orari-dati`
- ID store: `store_vYSn8R0P0hEdbM66`
- Percorso: `nightfall-regolamento/regolamento-scolastico.json`
- Ultima modifica rilevata: **2026-12-05 15:23:31 UTC**
- Dimensione rilevata: **63.284 byte**
- Ultimo stato controllato: `limits-exceeded-suspended`
- Errore di lettura: `403 Forbidden`

La versione di `regolamento.json` su GitHub è precedente; **non usarla per sovrascrivere il file online**.

## Piano di recupero

1. Recuperare il JSON originale tramite ripristino dello store Vercel Blob, esportazione fornita dall'assistenza o copia locale dell'editor ancora aperta.
2. Conservare una copia **inalterata** del file originale in un luogo privato e verificare che sia JSON valido con `version: 1` e la sezione `pages`.
3. Confrontare gli articoli dell'archivio con la copia GitHub e le ultime modifiche richieste dal Preside; mantenere gli articoli aggiornati, la sezione Regolamento Professori e gli eventuali dati accessori come `clubsPage`.
4. Creare un nuovo `regolamento.json` pubblicabile sul repository, senza cancellare campi non riconosciuti. Registrare la provenienza aggiungendo `recovery: {"source":"vercel-blob","path":"nightfall-regolamento/regolamento-scolastico.json","verified":true}`.
5. Verificare che **tutti** gli articoli aggiornati e la formattazione siano visibili nella versione pubblica e nell'editor.
6. Dopo l'importazione verificata, collegare `api/document.js` e `api/document-public.js` al modulo `api/git-document-store.cjs` e aggiornare `api/login.js` affinché utilizzi `GITHUB_TOKEN` anziché `BLOB_READ_WRITE_TOKEN`.
7. Pubblicare il servizio Vercel includendo tutti gli endpoint Club e Orari senza modificarli. Evitare che la lettura del regolamento e il conteggio visitatori scrivano su Vercel Blob; utilizzare una soluzione separata e con limiti adeguati per la presenza online.
8. Eseguire una prova reale di login, modifica, salvataggio, lettura pubblica e gestione concorrente delle revisioni.

## Sicurezza e credenziali

- L'editor continuerà a richiedere `ADMIN_PASSWORD`.
- `GITHUB_TOKEN` deve essere **nuovo e non condiviso in chat**, conservato esclusivamente nelle variabili di produzione Vercel, con autorizzazione `Contents: Read and write` solo sul repository necessario.
- Un token condiviso in passato deve essere revocato prima di utilizzare l'editor.
- Non attivare `api/git-document-store.cjs` prima dell'importazione: il modulo rifiuta il documento se manca l'indicatore esplicito di recupero.
- Non cancellare, ricreare o sovrascrivere `nightfall-orari-dati`: è la fonte più recente.

## Copie di sicurezza

- Ramo GitHub precedente alla migrazione: `salvataggio-recupero-2026-12-06`.
- Questo ramo: `migrazione-github-dopo-recupero`; contiene soltanto la preparazione, **non** il JSON più recente.

## Assistenza Vercel

Richiedere accesso di sola lettura o esportazione del file identificato sopra. Specificare che lo store risulta `limits-exceeded-suspended` e che la richiesta non comporta alcuna modifica al piano di fatturazione.
