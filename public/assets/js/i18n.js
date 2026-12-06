/* FacilePDF — translations. The interface is written in Italian; on English pages
   every visible string goes through PDFACILE_T (exact phrases, then patterns). */
(function () {
  const W = typeof window !== "undefined" ? window : globalThis;
  const lang = () => W.PDFACILE_LANG || (typeof document !== "undefined" && document.documentElement && document.documentElement.lang === "en" ? "en" : "it");

  const EXACT = {
    // Shell, home, tool page
    "Strumenti": "Tools", "Guide": "Guides", "Privacy": "Privacy", "Preferenze cookie": "Cookie preferences", "Home": "Home",
    "Strumenti PDF che funzionano nel tuo browser": "PDF tools that work in your browser",
    "Lavora sui PDF": "Work on PDFs", "senza caricarli": "without uploading them", "da nessuna parte.": "anywhere.",
    "Unisci, dividi, comprimi, firma e converti i tuoi PDF gratis. Tutto avviene nel tuo browser: i documenti restano sul tuo telefono o computer.": "Merge, split, compress, sign and convert your PDFs for free. Everything happens in your browser: your documents stay on your phone or computer.",
    "Nessun caricamento · Nessuna registrazione · Gratis": "No uploads · No sign-up · Free",
    "Scegli i file": "Choose files", "Scegli il file": "Choose file",
    "oppure trascinali qui": "or drop them here", "oppure trascinalo qui": "or drop it here",
    "PDF o immagini": "PDF or images", "JPG, PNG, WebP, HEIC": "JPG, PNG, WebP, HEIC",
    "Per usare questo strumento attiva JavaScript nel browser.": "To use this tool, turn on JavaScript in your browser.",
    "Come si fa": "How to do it", "Domande frequenti": "Frequently asked questions", "Quando ti serve": "When you need it",
    "I tuoi file restano tuoi": "Your files stay yours", "Altri strumenti": "More tools", "Guide utili": "Useful guides",
    "Strumenti usati in questa guida": "Tools used in this guide", "Altre guide": "More guides",
    "Pubblicità": "Advertisement", "Percorso": "Breadcrumb",
    "Hai aperto": "You opened", "Scegli cosa farne:": "Choose what to do with it:",

    // Action bar, busy, result
    "Ricomincia": "Start over", "Elaborazione in corso…": "Working…", "Elaborazione…": "Working…", "Caricamento…": "Loading…",
    "Fatto!": "Done!", "Scarica": "Download", "Condividi": "Share", "Scarica tutto (ZIP)": "Download all (ZIP)",
    "Continua con questo file": "Continue with this file",
    "File inclusi nello ZIP (puoi anche scaricarli uno per uno)": "Files in the ZIP (you can also download them one by one)",
    "Sblocca questo PDF": "Unlock this PDF", "Usa l'OCR": "Use OCR", "Pronto": "Ready",
    "Scegli un file PDF.": "Choose a PDF file.", "Scegli immagini JPG, PNG o WebP.": "Choose JPG, PNG or WebP images.",
    "Si è verificato un errore.": "Something went wrong.",
    "Questo tipo di file non si può scaricare da qui.": "This type of file can't be downloaded here.",
    "Questa app non può salvare file: apri la pagina in un browser.": "This app can't save files: open the page in a browser.",
    "Attendi un attimo e riprova.": "Wait a moment and try again.",
    "Il browser ha bloccato la scheda per il download: consenti le finestre pop-up per strumenti.facilepdf.it e riprova.": "Your browser blocked the download tab: allow pop-ups for strumenti.facilepdf.it and try again.",
    "Questo PDF è protetto da password o da limitazioni. Sbloccalo prima di continuare.": "This PDF is protected by a password or restrictions. Unlock it before continuing.",
    "Il file non sembra un PDF valido o è danneggiato.": "The file doesn't look like a valid PDF, or it is damaged.",
    "Nell'anteprima su claude.ai questo strumento non è attivo, perché usa un motore che sarà incluso nel sito pubblicato. Gli altri strumenti funzionano.": "This tool is not active in the claude.ai preview because it uses an engine included in the published site. The other tools work.",
    "Nell'anteprima questa funzione non è attiva: funziona sul sito pubblicato.": "This feature is not active in the preview: it works on the published site.",

    // Page grid
    "Elimina pagina": "Delete page", "Ripristina pagina": "Restore page", "Ruota a sinistra": "Rotate left", "Ruota a destra": "Rotate right",
    "Rimuovi": "Remove",

    // Unisci
    "File da unire": "Files to merge", "Trascina per cambiare l'ordine": "Drag to change the order", "Aggiungi PDF": "Add PDF",
    "Protetto da password": "Password protected", "File non valido": "Invalid file",
    "Rimuovi i file segnati in rosso per continuare": "Remove the files marked in red to continue",
    "Aggiungi almeno un altro PDF": "Add at least one more PDF",

    // Dividi
    "Come dividere": "How to split", "Per intervalli": "By ranges", "Ogni N pagine": "Every N pages", "Una pagina per file": "One page per file",
    "Intervalli": "Ranges", "Un file per intervallo. Esempio: 1-3, 4, 5-12": "One file per range. Example: 1-3, 4, 5-12",
    "Pagine per file": "Pages per file", "Scrivi quante pagine mettere in ogni file.": "Enter how many pages to put in each file.",
    "Correggi gli intervalli": "Fix the ranges",
    "Scrivi almeno una pagina o un intervallo, ad esempio 1-3, 5.": "Enter at least one page or range, for example 1-3, 5.",

    // Estrai
    "Tocca le pagine da tenere.": "Tap the pages to keep.", "Pagine da estrarre": "Pages to extract", "Numeri di pagina": "Page numbers",
    "Puoi scriverli o toccare le pagine.": "Type them or tap the pages.", "Tutte": "All", "Nessuna": "None", "Dispari": "Odd", "Pari": "Even",
    "Un file per ogni pagina": "One file per page", "Seleziona almeno una pagina": "Select at least one page", "es. 1, 3, 5-7": "e.g. 1, 3, 5-7",

    // Organizza / Ruota
    "Trascina le pagine per riordinarle. Usa i pulsanti per ruotarle o eliminarle.": "Drag pages to reorder them. Use the buttons to rotate or delete them.",
    "Azioni": "Actions", "Le modifiche si applicano quando premi «Salva PDF».": "Changes are applied when you press “Save PDF”.",
    "Ripristina l'originale": "Restore the original",
    "Tocca una pagina per ruotarla di 90° in senso orario.": "Tap a page to rotate it 90° clockwise.",
    "Tutte le pagine": "All pages", "Sinistra": "Left", "Destra": "Right", "Annulla rotazioni": "Undo rotations", "Nessuna pagina ruotata": "No page rotated",

    // Comprimi
    "Compressione in corso…": "Compressing…", "Livello di compressione": "Compression level", "Leggera": "Light", "Media": "Medium", "Forte": "Strong",
    "Aspetto identico, testo selezionabile. Ideale per documenti digitali.": "Identical look, selectable text. Best for digital documents.",
    "Pagine trasformate in immagini a 130 dpi. Molto più leggero, ottimo per scansioni.": "Pages turned into 130 dpi images. Much lighter, great for scans.",
    "Immagini a 96 dpi. Il file più leggero, qualità sufficiente per lo schermo.": "96 dpi images. The lightest file, good enough for screens.",
    "Ottimizzo la struttura del file…": "Optimizing the file structure…", "Nessuna riduzione possibile": "No reduction possible",
    "Il file era già ottimizzato: ti restituisco l'originale. Prova il livello «Media» per ridurlo di più.": "The file was already optimized, so you get the original back. Try “Medium” to reduce it further.",
    "Il file era già ottimizzato: ti restituisco l'originale.": "The file was already optimized, so you get the original back.",
    "Non sono riuscito a comprimere questo PDF.": "I couldn't compress this PDF.",

    // Immagini → PDF, HEIC
    "Immagini": "Images", "Aggiungi immagini": "Add images", "Impaginazione": "Layout", "Formato pagina": "Page size", "Come l'immagine": "Same as image",
    "Lettera": "Letter", "Orientamento": "Orientation", "Automatico": "Automatic", "Verticale": "Portrait", "Orizzontale": "Landscape",
    "Margini": "Margins", "Nessuno": "None", "Piccoli": "Small", "Grandi": "Large", "Aggiungi almeno un'immagine": "Add at least one image",
    "Foto HEIC": "HEIC photos", "Aggiungi foto": "Add photos", "Qualità": "Quality", "Alta": "High", "Aggiungi almeno una foto": "Add at least one photo",
    "«Media» crea file più leggeri, adatti a email e siti con limiti di dimensione.": "“Medium” makes lighter files, good for email and sites with size limits.",
    "Conversione in corso…": "Converting…",

    // PDF → immagini
    "Tocca le pagine per escluderle dalla conversione.": "Tap pages to leave them out of the conversion.", "Formato": "Format",
    "Bassa": "Low", "Bassa 72 dpi · Media 150 dpi · Alta 300 dpi (stampa)": "Low 72 dpi · Medium 150 dpi · High 300 dpi (print)",

    // PDF → Word / testo
    "Conversione in Word…": "Converting to Word…", "Opzioni": "Options",
    "Nuova pagina Word per ogni pagina del PDF": "New Word page for each PDF page",
    "Vengono recuperati testo, titoli e paragrafi. Colonne, tabelle e immagini non vengono ricostruite.": "Text, headings and paragraphs are recovered. Columns, tables and images are not rebuilt.",
    "Creo il documento Word…": "Creating the Word document…", "Documento Word pronto": "Word document ready",
    "Estrazione del testo…": "Extracting text…", "Indica l'inizio di ogni pagina": "Mark the start of each page", "Testo estratto": "Extracted text",
    "Questo PDF non contiene testo da estrarre: probabilmente è una scansione. Usa «Testo da scansione (OCR)».": "This PDF has no text to extract: it is probably a scan. Use “Text from scan (OCR)”.",

    // OCR
    "Riconoscimento del testo…": "Recognizing text…", "Riconoscimento": "Recognition", "Lingua del testo": "Text language",
    "Italiano": "Italian", "Inglese": "English", "Entrambe": "Both", "Risultato": "Result", "PDF ricercabile": "Searchable PDF", "File di testo": "Text file",
    "Il riconoscimento avviene sul tuo dispositivo: servono alcuni secondi per pagina. La prima volta vengono scaricati i dati della lingua (2–5 MB).": "Recognition runs on your device: it takes a few seconds per page. The first time, the language data (2–5 MB) is downloaded.",
    "Carico il motore di riconoscimento…": "Loading the recognition engine…", "Carico i dati della lingua…": "Loading language data…",
    "PDF ricercabile pronto": "Searchable PDF ready", "Testo riconosciuto": "Recognized text",
    "Non ho riconosciuto nessun testo. Controlla che la scansione sia nitida e che la lingua scelta sia giusta.": "No text was recognized. Check that the scan is sharp and the language is right.",

    // Testo → PDF
    "Testo": "Text", "Scrivi o incolla qui il testo…": "Type or paste your text here…", "Carica un file .txt": "Upload a .txt file",
    "Carattere": "Font", "Senza grazie": "Sans serif", "Con grazie": "Serif", "Macchina da scrivere": "Typewriter", "Dimensione": "Size",
    "Stretti": "Narrow", "Normali": "Normal", "Larghi": "Wide", "Scrivi o incolla un testo": "Type or paste some text",

    // Firma
    "La tua firma": "Your signature", "Disegna": "Draw", "Scrivi": "Type", "Immagine": "Image", "Nero": "Black", "Blu": "Blue", "Cancella": "Clear",
    "Area per disegnare la firma": "Area to draw your signature", "Nome e cognome": "Full name",
    "Immagine della firma (PNG con sfondo trasparente o bianco)": "Signature image (PNG with a transparent or white background)",
    "Usa questa firma": "Use this signature", "Dimensione della firma selezionata": "Size of the selected signature",
    "Crea la firma nel pannello, poi tocca la pagina nel punto in cui inserirla.": "Create your signature in the panel, then tap the page where it should go.",
    "Tocca la pagina nel punto in cui inserire la firma. Trascinala per spostarla.": "Tap the page where the signature should go. Drag it to move it.",
    "Pagina precedente": "Previous page", "Pagina successiva": "Next page", "Rimuovi firma": "Remove signature", "Anteprima della firma": "Signature preview",
    "Crea prima la firma con il pannello «La tua firma».": "First create your signature in the “Your signature” panel.",
    "Disegna la firma nel riquadro, con il dito o con il mouse.": "Draw your signature in the box with your finger or mouse.",
    "Scrivi il tuo nome per creare la firma.": "Type your name to create the signature.", "Scegli l'immagine della firma.": "Choose the signature image.",
    "Crea la firma": "Create your signature", "Tocca la pagina per inserire la firma": "Tap the page to place the signature", "La firma è vuota.": "The signature is empty.",

    // Numeri di pagina
    "Numerazione": "Numbering", "Posizione": "Position", "Primo numero": "First number", "Dimensione testo": "Text size",
    "Salta la prima pagina (copertina)": "Skip the first page (cover)",
    "In alto a sinistra": "Top left", "In alto al centro": "Top center", "In alto a destra": "Top right",
    "In basso a sinistra": "Bottom left", "In basso al centro": "Bottom center", "In basso a destra": "Bottom right",

    // Filigrana
    "Filigrana": "Watermark", "Disposizione": "Layout", "Una al centro": "One in the center", "Ripetuta": "Repeated", "Inclinazione": "Angle",
    "Diagonale": "Diagonal", "Trasparenza": "Opacity", "Colore": "Color", "Anteprima sulla prima pagina": "Preview on the first page",
    "Es. «BOZZA», oppure «Copia per il Comune di Bari – solo per l'iscrizione»": "E.g. “DRAFT”, or “Copy for City Council – registration only”",
    "Scrivi il testo della filigrana": "Type the watermark text",
    "Il testo contiene caratteri non supportati: usa lettere, numeri e punteggiatura comuni.": "The text contains unsupported characters: use common letters, numbers and punctuation.",

    // Compila moduli
    "Salvataggio": "Saving", "Blocca i valori (non più modificabili)": "Lock the values (no longer editable)",
    "I campi vengono riempiti con un carattere standard: lettere accentate sì, emoji no.": "Fields are filled with a standard font: accented letters yes, emoji no.",
    "Questo PDF non contiene campi compilabili. Se devi solo firmarlo, usa «Firma PDF».": "This PDF has no fillable fields. If you only need to sign it, use “Sign PDF”.",
    "Nessun campo da compilare": "No fields to fill",

    // Proteggi / Sblocca
    "Cifratura in corso…": "Encrypting…", "Il PDF sarà cifrato con AES a 256 bit. Per aprirlo servirà la password.": "The PDF will be encrypted with 256-bit AES. The password will be needed to open it.",
    "Password": "Password", "Ripeti la password": "Repeat the password", "Mostra password": "Show password",
    "Cosa consentire a chi lo apre": "What to allow people who open it", "Stampare": "Print", "Copiare testo e immagini": "Copy text and images", "Modificare": "Edit",
    "Questi limiti sono rispettati dai lettori PDF più diffusi, ma non sono una protezione assoluta. La password per aprire il file, invece, è una cifratura vera.": "These limits are honored by common PDF readers but are not absolute protection. The password to open the file, however, is real encryption.",
    "Scegli una password di almeno 4 caratteri": "Choose a password of at least 4 characters", "Le due password non coincidono": "The passwords don't match",
    "Carico il motore di cifratura…": "Loading the encryption engine…", "PDF protetto": "PDF protected",
    "Conserva la password: senza di essa il file non si può aprire.": "Keep the password safe: without it the file can't be opened.",
    "Questo PDF è già protetto: sbloccalo prima di cambiare la password.": "This PDF is already protected: unlock it before changing the password.",
    "Non sono riuscito a proteggere questo PDF.": "I couldn't protect this PDF.",
    "Sblocco in corso…": "Unlocking…", "Password del PDF": "PDF password",
    "Lascia vuoto se il PDF si apre senza password ma ha limiti di stampa o copia.": "Leave empty if the PDF opens without a password but has print or copy limits.",
    "Scrivi la password, se ne serve una": "Enter the password, if one is needed", "Carico il motore di decifratura…": "Loading the decryption engine…",
    "Password errata. Controlla maiuscole e minuscole e riprova.": "Wrong password. Check upper and lower case and try again.",
    "Questo PDF richiede una password per essere aperto: scrivila nel campo.": "This PDF needs a password to open: enter it in the field.",
    "Non sono riuscito a sbloccare questo PDF: il file potrebbe essere danneggiato.": "I couldn't unlock this PDF: the file may be damaged.",
    "PDF sbloccato": "PDF unlocked",

    "È davvero gratis?": "Is it really free?",
    "Sì. Gli strumenti che funzionano nel browser non hanno limiti e non richiedono registrazione.": "Yes. Tools that run in the browser have no limits and need no sign-up.",
    "Converti": "Convert",

    // Text drawn into files
    "Pagina": "Page", "COPIA": "COPY",
  };

  // Patterns for strings with numbers or names. Order matters: specific before generic.
  const P = (re, out) => [re, out];
  const pl = (n, one, many) => (+String(n).replace(/\D/g, "") === 1 ? one : many);
  const PATTERNS = [
    P(/^(.+? (?:B|KB|MB)) · (\d+ (?:pagina|pagine|campo|campi))$/, (m, a, b) => `${a} · ${t(b)}`),
    P(/^(\d[\d.]*) file · (\d[\d.]*) (pagina|pagine)$/, (m, a, b) => `${a} ${pl(a, "file", "files")} · ${b} ${pl(b, "page", "pages")}`),
    P(/^(\d[\d.]*) file da (\d[\d.]*) (pagina|pagine)$/, (m, a, b) => `${a} ${pl(a, "file", "files")} from ${b} ${pl(b, "page", "pages")}`),
    P(/^Otterrai (\d+) file( in un archivio ZIP)?\.$/, (m, a, z) => `You'll get ${a} ${pl(a, "file", "files")}${z ? " in a ZIP archive" : ""}.`),
    P(/^(\d+) (pagina selezionata|pagine selezionate)$/, (m, a) => `${a} ${pl(a, "page", "pages")} selected`),
    P(/^(\d+) (pagina|pagine) nel nuovo PDF$/, (m, a) => `${a} ${pl(a, "page", "pages")} in the new PDF`),
    P(/^(\d+) (pagina ruotata|pagine ruotate)$/, (m, a) => `${a} ${pl(a, "page", "pages")} rotated`),
    P(/^(\d+) (pagina da riconoscere|pagine da riconoscere)$/, (m, a) => `${a} ${pl(a, "page", "pages")} to recognize`),
    P(/^(\d+) (immagine|immagini) da creare$/, (m, a) => `${a} ${pl(a, "image", "images")} to create`),
    P(/^(\d+) (firma inserita|firme inserite)$/, (m, a) => `${a} ${pl(a, "signature", "signatures")} placed`),
    P(/^(\d[\d.]*) parole recuperate da (\d+) (pagina|pagine)\.$/, (m, a, b) => `${a} words recovered from ${b} ${pl(b, "page", "pages")}.`),
    P(/^(\d[\d.]*) parole riconosciute\.$/, (m, a) => `${a} words recognized.`),
    P(/^(\d[\d.]*) parole$/, (m, a) => `${a} words`),
    P(/^(\d+) file pronti$/, (m, a) => `${a} files ready`),
    P(/^… e altri (\d+) file, inclusi nello ZIP\.$/, (m, a) => `… and ${a} more files, included in the ZIP.`),
    P(/^(\d+) file ignorati perché non sono del tipo giusto\.$/, (m, a) => `${a} ${pl(a, "file was", "files were")} skipped because ${pl(a, "it is", "they are")} not the right type.`),
    P(/^Hai aperto «(.+)»$/, (m, a) => `You opened “${a}”`),
    P(/^Hai aperto (\d+) file$/, (m, a) => `You opened ${a} files`),
    P(/^(File|Pagina|Immagine|Foto) (\d+) di (\d+)$/, (m, w, a, b) => `${{ File: "File", Pagina: "Page", Immagine: "Image", Foto: "Photo" }[w]} ${a} of ${b}`),
    P(/^Pagina (\d+)$/, (m, a) => `Page ${a}`),
    P(/^(\d+) · eliminata$/, (m, a) => `${a} · deleted`),
    P(/^(\d+) · eliminata · (\d+)°$/, (m, a, b) => `${a} · deleted · ${b}°`),
    P(/^Aggiungo (.+)$/, (m, a) => `Adding ${a}`),
    P(/^Converto (.+)…$/, (m, a) => `Converting ${a}…`),
    P(/^Peso attuale: (.+)$/, (m, a) => `Current size: ${a}`),
    P(/^Ridotto del (\d+)%$/, (m, a) => `Reduced by ${a}%`),
    P(/^(\d+) (pagina|pagine)$/, (m, a) => `${a} ${pl(a, "page", "pages")}`),
    P(/^(\d+) (immagine|immagini)$/, (m, a) => `${a} ${pl(a, "image", "images")}`),
    P(/^(\d+) foto$/, (m, a) => `${a} ${pl(a, "photo", "photos")}`),
    P(/^(\d+) (campo|campi)$/, (m, a) => `${a} ${pl(a, "field", "fields")}`),
    P(/^(\d+) file$/, (m, a) => `${a} ${pl(a, "file", "files")}`),
    P(/^Rimuovi (.+)$/, (m, a) => `Remove ${a}`),
    P(/^Scarica (.+)$/, (m, a) => `Download ${a}`),
    P(/^«(.+)» non è un intervallo valido\. Usa ad esempio 1-3, 5, 8-10\.$/, (m, a) => `“${a}” is not a valid range. Use for example 1-3, 5, 8-10.`),
    P(/^Il documento ha (\d+) pagine: «(.+)» va oltre\.$/, (m, a, b) => `The document has ${a} pages: “${b}” goes beyond that.`),
    P(/^Non riesco a leggere «(.+)»: non sembra una foto HEIC valida\.$/, (m, a) => `I can't read “${a}”: it doesn't look like a valid HEIC photo.`),
    P(/^Il campo «(.+)» contiene caratteri non supportati\.$/, (m, a) => `The field “${a}” contains unsupported characters.`),
    P(/^Pagina (\d+) di (\d+)$/, (m, a, b) => `Page ${a} of ${b}`),
    P(/^Aggiornata il (.+)$/, (m, a) => `Updated ${a}`),
    P(/^(\d+) file salvati$/, (m, a) => `${a} files saved`),
  ];

  function t(s) {
    if (lang() !== "en" || s == null) return s;
    const str = String(s);
    const core = str.trim();
    if (!core) return str;
    let out = EXACT[core];
    if (out === undefined) {
      for (const [re, fn] of PATTERNS) {
        const m = core.match(re);
        if (m) { out = fn(...m); break; }
      }
    }
    if (out === undefined) return str;
    const lead = str.match(/^\s*/)[0], trail = str.match(/\s*$/)[0];
    return lead + out + trail;
  }

  // Output file names: Italian suffixes → English.
  const NAME_PARTS = [
    ["_unito", "_merged"], ["_diviso", "_split"], ["_pagina-", "_page-"], ["_pagine-", "_pages-"], ["_pagine", "_pages"], ["_estratto", "_extracted"],
    ["_organizzato", "_organized"], ["_ruotato", "_rotated"], ["_compresso", "_compressed"], ["_e_altre", "_and_more"], ["_immagini", "_images"],
    ["_firmato", "_signed"], ["_numerato", "_numbered"], ["_filigrana", "_watermarked"], ["_compilato", "_filled"], ["_protetto", "_protected"],
    ["_sbloccato", "_unlocked"], ["_ricercabile", "_searchable"], ["foto_jpg", "photos_jpg"],
  ];
  function tName(name) {
    if (lang() !== "en") return name;
    let n = name;
    for (const [a, b] of NAME_PARTS) n = n.split(a).join(b);
    return n;
  }

  /** Translates text nodes and labels under `root` now and whenever they change. */
  function translateTree(root) {
    if (lang() !== "en" || typeof document === "undefined") return;
    const ATTRS = ["aria-label", "title", "placeholder", "alt"];
    const fix = (node) => {
      if (node.nodeType === 3) {
        const v = t(node.nodeValue);
        if (v !== node.nodeValue) node.nodeValue = v;
        return;
      }
      if (node.nodeType !== 1) return;
      if (node.closest && node.closest("pre,textarea,.text-preview")) return;
      for (const a of ATTRS) if (node.hasAttribute(a)) { const v = t(node.getAttribute(a)); if (v !== node.getAttribute(a)) node.setAttribute(a, v); }
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      let n = walker.nextNode();
      while (n) {
        if (n.nodeType === 3) { if (!(n.parentElement && n.parentElement.closest("pre,textarea,.text-preview,script,style"))) { const v = t(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; } }
        else for (const a of ATTRS) if (n.hasAttribute(a)) { const v = t(n.getAttribute(a)); if (v !== n.getAttribute(a)) n.setAttribute(a, v); }
        n = walker.nextNode();
      }
    };
    fix(root);
    new MutationObserver((list) => {
      for (const m of list) {
        if (m.type === "characterData") fix(m.target);
        else if (m.type === "attributes") fix(m.target);
        else m.addedNodes.forEach(fix);
      }
    }).observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  W.PDFACILE_I18N = { lang, t, tName, translateTree, EXACT };
  W.PDFACILE_T = t;
})();
