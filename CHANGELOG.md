# Changelog

Tutte le modifiche rilevanti di SimUrgenza sono documentate in questo file.

## [Non rilasciato]

### Aggiunto

- Ricerca unica immagini nel pannello docente: ECG live dall’indice diagnosi LITFL e POCUS Atlas invariato; RX/TC con collegamento alla ricerca Radiopaedia e inserimento manuale attribuito. Anteprime automatiche Radiopaedia in attesa di accesso autorizzato alla Content API.

- Riserva IA facoltativa tramite API ufficiale Gemini Flash-Lite su crediti Lovable esauriti o limite richieste: chiave segreta lato server, validazione con lo schema zod originale, avviso riservato al docente e prove locali senza chiamare il gateway.

- Raccolta pubblica dei casi organizzata in cartelle (Trauma, ACC, Pediatrico, Medico, Tossicologico, Ambientale, Altro): chiunque la legge, chi ha fatto l'accesso può aggiungere un caso manuale, con un tetto di 500 casi; solo l'amministratore elimina i casi e aggiunge cartelle.
- I dieci casi di esempio sono ora distribuiti nelle cartelle della raccolta.
- Varietà dei casi generati: l'app sorteggia i vincoli del caso (area clinica, età, contesto, presentazione, comorbidità, fattore complicante, risorsa mancante, evoluzione attesa) e chiede al modello di non ripetere gli ultimi casi generati sul dispositivo.
- Timer del caso con evoluzioni a tempo programmate dal docente, automatiche o con conferma.
- Stati del caso nei casi manuali: oltre allo stato iniziale il docente prepara stati successivi (parametri, esame obiettivo, emogas, descrizione) e li applica con un tocco o li lega al timer; si salvano insieme al caso.
- Assistente IA nella scrittura del caso manuale: una conversazione che compila o corregge la bozza, stati compresi, con annullamento dell'ultima modifica; un singolo stato si può far scrivere da una frase.
- Ventilatore (prima versione): il docente lo accende per NIV o paziente intubato e decide se mostrarlo; i simulanti cambiano modalità e impostazioni dal loro dispositivo, entro limiti di sicurezza; il paziente evolve tenendone conto quando il docente lo decide.

## [1.0.0] - 2026-12-27

Prima versione documentata di SimUrgenza, applicazione web per simulazioni di medicina d'emergenza-urgenza condotte dal docente.

### Aggiunto

- Generazione di casi clinici realistici e interattivi, con evoluzione guidata dalle decisioni dei simulanti.
- Creazione manuale dei casi e modifica di presentazione, anamnesi ed esame obiettivo XABCDE, anche per i casi generati.
- Pannello docente con azioni in testo libero, opzioni rapide e checklist per condurre la simulazione.
- Schermata dedicata ai simulanti, accessibile tramite link o codice sessione senza account, con visualizzazione limitata alle informazioni rivelate.
- Monitor in stile monitor-defibrillatore con parametri vitali, frequenza respiratoria, etCO₂ e tracce ECG, pletismografica e capnografica coerenti con lo stato del caso.
- Risultati di laboratorio ed emogas modificabili, con schede separate per i simulanti, ordine clinico dei referti e modelli opzionali per funzione epatica e coagulazione.
- Materiale pronto per ECG, emogas, RX, ecografia, TC e laboratorio quando gli esami vengono richiesti durante la simulazione.
- Modelli di laboratorio, emogas arterioso, RX torace ed ecografia polmonare nella norma, nascosti finché il docente non li mostra e senza sostituzione automatica degli esami già presenti.
- Immagini cliniche con fonte e attribuzione, ricerca live di ecografie su The POCUS Atlas e raccolta di suoni del paziente con autore, licenza e pagina di origine.
- Debriefing con obiettivi, azioni critiche, condotta attesa e riferimenti alle linee guida ACEP, ESC e AHA; per gli scenari preospedalieri anche PHTLS, ITLS, AMLS ed ERC.
- Salvataggio privato dei casi con accesso facoltativo tramite Google o Lovable, per ritrovarli su altri dispositivi.
- Libreria pubblica con dieci casi di esempio importati dai documenti condivisi: avvio diretto o adattamento di una copia, con originali non modificabili dai visitatori.
- Documentazione del progetto in inglese e italiano, con descrizione delle cartelle del codice.

### Sicurezza

- Le sessioni scadono 24 ore dopo l'ultima modifica e non possono più essere lette o cambiate.
- Le modifiche alle sessioni e il caricamento dei suoni richiedono le credenziali del docente che ha creato la sessione.
- I suoni caricati sono limitati a file audio di massimo 15 MB.
- I suoni caricati si possono ascoltare solo mentre il docente li riproduce in una sessione attiva; fermarli o eliminarli toglie subito l'accesso.
- La pulizia delle sessioni scadute è eseguita da un'operazione pianificata autenticata.

### Limiti d'uso

- SimUrgenza è destinata alla didattica e non è uno strumento di supporto decisionale clinico.
- I contenuti generati automaticamente e gli scenari importati devono essere verificati dal docente prima dell'uso.
- I modelli di laboratorio ed emogas nella norma contengono valori esemplificativi per adulti; l'emogas presuppone un prelievo arterioso in aria ambiente al livello del mare.
- Il modello di ecografia polmonare normale è in M-mode e non rappresenta una FAST completa.
- Usare soltanto pazienti fittizi, senza dati identificativi o registrazioni di pazienti reali.
