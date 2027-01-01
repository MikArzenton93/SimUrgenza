# Roadmap

- [x] Ricerca unica: ECG LITFL e POCUS verificati live, RX/TC con ricerca esterna Radiopaedia e inserimento manuale attribuito; 133 test superati, titolo neutro verificato sui simulanti.
- [ ] Anteprime RX/TC automatiche da Radiopaedia: attendono un accesso autorizzato alla Content API; non aggirare le protezioni del sito.

- [x] Riserva Gemini per crediti Lovable esauriti o limite richieste: schema integrale, chiave segreta, avviso docente verificato nel browser, prove reali per caso/evoluzione/stato/debriefing e gestione rifiuto schema assistente. Il titolare ha confermato di mantenere lo schema identico e accettare il rifiuto Google dell’assistente.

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

## Idee

- [x] Ventilatore per NIV / paziente intubato, prima versione: acceso e mostrato dal docente, impostazioni modificabili dai simulanti (modalità, FiO₂, PEEP, pressione, FR, volume corrente) entro limiti di sicurezza, evoluzione del paziente quando il docente lo decide; prova nel browser con docente e simulante superata. Da decidere con il titolare dopo la prova: valori misurati sul ventilatore (pressione di picco, volume espirato), allarmi, registrazione in cronologia anche delle modifiche non applicate.
- [x] Stati del caso nei casi manuali, applicabili a mano o dal timer, e assistente IA che compila la bozza: 108 test e prova nel browser superati.
- [ ] Trigger basati sulle azioni dei simulanti (evoluzione se fanno o non fanno una certa cosa entro un tempo): in attesa delle risposte del titolare.
- [x] Varietà dei casi generati: vincoli sorteggiati dall'app (area clinica, età, sesso, contesto, presentazione, comorbidità, fattore complicante, risorsa mancante, evoluzione attesa) più elenco degli ultimi 12 casi del dispositivo da non ripetere; 92 test e prova nel browser superati.
- [x] Timer del caso con evoluzioni a tempo: avvio, pausa e azzeramento dal docente, evoluzioni programmate che partono da sole o dopo conferma; prova nel browser superata.
