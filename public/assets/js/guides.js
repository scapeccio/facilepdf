/* FacilePDF — guides. Body is trusted HTML written for the site; {{tool:slug}} becomes a link to that tool. */
window.PDFACILE_GUIDES = [
  {
    slug: "eliminare-pagine-pdf",
    title: "Come eliminare pagine da un PDF (anche dal telefono)",
    short: "Togliere pagine bianche, copertine e allegati inutili da un PDF, dal computer o dal telefono.",
    desc: "Come eliminare una o più pagine da un PDF gratis, dal computer o dal telefono, senza caricarlo online: pagine scelte con un click o un tocco, intervalli, pagine pari o dispari, pagine bianche di una scansione, e cosa controllare prima di inviare il file.",
    date: "2026-12-21",
    tools: ["elimina-pagine", "comprimi-pdf", "segnalibri-pdf"],
    body: `
<p>Hai un PDF con una copertina che non serve, la scansione ha un retro bianco ogni due pagine, la bolletta ha tre pagine di condizioni generali che vuoi togliere, oppure in un documento ci sono pagine che non vuoi mandare a chi lo riceve. Togliere quelle pagine richiede meno di un minuto, anche dal telefono, e non serve installare niente.</p>
<h2>Eliminare le pagine, passo per passo</h2>
<ol>
<li><strong>Apri {{tool:elimina-pagine}}</strong> e seleziona il PDF. Il file non viene caricato su nessun server, rimangono nel tuo browser: le pagine vengono tolte nel tuo browser, quindi puoi farlo anche con documenti riservati.</li>
<li><strong>Segna le pagine da togliere.</strong> Tocca o clicca sulle miniature delle pagine che vuoi eliminare: vengono segnate come «da eliminare». Tocca o clicca di nuovo per deselezionarle.</li>
<li><strong>Oppure scrivi i numeri.</strong> Nel campo «Numeri di pagina» puoi scrivere pagine singole e intervalli separati da virgole, per esempio <code>1, 4, 10-12</code>. Le miniature selezionate si aggiornano mentre scrivi.</li>
<li><strong>Premi «Elimina pagine»</strong> e scarica il nuovo PDF. Il file si chiama come l'originale con <code>_ridotto</code> in fondo.</li>
</ol>
<p>Le pagine che restano sono copiate senza modifiche: il testo resta selezionabile e ricercabile e le immagini non perdono qualità.</p>
<h2>Prima di inviare il file tre controlli</h2>
<ul>
<li><strong>Apri il PDF che hai scaricato</strong> e scorrilo tutto: controlla che non manchi una pagina che serviva e che l'ordine sia giusto. Se hai sbagliato, l'originale è ancora lì: rifai l'operazione da capo.</li>
<li><strong>Controlla il peso.</strong> Togliendo pagine il file di solito pesa meno, ma non sempre di molto: immagini e caratteri usati in più pagine restano. Se il portale o la PEC ha un limite, passa il risultato a {{tool:comprimi-pdf}} con «Continua con questo file», senza scaricarlo e ricaricarlo.</li>
<li><strong>Segnalibri e indice.</strong> Se il PDF aveva i segnalibri (l'indice cliccabile nel pannello laterale del lettore), il nuovo file non li ha più, perché rimandavano anche a pagine che non ci sono. Se ti servono, ricreali con {{tool:segnalibri-pdf}}.</li>
</ul>
<h2>Domande frequenti</h2>
<h3>Funziona dal telefono?</h3>
<p>Sì, con Chrome su Android e Safari su iPhone. Tocca le miniature per segnare le pagine; con documenti lunghi è più comodo scrivere i numeri. Su Android il file finisce in Download, su iPhone puoi salvarlo in File o condividerlo.</p>
<h3>Le firme e i timbri restano?</h3>
<p>Sì, sulle pagine che tieni: sono parte della pagina e vengono copiati con lei. Attenzione invece ai documenti con <strong>firma digitale</strong> (PDF firmati con un certificato, per esempio con la firma digitale PAdES): qualsiasi modifica, anche togliere una pagina, rende la firma non più valida. Se il documento deve restare firmato digitalmente, chiedi a chi l'ha firmato una versione senza quelle pagine.</p>`,
  },
  {
    slug: "oscurare-dati-personali-pdf",
    title: "Come oscurare i dati personali in un PDF prima di pubblicarlo o inviarlo",
    short: "Perché un rettangolo nero fatto con Word non basta, e come cancellare davvero nomi, codici fiscali e IBAN da un PDF.",
    desc: "Come oscurare davvero i dati personali in un PDF prima di pubblicarlo all'albo online o inviarlo: perché i rettangoli neri di Word lasciano il testo copiabile, come trovare codici fiscali, IBAN, email e telefoni e come controllare il risultato.",
    date: "2026-12-06",
    tools: ["oscura-pdf", "ocr-pdf", "sanitizza-pdf", "rimuovi-metadati"],
    body: `
<p>Prima di pubblicare una delibera all'albo online, depositare un atto, mandare una busta paga al commercialista o allegare un documento a una domanda, spesso bisogna <strong>nascondere alcuni dati</strong>: nomi, codici fiscali, indirizzi, IBAN, numeri di telefono, dati sanitari. Sembra semplice, ma è uno dei punti in cui si sbaglia più spesso: molti documenti pubblicati online hanno rettangoli neri che non nascondono niente.</p>
<h2>Perché il rettangolo nero di Word non basta</h2>
<p>Quando disegni un rettangolo nero con Word, con un programma di grafica o con lo strumento «forme» di un lettore PDF, il rettangolo viene <strong>appoggiato sopra il testo</strong>. Il testo resta nel file, intatto. Chiunque può:</p>
<ul>
<li>selezionare la zona coperta e <strong>copiarla</strong> in un altro programma;</li>
<li>cercare il nome con <strong>Ctrl+F</strong> e trovarlo;</li>
<li>aprire il PDF con un editor e <strong>spostare il rettangolo</strong>;</li>
<li>leggere il testo con un programma di <strong>sintesi vocale</strong> o con un motore di ricerca che indicizza il file.</li>
</ul>
<p>Lo stesso vale per l'evidenziatore impostato sul nero e per il testo colorato di bianco. Anche il trucco di stampare il documento e riscansionarlo funziona, ma è lento, peggiora la qualità e rende il documento non più ricercabile.</p>
<h2>Cosa significa oscurare davvero</h2>
<p>Oscurare (in inglese <em>redaction</em>) significa <strong>cancellare il contenuto</strong> sotto la zona, non solo coprirlo. {{tool:oscura-pdf}} lo fa così: ogni pagina che contiene almeno una zona oscurata viene ricreata come immagine con i riquadri neri già impressi, quindi quello che c'era sotto non esiste più nel file. Il resto del testo della pagina viene rimesso come livello invisibile, così il documento resta ricercabile e copiabile, tranne le parti oscurate.</p>
<h2>Oscurare un PDF, passo per passo</h2>
<ol>
<li><strong>Apri {{tool:oscura-pdf}}</strong> e scegli il PDF. Il file non viene caricato su nessun server: tutto avviene nel tuo browser.</li>
<li><strong>Cerca i dati da nascondere.</strong> Nel pannello puoi scrivere parole o frasi (per esempio un cognome e un indirizzo, separati da virgola) e attivare la ricerca automatica di <strong>codici fiscali</strong>, <strong>IBAN</strong> (controllati con le cifre di verifica), <strong>indirizzi email</strong> e <strong>numeri di telefono</strong>.</li>
<li><strong>Controlla i risultati.</strong> Ogni risultato ha la sua casella: togli la spunta a quelli che devono restare visibili, per esempio il codice fiscale dell'ente che pubblica.</li>
<li><strong>Copri a mano il resto.</strong> Trascina sulla pagina per coprire firme, timbri, fotografie, tabelle o qualunque zona. I riquadri si spostano e si allargano.</li>
<li><strong>Premi «Oscura PDF»</strong> e scarica il file che finisce con <code>_oscurato.pdf</code>.</li>
</ol>
<h2>Le scansioni</h2>
<p>In una scansione il testo è un'immagine: la ricerca automatica non trova niente perché non c'è testo da cercare. Hai due possibilità: coprire le zone a mano, oppure passare prima il documento in {{tool:ocr-pdf}}, salvare il PDF ricercabile e poi cercare i dati in quello. Controlla comunque a occhio: il riconoscimento del testo può sbagliare qualche carattere.</p>
<h2>Albo online, atti e privacy</h2>
<p>Per gli atti pubblicati sul web dalla pubblica amministrazione (albo pretorio online, amministrazione trasparente) il principio è quello della <strong>minimizzazione</strong>: si pubblicano solo i dati personali necessari allo scopo. Le linee guida del Garante per la protezione dei dati personali sulla pubblicazione di atti sul web chiedono in particolare di non diffondere dati sanitari e dati che rivelano situazioni di disagio economico o sociale, e di valutare caso per caso nomi, indirizzi e codici fiscali dei privati citati negli atti.</p>
<p>Qualche situazione tipica:</p>
<ul>
<li><strong>delibere e determine</strong> con nomi di beneficiari di contributi, assegnatari, dipendenti;</li>
<li><strong>sentenze e atti giudiziari</strong> da diffondere con i nomi delle parti sostituiti da «omissis»;</li>
<li><strong>documenti da allegare</strong> a una domanda, come buste paga, contratti d'affitto, ISEE, in cui servono solo alcune informazioni;</li>
<li><strong>offerte e preventivi</strong> da condividere senza i prezzi o i dati di altri clienti.</li>
</ul>
<p>Per un atto da pubblicare, conviene preparare una versione apposita e conservare l'originale integro.</p>
<h2>Controlla il risultato</h2>
<p>Dopo l'oscuramento, apri il file e fai tre prove:</p>
<ol>
<li><strong>Cerca</strong> con Ctrl+F uno dei dati oscurati: non deve trovare niente.</li>
<li><strong>Seleziona</strong> la zona nera e prova a copiarla: non deve copiarsi niente.</li>
<li><strong>Guarda le proprietà del file</strong> (titolo, autore, oggetto): a volte contengono un nome. Per toglierle usa {{tool:rimuovi-metadati}}, o {{tool:sanitizza-pdf}} per togliere anche allegati, commenti e dati nascosti.</li>
</ol>
<p>Ricorda anche i <strong>segnalibri</strong> e il <strong>nome del file</strong>: un documento chiamato «DOC-Ricorso-Cognome.pdf» rivela già quello che hai oscurato dentro.</p>
`,
  },
  {
    slug: "tesi-in-pdfa",
    title: "Come convertire la tesi in PDF/A (e i documenti per concorsi e PA)",
    short: "Cos'è il PDF/A, perché l'università lo chiede per la tesi e come ottenerlo gratis, anche per i bandi pubblici.",
    desc: "Come convertire la tesi di laurea in PDF/A gratis e senza caricarla online: cos'è il PDF/A, quale versione scegliere, gli errori da evitare e i documenti per concorsi e pubblica amministrazione.",
    date: "2026-12-06",
    tools: ["pdf-in-pdfa", "unisci-pdf", "comprimi-pdf", "ocr-pdf"],
    body: `
<p>Molte università chiedono di caricare la tesi di laurea in <strong>PDF/A</strong>, e lo stesso formato compare sempre più spesso nei bandi dei concorsi pubblici e nelle istanze alla pubblica amministrazione. Non è un formato diverso dal PDF: è un PDF con alcune regole in più, che garantiscono che il file si possa aprire e mostrare uguale anche tra molti anni.</p>
<h2>Cos'è il PDF/A</h2>
<p>Il PDF/A è uno standard internazionale (ISO 19005) per l'archiviazione a lungo termine. Rispetto a un PDF normale:</p>
<ul>
<li><strong>tutti i caratteri sono incorporati</strong> nel file, così il testo appare identico su qualsiasi computer;</li>
<li>i colori hanno un <strong>profilo dichiarato</strong>, così non cambiano da uno schermo all'altro;</li>
<li>il file contiene i <strong>metadati</strong> (titolo, autore, date) in un formato standard;</li>
<li><strong>non sono ammessi</strong> JavaScript, audio e video, contenuti esterni, file allegati e password.</li>
</ul>
<p>Le versioni più usate sono PDF/A-1b, PDF/A-2b e PDF/A-3b. La lettera «b» indica la conformità di base, quella che garantisce l'aspetto visivo: è il livello richiesto quasi sempre. FacilePDF crea <strong>PDF/A-2b</strong>, la versione più diffusa oggi.</p>
<h2>Convertire la tesi in PDF/A, passo per passo</h2>
<ol>
<li><strong>Completa prima la tesi.</strong> Unisci frontespizio, capitoli e allegati con {{tool:unisci-pdf}}, aggiungi i numeri di pagina e i segnalibri: la conversione in PDF/A va fatta per ultima, perché molti programmi tolgono la conformità quando salvano di nuovo il file.</li>
<li><strong>Apri {{tool:pdf-in-pdfa}}</strong> e scegli il file. L'analisi ti dice subito cosa va sistemato: caratteri non incorporati, JavaScript, allegati, moduli.</li>
<li><strong>Se i caratteri sono tutti incorporati</strong> (succede quasi sempre con le tesi esportate da Word, LibreOffice o LaTeX), la conversione mantiene testo e grafica vettoriali: il file resta identico e leggero.</li>
<li><strong>Se mancano dei caratteri</strong>, le pagine vengono ricreate come immagini nitide con il testo originale nascosto sotto: la tesi resta ricercabile e il testo si può copiare. A 200 dpi la qualità è ottima anche in stampa.</li>
<li><strong>Scarica il file</strong> che finisce con <code>_pdfa.pdf</code> e caricalo sul portale.</li>
</ol>
<p>La tesi non viene caricata su nessun server: la conversione avviene nel tuo browser, anche se il documento è lungo centinaia di pagine.</p>
<h2>Esportare direttamente in PDF/A da Word o LibreOffice</h2>
<p>Se hai ancora il file originale, puoi anche esportare direttamente in PDF/A:</p>
<ul>
<li><strong>Word</strong> (Windows): <em>File › Salva con nome › PDF › Opzioni</em> e spunta «Conforme a PDF/A».</li>
<li><strong>LibreOffice</strong>: <em>File › Esporta come › Esporta come PDF</em> e spunta «Archivio (PDF/A, ISO 19005)».</li>
<li><strong>LaTeX</strong>: il pacchetto <code>pdfx</code> con l'opzione <code>a-2b</code>.</li>
</ul>
<p>Se poi unisci o modifichi il file con altri programmi, riconvertilo in PDF/A alla fine.</p>
<h2>Concorsi pubblici e pubblica amministrazione</h2>
<p>Molti bandi chiedono che curriculum, titoli, pubblicazioni e dichiarazioni siano allegati in PDF/A, spesso con un limite di peso per file. Qualche consiglio:</p>
<ul>
<li><strong>Leggi il bando:</strong> se chiede esplicitamente PDF/A-1a o PDF/A-1b, verifica che il portale accetti anche PDF/A-2b; nella maggior parte dei casi viene indicato solo «PDF/A».</li>
<li><strong>Prima unisci, poi converti:</strong> se devi caricare un unico file con tutti i titoli, uniscili con {{tool:unisci-pdf}} e converti il risultato.</li>
<li><strong>Documenti scansionati:</strong> per un documento firmato a mano e scansionato, il PDF/A viene creato con il testo riconosciuto dall'OCR, così il file resta ricercabile. Se vuoi controllare prima il testo, usa {{tool:ocr-pdf}}.</li>
<li><strong>Se il file è troppo pesante</strong>, comprimilo con {{tool:comprimi-pdf}} <em>prima</em> della conversione, poi converti in PDF/A.</li>
<li><strong>Firma digitale:</strong> se il documento va firmato digitalmente (file .p7m o firma PAdES), convertilo in PDF/A <em>prima</em> di firmarlo. Qualsiasi modifica dopo la firma la renderebbe non valida.</li>
</ul>
<h2>Come controllare che il file sia davvero PDF/A</h2>
<p>Molti lettori PDF, come Adobe Acrobat Reader, mostrano una barra azzurra con la scritta «Questo file è conforme allo standard PDF/A». Per un controllo completo esiste veraPDF, il validatore gratuito e open source di riferimento. Se il portale rifiuta il file, prova la conversione con le pagine come immagini: elimina quasi tutte le cause di non conformità.</p>`,
  },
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
    short: "Trasformare un PDF in un documento Word modificabile, con tabelle, immagini e formattazione, anche da una scansione.",
    desc: "Come convertire un PDF in Word gratis e senza registrazione, senza caricarlo online: cosa viene ricostruito (tabelle, immagini, intestazioni, formattazione), come fare con le scansioni e cosa controllare nel file Word.",
    date: "2026-12-23",
    tools: ["pdf-in-word", "ocr-pdf"],
    body: `
<p>Convertire un PDF in Word serve quando devi modificare un documento ricevuto in PDF: un contratto, un modulo, una relazione, una tesi di cui ti è rimasto solo il PDF. Il procedimento dipende da che tipo di PDF hai.</p>
<h2>PDF digitale (creato al computer)</h2>
<p>Se nel PDF puoi selezionare il testo, è un PDF digitale.</p>
<ol>
<li>Apri {{tool:pdf-in-word}} e seleziona il file. Il PDF non viene caricato su nessun server: la conversione avviene nel tuo browser.</li>
<li>Lascia attiva l'opzione <strong>«Mantieni l'impaginazione»</strong> se vuoi un documento che somigli all'originale. Con <strong>«Nuova pagina Word per ogni pagina del PDF»</strong> ogni pagina inizia su un foglio nuovo, come nel PDF.</li>
<li>Premi <strong>«Converti in Word»</strong> e scarica il file .docx.</li>
</ol>
<h2>Quando il risultato è meno fedele</h2>
<p>Alcuni impaginati vengono solo approssimati: tabelle senza linee (le colonne vengono allineate con le tabulazioni), testo ruotato o in verticale, riquadri sovrapposti, grafici, pagine con più di due colonne. Se sul tuo computer manca il carattere usato nel PDF, Word ne usa uno simile e qualche riga può andare a capo in un punto diverso. Prima di inviare il documento, scorrilo tutto e controlla in particolare tabelle e numeri.</p>
<h2>PDF scansionato o foto</h2>
<p>Se il testo non si seleziona, il PDF è un'immagine e non c'è testo da convertire. Puoi provare con il riconoscimento del testo:</p>
<ol>
<li>Usa {{tool:ocr-pdf}}, scegli il file e la lingua, e crea il «PDF ricercabile».</li>
<li>Dalla schermata del risultato tocca «Da PDF a Word» in «Continua con questo file» (se non lo vedi, apri «Altri strumenti»).</li>
</ol>
<p>Nel file Word trovi il testo riconosciuto. Il riconoscimento con l'OCR è accurato ma possono esserci degli errori.</p>
<h2>Ti serve solo il testo?</h2>
<p>Se vuoi reimpaginare il documento a modo tuo, togli la spunta da «Mantieni l'impaginazione».</p>`,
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
  {
    slug: "numerazione-bates-pdf",
    title: "Numerazione Bates: cos'è e come applicarla a un PDF",
    short: "A cosa serve il codice DOC-000001 sulle pagine degli atti e come aggiungerlo gratis, anche a più file insieme.",
    desc: "Cos'è la numerazione Bates, quando si usa (atti legali, cause, archivi) e come applicarla a uno o più PDF gratis, senza caricare i file online.",
    date: "2026-12-06",
    tools: ["numerazione-bates", "unisci-pdf", "numeri-di-pagina"],
    body: `
<p>La <strong>numerazione Bates</strong> è un codice univoco stampato su ogni pagina di un insieme di documenti. Di solito è formato da un prefisso e da un numero a cifre fisse: <strong>DOC-000001</strong>, DOC-000002, DOC-000003 e così via. Prende il nome dalla macchina numeratrice inventata da Edwin Bates alla fine dell'Ottocento.</p>
<h2>A cosa serve</h2>
<p>Con migliaia di pagine provenienti da documenti diversi, «pagina 3» non basta: ogni file ha la sua pagina 3. Il codice Bates invece identifica <strong>una sola pagina in tutto l'insieme</strong>, così chiunque può citarla senza ambiguità («vedi DOC-000417»).</p>
<ul>
<li>Atti legali e cause: documenti depositati o scambiati tra le parti.</li>
<li>Fascicoli di allegati, perizie, pratiche assicurative.</li>
<li>Archivi aziendali e documentazione da consegnare a un revisore.</li>
</ul>
<h2>Come scegliere il prefisso</h2>
<p>Il prefisso indica da dove vengono i documenti: la pratica, la parte o il tipo di documento, ad esempio «DOC-», «ALL-» per gli allegati o un codice della pratica. Tienilo breve e usa sempre lo stesso per tutto l'insieme. Sei cifre (fino a 999.999 pagine) bastano quasi sempre.</p>
<h2>Come applicarla con FacilePDF</h2>
<ol>
<li>Apri {{tool:numerazione-bates}} e scegli uno o più PDF.</li>
<li>Metti i file nell'ordine giusto: la numerazione continua da un file al successivo.</li>
<li>Scrivi il prefisso, il primo numero e quante cifre usare; scegli la posizione (di solito in basso a destra).</li>
<li>Premi «Applica numerazione». Con più file ricevi uno ZIP; ogni file mantiene il suo nome, e puoi aggiungerci l'intervallo (es. <code>contratto_DOC-000001-DOC-000042.pdf</code>).</li>
</ol>
<p>Se vuoi un unico PDF, prima uniscili con {{tool:unisci-pdf}} e poi applica la numerazione.</p>
<h2>Consigli</h2>
<ul>
<li>Lavora sempre su una copia: la numerazione fa parte delle pagine, non si toglie con un clic.</li>
<li>Sulle scansioni attiva «Fondo bianco sotto il codice», così resta leggibile anche sopra testo o macchie.</li>
<li>Per continuare una numerazione già iniziata, imposta il primo numero (es. 151 se l'ultimo era DOC-000150).</li>
<li>Se ti serve solo «Pagina 1 di 10», usa {{tool:numeri-di-pagina}}.</li>
</ul>
<p>Tutto avviene nel browser: i documenti, spesso riservati, non vengono caricati su nessun server.</p>`,
  },
];
