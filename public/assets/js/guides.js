/* FacilePDF — guides. Body is trusted HTML written for the site; {{tool:slug}} becomes a link to that tool. */
window.PDFACILE_GUIDES = [
  {
    slug: "ridurre-pdf-sotto-1-mb",
    title: "Come ridurre un PDF sotto 1 MB (o sotto il limite di un portale)",
    short: "Tre passaggi per alleggerire un PDF troppo pesante per un portale, un'email o la PEC.",
    desc: "Come ridurre un PDF sotto 1 MB, 2 MB o 5 MB gratis: comprimere, togliere pagine inutili e dividere il file, anche dal telefono.",
    date: "2026-11-30",
    tools: ["comprimi-pdf", "dividi-pdf", "organizza-pdf"],
    body: `
<p>Molti portali (iscrizioni universitarie, concorsi pubblici, servizi della pubblica amministrazione) accettano allegati di pochi MB, a volte 1 o 2 MB per file. Se il tuo PDF è più pesante, puoi quasi sempre ridurlo senza programmi da installare.</p>
<h2>1. Comprimi il PDF</h2>
<p>Apri {{tool:comprimi-pdf}} e scegli il file.</p>
<ul>
<li><strong>Leggera:</strong> non cambia l'aspetto e lascia il testo selezionabile. Funziona bene sui PDF creati al computer (Word, fatture, documenti esportati).</li>
<li><strong>Media:</strong> trasforma le pagine in immagini a 130 dpi. È la scelta giusta per le <strong>scansioni</strong>, che di solito pesano molto: spesso il peso scende di oltre la metà.</li>
<li><strong>Forte:</strong> immagini a 96 dpi, il file più leggero. Il testo resta leggibile sullo schermo, meno adatto alla stampa.</li>
</ul>
<p>Alla fine FacilePDF mostra il peso prima e dopo: se sei ancora sopra il limite, prova il livello successivo.</p>
<h2>2. Togli le pagine che non servono</h2>
<p>Pagine bianche, copertine, istruzioni del modulo: ogni pagina in meno è peso in meno. Con {{tool:organizza-pdf}} le elimini con un tocco prima di comprimere.</p>
<h2>3. Se non basta, dividi il file</h2>
<p>Se il portale permette più allegati, con {{tool:dividi-pdf}} spezzi il documento in due o più parti, ad esempio «1-5» e «6-10».</p>
<h2>Consigli per le scansioni</h2>
<ul>
<li>Scansiona a 150–200 dpi invece che a 300 o 600: per un documento da leggere a schermo basta.</li>
<li>Scansiona in bianco e nero o in scala di grigi se il colore non serve.</li>
<li>Conserva sempre l'originale: la compressione «Media» e «Forte» non si può annullare.</li>
</ul>
<p>Tutto avviene nel browser: il documento non viene caricato su nessun server, anche se contiene dati personali.</p>`,
  },
  {
    slug: "unire-pdf-dal-telefono",
    title: "Come unire PDF dal telefono, su Android e iPhone",
    short: "Unire più PDF in uno direttamente dallo smartphone, senza installare app.",
    desc: "Come unire più PDF in un unico file dal telefono Android o iPhone, gratis e senza installare app: passo per passo.",
    date: "2026-11-30",
    tools: ["unisci-pdf", "comprimi-pdf", "jpg-in-pdf"],
    body: `
<p>Non serve un computer per unire più PDF: basta il browser del telefono.</p>
<h2>Passo per passo</h2>
<ol>
<li>Apri {{tool:unisci-pdf}} con Chrome (Android) o Safari (iPhone).</li>
<li>Tocca <strong>«Scegli i file»</strong> e seleziona i PDF: puoi prenderli da Download, dall'app File, da Google Drive o iCloud Drive. Tieni premuto per selezionarne più di uno.</li>
<li>Per cambiare l'ordine, <strong>tieni premuta una scheda</strong> per un attimo e trascinala. Con «Aggiungi PDF» ne aggiungi altri.</li>
<li>Tocca <strong>«Unisci PDF»</strong> e poi <strong>«Scarica»</strong>. Su Android il file finisce in Download; su iPhone puoi salvarlo in File o condividerlo.</li>
</ol>
<h2>Hai delle foto invece dei PDF?</h2>
<p>Se i documenti sono foto (ad esempio la carta d'identità fronte e retro), usa {{tool:jpg-in-pdf}}: crea un PDF dalle immagini, che poi puoi unire agli altri.</p>
<h2>Il file unito è troppo pesante?</h2>
<p>Dalla schermata del risultato tocca «Comprimi PDF» in «Continua con questo file»: il PDF passa allo strumento di compressione senza doverlo scaricare e ricaricare.</p>
<h2>Usarlo come un'app</h2>
<p>Su Android, in Chrome apri il menu ⋮ e scegli «Installa app» o «Aggiungi a schermata Home». FacilePDF comparirà tra le app e anche nel menu «Condividi» quando condividi un PDF.</p>`,
  },
  {
    slug: "inviare-documenti-pesanti-pec",
    title: "Come inviare documenti pesanti via PEC",
    short: "Cosa fare quando gli allegati superano il limite della PEC.",
    desc: "Allegati troppo grandi per la PEC? Come comprimere, unire o dividere i PDF per rispettare il limite del tuo gestore, gratis e senza caricare i file.",
    date: "2026-11-30",
    tools: ["comprimi-pdf", "unisci-pdf", "dividi-pdf"],
    body: `
<p>Ogni gestore di posta certificata fissa un limite alla dimensione dei messaggi, allegati compresi, e anche il gestore del destinatario può averne uno. Il limite varia da gestore a gestore: controlla quello del tuo nelle condizioni del servizio. Se gli allegati sono troppi o troppo pesanti, ecco come fare.</p>
<h2>1. Comprimi gli allegati</h2>
<p>Le scansioni sono quasi sempre la causa del peso eccessivo. Passale a {{tool:comprimi-pdf}}: per un documento creato al computer usa «Leggera», per una scansione «Media».</p>
<h2>2. Unisci i documenti in un solo PDF</h2>
<p>Molti uffici preferiscono ricevere un unico file ordinato invece di dieci allegati. Con {{tool:unisci-pdf}} li metti in ordine e li unisci; poi comprimi il risultato con «Continua con questo file».</p>
<h2>3. Dividi in più messaggi</h2>
<p>Se anche dopo la compressione il totale supera il limite, con {{tool:dividi-pdf}} spezza il documento e invia più PEC numerate («parte 1 di 2», «parte 2 di 2»), indicandolo nell'oggetto.</p>
<h2>Attenzione</h2>
<ul>
<li>Alcuni procedimenti richiedono documenti con firma digitale: comprimere o modificare un PDF firmato digitalmente <strong>invalida la firma</strong>. In quel caso chiedi a chi ha firmato un file più leggero, o invia il file originale.</li>
<li>Conserva sempre gli originali.</li>
</ul>`,
  },
  {
    slug: "scansionare-documento-telefono-pdf",
    title: "Come scansionare un documento con il telefono e trasformarlo in PDF",
    short: "Dalla foto al PDF pronto da inviare, con gli strumenti che hai già sul telefono.",
    desc: "Come scansionare un documento con il telefono Android o iPhone e trasformarlo in PDF gratis: app già installate, consigli per foto nitide e conversione in PDF.",
    date: "2026-11-30",
    tools: ["jpg-in-pdf", "comprimi-pdf", "unisci-pdf"],
    body: `
<p>Per digitalizzare un documento non serve uno scanner: il telefono basta e avanza.</p>
<h2>Con le app già installate</h2>
<ul>
<li><strong>Android:</strong> nell'app Google Drive tocca il pulsante «+» e scegli «Scansiona». Su molti telefoni la funzione è anche nell'app Fotocamera o in «Files by Google».</li>
<li><strong>iPhone:</strong> nell'app Note crea una nota, tocca l'icona della fotocamera e scegli «Scansiona documenti». La stessa funzione è nell'app File.</li>
</ul>
<p>Queste app creano già un PDF raddrizzato e ritagliato.</p>
<h2>Se hai delle semplici foto</h2>
<p>Se hai fotografato il documento con la fotocamera normale, apri {{tool:jpg-in-pdf}}, scegli le foto dalla galleria, mettile in ordine e scegli il formato A4: ottieni un PDF pronto da inviare. Le foto vengono raddrizzate secondo l'orientamento con cui le hai scattate.</p>
<h2>Consigli per una scansione leggibile</h2>
<ul>
<li>Appoggia il foglio su un piano scuro e uniforme, con buona luce e senza ombre.</li>
<li>Tieni il telefono parallelo al foglio.</li>
<li>Per i documenti con fronte e retro (carta d'identità, tessera sanitaria) fotografa entrambi i lati e mettili nello stesso PDF.</li>
</ul>
<h2>Il PDF è troppo pesante?</h2>
<p>Le foto del telefono sono grandi: passa il PDF a {{tool:comprimi-pdf}} con il livello «Media».</p>`,
  },
  {
    slug: "firma-grafica-o-digitale",
    title: "Firma grafica o firma digitale: che differenza c'è",
    short: "Quando basta firmare un PDF con la tua firma disegnata e quando serve la firma digitale.",
    desc: "Differenza tra firma grafica e firma digitale qualificata su un PDF: quando basta disegnare la firma e quando serve una firma digitale, CAdES o PAdES.",
    date: "2026-11-30",
    tools: ["firma-pdf", "compila-moduli-pdf", "proteggi-pdf"],
    body: `
<p>«Firmare un PDF» può voler dire due cose molto diverse.</p>
<h2>La firma grafica</h2>
<p>È l'immagine della tua firma inserita nel documento: disegnata col dito, scritta o presa da una foto. È quello che fa {{tool:firma-pdf}}. Ha lo stesso valore di un foglio firmato a mano e poi scansionato, e va bene per molti usi quotidiani: moduli interni, deleghe informali, liberatorie, preventivi, comunicazioni tra privati, quando chi riceve il documento lo accetta.</p>
<h2>La firma digitale qualificata</h2>
<p>È una firma elettronica basata su un certificato rilasciato da un ente certificatore e su un dispositivo personale (smart card, chiavetta o firma remota). Garantisce chi ha firmato e che il documento non è stato modificato dopo la firma. I formati più comuni sono <strong>CAdES</strong> (file .p7m) e <strong>PAdES</strong> (PDF firmato).</p>
<p>È richiesta per molti atti e pratiche con la pubblica amministrazione, contratti per cui la legge prevede la forma scritta, bilanci e documenti societari.</p>
<h2>Come capire quale serve</h2>
<ul>
<li>Se il bando, il portale o l'ufficio scrive «firmato digitalmente», serve la firma digitale.</li>
<li>Se chiede di «stampare, firmare e scansionare», di solito la firma grafica è equivalente, ma in caso di dubbio chiedi.</li>
<li>Non modificare (comprimere, unire, aggiungere firme grafiche) un PDF già firmato digitalmente: la firma digitale risulterebbe non valida.</li>
</ul>
<p>Prima di firmare, puoi compilare i campi del modulo con {{tool:compila-moduli-pdf}}; dopo, se il documento contiene dati riservati, puoi proteggerlo con {{tool:proteggi-pdf}}.</p>`,
  },
  {
    slug: "convertire-pdf-in-word",
    title: "Come convertire un PDF in Word gratis",
    short: "Recuperare il testo di un PDF in un documento Word modificabile, anche da una scansione.",
    desc: "Come convertire un PDF in Word gratis e senza registrazione: PDF digitali e scansioni, cosa viene mantenuto e come ottenere il risultato migliore.",
    date: "2026-11-30",
    tools: ["pdf-in-word", "ocr-pdf", "pdf-in-testo"],
    body: `
<p>Convertire un PDF in Word serve quando devi modificare un testo ricevuto in PDF. Il procedimento dipende da che tipo di PDF hai.</p>
<h2>PDF digitale (creato al computer)</h2>
<p>Se nel PDF puoi selezionare il testo, è un PDF digitale. Apri {{tool:pdf-in-word}}, scegli il file e premi «Converti in Word»: ottieni un file .docx con testo, titoli e paragrafi, che apri con Word, Google Documenti o LibreOffice.</p>
<h2>PDF scansionato o foto</h2>
<p>Se il testo non si seleziona, il PDF è un'immagine. Serve prima il riconoscimento del testo:</p>
<ol>
<li>Apri {{tool:ocr-pdf}}, scegli il file e la lingua, e crea il «PDF ricercabile».</li>
<li>Dalla schermata del risultato tocca «Da PDF a Word» in «Continua con questo file».</li>
</ol>
<h2>Cosa viene mantenuto</h2>
<ul>
<li><strong>Sì:</strong> testo, paragrafi, titoli (in grassetto), una pagina Word per ogni pagina del PDF.</li>
<li><strong>No:</strong> colonne, tabelle complesse, immagini e grafica. Per quei documenti conviene copiare a mano le parti necessarie.</li>
</ul>
<h2>Ti serve solo il testo?</h2>
<p>Usa {{tool:pdf-in-testo}}: estrae tutto in un file .txt, con un'anteprima prima di scaricare.</p>
<p>Come sempre su FacilePDF, il documento non viene caricato su nessun server.</p>`,
  },
  {
    slug: "aprire-foto-heic-iphone",
    title: "Foto HEIC dell'iPhone: come aprirle e convertirle in JPG o PDF",
    short: "Perché le foto dell'iPhone non si aprono ovunque e come convertirle in pochi secondi.",
    desc: "Cosa sono le foto HEIC dell'iPhone, perché molti siti non le accettano e come convertirle gratis in JPG o PDF, anche tante insieme.",
    date: "2026-11-30",
    tools: ["heic-in-jpg", "heic-in-pdf", "comprimi-pdf"],
    body: `
<p>Dal 2017 l'iPhone salva le foto in formato <strong>HEIC</strong> (o HEIF): a parità di qualità occupano circa la metà dello spazio di un JPG. Il problema è che molti portali, programmi e computer Windows non le aprono.</p>
<h2>Convertire in JPG</h2>
<p>Apri {{tool:heic-in-jpg}}, scegli le foto (anche tante insieme) e premi «Converti in JPG». Le scarichi una per una o tutte in un archivio ZIP.</p>
<h2>Creare un PDF</h2>
<p>Se devi inviare documenti fotografati (carta d'identità, ricevute, certificati), con {{tool:heic-in-pdf}} metti le foto in ordine e crei un unico PDF in formato A4. Se è troppo pesante, passalo a {{tool:comprimi-pdf}}.</p>
<h2>Evitare il problema in futuro</h2>
<p>Sull'iPhone puoi far salvare le nuove foto direttamente in JPG: <strong>Impostazioni → Fotocamera → Formati → Più compatibile</strong>. Le foto occuperanno più spazio. In alternativa, in <strong>Impostazioni → Foto</strong>, la voce «Trasferisci su Mac o PC → Automatico» converte le foto quando le copi sul computer col cavo.</p>`,
  },
  {
    slug: "siti-pdf-online-sono-sicuri",
    title: "I siti per modificare PDF online sono sicuri? Cosa controllare prima di caricare un documento",
    short: "Upload o elaborazione nel browser: cosa succede ai tuoi file e come scegliere uno strumento sicuro.",
    desc: "I siti PDF online sono sicuri? Cosa succede ai documenti caricati, cosa controllare prima di usarli e come lavorare sui PDF senza caricarli.",
    date: "2026-12-05",
    tools: ["unisci-pdf", "comprimi-pdf", "proteggi-pdf"],
    body: `
<p>Unire, comprimere o firmare un PDF online è comodo. Ma quando il documento è una busta paga, un contratto o la copia della carta d'identità, è giusto chiedersi: <strong>dove finisce il mio file?</strong></p>
<h2>Due modi di funzionare</h2>
<ul>
<li><strong>Con caricamento (upload):</strong> il file viene inviato ai server del servizio, elaborato lì e poi rispedito a te. È il modo in cui funziona la maggior parte dei siti. Il servizio può essere serio e cancellare i file dopo qualche ora, ma per un certo tempo il tuo documento si trova su un computer di qualcun altro.</li>
<li><strong>Nel browser (senza caricamento):</strong> l'elaborazione avviene sul tuo telefono o computer, dentro la pagina web. Il file non viaggia su Internet. È il modo in cui funziona FacilePDF.</li>
</ul>
<h2>Cosa controllare prima di usare un sito PDF</h2>
<ol>
<li><strong>Il file viene caricato?</strong> Cerca nella pagina frasi come «i file vengono elaborati sui nostri server» o, al contrario, «nel browser», «senza upload».</li>
<li><strong>Per quanto tempo viene conservato?</strong> Se il sito carica i file, l'informativa privacy dovrebbe dire dopo quanto li cancella.</li>
<li><strong>Dove si trovano i server?</strong> Per i dati personali conta se sono nell'Unione Europea.</li>
<li><strong>La connessione è protetta?</strong> L'indirizzo deve iniziare con https:// e mostrare il lucchetto.</li>
<li><strong>Chi gestisce il sito?</strong> Un sito serio ha pagine di contatti, termini d'uso e privacy.</li>
</ol>
<h2>La prova della modalità aereo</h2>
<p>Un modo semplice per capire se uno strumento lavora davvero nel browser: apri la pagina, attiva la modalità aereo e prova a usarlo. Se funziona, il file non sta andando da nessuna parte. Con {{tool:unisci-pdf}} e {{tool:comprimi-pdf}} puoi provarlo subito.</p>
<h2>Consigli per i documenti più delicati</h2>
<ul>
<li>Preferisci strumenti che lavorano nel browser.</li>
<li>Prima di inviare un documento riservato via email, proteggilo con {{tool:proteggi-pdf}} e comunica la password per un'altra strada.</li>
<li>Sulle copie dei documenti d'identità aggiungi una filigrana con lo scopo («solo per…»), così sono più difficili da riutilizzare.</li>
</ul>`,
  },
  {
    slug: "pdf-senza-caricarlo-online",
    title: "Come unire, comprimere o firmare un PDF senza caricarlo online",
    short: "Lavorare sui PDF in modo privato, dal telefono o dal computer, senza inviare i file a nessun server.",
    desc: "Come unire, comprimere, firmare o convertire un PDF senza caricarlo su Internet: strumenti che lavorano nel browser, anche offline, gratis.",
    date: "2026-12-05",
    tools: ["unisci-pdf", "firma-pdf", "comprimi-pdf"],
    body: `
<p>Puoi modificare un PDF senza inviarlo a nessun server, con strumenti che lavorano direttamente nel browser. Ecco come fare le operazioni più comuni.</p>
<h2>Unire più PDF</h2>
<p>Apri {{tool:unisci-pdf}}, scegli i file, trascinali nell'ordine giusto e scarica il risultato. I file restano sul tuo dispositivo.</p>
<h2>Comprimere un PDF troppo pesante</h2>
<p>Con {{tool:comprimi-pdf}} scegli il livello: «Leggera» mantiene il documento identico, «Media» e «Forte» riducono molto il peso delle scansioni.</p>
<h2>Firmare un documento</h2>
<p>Con {{tool:firma-pdf}} disegni la firma col dito o col mouse e la posizioni sulla pagina. È il caso in cui la privacy conta di più: i documenti da firmare sono spesso riservati.</p>
<h2>Funziona anche offline</h2>
<p>Dopo la prima visita, gli strumenti principali funzionano anche senza connessione. Puoi provarlo: attiva la modalità aereo e usa lo strumento. Su Android puoi anche installare FacilePDF come app dal menu di Chrome, per averlo sempre a portata di mano.</p>
<h2>E le conversioni?</h2>
<p>Anche convertire un PDF in Word, estrarre il testo, riconoscere il testo di una scansione (OCR) o trasformare le foto dell'iPhone in PDF avviene nel browser. Trovi tutti gli strumenti nella <a href="/">home</a>.</p>`,
  },
];
