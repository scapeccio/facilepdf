/* FacilePDF — English guides. Body is trusted HTML; {{tool:id}} becomes a link to that tool. */
window.PDFACILE_GUIDES_EN = [
  {
    slug: "reduce-pdf-size-under-1-mb",
    title: "How to reduce a PDF under 1 MB (or under a website's limit)",
    short: "Three steps to shrink a PDF that's too big for an upload form or an email.",
    desc: "How to reduce a PDF under 1 MB, 2 MB or 5 MB for free: compress it, remove unneeded pages and split the file, even on your phone.",
    date: "2026-11-30",
    tools: ["comprimi-pdf", "dividi-pdf", "organizza-pdf"],
    body: `
<p>Many upload forms (university applications, job portals, government services) only accept attachments of a few MB, sometimes 1 or 2 MB per file. If your PDF is larger, you can almost always shrink it without installing anything.</p>
<h2>1. Compress the PDF</h2>
<p>Open {{tool:comprimi-pdf}} and choose the file.</p>
<ul>
<li><strong>Light:</strong> doesn't change how it looks and keeps text selectable. Works well on PDFs created on a computer (Word, invoices, exported documents).</li>
<li><strong>Medium:</strong> turns pages into 130 dpi images. The right choice for <strong>scans</strong>, which are usually heavy: the size often drops by more than half.</li>
<li><strong>Strong:</strong> 96 dpi images, the smallest file. Text stays readable on screen, less suitable for printing.</li>
</ul>
<p>At the end FacilePDF shows the size before and after: if you're still over the limit, try the next level.</p>
<h2>2. Remove pages you don't need</h2>
<p>Blank pages, covers, form instructions: every page less is size less. With {{tool:organizza-pdf}} you delete them with one tap before compressing.</p>
<h2>3. If that's not enough, split the file</h2>
<p>If the form accepts several attachments, {{tool:dividi-pdf}} breaks the document into two or more parts, for example “1-5” and “6-10”.</p>
<h2>Tips for scans</h2>
<ul>
<li>Scan at 150–200 dpi instead of 300 or 600: it's plenty for a document read on screen.</li>
<li>Scan in black and white or grayscale if color isn't needed.</li>
<li>Always keep the original: “Medium” and “Strong” compression can't be undone.</li>
</ul>
<p>Everything happens in your browser: the document is never uploaded to a server, even if it contains personal data.</p>`,
  },
  {
    slug: "merge-pdf-on-phone",
    title: "How to merge PDFs on your phone (Android and iPhone)",
    short: "Combine several PDFs into one right from your smartphone, no app to install.",
    desc: "How to merge several PDFs into one file on an Android phone or iPhone, free and without installing apps: step by step.",
    date: "2026-11-30",
    tools: ["unisci-pdf", "comprimi-pdf", "jpg-in-pdf"],
    body: `
<p>You don't need a computer to merge PDFs: your phone's browser is enough.</p>
<h2>Step by step</h2>
<ol>
<li>Open {{tool:unisci-pdf}} in Chrome (Android) or Safari (iPhone).</li>
<li>Tap <strong>“Choose files”</strong> and select the PDFs: from Downloads, the Files app, Google Drive or iCloud Drive. Press and hold to select more than one.</li>
<li>To change the order, <strong>press and hold a card</strong> for a moment and drag it. “Add PDF” adds more.</li>
<li>Tap <strong>“Merge PDF”</strong> and then <strong>“Download”</strong>. On Android the file goes to Downloads; on iPhone you can save it to Files or share it.</li>
</ol>
<h2>Got photos instead of PDFs?</h2>
<p>If your documents are photos (for example both sides of an ID card), use {{tool:jpg-in-pdf}}: it creates a PDF from images, which you can then merge with the others.</p>
<h2>Is the merged file too big?</h2>
<p>From the result screen, tap “Compress PDF” under “Continue with this file”: the PDF moves to the compression tool without downloading and re-uploading it.</p>
<h2>Use it like an app</h2>
<p>On Android, open Chrome's ⋮ menu and choose “Install app” or “Add to Home screen”. FacilePDF will appear among your apps and in the “Share” menu when you share a PDF.</p>`,
  },
  {
    slug: "scan-document-with-phone-to-pdf",
    title: "How to scan a document with your phone and turn it into a PDF",
    short: "From photo to a PDF ready to send, with the tools already on your phone.",
    desc: "How to scan a document with an Android phone or iPhone and turn it into a PDF for free: built-in apps, tips for sharp photos and conversion to PDF.",
    date: "2026-11-30",
    tools: ["jpg-in-pdf", "comprimi-pdf", "ocr-pdf"],
    body: `
<p>You don't need a scanner to digitize a document: your phone is more than enough.</p>
<h2>With apps you already have</h2>
<ul>
<li><strong>Android:</strong> in the Google Drive app, tap “+” and choose “Scan”. On many phones the feature is also in the Camera app or in Files by Google.</li>
<li><strong>iPhone:</strong> in the Notes app, create a note, tap the camera icon and choose “Scan Documents”. The same feature is in the Files app.</li>
</ul>
<p>These apps already create a straightened, cropped PDF.</p>
<h2>If you have regular photos</h2>
<p>If you photographed the document with the normal camera, open {{tool:jpg-in-pdf}}, pick the photos from your gallery, put them in order and choose A4: you get a PDF ready to send. iPhone HEIC photos work too.</p>
<h2>Make the text searchable</h2>
<p>A scan is an image. To search or copy its text, run it through {{tool:ocr-pdf}}, which creates a searchable PDF.</p>
<h2>Tips for a readable scan</h2>
<ul>
<li>Lay the sheet on a dark, even surface, with good light and no shadows.</li>
<li>Hold the phone parallel to the sheet.</li>
<li>For two-sided documents (ID cards, insurance cards) photograph both sides and put them in the same PDF.</li>
</ul>
<p>If the PDF is too big, run it through {{tool:comprimi-pdf}} with the “Medium” level.</p>`,
  },
  {
    slug: "convert-pdf-to-word-free",
    title: "How to convert a PDF to Word for free",
    short: "Recover the text of a PDF into an editable Word document, even from a scan.",
    desc: "How to convert a PDF to Word for free with no sign-up: digital PDFs and scans, what is kept and how to get the best result.",
    date: "2026-11-30",
    tools: ["pdf-in-word", "ocr-pdf", "pdf-in-testo"],
    body: `
<p>Converting a PDF to Word is what you need when you have to edit text you received as a PDF. How you do it depends on the kind of PDF.</p>
<h2>Digital PDF (created on a computer)</h2>
<p>If you can select the text in the PDF, it's a digital PDF. Open {{tool:pdf-in-word}}, choose the file and press “Convert to Word”: you get a .docx file with text, headings and paragraphs to open in Word, Google Docs or LibreOffice.</p>
<h2>Scanned PDF or photo</h2>
<p>If the text can't be selected, the PDF is an image. You need text recognition first:</p>
<ol>
<li>Open {{tool:ocr-pdf}}, choose the file and the language, and create a “Searchable PDF”.</li>
<li>From the result screen, tap “PDF to Word” under “Continue with this file”.</li>
</ol>
<h2>What is kept</h2>
<ul>
<li><strong>Yes:</strong> text, paragraphs, headings (in bold), one Word page for each PDF page.</li>
<li><strong>No:</strong> columns, complex tables, images and graphics. For those documents it's better to copy the parts you need by hand.</li>
</ul>
<h2>Only need the text?</h2>
<p>Use {{tool:pdf-in-testo}}: it extracts everything into a .txt file, with a preview before downloading.</p>`,
  },
  {
    slug: "electronic-vs-digital-signature",
    title: "Graphic signature vs. qualified digital signature: what's the difference",
    short: "When drawing your signature on a PDF is enough, and when you need a qualified digital signature.",
    desc: "The difference between a graphic signature and a qualified digital signature on a PDF: when drawing your signature is enough and when a certificate-based signature is required.",
    date: "2026-11-30",
    tools: ["firma-pdf", "compila-moduli-pdf", "proteggi-pdf"],
    body: `
<p>“Signing a PDF” can mean two very different things.</p>
<h2>The graphic signature</h2>
<p>It's an image of your signature placed in the document: drawn with your finger, typed, or taken from a photo. That's what {{tool:firma-pdf}} does. It's comparable to a sheet signed by hand and then scanned, and it's fine for many everyday uses: internal forms, informal authorizations, releases, quotes and communications between private parties, when the recipient accepts it.</p>
<h2>The qualified digital signature</h2>
<p>It's an electronic signature based on a certificate issued by a trust service provider and on a personal device (smart card, token or remote signing). It proves who signed and that the document wasn't changed afterwards. In the EU, a qualified electronic signature (QES) under the eIDAS regulation has the same legal value as a handwritten one.</p>
<p>It's required for some contracts, official filings and documents where the law demands a specific form.</p>
<h2>How to tell which one you need</h2>
<ul>
<li>If the form or office asks for a document “digitally signed” with a certificate, you need a qualified signature.</li>
<li>If it asks you to “print, sign and scan”, a graphic signature is usually equivalent, but ask if in doubt.</li>
<li>Don't modify (compress, merge, add graphic signatures to) a PDF that is already digitally signed: the digital signature would become invalid.</li>
</ul>
<p>Before signing you can fill in the form fields with {{tool:compila-moduli-pdf}}; afterwards, if the document is confidential, you can protect it with {{tool:proteggi-pdf}}.</p>`,
  },
  {
    slug: "are-online-pdf-tools-safe",
    title: "Are online PDF tools safe? What to check before uploading a document",
    short: "Upload or in-browser processing: what happens to your files and how to choose a safe tool.",
    desc: "Are online PDF editors safe? What happens to uploaded documents, what to check before using one and how to work on PDFs without uploading them.",
    date: "2026-12-05",
    tools: ["unisci-pdf", "comprimi-pdf", "proteggi-pdf"],
    body: `
<p>Merging, compressing or signing a PDF online is convenient. But when the document is a payslip, a contract or a copy of your passport, it's fair to ask: <strong>where does my file go?</strong></p>
<h2>Two ways of working</h2>
<ul>
<li><strong>With upload:</strong> the file is sent to the service's servers, processed there and sent back to you. This is how most sites work. The service may be trustworthy and delete files after a few hours, but for a while your document sits on someone else's computer.</li>
<li><strong>In the browser (no upload):</strong> processing happens on your phone or computer, inside the web page. The file doesn't travel over the internet. This is how FacilePDF works.</li>
</ul>
<h2>What to check before using a PDF site</h2>
<ol>
<li><strong>Is the file uploaded?</strong> Look for phrases like “files are processed on our servers” or, on the contrary, “in your browser”, “no upload”.</li>
<li><strong>How long is it kept?</strong> If the site uploads files, its privacy policy should say when they are deleted.</li>
<li><strong>Where are the servers?</strong> For personal data, the location and applicable law matter.</li>
<li><strong>Is the connection secure?</strong> The address should start with https:// and show a padlock.</li>
<li><strong>Who runs the site?</strong> A serious site has contact, terms and privacy pages.</li>
</ol>
<h2>The airplane mode test</h2>
<p>An easy way to tell whether a tool really works in your browser: open the page, turn on airplane mode and try to use it. If it works, your file isn't going anywhere. You can try it right now with {{tool:unisci-pdf}} and {{tool:comprimi-pdf}}.</p>
<h2>Tips for sensitive documents</h2>
<ul>
<li>Prefer tools that work in the browser.</li>
<li>Before emailing a confidential document, protect it with {{tool:proteggi-pdf}} and share the password another way.</li>
<li>On copies of ID documents, add a watermark stating the purpose (“only for…”) so they're harder to reuse.</li>
</ul>`,
  },
  {
    slug: "edit-pdf-without-uploading",
    title: "How to merge, compress or sign a PDF without uploading it",
    short: "Work on PDFs privately, on your phone or computer, without sending files to any server.",
    desc: "How to merge, compress, sign or convert a PDF without uploading it to the internet: tools that run in your browser, even offline, for free.",
    date: "2026-12-05",
    tools: ["unisci-pdf", "firma-pdf", "comprimi-pdf"],
    body: `
<p>You can edit a PDF without sending it to any server, using tools that run right in your browser. Here's how to do the most common tasks.</p>
<h2>Merge several PDFs</h2>
<p>Open {{tool:unisci-pdf}}, choose the files, drag them into the right order and download the result. Your files stay on your device.</p>
<h2>Compress a PDF that's too big</h2>
<p>With {{tool:comprimi-pdf}} choose the level: “Light” keeps the document identical, “Medium” and “Strong” greatly reduce the size of scans.</p>
<h2>Sign a document</h2>
<p>With {{tool:firma-pdf}} you draw your signature with your finger or mouse and place it on the page. This is where privacy matters most: documents to sign are often confidential.</p>
<h2>It works offline too</h2>
<p>After your first visit, the main tools also work without a connection. Try it: turn on airplane mode and use the tool. On Android you can also install FacilePDF as an app from Chrome's menu.</p>
<h2>What about conversions?</h2>
<p>Converting a PDF to Word, extracting text, recognizing text in a scan (OCR) or turning iPhone photos into a PDF also happens in your browser. You'll find every tool on the <a href="/en/">home page</a>.</p>`,
  },
];
