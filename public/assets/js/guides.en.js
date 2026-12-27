/* FacilePDF — English guides. Body is trusted HTML; {{tool:id}} becomes a link to that tool. */
window.PDFACILE_GUIDES_EN = [
  {
    slug: "delete-pages-from-pdf",
    title: "How to delete pages from a PDF (on your phone too)",
    short: "Remove blank pages, cover sheets and unneeded attachments from a PDF, on a computer or a phone.",
    desc: "How to delete one or more pages from a PDF for free, on a computer or a phone, without uploading it: pages picked with a click or a tap, ranges, even or odd pages, blank pages in a scan, and what to check before sending the file.",
    date: "2026-12-21",
    tools: ["elimina-pagine", "comprimi-pdf", "segnalibri-pdf"],
    body: `
<p>You have a PDF with a cover page you don't need, the scan has a blank back after every page, the bill comes with three pages of terms you want to remove, or a document contains pages you don't want to send to the recipient. Removing those pages takes less than a minute, on your phone too, and you don't need to install anything.</p>
<h2>Deleting pages, step by step</h2>
<ol>
<li><strong>Open {{tool:elimina-pagine}}</strong> and select the PDF. The file is not uploaded to any server: the pages are removed in your browser, so you can do this with confidential documents too.</li>
<li><strong>Mark the pages to remove.</strong> Tap or click the thumbnails of the pages you want to delete: they are marked for deletion. Tap or click again to unselect them.</li>
<li><strong>Or type the numbers.</strong> In the “Page numbers” field you can type single pages and ranges separated by commas, for example <code>1, 4, 10-12</code>. The selected thumbnails update as you type.</li>
<li><strong>Press “Delete pages”</strong> and download the new PDF. It has the original's name with <code>_reduced</code> at the end.</li>
</ol>
<p>The pages you keep are copied unchanged: text stays selectable and searchable, and images don't lose quality.</p>
<h2>Three checks before you send the file</h2>
<ul>
<li><strong>Open the PDF you downloaded</strong> and scroll through it: check that no page you needed is missing and that the order is right. If you made a mistake, the original is still there: just start again.</li>
<li><strong>Check the file size.</strong> Removing pages usually makes the file smaller, but not always by much: images and fonts used on several pages stay. If the portal or your email has a limit, pass the result to {{tool:comprimi-pdf}} with “Continue with this file”, without downloading and uploading it again.</li>
<li><strong>Bookmarks and contents.</strong> If the PDF had bookmarks (the clickable contents in the reader's side panel), the new file no longer has them, because they also pointed to pages that are gone. If you need them, recreate them with {{tool:segnalibri-pdf}}.</li>
</ul>
<h2>Frequently asked questions</h2>
<h3>Does it work on a phone?</h3>
<p>Yes, with Chrome on Android and Safari on iPhone. Tap the thumbnails to mark pages; with long documents typing the numbers is easier. On Android the file goes to Downloads; on iPhone you can save it to Files or share it.</p>
<h3>Do signatures and stamps stay?</h3>
<p>Yes, on the pages you keep: they are part of the page and are copied with it. Be careful with documents that carry a <strong>digital signature</strong> (signed with a certificate): any change, even removing a page, makes the signature invalid. If the document must stay digitally signed, ask whoever signed it for a version without those pages.</p>`,
  },
  {
    slug: "redact-personal-data-pdf",
    title: "How to redact personal data in a PDF before publishing or sending it",
    short: "Why a black rectangle drawn in Word isn't enough, and how to truly delete names, ID numbers and bank details from a PDF.",
    desc: "How to really redact personal data in a PDF before publishing or sending it: why black boxes drawn in Word leave the text copyable, how to find IBANs, emails and phone numbers, and how to check the result.",
    date: "2026-12-06",
    tools: ["oscura-pdf", "ocr-pdf", "sanitizza-pdf", "rimuovi-metadati"],
    body: `
<p>Before publishing a council decision online, filing a court document, sending a payslip to your accountant or attaching a document to an application, you often need to <strong>hide some data</strong>: names, ID numbers, addresses, bank details, phone numbers, health information. It sounds simple, but it's one of the places where mistakes are most common: many documents published online have black boxes that hide nothing.</p>
<h2>Why a black rectangle in Word isn't enough</h2>
<p>When you draw a black rectangle in Word, in a graphics program or with the “shapes” tool of a PDF reader, the rectangle is <strong>placed on top of the text</strong>. The text stays in the file, untouched. Anyone can:</p>
<ul>
<li>select the covered area and <strong>copy it</strong> into another program;</li>
<li>search for the name with <strong>Ctrl+F</strong> and find it;</li>
<li>open the PDF in an editor and <strong>move the rectangle</strong>;</li>
<li>read the text with a <strong>screen reader</strong> or a search engine that indexes the file.</li>
</ul>
<p>The same goes for a highlighter set to black and for text coloured white. Printing the document and scanning it again works, but it's slow, lowers the quality and makes the document no longer searchable.</p>
<h2>What real redaction means</h2>
<p>Redacting means <strong>deleting the content</strong> under the area, not just covering it. {{tool:oscura-pdf}} does it like this: every page with at least one redacted area is recreated as an image with the black boxes burned in, so what was underneath no longer exists in the file. The rest of the page's text is put back as an invisible layer, so the document stays searchable and copyable, except for the redacted parts.</p>
<h2>Redacting a PDF, step by step</h2>
<ol>
<li><strong>Open {{tool:oscura-pdf}}</strong> and choose the PDF. The file isn't uploaded to any server: everything happens in your browser.</li>
<li><strong>Search for the data to hide.</strong> In the panel you can type words or phrases (for example a surname and an address, separated by commas) and turn on the automatic search for <strong>IBANs</strong> (verified with their check digits), <strong>email addresses</strong> and <strong>phone numbers</strong>.</li>
<li><strong>Check the results.</strong> Each result has its own checkbox: untick the ones that must stay visible, for example the address of the office publishing the document.</li>
<li><strong>Cover the rest by hand.</strong> Drag on the page to cover signatures, stamps, photos, tables or any area. Boxes can be moved and resized.</li>
<li><strong>Press “Redact PDF”</strong> and download the file ending in <code>_redacted.pdf</code>.</li>
</ol>
<h2>Scans</h2>
<p>In a scan the text is an image: the automatic search finds nothing because there's no text to search. You have two options: cover the areas by hand, or run the document through {{tool:ocr-pdf}} first, save the searchable PDF and then search for the data in that. Check by eye anyway: text recognition can get a few characters wrong.</p>
<h2>Public records, legal documents and privacy</h2>
<p>Under data protection rules such as the GDPR, documents published online should follow the principle of <strong>data minimisation</strong>: publish only the personal data needed for the purpose. Health information and details that reveal someone's financial or social hardship deserve particular care.</p>
<p>Some typical situations:</p>
<ul>
<li><strong>council and board decisions</strong> naming grant recipients, tenants or employees;</li>
<li><strong>judgments and court documents</strong> to be shared with the parties' names removed;</li>
<li><strong>documents attached to an application</strong>, such as payslips, tenancy agreements or bank statements, where only some information is needed;</li>
<li><strong>quotes and offers</strong> to share without prices or other customers' details.</li>
</ul>
<p>For a document to publish, prepare a separate version and keep the original intact.</p>
<h2>Check the result</h2>
<p>After redacting, open the file and run three tests:</p>
<ol>
<li><strong>Search</strong> with Ctrl+F for one of the redacted items: it must find nothing.</li>
<li><strong>Select</strong> the black area and try to copy it: nothing must be copied.</li>
<li><strong>Look at the file properties</strong> (title, author, subject): they sometimes contain a name. To remove them use {{tool:rimuovi-metadati}}, or {{tool:sanitizza-pdf}} to also remove attachments, comments and hidden data.</li>
</ol>
<p>Remember the <strong>bookmarks</strong> and the <strong>file name</strong> too: a document called “DOC-Appeal-Surname.pdf” already reveals what you redacted inside.</p>
`,
  },
  {
    slug: "convert-thesis-to-pdfa",
    title: "How to convert your thesis to PDF/A (and documents for government submissions)",
    short: "What PDF/A is, why universities ask for it and how to get it for free, also for public applications.",
    desc: "How to convert your thesis or dissertation to PDF/A for free without uploading it: what PDF/A is, which version to choose, mistakes to avoid and documents for government submissions.",
    date: "2026-12-06",
    tools: ["pdf-in-pdfa", "unisci-pdf", "comprimi-pdf", "ocr-pdf"],
    body: `
<p>Many universities ask you to submit your thesis or dissertation as <strong>PDF/A</strong>, and the same format shows up more and more in public job applications, government forms and electronic court filing. It isn't a different format from PDF: it's a PDF with a few extra rules that guarantee the file can be opened and displayed the same way many years from now.</p>
<h2>What PDF/A is</h2>
<p>PDF/A is an international standard (ISO 19005) for long-term archiving. Compared with an ordinary PDF:</p>
<ul>
<li><strong>every font is embedded</strong> in the file, so the text looks the same on any computer;</li>
<li>colors have a <strong>declared profile</strong>, so they don't shift from one screen to another;</li>
<li>the file carries its <strong>metadata</strong> (title, author, dates) in a standard format;</li>
<li>JavaScript, audio and video, external content, attached files and passwords are <strong>not allowed</strong>.</li>
</ul>
<p>The most common versions are PDF/A-1b, PDF/A-2b and PDF/A-3b. The “b” means basic conformance, which guarantees the visual appearance: it's the level almost always required. FacilePDF creates <strong>PDF/A-2b</strong>, the most widely used version today.</p>
<h2>Converting your thesis to PDF/A, step by step</h2>
<ol>
<li><strong>Finish the thesis first.</strong> Merge the title page, chapters and appendices with {{tool:unisci-pdf}}, add page numbers and bookmarks: convert to PDF/A last, because many programs drop compliance when they save the file again.</li>
<li><strong>Open {{tool:pdf-in-pdfa}}</strong> and choose the file. The analysis tells you right away what needs fixing: fonts that aren't embedded, JavaScript, attachments, forms.</li>
<li><strong>If all fonts are embedded</strong> (almost always the case with theses exported from Word, LibreOffice or LaTeX), the conversion keeps text and graphics as vectors: the file stays identical and light.</li>
<li><strong>If some fonts are missing</strong>, the pages are recreated as sharp images with the original text hidden underneath: the thesis stays searchable and the text can be copied. At 200 dpi the quality is excellent in print too.</li>
<li><strong>Download the file</strong> ending in <code>_pdfa.pdf</code> and upload it.</li>
</ol>
<p>Your thesis isn't uploaded to any server: the conversion happens in your browser, even for documents hundreds of pages long.</p>
<h2>Exporting to PDF/A directly from Word or LibreOffice</h2>
<p>If you still have the original file, you can also export to PDF/A directly:</p>
<ul>
<li><strong>Word</strong> (Windows): <em>File › Save As › PDF › Options</em> and tick “PDF/A compliant”.</li>
<li><strong>LibreOffice</strong>: <em>File › Export As › Export as PDF</em> and tick “Archive (PDF/A, ISO 19005)”.</li>
<li><strong>LaTeX</strong>: the <code>pdfx</code> package with the <code>a-2b</code> option.</li>
</ul>
<p>If you then merge or edit the file with other programs, convert it to PDF/A again at the end.</p>
<h2>Public applications and government submissions</h2>
<p>Many public calls ask for CVs, certificates, publications and declarations as PDF/A, often with a size limit per file. A few tips:</p>
<ul>
<li><strong>Read the requirements:</strong> if they explicitly ask for PDF/A-1a or PDF/A-1b, check that PDF/A-2b is accepted too; most of the time they just say “PDF/A”.</li>
<li><strong>Merge first, then convert:</strong> if you must upload a single file with all your documents, merge them with {{tool:unisci-pdf}} and convert the result.</li>
<li><strong>Scanned documents:</strong> for a document signed by hand and scanned, the PDF/A is created with the text recognized by OCR, so the file stays searchable. To check the text first, use {{tool:ocr-pdf}}.</li>
<li><strong>If the file is too big</strong>, compress it with {{tool:comprimi-pdf}} <em>before</em> converting, then convert to PDF/A.</li>
<li><strong>Digital signatures:</strong> if the document must be digitally signed, convert it to PDF/A <em>before</em> signing. Any change after signing would invalidate the signature.</li>
</ul>
<h2>How to check that the file really is PDF/A</h2>
<p>Many PDF readers, like Adobe Acrobat Reader, show a blue bar saying the file complies with the PDF/A standard. For a full check there's veraPDF, the free, open-source reference validator. If a portal rejects the file, try converting with pages as images: it removes almost every cause of non-compliance.</p>`,
  },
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
    short: "Turn a PDF into an editable Word document, with tables, images and formatting, even from a scan.",
    desc: "How to convert a PDF to Word for free with no sign-up and no upload: what is rebuilt (tables, images, headers, formatting), how to handle scans and what to check in the Word file.",
    date: "2026-12-23",
    tools: ["pdf-in-word", "ocr-pdf"],
    body: `
<p>Converting a PDF to Word is what you need when you have to edit a document you received as a PDF: a contract, a form, a report, a thesis you only have as a PDF. How you do it depends on the kind of PDF.</p>
<h2>Digital PDF (created on a computer)</h2>
<p>If you can select the text in the PDF, it's a digital PDF.</p>
<ol>
<li>Open {{tool:pdf-in-word}} and select the file. The PDF is not uploaded to any server: the conversion happens in your browser.</li>
<li>Leave <strong>“Keep the layout”</strong> on if you want a document that looks like the original. With <strong>“New Word page for each PDF page”</strong> every page starts on a new sheet, as in the PDF.</li>
<li>Press <strong>“Convert to Word”</strong> and download the .docx file.</li>
</ol>
<h2>When the result is less faithful</h2>
<p>Some layouts are only approximated: tables without lines (the columns are lined up with tabs), rotated or vertical text, overlapping boxes, charts, pages with more than two columns. If your computer doesn't have the font used in the PDF, Word uses a similar one and some lines may wrap at a different point. Before you send the document, scroll through it and check tables and figures in particular.</p>
<h2>Scanned PDF or photo</h2>
<p>If the text can't be selected, the PDF is an image and there's no text to convert. You can try text recognition:</p>
<ol>
<li>Use {{tool:ocr-pdf}}, choose the file and the language, and create a “Searchable PDF”.</li>
<li>From the result screen, tap “PDF to Word” under “Continue with this file” (if you don't see it, open “More tools”).</li>
</ol>
<p>The Word file holds the recognized text. OCR is accurate, but there may be some mistakes.</p>
<h2>Only need the text?</h2>
<p>If you want to lay out the document your own way, turn off “Keep the layout”.</p>`,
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
  {
    slug: "bates-numbering-pdf",
    title: "Bates numbering: what it is and how to apply it to a PDF",
    short: "What the DOC-000001 code on legal documents is for, and how to add it for free, even to several files at once.",
    desc: "What Bates numbering is, when it's used (litigation, discovery, archives) and how to apply it to one or more PDFs for free, without uploading the files.",
    date: "2026-12-06",
    tools: ["numerazione-bates", "unisci-pdf", "numeri-di-pagina"],
    body: `
<p><strong>Bates numbering</strong> is a unique code stamped on every page of a set of documents. It's usually a prefix and a fixed-width number: <strong>DOC-000001</strong>, DOC-000002, DOC-000003 and so on. It's named after the numbering machine Edwin Bates invented in the late 19th century.</p>
<h2>What it's for</h2>
<p>With thousands of pages from different documents, “page 3” isn't enough: every file has a page 3. A Bates code identifies <strong>one page across the whole set</strong>, so anyone can refer to it without ambiguity (“see DOC-000417”).</p>
<ul>
<li>Litigation and discovery: documents filed with the court or produced to the other side.</li>
<li>Exhibit bundles, expert reports, insurance claims.</li>
<li>Company archives and documents handed to an auditor.</li>
</ul>
<h2>Choosing a prefix</h2>
<p>The prefix says where the documents come from: the case, the party or the kind of document, for example “DOC-”, “EX-” for exhibits, or a case code. Keep it short and use the same one for the whole set. Six digits (up to 999,999 pages) are almost always enough.</p>
<h2>How to apply it with FacilePDF</h2>
<ol>
<li>Open {{tool:numerazione-bates}} and choose one or more PDFs.</li>
<li>Put the files in the right order: the numbering continues from one file to the next.</li>
<li>Type the prefix, the first number and how many digits to use; choose the position (usually bottom right).</li>
<li>Press “Apply numbering”. With several files you get a ZIP; each file keeps its name, and you can add the range to it (e.g. <code>contract_DOC-000001-DOC-000042.pdf</code>).</li>
</ol>
<p>If you want a single PDF, merge the files first with {{tool:unisci-pdf}} and then apply the numbering.</p>
<h2>Tips</h2>
<ul>
<li>Always work on a copy: the numbering becomes part of the pages and can't be removed with one click.</li>
<li>On scans, turn on “White background behind the code” so it stays readable over text or marks.</li>
<li>To continue an existing numbering, set the first number (e.g. 151 if the last one was DOC-000150).</li>
<li>If you only need “Page 1 of 10”, use {{tool:numeri-di-pagina}}.</li>
</ul>
<p>Everything happens in your browser: the documents, often confidential, are never uploaded to a server.</p>`,
  },
];
