/* FacilePDF — long-form text for each tool page (search engines and readers).
   Rendered into the static pages by scripts/build.mjs; the browser only needs it in the single-page preview. */
window.PDFACILE_CONTENT = {
  "unisci-pdf": {
    h: "Unire PDF: a cosa serve",
    intro: [
      "Unire PDF serve ogni volta che devi consegnare più documenti come un file solo: una domanda con i suoi allegati, le scansioni di un contratto fatte una pagina alla volta, le ricevute di un rimborso spese. Con FacilePDF scegli i file, li metti nell'ordine giusto trascinandoli e scarichi un unico PDF.",
      "L'unione avviene nel tuo browser: i documenti non vengono caricati su un server, quindi puoi unire anche file riservati come buste paga, referti o documenti d'identità. Testo, immagini, link e qualità delle pagine restano quelli originali.",
    ],
    faq: [
      ["Posso unire PDF dal telefono?", "Sì. Apri la pagina dal browser del telefono, scegli i file da «File» o da Google Drive e trascina le schede per ordinarle. Su Android puoi anche installare FacilePDF come app."],
      ["Il PDF unito perde qualità?", "No. Le pagine vengono copiate così come sono, senza ricomprimere immagini o testo."],
    ],
  },
  "dividi-pdf": {
    h: "Dividere un PDF: a cosa serve",
    intro: [
      "Dividere un PDF è utile quando un solo file contiene documenti diversi, o quando un portale accetta allegati di poche pagine o di peso limitato oppure quando devi dividere un file pesante per inviarlo con più email. Con FacilePDF puoi separare il PDF per intervalli di pagine (ad esempio 1-3, 4-10), in blocchi di N pagine o in un file per ogni pagina.",
      "Se ottieni più file, li scarichi tutti insieme in un archivio ZIP oppure uno alla volta. La divisione avviene nel browser e il documento originale non viene modificato.",
    ],
  },
  "estrai-pagine": {
    h: "Estrarre pagine da un PDF: a cosa serve",
    intro: [
      "Estrarre pagine da un PDF per creare un nuovo file con solo le pagine che ti servono: la pagina firmata di un contratto, il riepilogo di una relazione, un singolo modulo da un fascicolo. Clicca o tocca sulle pagine da tenere oppure scrivi i numeri, ad esempio 1, 3, 5-7.",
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
      "Con «Organizza pagine» vedi tutte le pagine del PDF in miniatura e le sistemi come vuoi: trascinale per cambiare l'ordine, ruotale se sono storte, eliminale se non servono. Finché non salvi puoi ripristinare l'originale.",
    ],
  },
  "ruota-pdf": {
    h: "Ruotare un PDF: a cosa serve",
    intro: [
      "Con Ruota PDF giri tutte le pagine insieme oppure tocchi solo quelle storte, che ruotano di 90° a ogni tocco; il contenuto, la qualità e il testo selezionabile restano identici.",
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
  "metadati-pdf": {
    h: "Vedere e modificare i metadati di un PDF",
    see: ["rimuovi-metadati", "Vuoi solo cancellarli prima di inviare il file?"],
    intro: [
      "Ogni PDF può contenere informazioni che non si vedono sulle pagine: titolo, autore, oggetto, parole chiave, il programma che l'ha creato e le date di creazione e modifica. Spesso c'è anche un blocco XMP con gli stessi dati. Chi riceve il file li legge nelle proprietà del documento, e i motori di ricerca usano il titolo come nome del risultato.",
      "Qui li vedi tutti appena scegli il file, li correggi oppure li cancelli con un solo pulsante. Le pagine restano identiche.",
    ],
    uses: [
      "Dare un titolo corretto a un PDF da pubblicare su un sito.",
      "Correggere l'autore di un documento creato sul computer di un collega.",
      "Controllare che informazioni contiene un PDF ricevuto.",
    ],
    faq: [
      ["Perché il titolo che vedo nel browser è diverso dal nome del file?", "Molti lettori mostrano il titolo salvato nei metadati invece del nome del file. Correggilo qui e il problema sparisce."],
    ],
  },
  "rimuovi-metadati": {
    h: "Rimuovere i metadati da un PDF",
    see: ["metadati-pdf", "Vuoi modificarli invece di cancellarli?"],
    intro: [
      "Un PDF creato con Word o con un altro programma porta spesso con sé il nome di chi l'ha scritto, il nome del computer o dell'azienda, il programma usato e le date. Prima di inviare un curriculum anonimo, un documento a una controparte o un file da pubblicare, è meglio toglierle.",
      "Lo strumento cancella titolo, autore, oggetto, parole chiave, programma, date e il blocco XMP, dove queste informazioni spesso restano anche quando le proprietà sembrano vuote. Il contenuto delle pagine non cambia.",
    ],
    uses: [
      "Inviare un documento senza il nome dell'autore nelle proprietà.",
      "Pubblicare un PDF senza rivelare il programma o la data di creazione.",
      "Pulire un file prima di caricarlo su un portale.",
    ],
    faq: [
      ["Il file viene inviato da qualche parte per pulirlo?", "No: tutto avviene nel browser, anche la lettura dei metadati. Il file non lascia il tuo dispositivo."],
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
    see: ["numerazione-bates", "Ti serve una numerazione per atti legali (DOC-000001…)?"],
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
  "numerazione-bates": {
    h: "Numerazione Bates dei PDF",
    see: ["numeri-di-pagina", "Ti serve solo «Pagina 1 di 10»?"],
    intro: [
      "La numerazione Bates mette su ogni pagina un codice univoco e progressivo, di solito un prefisso e un numero a cifre fisse: DOC-000001, DOC-000002 e così via. È lo standard per gli atti legali e le cause, per i documenti prodotti in giudizio, per le pratiche assicurative e gli archivi: chiunque può citare una pagina precisa senza ambiguità.",
      "Puoi numerare più PDF in una volta sola: la numerazione continua da un file all'altro, nell'ordine che scegli, e ogni file mantiene il suo nome. Il codice è testo vero, quindi si può cercare, e le pagine non vengono ridisegnate.",
    ],
    uses: [
      "Numerare i documenti da depositare o da scambiare con la controparte.",
      "Preparare un fascicolo di allegati in cui ogni pagina ha un riferimento univoco.",
      "Numerare le pagine di una pratica prima di archiviarla o inviarla.",
    ],
    faq: [
      ["Posso continuare una numerazione già iniziata?", "Sì: imposta il «Primo numero», ad esempio 151 se l'ultimo documento numerato finiva con DOC-000150."],
      ["Che differenza c'è con i numeri di pagina?", "I numeri di pagina ripartono da 1 in ogni documento. Il codice Bates è unico su tutto l'insieme dei documenti e di solito ha un prefisso che identifica la pratica o la parte."],
    ],
  },
  "intestazione-pie-di-pagina": {
    h: "Aggiungere intestazione e piè di pagina a un PDF",
    see: ["numeri-di-pagina", "Ti basta il numero di pagina?"],
    intro: [
      "L'intestazione è la riga in alto che si ripete su ogni pagina, il piè di pagina quella in basso.",
      "Lo strumento propone sei caselle, tre in alto e tre in basso, nelle quali indicare testo e/o numeri da ripetere su ogni pagina. La casella in basso al centro è già compilata con il numero pagina (nel formato Pagina x di yy).",
    ],
    fig: { src: "/assets/img/intestazione-esempio.svg", w: 640, h: 600, alt: "Pagina di un preventivo con quattro testi: in alto a sinistra il nome dello studio, in alto a destra la data, in basso a sinistra il numero del preventivo, in basso a destra il numero di pagina.", cap: "I quattro testi del preventivo, ognuno nella sua casella." },
    more: [
      {
        h: "Le parti che cambiano da sole",
        p: ["Numero di pagina, totale, data e nome del file non vanno scritti a mano. Tocca i pulsanti sotto le caselle e lo strumento inserisce un segnaposto: «Pagina {pagina} di {totale}» diventa «Pagina 3 di 12» sulla terza pagina. La data è quella di oggi. Se il documento deve riportarne un'altra, scrivila tu."],
      },
      {
        h: "Copertina e fronte-retro",
        p: [
          "Per lasciare pulita la copertina scegli «Tutte tranne la prima». Attenzione però: la pagina dopo resta la numero 2. Se vuoi che la numerazione riparta da 1, usa «Numeri di pagina», dove puoi scegliere il primo numero.",
          "Se stampi fronte-retro e rileghi, attiva «Scambia sinistra e destra sulle pagine pari»: il numero resterà sempre sul bordo esterno, come nei libri.",
        ],
      },
      {
        h: "Prima di scaricare",
        p: [],
        li: [
          "L'anteprima mostra solo la prima pagina. Se il documento ha pagine orizzontali o piene fino al bordo, controlla anche quelle nel file scaricato.",
          "Se il PDF ha già un'intestazione, quella vecchia rimane e la nuova può finirci sopra. Usa le caselle libere.",
          "Tieni da parte l'originale: una volta salvati, i testi fanno parte della pagina e non si tolgono con un clic.",
          "Se il documento va firmato digitalmente, aggiungi prima i testi e poi firma. Al contrario, la firma non risulterebbe più valida.",
        ],
      },
    ],
    faq: [
      ["Posso mettere il logo?", "Non con questo strumento. Puoi usare lo strumento «Carta intestata»."],
    ],
  },
  "segnalibri-pdf": {
    h: "Modificare i segnalibri di un PDF",
    see: ["crea-indice-pdf", "Vuoi anche una pagina di indice stampabile?"],
    intro: [
      "I segnalibri sono il menu dei capitoli che i lettori PDF mostrano di lato: un clic e sei alla pagina giusta. Molti PDF non li hanno, altri li hanno sbagliati o con titoli incomprensibili. Qui vedi quelli esistenti, li rinomini, li sposti, ne aggiungi di nuovi toccando la pagina a cui devono portare.",
      "Puoi organizzarli in capitoli e sottocapitoli, fino a tre livelli, e fare in modo che il pannello dei segnalibri si apra da solo quando si apre il file. Se vuoi, aggiungi anche una pagina di indice all'inizio, con le voci cliccabili.",
    ],
    uses: [
      "Rendere navigabile un manuale, una tesi o un regolamento lungo.",
      "Dare un segnalibro a ogni documento di un fascicolo unito.",
      "Correggere i segnalibri creati male da un programma di scansione.",
    ],
    faq: [
      ["Le pagine vengono modificate?", "No: i segnalibri sono informazioni di navigazione del file. Le pagine restano identiche, a meno che tu non aggiunga la pagina di indice."],
    ],
  },
  "crea-indice-pdf": {
    h: "Creare un indice cliccabile per un PDF",
    see: ["segnalibri-pdf", "Ti servono solo i segnalibri, senza pagina di indice?"],
    intro: [
      "Un indice all'inizio rende un documento lungo molto più facile da consultare, anche stampato. Scegli le voci, cioè i titoli e le pagine a cui portano, e FacilePDF crea una o più pagine di indice con i titoli, i puntini e i numeri di pagina allineati a destra.",
      "Ogni voce è cliccabile e porta alla sua pagina; vengono creati anche i segnalibri corrispondenti nel pannello laterale. Se il PDF ha già dei segnalibri, li trovi pronti come voci dell'indice.",
    ],
    uses: [
      "Aggiungere l'indice a una tesi, una dispensa o un manuale esportato senza.",
      "Creare l'indice di un fascicolo di documenti uniti.",
      "Preparare un indice degli allegati da depositare o inviare.",
    ],
    faq: [
      ["Posso fare voci di secondo livello?", "Sì: usa la freccia → per spostare una voce sotto la precedente; nell'indice appare rientrata."],
    ],
  },
  "etichette-pagina": {
    h: "Etichette di pagina: i, ii, iii e poi 1, 2, 3",
    see: ["numeri-di-pagina", "Vuoi i numeri stampati sulle pagine?"],
    intro: [
      "Nei libri la premessa è numerata i, ii, iii e il primo capitolo riparte da 1. Le etichette di pagina portano questa numerazione nel PDF: il lettore mostra «iii» o «1» nella casella della pagina, e cercando «pagina 1» arrivi davvero al primo capitolo, non alla copertina.",
      "Imposti degli intervalli, ognuno con il suo stile (numeri, romani, lettere), un prefisso facoltativo come «A-» per gli allegati e il numero di partenza. Le etichette non vengono stampate e le pagine restano identiche.",
    ],
    uses: [
      "Far coincidere i numeri del lettore PDF con quelli stampati di un libro o di una tesi.",
      "Numerare gli allegati come A-1, A-2… dentro un fascicolo unico.",
      "Togliere etichette sbagliate che confondono la navigazione.",
    ],
    faq: [
      ["Tutti i lettori PDF mostrano le etichette?", "Quasi tutti: Adobe Acrobat, il lettore di Chrome e di Firefox, Anteprima su Mac. Alcune app molto semplici mostrano solo la posizione della pagina."],
    ],
  },
  "pdf-bianco-nero": {"h": "Convertire un PDF in bianco e nero", "see": ["migliora-scansione", "È una scansione grigia o sbiadita?"], "intro": ["Stampare un PDF a colori consuma inchiostro colorato anche quando non serve, e alcuni portali e tipografie chiedono documenti in scala di grigi. Questo strumento toglie i colori da tutte le pagine.", "Di base aggiunge sopra ogni pagina uno strato che toglie il colore: niente viene ridisegnato, il testo resta selezionabile e il file pesa quasi uguale. Se ti serve la certezza che il file sia grigio per qualsiasi programma, scegli «Converti in immagini»: le pagine diventano immagini in scala di grigi a 200 dpi."], "uses": ["Stampare un documento a colori su una stampante in bianco e nero, o risparmiare inchiostro colorato.", "Consegnare un PDF in scala di grigi a una tipografia o a un portale.", "Rendere più sobrio un documento pieno di evidenziazioni colorate."], "faq": [["Posso tornare ai colori dopo?", "Conserva l'originale: con «Mantieni il testo» i colori sono ancora nel file, sotto lo strato, ma non c'è un modo semplice per toglierlo."]]},
  "inverti-colori-pdf": {"h": "Invertire i colori di un PDF", "see": ["colore-sfondo-pdf", "Preferisci uno sfondo colorato più tenue?"], "intro": ["Leggere a lungo un PDF bianco sullo schermo, di sera, stanca gli occhi. Invertendo i colori il fondo diventa nero e il testo chiaro, come nella modalità scura delle app.", "Il risultato è un nuovo PDF che puoi leggere con qualsiasi lettore, anche quelli senza modalità scura. Niente viene ridisegnato: il testo resta selezionabile e ricercabile."], "uses": ["Leggere dispense e articoli di sera sul tablet.", "Ridurre l'abbagliamento per chi è sensibile alla luce.", "Preparare un documento da proiettare in una sala buia."], "faq": [["Si può stampare la versione invertita?", "Sì, ma consumerebbe moltissimo inchiostro: è pensata per lo schermo."]]},
  "colore-sfondo-pdf": {"h": "Cambiare il colore di sfondo di un PDF", "see": ["inverti-colori-pdf", "Vuoi il testo chiaro su fondo scuro?"], "intro": ["Il bianco puro può essere abbagliante, e molte persone con dislessia leggono meglio su uno sfondo colorato tenue. Questo strumento dà alle pagine il colore di una carta giallina, azzurra, verde chiaro, rosa o crema, oppure un colore a scelta.", "Funziona come stampare su carta colorata: il bianco prende il colore, il nero resta nero e anche le immagini si tingono leggermente. Il testo resta selezionabile."], "uses": ["Rendere più riposante la lettura di dispense lunghe.", "Preparare materiali per studenti con dislessia.", "Distinguere a colpo d'occhio versioni diverse di un documento."], "faq": [["Quale colore è più riposante?", "Dipende dalla persona: giallino e crema sono i più usati. Prova l'anteprima con colori diversi."]]},
  "migliora-scansione": {
    h: "Migliorare una scansione PDF",
    see: ["ocr-pdf", "Vuoi rendere il testo selezionabile e ricercabile?"],
    intro: [
      "Le scansioni fatte con il telefono o con uno scanner economico spesso hanno lo sfondo grigio o giallastro e il testo sbiadito. Con questo strumento si regolano luminosità e contrasto e si rende bianco lo sfondo.",
      "Il file deve essere un PDF. Se hai una foto, trasformala prima con «Da JPG a PDF».",
    ],
    fig: { src: "/assets/img/migliora-scansione-esempio.svg", w: 640, h: 430, alt: "La stessa pagina scansionata due volte: a sinistra con lo sfondo giallastro e il testo sbiadito, a destra con lo sfondo bianco e il testo scuro.", cap: "A sinistra la scansione originale, a destra quella migliorata." },
    more: [
      {
        h: "Le regolazioni",
        p: [
          "I valori iniziali vanno bene per molte scansioni. Se lo sfondo è ancora grigio, aumenta «Sbianca lo sfondo». Se il testo è troppo chiaro, aumenta il contrasto oppure abbassa la luminosità.",
          "Non esagerare con lo sfondo bianco, perché possono sparire anche le parti più chiare, come le scritte a matita, i timbri sbiaditi o le firme leggere. Con «Ripristina» si torna ai valori iniziali.",
          "«Bianco e nero» toglie i colori e lascia i toni di grigio.",
          "Lo strumento non raddrizza le pagine e non recupera una foto sfocata. Per le pagine storte c'è «Raddrizza scansioni».",
        ],
      },
    ],
    faq: [
      ["Il file diventa più pesante?", "Dipende dalla scansione di partenza e dalla qualità scelta. A 300 dpi di solito pesa di più."],
    ],
  },
  "effetto-scansione": {"h": "Dare a un PDF l'aspetto di una scansione", "see": ["migliora-scansione", "Vuoi l'opposto, migliorare una scansione?"], "intro": ["A volte serve che un documento digitale abbia lo stesso aspetto degli altri documenti scansionati di un fascicolo. Questo strumento converte le pagine in grigio, aggiunge una grana leggera, scurisce un po' i neri e inclina le pagine di pochi decimi di grado, come una vera scansione.", "Puoi regolare l'intensità, togliere l'inclinazione e mantenere i colori. Le pagine diventano immagini."], "uses": ["Uniformare l'aspetto di un fascicolo di documenti misti.", "Preparare esempi o prove di stampa realistiche.", "Simulare una fotocopia per una presentazione."], "faq": [["L'effetto è sempre uguale?", "Sì: la grana e l'inclinazione sono calcolate in modo fisso per ogni pagina, quindi l'anteprima corrisponde al risultato."]]},
  "ritaglia-pdf": {"h": "Ritagliare le pagine di un PDF", "intro": ["Margini enormi, bordi neri di una scansione, intestazioni da togliere: ritagliando le pagine tieni solo la parte che ti serve. Trascini un rettangolo sull'anteprima e scegli se applicarlo a tutte le pagine, solo alle pari o dispari, o solo a quella mostrata.", "Con «Togli i margini bianchi» ogni pagina viene ritagliata da sola sul suo contenuto, lasciando il margine che scegli. Niente viene ridisegnato: cambia solo l'area visibile, quindi testo e immagini restano identici."], "uses": ["Togliere i margini bianchi per leggere meglio un PDF sul telefono o sull'e-reader.", "Eliminare i bordi scuri di una scansione.", "Tenere solo una parte della pagina, ad esempio una tabella o un grafico."], "faq": [["Il contenuto tagliato viene cancellato?", "Non viene mostrato né stampato, ma resta nel file. Se devi eliminare davvero informazioni riservate, appiattisci le pagine dopo il ritaglio."]]},
  "rimuovi-pagine-vuote": {"h": "Rimuovere le pagine vuote da un PDF", "see": ["elimina-pagine", "Vuoi scegliere tu le pagine da eliminare?"], "intro": ["Quando scansioni in fronte-retro fogli scritti da una parte sola, metà delle pagine del PDF sono bianche. Questo strumento le trova da solo: controlla quanta parte di ogni pagina è scura, ignorando il bordo dove gli scanner lasciano ombre.", "Le pagine vuote compaiono già segnate tra le miniature: controlli, togli o aggiungi un segno con un tocco, e salvi. Se una scansione ha un po' di sporco, alza la tolleranza."], "uses": ["Pulire una scansione fronte-retro con molti retri vuoti.", "Togliere le pagine bianche lasciate da Word o da un'esportazione.", "Ridurre il numero di pagine prima di inviare un documento."], "faq": [["Una pagina con solo un numero di pagina viene considerata vuota?", "Con la tolleranza standard di solito sì, perché il numero occupa pochissimo spazio. Abbassa la tolleranza se vuoi conservarla."]]},
  "appiattisci-pdf": {"h": "Appiattire un PDF in immagini", "see": ["proteggi-pdf", "Vuoi impedire che il PDF venga aperto senza password?"], "intro": ["Appiattire significa trasformare ogni pagina in un'immagine di sé stessa. Il testo non si può più selezionare, copiare o modificare con un editor PDF, e spariscono campi dei moduli, commenti, livelli, link e qualsiasi contenuto nascosto sotto la parte visibile.", "È utile prima di inviare un documento che non deve essere modificato facilmente, o dopo aver coperto informazioni riservate, per essere sicuri che sotto non resti nulla. Il file di solito pesa di più e il testo non è più ricercabile."], "uses": ["Inviare un documento compilato in modo che i campi non si possano più cambiare.", "Eliminare davvero il testo coperto da rettangoli neri.", "Evitare il copia e incolla di un testo da un PDF condiviso."], "faq": [["Posso tornare indietro?", "No: conserva sempre l'originale. Puoi però ricavare di nuovo il testo con «Testo da scansione (OCR)»."]]},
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
      "Molti moduli PDF (domande, autocertificazioni, deleghe, moduli di iscrizione) hanno campi compilabili. FacilePDF li elenca tutti: caselle di testo, caselle da spuntare, menu a tendina e scelte multiple. Li compili come un normale modulo web e scarichi il PDF compilato, senza stamparlo né riscriverlo a mano.",
      "Se il modulo controlla i dati (numeri, date, codice fiscale, partita IVA, IBAN) o calcola dei totali, FacilePDF fa lo stesso mentre scrivi, con il proprio codice e senza eseguire gli script del PDF. I campi firma si possono lasciare vuoti per la firma digitale o firmare a mano.",
      "Attiva «Blocca i valori» se chi riceve il documento non deve poterli modificare. Se il PDF non ha campi compilabili (ad esempio è una scansione), lo strumento te lo dice.",
    ],
    uses: [
      "Compilare un modulo di domanda o di iscrizione (scuola, comune, associazione, palestra) senza stamparlo.",
      "Compilare un'autocertificazione o una delega e poi firmarla con «Firma PDF».",
      "Preparare più copie dello stesso modulo con dati diversi, ad esempio per ogni figlio o dipendente.",
      "Riempire un modulo dal telefono quando non hai una stampante a portata di mano.",
    ],
    more: [
      {
        h: "Capire se un modulo è compilabile",
        p: [
          "Un modulo è compilabile se chi l'ha preparato ha inserito dei campi: aprendolo in un lettore PDF, cliccando su una riga compare il cursore. Molti moduli di enti pubblici, scuole e banche sono fatti così. Se invece il PDF è la scansione di un foglio, o un documento esportato da Word senza campi, non c'è niente da compilare: FacilePDF te lo dice subito.",
          "In quel caso hai due strade: «Firma PDF» per aggiungere firma, data e testo libero sopra la pagina, oppure «Crea modulo PDF» per aggiungere tu i campi e poi compilarli.",
        ],
      },
      {
        h: "Problemi comuni",
        p: [],
        li: [
          "Il modulo mostra solo «Attendere…» o una pagina vuota: è un modulo XFA, un vecchio formato di Adobe che funziona solo in Adobe Acrobat Reader. Se FacilePDF non trova campi, compilalo con Acrobat Reader sul computer.",
          "Il modulo è protetto da password: se conosci la password, toglila prima con «Sblocca PDF».",
          "Un valore viene segnato come non valido: il modulo prevede un formato preciso (ad esempio un codice fiscale di 16 caratteri o una data gg/mm/aaaa). Correggilo prima di salvare, perché chi riceve il modulo potrebbe scartarlo.",
          "Il modulo è firmato digitalmente: compilarlo cambia il file e la firma digitale non risulta più valida. FacilePDF ti avvisa prima di salvare.",
          "Le lettere accentate si vedono, le emoji no: i campi vengono scritti con un carattere standard che va bene per l'italiano.",
        ],
      },
      {
        h: "Inviare il modulo compilato",
        p: [
          "Prima di inviarlo, aprilo una volta per controllare che i valori ci siano tutti. Se va consegnato a un ente, attiva «Blocca i valori»: il modulo resta leggibile ovunque ma non si può più modificare. Se il portale chiede il formato PDF/A, convertilo dopo con «Da PDF a PDF/A».",
        ],
      },
    ],
    faq: [
      ["Posso compilare e firmare lo stesso modulo?", "Sì: compila, poi tocca «Firma PDF» in «Continua con questo file» e aggiungi la firma."],
      ["Posso salvare il modulo a metà e finirlo dopo?", "Sì: se non attivi «Blocca i valori», il PDF salvato resta compilabile. Riaprilo con «Compila moduli» e i valori già scritti ricompaiono nei campi."],
      ["Funziona dal telefono?", "Sì: l'elenco dei campi si adatta allo schermo del telefono e il PDF compilato si scarica come qualsiasi altro file, pronto da allegare a una email o a WhatsApp."],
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
  },
  "pdf-in-word": {
    h: "Convertire un PDF in Word: a cosa serve",
    intro: [
      "Hai ricevuto un PDF e devi modificarne il testo? Con «Da PDF a Word» ottieni un file .docx che apri con Word, Google Documenti, LibreOffice o Pages e modifichi liberamente. Lo strumento ricostruisce il documento com'era: paragrafi, tabelle, immagini, intestazione e piè di pagina, caratteri, grassetti e colori.",
      "La conversione avviene nel browser: il PDF non viene caricato su un server. Conta quando il documento è un contratto, una busta paga o una tesi non ancora consegnata.",
    ],
    uses: [
      "Modificare un contratto, un regolamento o una lettera ricevuti in PDF.",
      "Riprendere in mano una tesi, un curriculum o una relazione di cui ti è rimasto solo il PDF.",
      "Aggiornare un modulo, una fattura o una tabella senza riscriverli da capo.",
      "Tradurre un documento con Word o con un servizio di traduzione che accetta file .docx.",
    ],
    more: [
      {
        h: "Cosa trovi nel file Word",
        p: ["Un PDF non contiene paragrafi o tabelle come un file Word: contiene lettere, linee e immagini posizionate sulla pagina. Lo strumento le legge tutte e ricostruisce la struttura dalla loro posizione:"],
        li: [
          "Paragrafi: le righe spezzate dall'impaginazione vengono riunite, con rientri, allineamento (a sinistra, centrato, a destra, giustificato) e spazi tra un paragrafo e l'altro simili all'originale.",
          "Formattazione: carattere, dimensione, grassetto, corsivo, sottolineato, colore del testo e link cliccabili.",
          "Tabelle: le griglie disegnate con le linee diventano tabelle di Word, con celle unite, bordi e celle colorate.",
          "Immagini e loghi, nella loro posizione.",
          "Intestazione e piè di pagina: ciò che si ripete in cima e in fondo a ogni pagina diventa una vera intestazione di Word, scritta una volta sola; i numeri di pagina tornano automatici.",
          "Elenchi puntati e numerati e testo su due colonne.",
          "Con l'opzione «Nuova pagina Word per ogni pagina del PDF» ogni pagina inizia su un foglio nuovo, come nell'originale.",
        ],
      },
      {
        h: "Quando il risultato è meno fedele",
        p: [
          "La ricostruzione segue la geometria della pagina, quindi alcuni impaginati vengono approssimati: tabelle senza linee (le colonne vengono allineate con le tabulazioni), testo ruotato o in verticale, riquadri sovrapposti, grafici disegnati con linee e curve, impaginati con più di due colonne. Se il computer su cui apri il file non ha il carattere usato nel PDF, Word lo sostituisce con uno simile e qualche riga può andare a capo in un punto diverso.",
          "Se ti serve solo il testo da reimpaginare a modo tuo, togli la spunta da «Mantieni l'impaginazione»: ottieni paragrafi semplici, senza tabelle né immagini. Se ti servono i numeri di una tabella per fare calcoli, usa «Da PDF a Excel».",
        ],
      },
      {
        h: "Se il risultato è vuoto o pieno di simboli strani",
        p: [
          "Se lo strumento ti dice che il PDF non contiene testo, il file è una scansione o una foto: le parole sono un'immagine. Passa prima da «Testo da scansione (OCR)», che riconosce le lettere, e converti in Word il PDF che ottieni.",
          "Se invece escono simboli o lettere senza senso, il PDF usa caratteri che non dicono quale lettera rappresentano (capita con alcuni programmi di impaginazione e con certi PDF vecchi). Anche in questo caso la soluzione è l'OCR, che legge le lettere come le vedi tu. Se il PDF chiede una password per essere aperto, toglila prima con «Sblocca PDF»: serve conoscerla.",
        ],
      },
    ],
    faq: [
      ["Il file Word si apre anche con Google Documenti e LibreOffice?", "Sì: è un normale file .docx. Su Google Drive caricalo e aprilo con Google Documenti; LibreOffice Writer, Pages e Word su Mac, Windows, Android e iPhone lo aprono direttamente."],
      ["Quante pagine posso convertire?", "Non c'è un limite fisso: la conversione avviene sul tuo dispositivo e un PDF di centinaia di pagine richiede solo qualche secondo in più. Alla fine vedi quante parole, tabelle e immagini sono state recuperate."],
      ["Le immagini e le tabelle restano?", "Sì: le immagini vengono inserite nella loro posizione e le tabelle con le linee diventano tabelle di Word, che puoi modificare cella per cella."],
      ["È meglio Da PDF a Word o Da PDF a testo?", "Se devi modificare il documento mantenendone l'aspetto, Word. Se ti serve solo il testo da incollare altrove, tradurre o analizzare, un file .txt è più leggero e senza formattazione."],
    ],
  },
  "pdf-in-testo": {
    h: "Estrarre il testo da un PDF",
    intro: [
      "A volte serve solo il testo di un PDF, senza impaginazione: per incollarlo in un'email, cercarci dentro, tradurlo o analizzarlo. «Da PDF a testo» estrae tutto il contenuto in un file .txt, con i paragrafi ricomposti e, se vuoi, l'indicazione di dove inizia ogni pagina.",
      "Prima di scaricare vedi un'anteprima dell'inizio del testo. Se il PDF è una scansione il testo non c'è: in quel caso lo strumento ti propone l'OCR. Il file resta sul tuo dispositivo, anche quando si tratta di una sentenza, di una perizia o di documenti di lavoro.",
    ],
    uses: [
      "Copiare il testo di un PDF che non permette la selezione comoda, senza righe spezzate a metà.",
      "Preparare un testo da tradurre, da leggere con la sintesi vocale o da incollare in un assistente di intelligenza artificiale.",
      "Riprendere il testo di una sentenza, di un contratto o di un bando per citarlo in un altro documento.",
      "Cercare parole in molti documenti con un editor di testo o con la ricerca del computer.",
    ],
    more: [
      {
        h: "Com'è fatto il file di testo",
        p: ["Il risultato è un file .txt in UTF-8, che si apre con il Blocco note, TextEdit, qualsiasi editor e anche dal telefono. Dentro trovi:"],
        li: [
          "Un paragrafo per blocco di testo, separato da una riga vuota: le righe spezzate dall'impaginazione vengono riunite e le parole divise con il trattino a fine riga tornano intere.",
          "Con l'opzione «Indica l'inizio di ogni pagina», una riga «--- Pagina 3 ---» prima di ogni pagina: utile per citare il punto esatto del documento originale. Toglila se vuoi un testo continuo.",
          "Nessuna formattazione: niente grassetti, caratteri o colori. Accenti, simboli e lettere di altre lingue restano corretti.",
        ],
      },
      {
        h: "Cosa aspettarsi da documenti complessi",
        p: [
          "Il testo viene letto riga per riga, dall'alto verso il basso. Nei documenti a una colonna (lettere, contratti, relazioni, sentenze) il risultato è fedele. Nelle impaginazioni a più colonne, come giornali e articoli scientifici, le righe di colonne diverse alla stessa altezza possono finire unite: rileggi i passaggi che ti servono.",
          "Le tabelle diventano righe di testo con le celle una dopo l'altra: per tenere le colonne usa «Da PDF a Excel». Intestazioni, piè di pagina e numeri di pagina restano nel testo, una volta per pagina. Se ti serve solo una parte del documento, ritaglia prima le pagine con «Estrai pagine».",
        ],
      },
      {
        h: "Quando il testo non esce o esce sbagliato",
        p: [
          "Un PDF creato da uno scanner o da una foto contiene un'immagine, non lettere: lo strumento te lo dice e ti propone «Testo da scansione (OCR)», che riconosce il testo in italiano e in inglese. Se invece ottieni simboli senza senso, il PDF usa caratteri senza la corrispondenza con le lettere vere: anche qui l'OCR risolve, perché legge la pagina come la vedi.",
          "Se il PDF chiede una password all'apertura, prima toglila con «Sblocca PDF» (devi conoscerla), poi estrai il testo.",
        ],
      },
    ],
    faq: [
      ["Che differenza c'è con copiare e incollare dal lettore PDF?", "Copiando dal lettore ogni riga dell'impaginazione diventa un a capo, e le parole divise con il trattino restano spezzate. Qui i paragrafi sono ricomposti e puoi estrarre tutto il documento in un colpo solo, anche centinaia di pagine."],
      ["Posso estrarre il testo di una sola pagina?", "Sì: prima ricava quella pagina con «Estrai pagine», poi estrai il testo dal nuovo PDF. In alternativa lascia attiva l'indicazione delle pagine e cerca «--- Pagina N ---» nel file."],
      ["Il file .txt si apre bene su Windows?", "Sì: è in UTF-8, la codifica che il Blocco note di Windows 10 e 11 usa di serie, quindi accenti e simboli si vedono correttamente. Lo stesso vale per Mac, Linux e telefoni."],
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
      "Puoi mescolare foto HEIC, JPG e PNG, riordinarle trascinandole e scegliere il formato della pagina. Le foto vengono convertite sul tuo dispositivo: la carta d'identità o il referto che hai fotografato non passano da nessun server.",
    ],
    uses: [
      "Caricare su un portale che accetta solo PDF (INPS, Agenzia delle Entrate, università, concorsi) un documento fotografato con l'iPhone.",
      "Mandare per email o PEC fronte e retro della carta d'identità in un file solo.",
      "Raccogliere in un PDF le foto di scontrini e ricevute per una nota spese o per il 730.",
      "Inviare foto dell'iPhone a chi usa Windows e non riesce ad aprire i file .heic.",
    ],
    more: [
      {
        h: "Come ottenere un PDF ordinato e leggibile",
        p: ["Qualche accorgimento rende il risultato più simile a una vera scansione:"],
        li: [
          "Scegli «A4» se il PDF va stampato o allegato a una pratica: ogni foto viene centrata su un foglio A4, con l'orientamento giusto scelto in automatico. «Come l'immagine» invece fa pagine grandi quanto la foto.",
          "Metti le foto nell'ordine giusto prima di creare il PDF (fronte prima del retro, pagina 1 prima della 2): basta trascinarle.",
          "Se fotografi un foglio, appoggialo su un piano scuro, con buona luce e senza ombre: il documento si legge meglio e il PDF pesa meno.",
          "Per una foto storta o con lo sfondo grigio, dopo la conversione usa «Migliora scansione»: schiarisce lo sfondo e aumenta il contrasto del testo.",
        ],
      },
      {
        h: "Se il PDF è troppo pesante",
        p: [
          "Le foto vengono inserite alla qualità piena dell'iPhone, quindi ogni pagina può pesare 2–4 MB. Molti portali e la PEC hanno un limite (spesso 1, 5 o 10 MB): in quel caso passa il PDF a «Comprimi PDF», che riduce le immagini mantenendo il testo leggibile. La guida «Come ridurre un PDF sotto 1 MB» spiega come scegliere il livello giusto.",
        ],
      },
      {
        h: "Evitare il formato HEIC sull'iPhone",
        p: [
          "Se ti capita spesso, puoi far scattare all'iPhone direttamente foto JPG: Impostazioni → Fotocamera → Formati → «Più compatibile». Le foto occuperanno un po' più spazio, ma si apriranno ovunque. Le foto già scattate restano in HEIC: per quelle c'è questo strumento, oppure «Da HEIC a JPG» se ti servono immagini e non un PDF.",
        ],
      },
    ],
    faq: [
      ["Posso convertire più foto HEIC in un PDF unico?", "Sì: scegli tutte le foto insieme (anche decine) e ognuna diventa una pagina dello stesso PDF, nell'ordine che decidi trascinandole."],
      ["La qualità delle foto peggiora?", "Quasi per niente: le foto sono inserite alla risoluzione originale, con una compressione JPEG molto leggera. Se ti serve un file più piccolo, comprimilo dopo con «Comprimi PDF»."],
      ["Funziona su iPhone e su Windows?", "Sì, in qualsiasi browser recente: Safari su iPhone e Mac, Chrome, Edge e Firefox su Windows e Android. Se il browser non legge da solo i file HEIC, alla prima conversione scarica da FacilePDF il componente che serve; dopo funziona anche senza connessione."],
      ["Le foto vengono girate nel verso giusto?", "Sì: viene rispettato l'orientamento registrato dall'iPhone, quindi una foto scattata in verticale resta verticale. Con «A4» puoi anche forzare tutte le pagine in verticale o in orizzontale."],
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
  "fronte-retro-pdf": {
    h: "Rimettere in ordine una scansione fronte-retro",
    intro: [
      "Alcuni scanner da ufficio e quasi tutte le stampanti multifunzione di casa leggono un solo lato del foglio. Per scansionare un documento fronte-retro si passano prima tutti i fronti, poi si gira il blocco di fogli e si passano i retri: il risultato è un PDF con le pagine nell'ordine sbagliato. «Fronte/retro e alterna» le rimette a posto: fronte 1, retro 1, fronte 2, retro 2.",
      "Se i retri sono in un secondo PDF, scegli entrambi i file: le pagine vengono alternate. Lo stesso funziona con più file, ad esempio per intercalare le pagine di due versioni di un documento. Tutto avviene nel browser, senza inviare i file su Internet.",
    ],
    uses: [
      "Sistemare la scansione di un contratto o di un modulo stampato su entrambi i lati.",
      "Unire in ordine i fronti e i retri di carte d'identità, tessere e certificati scansionati in due passaggi.",
      "Intercalare le pagine di due documenti, ad esempio originale e traduzione.",
    ],
    faq: [
      ["E se il numero di pagine è dispari?", "Succede quando l'ultimo foglio non ha retro: le pagine vengono comunque alternate e l'ultimo fronte resta da solo in fondo."],
    ],
  },
  "dividi-pagine-a-meta": {
    h: "Dividere a metà le pagine di un PDF",
    intro: [
      "Quando hai delle scansioni di due pagine in una. «Dividi pagine a metà» taglia ogni pagina in verticale (sinistra e destra) o in orizzontale (sopra e sotto).",
      "Il taglio non ridisegna nulla: ogni metà è la stessa pagina con un'area visibile più piccola, quindi testo e immagini restano nitidi come nell'originale. Puoi lasciare intere la copertina e l'ultima pagina e scegliere l'ordine da destra a sinistra per i testi che si leggono così.",
    ],
    uses: [
      "Separare le pagine di un libro o di una dispensa scansionati due alla volta.",
      "Dividere un foglio A3 con due pagine A4 affiancate.",
      "Separare le slide stampate a coppie su un foglio.",
    ],
    faq: [
      ["Posso tagliare in un punto diverso dalla metà?", "Per ora il taglio è sempre esattamente a metà. Se il margine non è centrato, dopo la divisione puoi ritagliare le pagine."],
    ],
  },
  "piu-pagine-per-foglio": {
    h: "Stampare più pagine per foglio (N-up)",
    intro: [
      "Consente di mettere 2, 4 o più pagine su ogni foglio. Crea un nuovo PDF già impaginato, da stampare con qualsiasi stampante, anche quando il programma di stampa non offre questa opzione.",
      "Le pagine non vengono trasformate in immagini: restano vettoriali, con il testo nitido e selezionabile. Scegli il formato del foglio (A4, A3, Letter), l'orientamento, l'ordine per righe o per colonne, il margine e un bordo sottile intorno a ogni pagina.",
    ],
    uses: [
      "Stampare le slide di una lezione, 4 o 6 per foglio, per prendere appunti.",
      "Ridurre i fogli necessari per stampare un documento da rileggere.",
      "Creare un foglio riassuntivo con le miniature di tutte le pagine.",
    ],
    faq: [
      ["Che differenza c'è con l'opuscolo?", "Con «Più pagine per foglio» le pagine seguono l'ordine normale. L'opuscolo invece le riordina per essere stampate fronte-retro e piegate a metà."],
    ],
  },
  "opuscolo-pdf": {
    h: "Stampare un PDF come opuscolo",
    see: ["piu-pagine-per-foglio", "Vuoi solo due pagine per foglio, senza piegarlo?"],
    intro: [
      "Un opuscolo è un libretto fatto di fogli stampati fronte-retro, piegati a metà e infilati uno dentro l'altro: con un normale foglio A4 si ottiene un libretto in formato A5. Se però stampi il PDF così com'è, una volta piegati i fogli le pagine risultano in disordine.",
      "Lo strumento «Opuscolo» mette due pagine su ogni lato del foglio, nell'ordine giusto per la piega, e aggiunge in fondo le pagine bianche che mancano. Tu scegli il formato del foglio e il lato della rilegatura, e prima di scaricare vedi come saranno disposte le pagine.",
    ],
    uses: [
      "Libretti di messa per matrimoni, battesimi e comunioni.",
      "Programmi di concerti, saggi, feste e convegni.",
      "Manuali, dispense e ricettari da tenere in formato piccolo.",
      "Fanzine, racconti e giornalini scolastici.",
    ],
    more: [
      {
        h: "Esempio: un libretto di 8 pagine",
        p: [
          "Per 8 pagine bastano 2 fogli A4. Sul fronte del primo foglio l'ultima pagina, la 8, sta accanto alla 1: insieme formano la copertina. Sul retro ci sono la 2 e la 7. Il secondo foglio va all'interno, con le pagine 6 e 3 da un lato e 4 e 5 dall'altro.",
        ],
        fig: { src: "/assets/img/opuscolo-ordine-pagine.svg", w: 640, h: 560, alt: "Ordine di stampa di un opuscolo di 8 pagine su due fogli: foglio 1 fronte 8 e 1, retro 2 e 7; foglio 2 fronte 6 e 3, retro 4 e 5.", cap: "Come vengono disposte le 8 pagine sui due fogli." },
      },
      {
        h: "Quanti fogli servono",
        p: ["Ogni foglio contiene 4 pagine: dividi per 4 il numero di pagine del PDF e arrotonda per eccesso."],
        li: [
          "8 pagine: 2 fogli.",
          "10 pagine: 3 fogli, con 2 pagine bianche in fondo.",
          "16 pagine: 4 fogli.",
          "30 pagine: 8 fogli, con 2 pagine bianche in fondo.",
        ],
      },
      {
        h: "Stampare, piegare e rilegare",
        p: [
          "Nella finestra di stampa scegli lo stesso formato di foglio usato qui, attiva il fronte-retro e seleziona «capovolgi sul lato corto». Lascia una pagina per foglio e non attivare l'opzione «opuscolo» della stampante: le pagine sono già in ordine. Prima di stampare molte copie, fai una prova con una sola.",
          "Piega i fogli a metà, infilali uno dentro l'altro e fissali con due punti metallici sulla piega. Serve una cucitrice a braccio lungo; per pochi fogli vanno bene anche ago e filo.",
        ],
        fig: { src: "/assets/img/opuscolo-piega.svg", w: 640, h: 250, alt: "Tre passaggi: stampa fronte-retro, piega a metà e infila i fogli uno dentro l'altro, cuci sulla piega.", cap: "Dalla stampa al libretto finito." },
      },
      {
        h: "Problemi comuni",
        p: [],
        li: [
          "Il retro è capovolto: la stampante ha girato il foglio sul lato lungo. Scegli «capovolgi sul lato corto» e ristampa.",
          "Il testo è troppo piccolo: una pagina A4 ridotta ad A5 si rimpicciolisce a circa il 70%, quindi un carattere da 12 punti diventa di circa 8,5. Usa fogli A3, oppure prepara il documento già in A5.",
          "L'ultima pagina non finisce sul retro della copertina: il numero di pagine non è un multiplo di 4 e le pagine bianche vanno in fondo. Con «Organizza pagine» aggiungi prima le pagine vuote dove preferisci, ad esempio dopo la copertina.",
          "I bordi risultano tagliati: molte stampanti non arrivano al margine del foglio. Nella finestra di stampa scegli «Adatta alla pagina».",
        ],
      },
    ],
    faq: [
      ["Posso stampare l'opuscolo senza il fronte-retro automatico?", "Sì. Stampa prima le pagine dispari del PDF scaricato, che sono i fronti; poi rimetti i fogli nel vassoio e stampa le pagine pari, che sono i retri. Il verso in cui reinserire i fogli cambia da una stampante all'altra: fai una prova con un foglio solo."],
      ["Posso fare un opuscolo A4?", "Sì, con una stampante che accetta fogli A3: scegli «A3 (opuscolo A4)». In alternativa scarica il PDF e portalo in copisteria."],
      ["Quante pagine può avere un opuscolo?", "Lo strumento non impone un numero massimo, ma un libretto con molti fogli si piega male e resta aperto. Se il documento è lungo, dividilo in più opuscoli con «Dividi PDF» oppure scegli un altro tipo di rilegatura."],
      ["Va bene anche per fumetti o testi che si leggono da destra a sinistra?", "Sì: in «Rilegatura» scegli «A destra (fumetti, arabo, ebraico)» e le pagine vengono disposte al contrario."],
    ],
  },
  "elimina-pagine": { "see": ["rimuovi-pagine-vuote", "Vuoi togliere in automatico le pagine bianche?"],
    h: "Eliminare pagine da un PDF",
    intro: [
      "Tocca le pagine da eliminare oppure scrivi i loro numeri, anche a intervalli come 2, 5-7, e scarica il nuovo file.",
      "Il documento originale non viene toccato e l'operazione avviene nel browser: puoi usarla anche con documenti riservati. Le pagine che restano mantengono testo, immagini e qualità originali.",
    ],
    faq: [
      ["Meglio «Elimina pagine» o «Estrai pagine»?", "Fanno la stessa cosa da due lati: se devi togliere poche pagine usa «Elimina pagine», se devi tenerne poche usa «Estrai pagine»."],
    ],
  },
  "aggiungi-pagine-vuote": {
    h: "Aggiungere pagine vuote a un PDF",
    intro: [
      "A volte un PDF ha bisogno di pagine bianche: per far cominciare ogni capitolo sul fronte del foglio quando si stampa fronte-retro, per lasciare spazio agli appunti accanto alle slide, o per arrivare al numero di pagine richiesto da una tipografia. «Aggiungi pagine vuote» le inserisce dove vuoi.",
      "Puoi aggiungerle all'inizio, alla fine, dopo pagine precise oppure dopo ogni pagina, una o più alla volta. Le pagine vuote prendono il formato della pagina accanto, oppure A4 o Letter.",
    ],
    uses: [
      "Stampare slide con una pagina bianca per gli appunti dopo ognuna.",
      "Inserire una pagina bianca dopo la copertina prima di stampare fronte-retro.",
      "Portare il numero di pagine a un multiplo di 4 per la stampa.",
    ],
    faq: [
      ["Posso aggiungere pagine vuote anche da «Organizza pagine»?", "Sì: in «Organizza pagine» ogni miniatura ha un pulsante per aggiungere una pagina vuota subito dopo. Questo strumento è più rapido quando le pagine da aggiungere sono tante."],
    ],
  },
  "inverti-pagine": {
    h: "Invertire l'ordine delle pagine",
    intro: [
      "Molti scanner con alimentatore automatico producono il PDF partendo dall'ultima pagina, e lo stesso capita fotografando i fogli dal fondo della pila. «Inverti ordine pagine» rovescia l'ordine in un attimo: l'ultima pagina diventa la prima.",
      "Puoi invertire tutto il documento oppure solo un intervallo, lasciando le altre pagine dove sono. Prima di scaricare vedi l'anteprima del nuovo ordine.",
    ],
    uses: [
      "Correggere una scansione uscita dall'ultima pagina alla prima.",
      "Rimettere in ordine una parte di documento inserita al contrario.",
      "Preparare un PDF da stampare partendo dall'ultima pagina.",
    ],
    faq: [
      ["Le pagine vengono ruotate?", "No, cambia solo l'ordine. Per girare le pagine usa «Ruota PDF»."],
    ],
  },
  "pdf-in-pdfa": {
    h: "Convertire un PDF in PDF/A: tesi, concorsi e PA",
    see: ["ocr-pdf", "Hai una scansione? Rendila prima ricercabile con l'OCR"],
    intro: [
      "Il PDF/A è il formato PDF pensato per la conservazione nel tempo: un file PDF/A contiene tutto quello che serve per essere mostrato uguale tra dieci o cinquant'anni, cioè caratteri incorporati, un profilo colore dichiarato e metadati descrittivi, e non può contenere elementi che dipendono dall'esterno, come JavaScript, contenuti multimediali, file allegati o cifratura. Per questo è richiesto da molte università per il deposito della tesi di laurea, dai portali dei concorsi pubblici, dagli uffici della pubblica amministrazione e per il deposito telematico degli atti.",
      "FacilePDF analizza il file e ti mostra subito cosa va sistemato: caratteri non incorporati, JavaScript, allegati, annotazioni senza aspetto. Se i caratteri sono tutti incorporati, il PDF viene convertito mantenendo testo e grafica vettoriali; se ne mancano, le pagine vengono ricreate come immagini nitide con il testo originale nascosto sotto, così il documento resta ricercabile e copiabile. Nelle scansioni il testo viene riconosciuto con l'OCR. Il risultato è un PDF/A-2b, il livello accettato dalla maggior parte degli enti.",
    ],
    uses: [
      "Consegnare la tesi di laurea in PDF/A, come chiedono molti atenei per il deposito nell'archivio istituzionale.",
      "Allegare i documenti alla domanda di un concorso pubblico o a un'istanza alla PA che accetta solo PDF/A.",
      "Preparare atti e allegati per il deposito telematico, dove è richiesto un formato per la conservazione.",
      "Archiviare contratti, bilanci e documenti aziendali in un formato che resterà leggibile.",
    ],
    faq: [
      ["Come faccio a sapere se un PDF è già PDF/A?", "Caricalo: l'analisi indica se il file si dichiara PDF/A e cosa manca. Molti lettori PDF mostrano anche una barra «Questo file è conforme allo standard PDF/A»."],
      ["Posso modificare un PDF/A dopo la conversione?", "Sì, ma molti programmi tolgono la conformità quando salvano. Fai le modifiche (unire, numerare, firmare) prima e converti in PDF/A come ultimo passo."],
      ["E la firma digitale?", "Se il documento va firmato digitalmente (CAdES .p7m o PAdES), convertilo in PDF/A prima di firmarlo: una modifica dopo la firma la renderebbe non valida."],
    ],
  },
  "raddrizza-pdf": {
    h: "Raddrizzare le pagine scansionate storte",
    see: ["migliora-scansione", "Vuoi anche pulire lo sfondo e rendere il testo più nero?"],
    intro: [
      "Quando un foglio entra un po' storto nello scanner, o lo fotografi senza allinearlo, il testo risulta inclinato: è più faticoso da leggere, stampato fa una pessima impressione e l'OCR riconosce peggio le parole. «Raddrizza scansioni» misura l'inclinazione di ogni pagina analizzando le righe di testo e la corregge con una rotazione precisa al decimo di grado.",
      "Vedi l'angolo trovato sotto ogni miniatura e puoi escludere le pagine da lasciare come sono. Le immagini non vengono ricompresse: la pagina viene ruotata così com'è, senza perdere qualità.",
    ],
    uses: [
      "Sistemare documenti scansionati in fretta prima di inviarli o archiviarli.",
      "Preparare una scansione per l'OCR, che funziona meglio su righe dritte.",
      "Raddrizzare le pagine di un libro o di una dispensa scansionata.",
    ],
    faq: [
      ["Le pagine già dritte vengono toccate?", "No: sotto la soglia minima (0,2° di default) la pagina resta com'è. Puoi alzare la soglia per correggere solo le pagine molto storte."],
    ],
  },
  "carta-intestata-pdf": {
    h: "Mettere un documento sulla carta intestata",
    see: ["filigrana-pdf", "Ti serve solo un testo o un logo sopra le pagine?"],
    intro: [
      "Con questo strumento si applica la carta intestata a un documento PDF già pronto: una lettera, un preventivo, una relazione. La carta intestata può essere un PDF oppure un'immagine PNG o JPG.",
      "Il testo del documento non viene spostato e quindi nel file di partenza ci deve essere già lo spazio per il logo e per i dati in fondo alla pagina.",
    ],
    fig: { src: "/assets/img/carta-intestata-esempio.svg", w: 640, h: 340, alt: "A sinistra un documento con solo testo, al centro la carta intestata vuota con logo e dati, a destra il documento sulla carta intestata.", cap: "Il documento, la carta intestata e il PDF finale." },
    more: [
      {
        h: "Il file della carta intestata",
        p: [
          "Se la carta intestata è in Word, basta aprire il modello vuoto e salvarlo come PDF. Un'immagine va bene se riproduce il foglio intero. Il solo logo invece no, perché verrebbe allargato quanto la pagina.",
          "Con un PDF di due pagine si può scegliere «Prima pagina diversa»: la prima viene usata per la pagina iniziale, la seconda per le altre.",
        ],
      },
      {
        h: "Se la carta intestata non si vede",
        p: [
          "Di solito va lasciata l'opzione «Sotto il testo». Alcuni PDF però, soprattutto le scansioni, hanno uno sfondo bianco che copre tutto quello che sta sotto. In questo caso bisogna scegliere «Sopra, in trasparenza».",
          "L'anteprima non mostra questo problema e fa vedere solo la prima pagina, quindi conviene aprire il PDF scaricato prima di inviarlo. Se il documento va firmato digitalmente, la firma va messa dopo.",
        ],
      },
    ],
  },
  "ridimensiona-pagine-pdf": {
    h: "Cambiare il formato delle pagine di un PDF",
    see: ["ritaglia-pdf", "Vuoi togliere i bordi bianchi invece di cambiare formato?"],
    intro: [
      "Capita di avere un PDF con pagine di formato diverso, ad esempio documenti uniti presi da fonti diverse, oppure in formato Lettera americano quando serve A4. «Ridimensiona pagine» porta tutte le pagine al formato scelto (A4, A3, A5, Lettera, Legal o lo stesso della prima pagina), scalando il contenuto in proporzione e centrandolo.",
      "Puoi lasciare che l'orientamento segua ogni pagina o imporlo, aggiungere un margine e scegliere se ingrandire le pagine più piccole o lasciarle alla loro misura. Testo e grafica restano vettoriali: cambia solo la scala, non la qualità.",
    ],
    uses: [
      "Uniformare in A4 un fascicolo composto da documenti di misure diverse.",
      "Convertire in A4 un PDF in formato Lettera ricevuto dall'estero, per stamparlo senza tagli.",
      "Rimpicciolire le pagine per lasciare un margine di rilegatura.",
    ],
    faq: [
      ["Link e annotazioni restano al loro posto?", "Sì: vengono spostati e scalati insieme al contenuto della pagina."],
    ],
  },
  "allegati-pdf": {
    h: "Allegare file a un PDF",
    see: ["estrai-allegati-pdf", "Ti serve solo salvare gli allegati?"],
    intro: [
      "Un PDF può contenere altri file, un po' come un'email con gli allegati. Con questo strumento si vedono quelli già presenti, se ne aggiungono altri e si tolgono quelli che non servono. Si può allegare qualsiasi tipo di file, ad esempio un foglio Excel, una foto o un altro PDF.",
      "I file allegati non diventano pagine del documento. Se vuoi aggiungere le pagine di un altro PDF, usa «Unisci PDF».",
    ],
    fig: { src: "/assets/img/allegati-esempio.svg", w: 640, h: 340, alt: "A sinistra un PDF, al centro due file da allegare, dati.xlsx e foto.jpg, a destra il PDF che li contiene come allegati.", cap: "I file allegati restano dentro il PDF." },
    more: [
      {
        h: "Come si aprono gli allegati",
        p: [
          "Chi riceve il PDF li trova nel pannello degli allegati del lettore, che in Acrobat è indicato da una graffetta. Con «Mostra il pannello degli allegati all'apertura» il pannello si apre da solo, se il lettore lo permette.",
          "Sul telefono e nel browser gli allegati spesso non si vedono. Conviene scrivere nell'email che il PDF ne contiene. Acrobat inoltre può bloccare alcuni tipi di file, come .zip ed .exe.",
        ],
      },
      {
        h: "Togliere un allegato",
        p: [
          "Accanto a ogni file c'è il pulsante per rimuoverlo. Se cambi idea, prima di salvare puoi rimetterlo. Gli allegati tolti vengono eliminati dal nuovo PDF, mentre il file originale resta com'era.",
          "Se il PDF è firmato digitalmente, aggiungere o togliere allegati rende la firma non valida.",
        ],
      },
    ],
    faq: [
      ["Gli allegati sono accettati nel PDF/A?", "Nel PDF/A-2b no: la conversione in PDF/A li toglie. Se servono, consegnali come file separati."],
      ["Il PDF diventa più pesante?", "Sì, più o meno quanto i file che alleghi."],
    ],
  },
  "estrai-immagini-pdf": {
    h: "Estrarre le immagini da un PDF",
    see: ["pdf-in-jpg", "Vuoi invece le pagine intere come immagini?"],
    intro: [
      "Le foto e le illustrazioni dentro un PDF sono file veri e propri, salvati nel documento. Questo strumento le trova e le salva così come sono: le foto JPEG vengono estratte senza ricompressione, quindi con la qualità originale, e le altre immagini diventano PNG senza perdita, con la trasparenza se c'è.",
      "Vedi tutte le immagini trovate e scegli quali salvare; le icone e i piccoli elementi grafici si possono nascondere. Se le immagini sono più di una le ricevi in un archivio ZIP, con il numero della pagina nel nome.",
    ],
    uses: [
      "Recuperare le foto di un catalogo, di una presentazione o di un portfolio in PDF.",
      "Salvare le immagini di un articolo o di una relazione per riusarle.",
      "Riavere le foto originali inserite in un documento quando hai perso i file.",
    ],
    faq: [
      ["Alcune immagini non vengono estratte: perché?", "Alcuni formati usati nelle scansioni (JPEG 2000, JBIG2, CCITT) non si possono convertire nel browser: lo strumento ti dice quante sono. Per quelle pagine usa «Da PDF a JPG»."],
    ],
  },
  "pdf-in-excel": {
    h: "Convertire le tabelle di un PDF in Excel",
    see: ["pdf-in-csv", "Ti serve un file CSV?"],
    intro: [
      "Estratti conto, listini, report e bilanci arrivano spesso in PDF, ma per lavorarci servono in un foglio di calcolo. «Da PDF a Excel» legge il testo di ogni pagina, ricostruisce righe e colonne in base alla posizione delle parole e crea un file .xlsx, con un foglio per pagina oppure tutto in un foglio unico.",
      "I numeri vengono riconosciuti come numeri, anche nel formato italiano con il punto delle migliaia e la virgola dei decimali, così in Excel puoi subito sommarli o farci un grafico. Prima di convertire vedi l'anteprima della tabella pagina per pagina.",
    ],
    uses: [
      "Portare in Excel i movimenti di un estratto conto in PDF.",
      "Riutilizzare listini prezzi e cataloghi ricevuti in PDF.",
      "Analizzare i dati di report e bilanci pubblicati solo in PDF.",
    ],
    faq: [
      ["E se le colonne non sono perfette?", "Le tabelle senza linee o con celle su più righe possono uscire con qualche colonna spostata: è normale, si sistema in pochi secondi in Excel. Con «Solo le righe con più colonne» si escludono titoli e paragrafi."],
    ],
  },
  "ripara-pdf": {
    h: "Riparare un PDF danneggiato",
    intro: [
      "Un PDF può danneggiarsi per un download interrotto, un allegato email troncato, una chiavetta rimossa durante la copia o un programma che lo salva male. A volte non si apre affatto, a volte si apre ma alcuni programmi danno errori o non riescono a stamparlo. «Ripara PDF» ricostruisce la struttura interna del file e recupera le pagine leggibili.",
      "Vengono provati più metodi, dal meno al più invasivo: prima la ricostruzione dell'indice interno del file, poi la copia delle pagine in un file nuovo e, come ultima risorsa, la ricostruzione delle pagine come immagini da quello che si riesce ancora a mostrare.",
    ],
    uses: [
      "Recuperare un PDF che dà «file danneggiato» all'apertura.",
      "Sistemare un file che un portale rifiuta o che la stampante non stampa.",
      "Rendere leggibile un allegato arrivato incompleto.",
    ],
    faq: [
      ["Il file originale viene modificato?", "No: ottieni una copia riparata, il file originale resta com'è."],
    ],
  },
  "rimuovi-annotazioni-pdf": {
    h: "Togliere commenti e annotazioni da un PDF",
    see: ["sanitizza-pdf", "Vuoi togliere anche JavaScript, metadati e dati nascosti?"],
    intro: [
      "Un documento passato per una revisione si porta dietro note, commenti, evidenziazioni e disegni. Prima di inviare la versione finale conviene toglierli: con questo strumento vedi quante annotazioni di ogni tipo contiene il PDF e scegli quali eliminare.",
      "Puoi togliere separatamente commenti, evidenziazioni e disegni, link, campi dei moduli, file allegati alle pagine e altri elementi come video. I campi dei moduli vengono appiattiti: quello che c'è scritto resta sulla pagina.",
    ],
    uses: [
      "Inviare la versione finale di un contratto senza i commenti della revisione.",
      "Togliere evidenziazioni e appunti da una dispensa prima di condividerla.",
      "Eliminare link che non funzionano più da un documento.",
    ],
    faq: [
      ["Si può annullare?", "Il file originale non viene toccato: se cambi idea riparti da quello."],
    ],
  },
  "sanitizza-pdf": {
    h: "Ripulire un PDF prima di inviarlo",
    see: ["rimuovi-metadati", "Ti servono solo i metadati?"],
    intro: [
      "Oltre a quello che si vede, un PDF può contenere molte informazioni nascoste: JavaScript e azioni che partono all'apertura, file allegati, metadati con autore e programma usato, miniature delle pagine e dati privati dei programmi che l'hanno creato. Prima di pubblicare un documento o inviarlo all'esterno conviene toglierli.",
      "«Ripulisci PDF» rimuove queste parti lasciando il contenuto visibile delle pagine. Puoi scegliere di togliere anche link esterni, commenti, evidenziazioni e campi dei moduli.",
    ],
    uses: [
      "Pubblicare sul sito un documento senza dati interni dell'azienda.",
      "Rendere sicuro un PDF ricevuto prima di inoltrarlo.",
      "Togliere JavaScript da un file che un portale rifiuta.",
    ],
    faq: [
      ["Il testo nascosto sotto rettangoli neri viene tolto?", "No: per quello serve un vero oscuramento, che cancella il contenuto. Se il testo è solo coperto, resta selezionabile."],
    ],
  },
  "permessi-pdf": {
    h: "Limitare stampa e copia di un PDF, senza password",
    see: ["proteggi-pdf", "Vuoi impedire l'apertura con una password?"],
    intro: [
      "A volte non serve impedire l'apertura di un documento, ma solo scoraggiare la copia del testo, la modifica o la stampa: un listino da far consultare, una dispensa, una bozza. Con «Permessi PDF» il file si apre senza password, ma i lettori PDF più diffusi applicano i limiti che scegli.",
      "Puoi decidere separatamente stampa (anche solo in bassa qualità), copia, modifica, commenti, compilazione dei moduli e riorganizzazione delle pagine. Una password facoltativa ti permette di cambiare i permessi in seguito.",
    ],
    uses: [
      "Distribuire una dispensa o un listino impedendo la copia del testo.",
      "Inviare una bozza che non deve essere stampata.",
      "Bloccare la modifica di un modulo già compilato.",
    ],
    faq: [
      ["Posso togliere i permessi in seguito?", "Sì, con «Sblocca PDF»: non serve la password per i file che hanno solo limiti, perché il file si apre comunque."],
    ],
  },
  "estrai-allegati-pdf": {
    h: "Salvare gli allegati di un PDF",
    see: ["allegati-pdf", "Vuoi aggiungerne o toglierne?"],
    intro: [
      "Alcuni PDF contengono file allegati: fatture elettroniche con l'XML, report con i dati in Excel, documenti con le immagini originali. Non tutti i lettori li mostrano in modo evidente, e dal telefono spesso non si vedono affatto. Questo strumento li elenca e li salva con il loro nome originale.",
    ],
    uses: [
      "Recuperare il file XML allegato a una fattura PDF.",
      "Salvare i dati originali allegati a un report.",
      "Controllare cosa contiene un PDF ricevuto prima di inoltrarlo.",
    ],
    faq: [
      ["Sono sicuri i file allegati?", "Vengono salvati così come sono, senza aprirli. Se non ti fidi del mittente, non aprire file eseguibili o macro."],
    ],
  },
  "poster-pdf": {
    h: "Stampare un poster con una stampante normale",
    see: ["piu-pagine-per-foglio", "Vuoi l'opposto, più pagine su un foglio?"],
    intro: [
      "Una locandina, una mappa, uno schema o un disegno in grande formato si possono stampare anche con una stampante da casa: la pagina viene ingrandita e divisa su più fogli A4 o A3, da rifilare e incollare. Scegli quanti fogli in larghezza: l'altezza viene calcolata per mantenere le proporzioni e vedi subito la griglia sopra l'anteprima.",
      "La sovrapposizione ripete un bordo di ogni foglio sul successivo, così puoi incollarli senza spazi bianchi anche se la stampante non arriva al bordo. Ogni foglio ha un'etichetta (A1, A2, B1…) che indica dove va.",
    ],
    uses: [
      "Stampare una locandina o un cartellone per un evento.",
      "Ingrandire una mappa, una planimetria o uno schema per appenderlo.",
      "Creare un poster didattico per la classe.",
    ],
    faq: [
      ["Quanto viene grande?", "Lo vedi nella barra in basso: ad esempio 3 fogli A4 in larghezza fanno un poster di circa 60 cm."],
    ],
  },
  "unisci-in-una-pagina": {
    h: "Tutte le pagine in un'unica pagina lunga",
    intro: [
      "A volte un documento si legge meglio come una pagina continua: per leggerlo scorrendo sul telefono, inserirlo in una pagina web, stamparlo su un rotolo o confrontare le pagine affiancate. Questo strumento mette tutte le pagine una sotto l'altra, o una accanto all'altra, in un'unica pagina.",
      "Le pagine restano vettoriali, con testo selezionabile. Puoi aggiungere uno spazio e una linea tra le pagine per tenerle distinte.",
    ],
    uses: [
      "Leggere un documento scorrendo senza salti di pagina.",
      "Affiancare le pagine di una presentazione in un'unica immagine.",
      "Preparare un menu o un volantino lungo da pubblicare online.",
    ],
    faq: [
      ["Posso tornare alle pagine separate?", "Usa «Dividi pagine a metà» o «Ritaglia PDF» sulla pagina unica, oppure riparti dal file originale."],
    ],
  },
  "pdf-in-csv": {
    h: "Convertire le tabelle di un PDF in CSV",
    see: ["pdf-in-excel", "Preferisci un file Excel?"],
    intro: [
      "Il CSV è il formato più semplice per i dati in tabella: lo aprono Excel, LibreOffice, Google Fogli e qualsiasi programma o database. «Da PDF a CSV» ricostruisce le tabelle di un PDF e le salva in un file CSV, con il separatore e il formato dei numeri che preferisci.",
    ],
    uses: [
      "Importare in un gestionale i dati di un PDF.",
      "Caricare una tabella in Google Fogli o in un database.",
      "Elaborare i dati con uno script.",
    ],
    faq: [
      ["Excel apre il CSV con tutto in una colonna: perché?", "Excel in italiano si aspetta il punto e virgola come separatore: sceglilo prima di convertire."],
    ],
  },
  "pdf-in-png": {
    h: "Convertire un PDF in immagini PNG",
    see: ["pdf-in-jpg", "Ti servono JPG più leggeri?"],
    intro: [
      "Il PNG non perde qualità: è il formato ideale per pagine con testo, schemi, tabelle e grafica, che in JPG si rovinerebbero con macchie intorno ai caratteri. Ogni pagina diventa un'immagine PNG alla risoluzione che scegli.",
    ],
    uses: [
      "Inserire una pagina in una presentazione o in un documento.",
      "Pubblicare uno schema o una tabella come immagine.",
      "Condividere una pagina sui social mantenendo il testo nitido.",
    ],
    faq: [
      ["Che risoluzione scelgo?", "150 DPI va bene per lo schermo, 300 DPI per la stampa."],
    ],
  },
  "pdf-in-webp": {
    h: "Convertire un PDF in immagini WebP",
    see: ["pdf-in-jpg", "Ti servono JPG o PNG?"],
    intro: [
      "Il WebP è il formato di immagini pensato per il web: a parità di qualità i file sono più leggeri dei JPG e dei PNG, e le pagine si caricano più in fretta. Ogni pagina del PDF diventa un'immagine WebP pronta da pubblicare sul sito.",
    ],
    uses: [
      "Pubblicare le pagine di un catalogo o di un menu sul sito.",
      "Creare anteprime leggere di un documento.",
      "Inserire pagine in un blog o in un e-commerce.",
    ],
    faq: [
      ["Funziona su tutti i browser?", "Quasi tutti i browser recenti creano WebP. Se il tuo non può, ricevi delle immagini PNG."],
    ],
  },
  "markdown-in-pdf": {
    h: "Da Markdown a PDF impaginato",
    see: ["testo-in-pdf", "Hai solo testo semplice?"],
    intro: [
      "Il Markdown è il modo più rapido per scrivere testi formattati con una tastiera: # per i titoli, ** per il grassetto, - per gli elenchi. Lo usano programmatori, studenti e chi prende appunti con app come Obsidian o Notion. Questo strumento trasforma il testo Markdown in un PDF impaginato, con titoli, elenchi, tabelle, citazioni e link cliccabili.",
      "Scrivi o incolla il testo, oppure carica un file .md, e vedi l'anteprima mentre scrivi. Scegli carattere, dimensione, formato della pagina e margini.",
    ],
    uses: [
      "Trasformare appunti e note in un PDF da stampare o condividere.",
      "Esportare un README o una documentazione in PDF.",
      "Scrivere velocemente una lettera o un verbale formattato.",
    ],
    faq: [
      ["Le lettere accentate funzionano?", "Sì, tutte le lettere italiane ed europee. Caratteri di altre scritture o emoji non sono supportati dai caratteri standard del PDF."],
    ],
  },
  "csv-in-pdf": {
    h: "Trasformare un CSV in una tabella PDF",
    intro: [
      "Un file CSV aperto così com'è è difficile da leggere e da stampare. «Da CSV a PDF» lo impagina come una tabella ordinata, con l'intestazione ripetuta su ogni pagina, i numeri allineati a destra, il titolo e i numeri di pagina. Separatore e codifica vengono riconosciuti da soli.",
    ],
    uses: [
      "Stampare un elenco esportato da un gestionale.",
      "Inviare un report in un formato che non si può modificare per sbaglio.",
      "Allegare una tabella di dati a una relazione.",
    ],
    faq: [
      ["Le colonne sono tante: entrano nella pagina?", "Scegli l'orientamento orizzontale e un carattere più piccolo: le colonne vengono ridotte in proporzione al loro contenuto."],
    ],
  },
  "png-in-pdf": {
    h: "Convertire immagini PNG in PDF",
    see: ["jpg-in-pdf", "Hai anche foto JPG?"],
    intro: [
      "Screenshot, schemi e grafiche sono spesso in PNG. Con questo strumento li metti in un unico PDF, nell'ordine che vuoi, con il formato di pagina e i margini che preferisci. Le immagini PNG vengono inserite senza perdita di qualità, rispettando le trasparenze.",
    ],
    uses: [
      "Raccogliere una serie di screenshot in un documento.",
      "Inviare schemi e grafici come un unico file.",
      "Creare un PDF da immagini esportate da un programma di grafica.",
    ],
    faq: [
      ["Posso mischiare PNG e JPG?", "Sì: puoi aggiungere anche JPG e WebP nello stesso PDF."],
    ],
  },
  "webp-in-pdf": {
    h: "Convertire immagini WebP in PDF",
    intro: [
      "Molte immagini scaricate dal web sono in WebP, un formato leggero che però tanti programmi non aprono. Mettendole in un PDF le rendi leggibili ovunque e le puoi inviare tutte insieme, nell'ordine che vuoi.",
    ],
    uses: [
      "Salvare in PDF immagini scaricate da un sito.",
      "Raccogliere foto di prodotti in un unico documento.",
      "Inviare immagini WebP a chi non riesce ad aprirle.",
    ],
    faq: [
      ["Le immagini animate funzionano?", "Viene inserito solo il primo fotogramma."],
    ],
  },
  "svg-in-pdf": {
    h: "Convertire un SVG in PDF",
    intro: [
      "L'SVG è il formato dei disegni vettoriali: loghi, icone, schemi e illustrazioni. Lo aprono i browser ma non molti altri programmi. Questo strumento trasforma uno o più file SVG in un PDF con pagine della misura del disegno, inserito ad alta risoluzione così resta nitido anche in stampa.",
    ],
    uses: [
      "Inviare un logo o un'illustrazione a chi non sa aprire gli SVG.",
      "Stampare schemi e disegni tecnici esportati in SVG.",
      "Raccogliere più grafiche in un unico documento.",
    ],
    faq: [
      ["Le scritte nel disegno vengono mostrate bene?", "Se il disegno usa caratteri non installati sul tuo dispositivo, vengono sostituiti con caratteri simili. Per un risultato identico converti le scritte in tracciati nel programma di grafica."],
    ],
  },
  "oscura-pdf": {
    h: "Oscurare i dati personali in un PDF",
    see: ["sanitizza-pdf", "Vuoi togliere anche metadati, commenti e dati nascosti?"],
    intro: [
      "Prima di pubblicare un atto all'albo online, inviare una busta paga o allegare un documento a una domanda spesso bisogna nascondere nomi, codici fiscali, IBAN, indirizzi o numeri di telefono. Un rettangolo nero disegnato con Word o con un lettore PDF non basta: copre il testo ma lo lascia nel file, e chiunque può selezionarlo e copiarlo.",
      "«Oscura PDF» cancella davvero quello che copri. Puoi cercare parole e frasi, trovare in automatico codici fiscali, IBAN, email e numeri di telefono, controllare uno per uno i risultati e coprire altre zone a mano. Le pagine con zone oscurate diventano immagini con i riquadri neri impressi, e il resto del loro testo resta ricercabile.",
    ],
    uses: [
      "Pubblicare delibere e determine all'albo online senza i dati personali dei privati.",
      "Inviare una busta paga, un contratto o un ISEE mostrando solo i dati necessari.",
      "Diffondere una sentenza o un atto con i nomi delle parti oscurati.",
    ],
    faq: [
      ["Come verifico che l'oscuramento abbia funzionato?", "Apri il file e cerca con Ctrl+F uno dei dati oscurati, poi prova a selezionare e copiare la zona nera: non deve trovarsi né copiarsi niente."],
    ],
  },
  "annota-pdf": {
    h: "Annotare un PDF",
    intro: [
      "Correggere una bozza, segnare i punti importanti di un documento, aggiungere una nota a margine o indicare con una freccia dove firmare: con «Annota PDF» scrivi e disegni sulle pagine direttamente nel browser, dal computer o dal telefono.",
      "Hai a disposizione testo libero, evidenziatore, sottolineato, barrato, frecce, rettangoli, cerchi e immagini, in cinque colori. Le annotazioni diventano parte della pagina: si vedono uguali in ogni programma e in stampa.",
    ],
    uses: [
      "Correggere una bozza o una tesi e rimandarla con le note.",
      "Evidenziare le clausole importanti di un contratto.",
      "Indicare con una freccia dove firmare o cosa compilare.",
    ],
    faq: [
      ["Si può usare dal telefono?", "Sì: tocchi la pagina per scrivere e trascini con il dito per evidenziare o disegnare."],
    ],
  },
  "confronta-pdf": {
    h: "Confrontare due PDF",
    intro: [
      "Quando ricevi una nuova versione di un contratto, di un capitolato o di un regolamento, la domanda è sempre la stessa: cosa è cambiato? «Confronta PDF» mette le due versioni fianco a fianco e ti mostra le parole tolte in rosso e quelle aggiunte in verde.",
      "Oltre al testo vengono confrontate le pagine come immagini: le zone che cambiano, come una tabella, un logo o una firma, vengono contornate. Puoi scaricare un resoconto in PDF con l'elenco delle modifiche e le pagine con le differenze.",
    ],
    uses: [
      "Controllare cosa ha cambiato l'altra parte in un contratto.",
      "Verificare le differenze tra due versioni di un bando o di un capitolato.",
      "Ritrovare le correzioni fatte in una nuova versione di un documento.",
    ],
    faq: [
      ["I due PDF devono avere lo stesso numero di pagine?", "No: il testo viene confrontato su tutto il documento. Il confronto visivo mette a fianco le pagine con lo stesso numero."],
    ],
  },
  "crea-modulo-pdf": {
    h: "Creare un modulo PDF compilabile",
    see: ["compila-moduli-pdf", "Devi solo compilare un modulo?"],
    intro: [
      "Un modulo stampato si compila a penna; un modulo PDF compilabile si compila al computer o sul telefono, e chi lo riceve legge testi chiari. Con «Crea modulo PDF» trasformi qualsiasi PDF, per esempio un modulo esportato da Word, in un modulo con campi veri.",
      "Disegni sulla pagina campi di testo, anche su più righe, caselle di controllo, pulsanti di scelta (se ne può scegliere uno solo), menu a tendina con le voci che vuoi, campi per le date e uno spazio per la firma. Ogni campo ha un nome e può essere obbligatorio.",
      "Un campo di testo può accettare solo un certo contenuto: un numero (anche con minimo e massimo), un importo in euro, un'email, un telefono, un CAP, un codice fiscale, una partita IVA o un IBAN, con il controllo del carattere di verifica. I campi di calcolo fanno da soli somme, medie o una formula come «[Quantità] × [Prezzo]».",
    ],
    uses: [
      "Rendere compilabile il modulo di iscrizione di un'associazione, con la scelta socio ordinario o sostenitore.",
      "Preparare un modulo d'ordine che calcola da solo totale e IVA.",
      "Preparare una richiesta interna da firmare digitalmente.",
      "Trasformare una scheda cartacea in un PDF da mandare via email.",
    ],
    faq: [
      ["I campi funzionano in tutti i lettori PDF?", "Sì: sono campi standard (AcroForm), compilabili con Adobe Reader, i browser, le app dei telefoni e i lettori più diffusi. I controlli sul contenuto e i calcoli invece usano piccoli script, che alcuni lettori non eseguono: «Compila moduli» di FacilePDF li applica sempre."],
      ["Il modulo con calcoli e controlli è sicuro?", "Gli script vengono scritti da FacilePDF partendo da modelli fissi: nessuno può inserire codice proprio e non aprono siti né inviano dati. Alcuni filtri di posta e uffici pubblici però bloccano i PDF con script: per un modulo da mandare alla pubblica amministrazione, preferisci campi senza calcoli e controlli."],
      ["Il campo firma vale come firma digitale?", "Il campo firma è lo spazio dove chi riceve il modulo appone la firma digitale con Acrobat o con il programma della propria firma digitale. Con «Compila moduli» si può anche firmare a mano, ma la firma grafica non ha lo stesso valore legale."],
      ["Calcoli e controlli restano se converto il modulo in PDF/A?", "No: il formato PDF/A non ammette script. I valori scritti nei campi restano, i calcoli e i controlli no."],
    ],
  },
  "timbri-pdf": {
    h: "Mettere un timbro su un PDF",
    intro: [
      "Segnare una fattura come pagata, un documento come approvato o una pratica come ricevuta, con la data: «Timbri PDF» aggiunge alla pagina un timbro simile a quelli di gomma, senza stampare e riscansionare.",
      "Puoi scegliere tra Approvato, Pagato, Copia conforme, Ricevuto e Bozza, scrivere un testo libero o usare l'immagine del tuo timbro. Il timbro si mette dove vuoi e, se serve, su tutte le pagine.",
    ],
    uses: [
      "Segnare come pagate le fatture prima di archiviarle.",
      "Timbrare come «Ricevuto» con la data i documenti arrivati.",
      "Marcare come «Bozza» un documento ancora da approvare.",
    ],
    faq: [
      ["Posso usare il timbro della mia azienda?", "Sì: scegli «Immagine» e carica una foto o una scansione del timbro. Lo sfondo bianco diventa trasparente."],
    ],
  },
  "sovrapponi-pdf": {
    h: "Sovrapporre due PDF",
    intro: [
      "A volte due PDF vanno messi uno sull'altro: un modulo compilato sul suo modello, un disegno sopra una planimetria, una revisione sopra l'originale. «Sovrapponi PDF» disegna le pagine del secondo file sopra o sotto quelle del primo.",
      "Puoi mettere la prima pagina su tutte le pagine o procedere pagina per pagina, adattando la dimensione alla pagina o lasciandola com'è. Le pagine restano vettoriali: il testo si può ancora selezionare.",
    ],
    uses: [
      "Mettere un modulo compilato sopra il suo modello grafico.",
      "Sovrapporre un disegno a una planimetria.",
      "Aggiungere uno sfondo grafico preso da un altro PDF.",
    ],
    faq: [
      ["Che differenza c'è con «Carta intestata»?", "La carta intestata mette la stessa pagina su tutto il documento. Qui puoi sovrapporre anche pagina per pagina."],
    ],
  },
  "colore-testo-pdf": {
    h: "Cambiare il colore del testo di un PDF",
    intro: [
      "Documenti con il testo grigio chiaro, azzurro o colorato si leggono male e in stampa vengono sbiaditi. «Cambia colore del testo» rende tutto il testo nero, o del colore che scegli, lasciando com'erano linee, riquadri e immagini.",
      "Prima di salvare vedi l'anteprima di ogni pagina, prima e dopo. Funziona sui PDF con testo vero; nelle scansioni il testo fa parte dell'immagine e non cambia.",
    ],
    uses: [
      "Stampare in nero un documento scritto in grigio chiaro.",
      "Risparmiare inchiostro colorato stampando slide e dispense.",
      "Rendere più leggibile un PDF per chi vede poco.",
    ],
    faq: [
      ["Cambiano anche i colori dei titoli?", "Sì: tutto il testo prende il colore scelto, titoli compresi."],
    ],
  },
  "livelli-pdf": {
    h: "Gestire i livelli di un PDF",
    intro: [
      "I disegni tecnici esportati da programmi CAD, le mappe e alcuni file per la stampa sono divisi in livelli (layer): quote, arredi, impianti, testi, sfondi. Molti lettori PDF non li mostrano o li nascondono in un menu.",
      "«Livelli PDF» li elenca tutti con un'anteprima: puoi accenderli e spegnerli, salvare il file con i livelli spenti, oppure eliminarli insieme al loro contenuto, così il file si vede uguale ovunque.",
    ],
    uses: [
      "Stampare una planimetria senza quote o senza arredi.",
      "Mandare un disegno tecnico senza i livelli interni.",
      "Togliere da una mappa i livelli che non servono.",
    ],
    faq: [
      ["Perché il mio PDF non ha livelli?", "I livelli ci sono solo se il programma che ha creato il PDF li ha esportati, come fanno AutoCAD, QGIS o InDesign."],
    ],
  },
  "linearizza-pdf": {
    h: "Linearizzare un PDF per il web",
    see: ["comprimi-pdf", "Vuoi ridurre anche il peso del file?"],
    intro: [
      "Quando apri un PDF da un sito, il browser di solito deve scaricarlo tutto prima di mostrare la prima pagina. Con un PDF linearizzato invece la prima pagina compare subito e il resto arriva mentre leggi: con file grandi la differenza si nota.",
      "«Linearizza PDF» riordina le parti del file senza cambiare contenuto e qualità. Nei programmi PDF questa opzione si chiama anche «visualizzazione web veloce».",
    ],
    uses: [
      "Pubblicare cataloghi e manuali grandi sul sito.",
      "Far aprire più in fretta i PDF allegati alle pagine web.",
      "Soddisfare la richiesta di «PDF ottimizzati per il web».",
    ],
    faq: [
      ["Il file linearizzato si apre ovunque?", "Sì: è un PDF normale, i programmi che non sfruttano la linearizzazione lo aprono come sempre."],
    ],
  },
};
