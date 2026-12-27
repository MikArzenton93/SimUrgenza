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
