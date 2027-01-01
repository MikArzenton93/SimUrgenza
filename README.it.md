# SimUrgenza

[English](README.md) · [Lovable](https://lovable.dev)

SimUrgenza è un'applicazione web per simulazioni di medicina d'emergenza-urgenza condotte da un docente. Permette di gestire scenari clinici realistici con gli specializzandi, far evolvere il caso in base alle loro decisioni e mostrare progressivamente le informazioni sui dispositivi dei simulanti.

L'applicazione è destinata alla didattica e agli esercizi di lavoro in équipe. Non è uno strumento di supporto alle decisioni cliniche e non deve essere usata per la cura di pazienti reali.

## Cosa fa l'applicazione

- **Crea e modifica casi clinici.** Il docente può generare uno scenario, scriverlo manualmente, modificare presentazione, anamnesi ed esame obiettivo XABCDE oppure adattare una copia di un caso esistente.
- **Si adatta alle decisioni dei simulanti.** Azioni in testo libero, opzioni rapide e checklist fanno evolvere lo scenario senza obbligare il docente a scrivere ogni intervento.
- **Casi sempre diversi.** A ogni generazione l'app sorteggia i vincoli del caso (area clinica, età, contesto, presentazione, comorbidità, fattore complicante, risorsa mancante, evoluzione attesa) e chiede di non ripetere gli ultimi casi generati sul dispositivo.
- **Timer con evoluzioni a tempo.** Il docente avvia il timer e programma peggioramenti, miglioramenti o un arresto dopo un certo numero di minuti; partono da soli o dopo la sua conferma.
- **Stati del caso.** In un caso scritto a mano il docente prepara gli stati successivi del paziente (parametri, esame obiettivo XABCDE, emogas, descrizione) e li applica con un tocco o li lega al timer; si salvano insieme al caso.
- **Assistente IA per i casi manuali.** Una conversazione dentro la scrittura del caso compila o corregge la bozza, stati compresi; un singolo stato si può far scrivere da una frase. Nulla viene salvato o avviato senza il docente.
- **Ventilatore (prima versione).** Il docente lo accende per NIV o paziente intubato e decide se mostrarlo; i simulanti cambiano modalità e impostazioni dal loro dispositivo entro limiti di sicurezza, e il paziente ne risente quando il docente lo decide.
- **Lascia il controllo al docente.** Il docente decide quando mostrare parametri vitali, reperti obiettivi, esami di laboratorio, emogas, ECG, radiografie, ecografie e TC.
- **Offre uno schermo dedicato ai simulanti.** I simulanti aprono il link della sessione o inseriscono il codice sul proprio telefono o computer. Non serve un account e vedono soltanto le informazioni rivelate dal docente.
- **Simula il monitor del paziente.** Il monitor mostra parametri vitali e tracce di ECG, pletismografia e capnografia coerenti con lo stato del caso controllato dal docente.
- **Include immagini cliniche e suoni del paziente.** Fonti diagnostiche verificate e una raccolta di suoni supportano la simulazione; autore, fonte e licenza sono conservati quando disponibili.
- **Cerca immagini in un unico pannello docente.** ECG dall’indice diagnosi LITFL ed ecografie dalla ricerca live The POCUS Atlas. RX e TC aprono la ricerca casi Radiopaedia in una nuova scheda, con inserimento manuale dell’immagine e dell’autore. Le anteprime automatiche Radiopaedia richiedono accesso autorizzato alla Content API e non sono implementate. Il reperto resta al docente; ai simulanti arriva un titolo neutro.
- **Prepara gli esami in anticipo.** Quando i simulanti richiedono ECG, emogas, RX, ecografia, TC o esami di laboratorio, il docente riceve materiale pertinente pronto da mostrare.
- **Offre modelli di esami nella norma.** In «Esami richiesti → Modelli nella norma» il docente può preparare laboratorio per adulti, emogas arterioso, RX torace normale ed ecografia polmonare normale. Restano nascosti finché vengono mostrati e non sostituiscono esami già presenti.
- **Supporta il debriefing.** Obiettivi, azioni critiche, condotta attesa e riferimenti alle linee guida aiutano a strutturare la discussione finale.
- **Salva i casi.** L'accesso facoltativo con Google o Lovable permette al docente di salvare casi privati e ritrovarli su altri dispositivi. La simulazione non richiede accesso.
- **Ha una raccolta pubblica a cartelle.** Chi ha fatto l'accesso può aggiungere un caso manuale a una cartella (Trauma, ACC, Pediatrico…); la raccolta contiene al massimo 500 casi aggiunti e solo l'amministratore può eliminarli o creare cartelle. Un caso aggiunto è visibile a tutti e non è più modificabile dall'autore.
- **Offre casi di esempio pubblici.** Gli esempi sono distribuiti nelle stesse cartelle. Chiunque può avviare un esempio o adattarne una copia non salvata; gli originali condivisi restano in sola lettura.

## Contenuti clinici

Gli scenari generati e i suggerimenti per il debriefing fanno riferimento a linee guida riconosciute, tra cui ACEP, ESC e AHA. Per gli scenari preospedalieri vengono considerate anche le indicazioni PHTLS, ITLS, AMLS ed ERC.

Le immagini cliniche provengono da un catalogo verificato o da fonti collegate come Life in the Fast Lane e The POCUS Atlas. I suoni riportano fonte e licenza. I contenuti generati e gli scenari importati devono sempre essere verificati dal docente prima dell'uso didattico.

I modelli di laboratorio ed emogas contengono valori esemplificativi per adulti, con collegamento ai [valori di riferimento ABIM 2026](https://www.abim.org/media/e2wdwdqu/laboratory-reference-ranges.pdf) nell'interfaccia; non si applicano ai minori. L'emogas presuppone un prelievo arterioso in aria ambiente al livello del mare; l'ecografia è polmonare in M-mode, non una FAST completa. L'assenza di dati non implica normalità: il docente deve controllare la coerenza del modello con il caso prima di mostrarlo.

## Privacy e sicurezza

- Lo stato completo della simulazione resta nel browser del docente.
- Tramite il codice sessione viene condivisa soltanto la vista destinata ai simulanti; i reperti non rivelati e le indicazioni riservate al docente non vengono inviati ai loro dispositivi.
- Le modifiche alla sessione e il caricamento dei suoni richiedono le credenziali del docente che ha creato la sessione.
- Le sessioni scadono 24 ore dopo l'ultima modifica e da quel momento non possono più essere lette o cambiate.
- I suoni caricati devono essere file audio di dimensione massima 15 MB.
- I suoni caricati sono serviti dall'app stessa, solo ai dispositivi con il codice della sessione e solo mentre il docente li sta riproducendo: fermarli o eliminarli toglie subito l'accesso, e l'eliminazione cancella anche il file. Nessun link diretto al deposito audio raggiunge i simulanti. I suoni pubblici della raccolta pronta non sono limitati alla sessione.
- I casi privati sono protetti da regole di accesso riservate al proprietario. Gli esempi pubblici sono leggibili dai visitatori ma non modificabili.
- Usare soltanto pazienti fittizi: non inserire dati identificativi e non caricare registrazioni di pazienti reali.

## Tecnologie

- React 19 e TypeScript
- TanStack Start e TanStack Router
- Vite e Tailwind CSS 4
- Lovable Cloud per database, autenticazione, archiviazione e aggiornamenti realtime delle sessioni
- Lovable AI Gateway per la generazione strutturata dei casi clinici
- Vitest e Testing Library per i test automatici

## Struttura del repository

| Cartella | Cosa contiene |
| --- | --- |
| `src/routes/` | Le pagine dell'applicazione e gli endpoint HTTP del server: console del docente, schermo dei simulanti e pulizia autenticata delle sessioni. |
| `src/components/simulation/` | L'interfaccia di docente e simulanti: preparazione del caso, monitor, esame obiettivo, risultati, immagini, suoni, checklist, casi salvati ed esempi. |
| `src/components/ui/` | Elementi grafici riutilizzabili come pulsanti, finestre di dialogo, campi dei moduli ed elementi di layout. |
| `src/hooks/` | Lo stato nel browser per simulazioni, casi salvati, esempi pubblici e sincronizzazione tra docente e simulanti. |
| `src/lib/` | Schemi clinici, funzioni AI e server, filtro delle informazioni per i simulanti, regole delle sessioni, preparazione degli esami, fonti dei media e cataloghi di immagini e suoni. |
| `src/assets/` | Riferimenti agli asset CDN per immagini diagnostiche e suoni del paziente. I materiali conservano attribuzione e licenza originali. |
| `src/test/` | Test automatici su regole cliniche, visibilità per i simulanti, esami, sessioni, tracce del monitor e salvataggio dei casi. |
| `src/integrations/` | Client del backend e tipi del database generati automaticamente. |
| `src/generated/` | File di supporto dell'applicazione generati automaticamente. |
| `public/` | File statici pubblici, tra cui l'icona dell'app e le regole per i motori di ricerca. |
| `drizzle/` | Cronologia delle modifiche al database e metadati generati, gestiti tramite Lovable Cloud. |
| `supabase/` | Configurazione del backend fornita dalla piattaforma. |

`AGENTS.md` raccoglie le decisioni tecniche dell'architettura. `roadmap.md` tiene traccia delle attività in corso.

## Sviluppo locale

Prerequisito: [Bun](https://bun.sh/).

```sh
bun install
bun run dev
```

Comandi utili:

```sh
bun run test    # test automatici
bun run lint    # controlli di qualità del codice
bun run build   # build di produzione
```

L'applicazione usa Lovable Cloud e Lovable AI Gateway. Conserva le credenziali nell'ambiente o nelle impostazioni dei segreti di Lovable; non inserire valori segreti o file `.env` nel repository.

## Modello di riserva e prove senza crediti Lovable

Il gateway Lovable resta la via principale. Solo gli errori `payment_required` e `rate_limited` attivano la riserva facoltativa `gemini-3.5-flash-lite` tramite l'API ufficiale Google. Salva `GEMINI_API_KEY` in Impostazioni progetto → Segreti oppure nell'ambiente locale del server: non viene mai inviata al browser. Senza la chiave resta il comportamento precedente.

Entrambi i servizi ricevono gli stessi prompt e lo stesso schema JSON; ogni risposta accettata è verificata con lo schema zod originale. Gemini viene ritentato una sola volta soltanto per una risposta non valida. Gli errori di quota non vengono ripetuti automaticamente; il messaggio distingue il problema principale da quota o indisponibilità della riserva. L'avviso della riserva è visibile solo al docente, mai nei dati dei simulanti o del caso salvato.

Google attualmente rifiuta lo schema completo dell’assistente del caso manuale perché troppo complesso. La riserva lo segnala senza togliere i vincoli; gli altri quattro tipi di generazione hanno superato la prova reale. Il titolare ha scelto di conservare lo schema identico e accettare questo errore invece di semplificarlo.

Prove automatiche senza chiamare alcun servizio:

```sh
bun run test --maxWorkers=2
```

Con `GEMINI_API_KEY` già configurata in modo sicuro nell'ambiente locale, avvia la prova nell'app senza chiamare il gateway:

```sh
AI_FALLBACK_TEST=1 bun run dev
```

Genera un caso o usa l'assistente del caso manuale. Poi arresta il processo e avvia normalmente `bun run dev` per ripristinare la via principale. L'interruttore è ignorato in produzione e non è impostabile dal browser o dall'indirizzo.

La prova facoltativa completa chiama Gemini reale, non il gateway Lovable:

```sh
RUN_GEMINI_LIVE_TEST=1 bun run test src/test/ai-fallback-live.test.ts --maxWorkers=2
```

Le prove reali consumano quota Google. Un modello disponibile gratuitamente non obbliga un progetto Google a usare il piano gratuito: verifica il piano in [Google AI Studio](https://aistudio.google.com/) e non abilitare la fatturazione se vuoi chiamate soltanto gratuite. Non si può garantire disponibilità quando quota o capacità sono esaurite. La [pagina prezzi Google](https://aistudio.google.com/docs/pricing) indica che i contenuti del piano gratuito possono essere usati per migliorare i prodotti: usa casi fittizi, non dati identificabili di pazienti. Le quote sono condivise per progetto e consultabili in [AI Studio](https://aistudio.google.com/docs/rate-limits).

## Collaborare

Usa soltanto simulazioni con pazienti fittizi, conserva l'attribuzione dei materiali e non introdurre indirizzi di immagini o affermazioni cliniche non verificati. Le modifiche alle regole della simulazione, alla visibilità per i simulanti o al controllo degli accessi devono includere test automatici mirati.

Progetto realizzato con [Lovable](https://lovable.dev).
