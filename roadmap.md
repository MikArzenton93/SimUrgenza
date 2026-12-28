# Roadmap

- [x] Mostrare l’account del creatore dei casi pubblici solo all’amministratore: 79 test superati, prova nel browser con il titolare e un visitatore completata; caso temporaneo rimosso.

- [x] Convertire i dieci PDF caricati in casi clinici utilizzabili, conservando autori e attribuzioni.
- [x] Salvare i casi in una libreria pubblica di esempi, leggibile da tutti ma non modificabile dai visitatori.
- [x] Aggiungere alla pagina iniziale la libreria con avvio del caso e adattamento di una copia.
- [x] Verificare nel browser caricamento, avvio e contenuti dei casi di esempio.
- [x] Documentare l’app in inglese e italiano e descrivere chiaramente le cartelle del codice.
- [x] Eseguire il controllo di sicurezza del codice e riferire i risultati: due avvisi, link audio oltre la scadenza e lettura intenzionalmente pubblica degli esempi; nessuna correzione richiesta in questo controllo.
- [x] Limitare i nuovi link audio a 12 ore e alla scadenza della sessione: 68 test superati, verifica automatica OK e segnalazione corretta; resta solo l’avviso sugli esempi intenzionalmente pubblici.
- [x] Aggiungere modelli normali di laboratorio, emogas, RX torace ed ecografia polmonare senza sovrascrivere gli esami del caso: 75 test superati, verifica automatica OK e prova docente/simulanti completata, incluse immagini reali caricate.
- [x] Aggiornare entrambi i README con modelli normali e durata dei link audio e completare i controlli di sicurezza: nessun finding nell’analisi approfondita del codice; resta un avviso sulla lettura intenzionalmente pubblica degli esempi.
- [x] Preparare CHANGELOG.md e il testo della release GitHub v1.0.0.
- [ ] Configurare GitHub per fork e pull request, mantenendo Lovable sincronizzato sul solo branch main.
- [x] Togliere l'accesso ai suoni caricati appena il docente li ferma o li elimina: serviti dal sito solo durante la riproduzione, file cancellato all'eliminazione; 73 test e prova nel browser superati.
- [x] Raccolta pubblica dei casi a cartelle: aggiunta con accesso, tetto di 500 casi, eliminazione solo dall'amministratore; regole verificate senza accesso, aggiunta ed eliminazione con accesso da provare dal titolare.
- [x] Distribuire i dieci casi di esempio nelle cartelle della raccolta.

## Idee da realizzare (in attesa della scelta del titolare)

- [ ] Ventilatore per NIV / paziente intubato (idea del 2026-12-28): schermata che il docente attiva sui dispositivi dei simulanti solo quando serve; i simulanti modificano le impostazioni (primo input vero dei partecipanti); l'evoluzione del caso tiene conto di modalità, FiO2, PEEP, pressione di supporto, frequenza e volume, con effetti coerenti su SpO2, etCO2, emogas e quadro clinico. Da definire: parametri per NIV e per intubato, limiti di sicurezza degli input, come il docente vede e registra le modifiche in linea temporale e debriefing.
- [ ] Varietà dei casi generati (idea del 2026-12-28): l'app sorteggia da liste proprie i vincoli del caso (fascia d'età, contesto, presentazione tipica/atipica, comorbidità, fattore complicante, risorsa mancante, evoluzione attesa) e passa al modello gli ultimi casi generati da non ripetere. Alternativa: prima 5 spunti diversi, poi sviluppo di uno scelto a caso. Da evitare: alzare la temperatura del modello. Combinazione consigliata: liste di vincoli + lista anti-ripetizione.
- [ ] Timer del caso con evoluzioni a tempo (idea del 2026-12-28): timer avviato a inizio caso e opzioni di evoluzione clinica che scattano dopo un certo tempo, sempre sotto il controllo del docente.
