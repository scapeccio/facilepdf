/* FacilePDF — long-form text for each tool page (search engines and readers).
   Rendered into the static pages by scripts/build.mjs; the browser only needs it in the single-page preview. */
window.PDFACILE_CONTENT = {
  "unisci-pdf": {
    h: "Unire PDF: a cosa serve",
    intro: [
      "Unire PDF serve ogni volta che devi consegnare più documenti come un file solo: una domanda con i suoi allegati, le scansioni di un contratto fatte una pagina alla volta, le ricevute di un rimborso spese. Con FacilePDF scegli i file, li metti nell'ordine giusto trascinandoli e scarichi un unico PDF.",
      "L'unione avviene nel tuo browser: i documenti non vengono caricati su un server, quindi puoi unire anche file riservati come buste paga, referti o documenti d'identità. Testo, immagini, link e qualità delle pagine restano quelli originali.",
    ],
    uses: [
      "Allegare a una domanda (bandi, concorsi, iscrizioni) tutti i documenti in un solo PDF, come richiesto da molti portali.",
      "Rimettere insieme le pagine di un documento scansionato una alla volta.",
      "Raccogliere fatture o ricevute del mese in un file unico per il commercialista.",
      "Preparare un unico PDF da inviare via PEC al posto di tanti allegati.",
    ],
    faq: [
      ["Posso unire PDF dal telefono?", "Sì. Apri la pagina dal browser del telefono, scegli i file da «File» o da Google Drive e trascina le schede per ordinarle. Su Android puoi anche installare FacilePDF come app."],
      ["Il PDF unito perde qualità?", "No. Le pagine vengono copiate così come sono, senza ricomprimere immagini o testo."],
    ],
  },
  "dividi-pdf": {
    h: "Dividere un PDF: a cosa serve",
    intro: [
      "Dividere un PDF è utile quando un solo file contiene documenti diversi, o quando un portale accetta allegati di poche pagine o di peso limitato. Con FacilePDF puoi separare il PDF per intervalli di pagine (ad esempio 1-3, 4-10), in blocchi di N pagine o in un file per ogni pagina.",
      "Se ottieni più file, li scarichi tutti insieme in un archivio ZIP oppure uno alla volta. La divisione avviene nel browser e il documento originale non viene modificato.",
    ],
    uses: [
      "Separare i documenti scansionati tutti insieme in un unico PDF (carta d'identità, codice fiscale, certificati).",
      "Spezzare un PDF troppo pesante in più parti da inviare in email diverse.",
      "Estrarre i capitoli di un libro o di una dispensa in file separati.",
      "Dividere un estratto conto o un registro in file mensili.",
    ],
    faq: [
      ["Posso dividere un PDF in parti uguali?", "Sì: scegli «Ogni N pagine» e indica quante pagine mettere in ogni file. L'ultimo file contiene le pagine rimanenti."],
      ["Come apro il file ZIP?", "Su Android e iPhone basta toccarlo nell'app File; su computer fai doppio clic. Dentro trovi i PDF separati."],
    ],
  },
  "estrai-pagine": {
    h: "Estrarre pagine da un PDF: a cosa serve",
    intro: [
      "Estrarre pagine da un PDF significa creare un nuovo file con solo le pagine che ti servono: la pagina firmata di un contratto, il riepilogo di una relazione, un singolo modulo da un fascicolo. Tocca le pagine da tenere oppure scrivi i numeri, ad esempio 1, 3, 5-7.",
      "Puoi anche salvare ogni pagina scelta come file separato. Il PDF originale resta com'è e niente viene caricato su un server.",
    ],
    uses: [
      "Inviare solo la pagina firmata di un documento lungo.",
      "Estrarre la ricevuta di pagamento da un PDF con più pagine.",
      "Tenere solo le pagine pari o dispari, ad esempio dopo una scansione fronte/retro.",
    ],
    faq: [
      ["Che differenza c'è con «Dividi PDF»?", "«Estrai pagine» crea un file con le pagine che scegli; «Dividi PDF» spezza tutto il documento in più file."],
    ],
  },
  "organizza-pdf": {
    h: "Riordinare, ruotare ed eliminare le pagine di un PDF",
    intro: [
      "Con «Organizza pagine» vedi tutte le pagine del PDF in miniatura e le sistemi come vuoi: trascinale per cambiare l'ordine, ruotale se sono storte, eliminale se non servono. Finché non salvi puoi ripristinare l'originale con un tocco.",
      "È lo strumento giusto per mettere in ordine una scansione disordinata o togliere pagine bianche e duplicate prima di inviare un documento.",
    ],
    uses: [
      "Rimettere in ordine pagine scansionate al contrario o mescolate.",
      "Eliminare pagine bianche, copertine o pagine duplicate.",
      "Raddrizzare le pagine in orizzontale di una scansione.",
    ],
    faq: [
      ["Funziona con il touch?", "Sì: sul telefono tieni premuta una pagina per un attimo e trascinala nella nuova posizione."],
    ],
  },
  "ruota-pdf": {
    h: "Ruotare un PDF: a cosa serve",
    intro: [
      "Capita spesso che una scansione o un PDF fatto col telefono abbia pagine girate di lato o a testa in giù. Con «Ruota PDF» giri tutte le pagine insieme oppure tocchi solo quelle storte, che ruotano di 90° a ogni tocco.",
      "La rotazione cambia solo l'orientamento con cui la pagina viene mostrata: il contenuto, la qualità e il testo selezionabile restano identici.",
    ],
    uses: [
      "Raddrizzare una scansione fatta con il foglio girato.",
      "Mettere in orizzontale tabelle e grafici stampati in verticale.",
      "Sistemare un PDF prima di stamparlo o allegarlo a una domanda.",
    ],
    faq: [
      ["La rotazione resta salvata?", "Sì: il PDF che scarichi si apre già con le pagine dritte in qualsiasi lettore."],
    ],
  },
  "comprimi-pdf": {
    h: "Comprimere un PDF: a cosa serve",
    intro: [
      "Comprimere un PDF serve quando il file è troppo pesante per essere inviato o caricato: molti portali della pubblica amministrazione, delle università e dei concorsi accettano allegati di pochi MB, e anche email e PEC hanno limiti di dimensione che dipendono dal gestore.",
      "FacilePDF offre tre livelli. «Leggera» ottimizza la struttura del file senza toccare l'aspetto: il testo resta selezionabile. «Media» e «Forte» trasformano le pagine in immagini più leggere: sono i livelli che riducono di più, ideali per scansioni e documenti fotografati. Alla fine vedi il peso prima e dopo.",
    ],
    uses: [
      "Ridurre un PDF per caricarlo su portali come quelli di INPS, Agenzia delle Entrate, università o concorsi pubblici.",
      "Inviare un documento via email o PEC senza superare il limite degli allegati.",
      "Alleggerire scansioni fatte ad alta risoluzione.",
      "Occupare meno spazio sul telefono o nel cloud.",
    ],
    faq: [
      ["Come porto un PDF sotto 1 MB?", "Prova «Leggera»; se non basta usa «Media» e, per le scansioni più pesanti, «Forte». Se il file è ancora grande, dividilo con «Dividi PDF» o togli le pagine superflue. C'è una guida dedicata nella sezione Guide."],
      ["La compressione rovina il documento?", "«Leggera» no. Con «Media» e «Forte» le pagine diventano immagini: restano leggibili ma il testo non è più selezionabile, quindi conserva sempre anche l'originale."],
    ],
  },
  "jpg-in-pdf": {
    h: "Convertire foto e JPG in PDF",
    intro: [
      "Trasforma foto e immagini in un unico PDF: è il modo più semplice per inviare documenti fotografati col telefono, come carta d'identità fronte e retro, tessera sanitaria, ricevute o pagine di un quaderno. Accetta JPG, PNG, WebP, GIF e BMP.",
      "Riordina le immagini trascinandole, scegli il formato della pagina (A4, Lettera o come l'immagine), l'orientamento e i margini. Le foto vengono raddrizzate automaticamente secondo l'orientamento con cui le hai scattate.",
    ],
    uses: [
      "Inviare il documento d'identità fronte e retro in un solo PDF.",
      "Raccogliere le foto di ricevute e scontrini per un rimborso.",
      "Trasformare gli appunti fotografati in un PDF da studiare o condividere.",
      "Creare un PDF da screenshot o immagini scaricate.",
    ],
    faq: [
      ["Posso scegliere le foto dalla galleria del telefono?", "Sì: tocca «Scegli i file» e seleziona le immagini dalla galleria o da Google Foto."],
      ["Le immagini vengono ridotte?", "Le foto vengono inserite con qualità alta. Se il PDF risulta pesante, passalo poi a «Comprimi PDF» con «Continua con…»."],
    ],
  },
  "pdf-in-jpg": {
    h: "Convertire un PDF in immagini",
    intro: [
      "Salva ogni pagina di un PDF come immagine JPG o PNG: utile per pubblicare una pagina sui social, inserirla in una presentazione o inviarla su app che non aprono i PDF. Puoi escludere le pagine che non ti servono.",
      "Scegli la qualità: 72 dpi per lo schermo, 150 dpi per un buon compromesso, 300 dpi per la stampa. Se le immagini sono più di una, le scarichi in un archivio ZIP.",
    ],
    uses: [
      "Condividere una locandina o un volantino PDF su Instagram o WhatsApp.",
      "Inserire una pagina in una presentazione o in un documento Word.",
      "Creare un'anteprima di un documento.",
    ],
    faq: [
      ["Meglio JPG o PNG?", "JPG produce file più leggeri ed è adatto a foto e documenti; PNG mantiene i contorni perfetti ed è adatto a grafici e testo, ma pesa di più."],
    ],
  },
  "firma-pdf": {
    h: "Firmare un PDF senza stamparlo",
    intro: [
      "Firma un PDF in pochi secondi senza stamparlo: disegna la firma col dito sul telefono o col mouse, scrivi il tuo nome in corsivo oppure carica la foto della firma su carta (lo sfondo bianco viene tolto automaticamente). Poi tocca il punto della pagina in cui inserirla, spostala e regolane la dimensione.",
      "Puoi inserire la firma su più pagine. Il documento resta sul tuo dispositivo: è importante, perché i documenti da firmare sono spesso riservati.",
    ],
    uses: [
      "Firmare un modulo, una delega o una liberatoria e rispedirla via email.",
      "Firmare un contratto di affitto o un preventivo ricevuto in PDF.",
      "Siglare tutte le pagine di un documento.",
    ],
    faq: [
      ["La firma ha valore legale?", "È una firma grafica, come una firma autografa scansionata: va bene in molti casi quotidiani, ma non sostituisce la firma digitale qualificata (CAdES o PAdES) richiesta per alcuni atti e per molte pratiche con la pubblica amministrazione. Se hai dubbi, chiedi a chi deve ricevere il documento."],
      ["Posso aggiungere la data?", "Al momento puoi scrivere la data come parte della firma con «Scrivi». In alternativa compila il campo data con «Compila moduli», se il PDF lo prevede."],
    ],
  },
  "numeri-di-pagina": {
    h: "Numerare le pagine di un PDF",
    intro: [
      "Aggiungi la numerazione a un PDF che ne è privo: tesi, relazioni, fascicoli, documenti uniti da più file. Scegli dove mettere il numero (in alto o in basso, a sinistra, al centro o a destra), il formato e da che numero partire.",
      "Puoi saltare la copertina e vedere un'anteprima sulla pagina prima di salvare. La numerazione rispetta anche le pagine ruotate.",
    ],
    uses: [
      "Numerare una tesi o una relazione prima della consegna.",
      "Numerare un fascicolo di documenti uniti, per poterli citare («vedi pagina 12»).",
      "Aggiungere «Pagina X di Y» a un contratto.",
    ],
    faq: [
      ["Posso iniziare da un numero diverso da 1?", "Sì: imposta «Primo numero», ad esempio 5 se il documento continua un fascicolo precedente."],
    ],
  },
  "filigrana-pdf": {
    h: "Aggiungere una filigrana a un PDF",
    intro: [
      "Una filigrana è una scritta in trasparenza ripetuta su tutte le pagine. Serve a segnare un documento come «BOZZA» o «COPIA», oppure a proteggere le copie dei tuoi documenti: scrivere sulla copia della carta d'identità a chi la consegni e per quale scopo rende più difficile riutilizzarla per altro.",
      "Scegli testo, dimensione, trasparenza, colore, inclinazione e se metterla una volta al centro o ripetuta su tutta la pagina. L'anteprima mostra subito il risultato.",
    ],
    uses: [
      "Scrivere «Copia per [nome] – solo per [scopo]» sulla copia di un documento d'identità.",
      "Segnare un documento come «BOZZA» o «RISERVATO».",
      "Firmare con il proprio nome un portfolio o un lavoro da mostrare.",
    ],
    faq: [
      ["La filigrana si può togliere?", "È disegnata sopra la pagina, quindi non si toglie con un semplice lettore PDF. Chi ha strumenti di modifica avanzati potrebbe però riuscirci: per una protezione forte trasforma poi il PDF in immagini con «Comprimi PDF» (livello Media)."],
    ],
  },
  "compila-moduli-pdf": {
    h: "Compilare un modulo PDF",
    intro: [
      "Molti moduli PDF (domande, autocertificazioni, moduli di iscrizione) hanno campi compilabili. FacilePDF li elenca tutti: caselle di testo, caselle da spuntare, menu a tendina e scelte multiple. Li compili come un normale modulo web e scarichi il PDF compilato.",
      "Attiva «Blocca i valori» se chi riceve il documento non deve poterli modificare. Se il PDF non ha campi compilabili (ad esempio è una scansione), lo strumento te lo dice.",
    ],
    uses: [
      "Compilare un modulo di domanda o di iscrizione senza stamparlo.",
      "Compilare un'autocertificazione e poi firmarla con «Firma PDF».",
      "Preparare più copie dello stesso modulo con dati diversi.",
    ],
    faq: [
      ["Posso compilare e firmare lo stesso modulo?", "Sì: compila, poi tocca «Firma PDF» in «Continua con questo file» e aggiungi la firma."],
    ],
  },
  "proteggi-pdf": {
    h: "Proteggere un PDF con password",
    intro: [
      "Metti una password a un PDF prima di inviarlo: senza la password il file non si apre. FacilePDF usa la cifratura AES a 256 bit, lo standard più robusto previsto dal formato PDF.",
      "Puoi anche scegliere se chi apre il file può stamparlo, copiarne il testo o modificarlo. Comunica la password al destinatario per un'altra strada (ad esempio per telefono o SMS), non nella stessa email del file.",
    ],
    uses: [
      "Inviare per email buste paga, referti o documenti fiscali.",
      "Conservare documenti riservati nel cloud.",
      "Condividere un documento impedendo la stampa o la copia del testo.",
    ],
    faq: [
      ["Che password scelgo?", "Almeno 10 caratteri, meglio una frase facile da ricordare per te e difficile da indovinare. Evita date di nascita e nomi."],
    ],
  },
  "sblocca-pdf": {
    h: "Togliere la password da un PDF",
    intro: [
      "Se hai un PDF protetto di cui conosci la password, puoi salvarne una copia senza password: comodo per archiviarlo, unirlo ad altri documenti o lavorarci con gli altri strumenti. Basta scrivere la password una volta.",
      "Lo strumento toglie anche i limiti di stampa e copia dai PDF che si aprono senza password ma non permettono di stampare. Non serve a scoprire password dimenticate.",
    ],
    uses: [
      "Archiviare estratti conto o buste paga protetti senza dover ricordare la password.",
      "Unire o comprimere un PDF che arriva protetto.",
      "Stampare un documento tuo che ha la stampa bloccata.",
    ],
    faq: [
      ["Perché gli altri strumenti mi mandano qui?", "I PDF protetti non si possono modificare finché non li sblocchi. Dopo lo sblocco puoi tornare allo strumento con «Continua con questo file»."],
    ],
  },  "pdf-in-word": {
    h: "Convertire un PDF in Word: a cosa serve",
    intro: [
      "Hai ricevuto un PDF e devi modificarne il testo? Con «Da PDF a Word» ottieni un file .docx che apri con Word, Google Documenti, LibreOffice o Pages e modifichi liberamente. Lo strumento recupera il testo, riconosce titoli e paragrafi e ricompone le righe spezzate.",
      "La conversione avviene nel browser: il PDF non viene caricato su un server. È pensata per recuperare il testo: l'impaginazione grafica (colonne, tabelle, immagini) non viene ricostruita.",
    ],
    uses: [
      "Modificare un contratto, un regolamento o una lettera ricevuti in PDF.",
      "Riutilizzare il testo di una dispensa o di un articolo.",
      "Correggere un documento di cui hai perso il file Word originale.",
    ],
    faq: [
      ["Posso convertire una scansione in Word?", "Sì, in due passaggi: prima «Testo da scansione (OCR)» per creare un PDF ricercabile, poi «Da PDF a Word»."],
    ],
  },
  "pdf-in-testo": {
    h: "Estrarre il testo da un PDF",
    intro: [
      "A volte serve solo il testo di un PDF, senza impaginazione: per incollarlo in un'email, cercarci dentro, tradurlo o analizzarlo. «Da PDF a testo» estrae tutto il contenuto in un file .txt, con i paragrafi ricomposti e, se vuoi, l'indicazione di dove inizia ogni pagina.",
      "Prima di scaricare vedi un'anteprima del testo. Se il PDF è una scansione il testo non c'è: in quel caso lo strumento ti propone l'OCR.",
    ],
    uses: [
      "Copiare il testo di un PDF che non permette la selezione comoda.",
      "Preparare un testo da tradurre o da leggere con la sintesi vocale.",
      "Cercare parole in molti documenti con un editor di testo.",
    ],
  },
  "ocr-pdf": {
    h: "OCR: trasformare una scansione in testo",
    intro: [
      "Una scansione o una foto di un documento è un'immagine: non puoi cercarci parole né copiarne il testo. L'OCR (riconoscimento ottico dei caratteri) legge l'immagine e ricostruisce il testo. FacilePDF lo fa in italiano e in inglese, direttamente sul tuo dispositivo.",
      "Puoi ottenere un PDF ricercabile, identico all'originale ma con il testo nascosto sotto l'immagine, oppure un semplice file di testo. Funziona con PDF scansionati e con foto JPG o PNG.",
    ],
    uses: [
      "Rendere ricercabile l'archivio di documenti scansionati.",
      "Copiare il testo da una foto di un documento o di una pagina di libro.",
      "Preparare una scansione da convertire poi in Word.",
    ],
    faq: [
      ["Quanto è preciso?", "Con scansioni nitide e testo stampato la precisione è alta. Calligrafia, foto storte o sfocate e caratteri molto piccoli riducono la qualità: rileggi sempre il risultato."],
    ],
  },
  "heic-in-pdf": {
    h: "Convertire le foto HEIC dell'iPhone in PDF",
    intro: [
      "L'iPhone salva le foto in formato HEIC: occupano poco spazio, ma molti portali, programmi e computer Windows non le aprono. Con «Da HEIC a PDF» trasformi una o più foto in un unico PDF, pronto da inviare o caricare.",
      "Puoi mescolare foto HEIC, JPG e PNG, riordinarle trascinandole e scegliere il formato della pagina. Le foto vengono convertite sul tuo dispositivo.",
    ],
    uses: [
      "Inviare documenti fotografati con l'iPhone a un portale che accetta solo PDF.",
      "Raccogliere le foto di ricevute o certificati in un file unico.",
    ],
  },
  "heic-in-jpg": {
    h: "Convertire HEIC in JPG",
    intro: [
      "Il formato HEIC dell'iPhone non è accettato da molti siti e programmi. «Da HEIC a JPG» converte le foto nel formato JPG, compatibile ovunque, anche tante insieme: le scarichi una per una o in un archivio ZIP.",
      "La conversione avviene nel browser, senza caricare le foto su un server: importante quando si tratta di foto personali o di documenti.",
    ],
    uses: [
      "Caricare foto dell'iPhone su siti che accettano solo JPG.",
      "Aprire le foto su un computer Windows senza programmi aggiuntivi.",
      "Inviare foto via email in un formato che tutti possono aprire.",
    ],
  },
  "testo-in-pdf": {
    h: "Trasformare un testo in PDF",
    intro: [
      "Scrivi o incolla un testo, oppure carica un file .txt, e ottieni un PDF impaginato in formato A4, con il carattere, la dimensione e i margini che preferisci. Le righe vanno a capo da sole e le pagine si aggiungono automaticamente.",
      "È il modo più rapido per trasformare appunti, testi copiati o file .txt in un documento da inviare o stampare.",
    ],
    uses: [
      "Trasformare appunti o un testo copiato in un PDF da inviare.",
      "Convertire file .txt esportati da altri programmi.",
      "Preparare velocemente una lettera semplice in PDF.",
    ],
  },
};
