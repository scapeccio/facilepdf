# FacilePDF

> Codice sorgente di https://facilepdf.it, pubblicato perché chiunque possa verificare cosa fa il sito (copia pubblica: https://github.com/scapeccio/facilepdf). Licenza MIT (vedi `LICENSE`); le librerie in `public/assets/vendor/` hanno le loro licenze. La cartella del progetto e il nome del Worker su Cloudflare restano `pdfacile` (nomi interni).

Sito di strumenti PDF in italiano, tipo iLovePDF, dove **tutto avviene nel browser**: i file non vengono caricati su nessun server.

## Strumenti (73)

Sei categorie; in home ci sono la ricerca, i «Più usati» e le categorie (sul telefono a fisarmonica). Le varianti (Elimina pagine, Aggiungi pagine vuote, Inverti ordine, Crea indice, Etichette di pagina, Rimuovi metadati, Rimuovi pagine vuote, Inverti colori, Colore di sfondo, Effetto scansione, Appiattisci, Ripara, Rimuovi annotazioni, Ripulisci, Permessi, Estrai allegati, Poster, Tutto in una pagina, PDF in CSV/PNG/WebP, Markdown/CSV/PNG/WebP/SVG in PDF, Timbri, Sovrapponi, Cambia colore del testo, Livelli, Linearizza) non sono in home ma si trovano con la ricerca.

- **Organizza**: Unisci, Dividi, Estrai pagine, Organizza pagine (riordina, ruota, duplica, elimina, pagine vuote, inverti), Ruota (anche ad angolo libero), Fronte/retro e alterna, Dividi pagine a metà, Più pagine per foglio, Opuscolo, Elimina pagine, Aggiungi pagine vuote, Inverti ordine pagine, Rimuovi pagine vuote (rilevate in automatico), Ridimensiona pagine (A4, A3, Lettera…), Allegati (vedi, aggiungi, togli), Estrai allegati, Poster su più fogli, Tutto in una pagina
- **Modifica e annota**: Firma, Numeri di pagina, Numerazione Bates (anche su più file di seguito), Intestazione e piè di pagina, Segnalibri (con indice cliccabile facoltativo), Crea indice, Etichette di pagina, Ritaglia (a mano o togliendo i margini vuoti), Filigrana, Compila moduli (applica controlli e calcoli del modulo senza eseguirne gli script, firma a mano nei campi firma), Carta intestata (sotto o sopra il testo, prima pagina diversa), Rimuovi annotazioni, **Annota** (testo, evidenziatore, sottolineato, barrato, frecce, forme, immagini), **Confronta** (parole aggiunte e tolte, zone cambiate, resoconto PDF), **Crea modulo** (testo con controlli su numeri, importi, email, telefono, CAP, codice fiscale, partita IVA e IBAN; caselle, scelte/radio, menu, date, calcoli con somma/media/formula, campo firma digitale), Timbri (Approvato, Pagato, Copia conforme, Ricevuto con data, Bozza, testo o immagine), Sovrapponi PDF, Cambia colore del testo, Livelli (OCG: vedi, spegni, elimina)
- **Converti in PDF**: da JPG/PNG/WebP/SVG, da HEIC, da testo, da Markdown, da CSV; HEIC in JPG
- **Converti da PDF**: in JPG/PNG/WebP, in Word, in Excel, CSV, JSON e Markdown (tabelle), in testo, OCR, Estrai immagini (qualità originale)
- **Ottimizza e ripara**: Comprimi (leggera senza perdita, media, forte), Metadati (vedi, modifica, rimuovi), Rimuovi metadati, Bianco e nero (mantenendo il testo o in immagini), Inverti colori, Colore di sfondo, Migliora scansione, Effetto scansione, **PDF/A-2b** (diretto se i caratteri sono incorporati, altrimenti pagine in immagini con testo invisibile/OCR; profilo sRGB, XMP, ID), Raddrizza scansioni, Ripara PDF, Linearizza (visualizzazione web veloce)
- **Proteggi**: Proteggi (AES-256, limiti stampa/copia/modifica), Sblocca, Appiattisci (pagine in immagini), Permessi (limiti senza password di apertura), Ripulisci (JavaScript, allegati, metadati, dati nascosti), **Oscura** (cancellazione vera: pagine in immagini con testo invisibile fuori dai riquadri; ricerca di parole, codici fiscali, IBAN, email, telefoni)

Altre funzioni:
- **Continua con…**: passa il risultato a un altro strumento senza riscaricarlo.
- **PDF firmati digitalmente**: gli strumenti che modificano il PDF avvisano che la firma non sarà più valida.
- **Installabile** come app (PWA), funziona anche offline.
- Su Android compare nel menu **Condividi** per PDF e immagini.
- Una pagina per strumento, con testo, «Come si fa», domande frequenti e dati strutturati per Google; sitemap e robots.txt.
- Nessun servizio esterno: font e librerie sono ospitati nel sito, nessun cookie.

## Struttura

```
public/                 ← il sito da pubblicare (già generato)
  index.html            home
  <strumento>/index.html  una pagina per strumento
  assets/js/meta.js     catalogo strumenti (nomi, titoli e descrizioni per Google, FAQ)
  assets/js/content.js  testi lunghi delle pagine strumento (a cosa serve, casi d'uso, FAQ)
  assets/js/guides.js   le guide (/guide/…)
  assets/js/views.js    template HTML condivisi
  assets/js/core.js     motore comune (file, miniature, risultati, salvataggio)
  assets/js/tools/common.js  funzioni comuni agli strumenti (miniature, geometria pagine, campi)
  assets/js/tools/<slug>.js  logica di un singolo strumento (la pagina carica solo il suo)
  assets/vendor/        pdf-lib, pdf.js, JSZip, SortableJS, qpdf (WebAssembly)
  sw.js, manifest.webmanifest, _headers (sicurezza e cache per Cloudflare)
scripts/build.mjs       rigenera le pagine da meta.js, content.js, guides.js e views.js
scripts/og.cjs          rigenera le immagini per i social (public/og/, 1200×630)
tests/e2e.cjs           test automatico di tutti gli strumenti in Chromium
preview/index.html      versione a pagina singola per l'anteprima su claude.ai
```

## Comandi

```sh
npm install          # solo per i test
npm run build        # rigenera public/ (SITE_URL=https://tuodominio.it npm run build)
npm run serve        # http://localhost:8080
npm test             # prova tutti gli strumenti e controlla i file prodotti
```

## Pubblicare su Cloudflare Pages (gratis)

1. Su dash.cloudflare.com → Workers e Pages → Crea → Pages → Collega a Git, e scegli questo repository.
2. Comando di build: *lasciare vuoto*. Directory di output: `pdfacile/public`.
3. Dopo il primo deploy il sito è su `https://<nome>.pages.dev`.
4. Per un dominio tuo: aggiungilo in *Domini personalizzati*, poi rigenera con
   `SITE_URL=https://tuodominio.it npm run build` e fai commit (aggiorna canonical e sitemap).

In alternativa, senza collegare GitHub: `npx wrangler pages deploy pdfacile/public`.

## Note

- La compressione «Media» e «Forte» trasforma le pagine in immagini (il testo non è più selezionabile); «Leggera» non cambia nulla dell'aspetto.
- La firma è grafica, non una firma digitale qualificata.
- I limiti di stampa/copia di «Proteggi PDF» sono rispettati dai lettori comuni ma non sono una protezione assoluta; la password di apertura è una cifratura AES-256 vera.

## Pubblicità (Google AdSense)

Gli spazi pubblicitari sono già nel sito ma **spenti**: finché non si configura AdSense non si vede nulla e non viene caricato niente da Google.

Posizioni: home (tra la prima e la seconda categoria), pagina strumento (sotto l'area di lavoro, fuori dal riquadro isolato), guide, colonna laterale 160×600 solo su schermi oltre 1480 px. Ogni spazio ha la scritta «Pubblicità». **Mai dentro l'area di lavoro** (vedi sotto): lì non si carica nessuno script di terzi.

Per attivarla, dopo l'approvazione del sito in AdSense:
1. In `public/assets/js/ads-config.js` inserisci il codice editore (`ca-pub-…`) e l'ID delle unità pubblicitarie.
2. In AdSense → Privacy e messaggi → GDPR crea e pubblica il messaggio di consenso (gratuito, certificato da Google).
3. `npm run build`: crea `ads.txt`, aggiorna la pagina privacy, mostra il link «Preferenze cookie» e allarga le regole di sicurezza (`_headers`) ai domini di Google.
4. Commit e pubblicazione.

## Area di lavoro isolata (strumenti.facilepdf.it)

Nella pagina di uno strumento (`/comprimi-pdf/`) testi, guide e pubblicità arrivano da facilepdf.it, mentre l'area di lavoro (scelta del file, elaborazione, download) è un iframe servito da **un'altra origine**, `https://strumenti.facilepdf.it/strumento/comprimi-pdf/`.

- Il browser impedisce agli script della pagina, compresi quelli di AdSense, di leggere un iframe di un'altra origine (same-origin policy).
- Le pagine `/strumento/*` hanno una Content Security Policy severa (in `_headers`, generato da `build.mjs`): solo codice del sito, nessuna connessione verso altri siti (`connect-src 'self'`), incorporabili solo da facilepdf.it. Gli strumenti HEIC hanno in più `'unsafe-eval'`, che serve al decodificatore e non apre la rete.
- Pagina e riquadro si scambiano solo messaggi di impaginazione (altezza, parte visibile, scorrimento, «vai allo strumento X»). L'unico passaggio di file è dalla pagina al riquadro: un file condiviso da un'altra app (menu Condividi di Android) arriva nella memoria di facilepdf.it, e la pagina strumento lo consegna al riquadro e lo cancella prima di caricare la pubblicità.
- «Continua con…» resta tutto dentro strumenti.facilepdf.it. Il riquadro ha un suo service worker (`/strumento/sw.js`) per funzionare offline.
- Fuori da facilepdf.it (anteprime, `*.workers.dev`, test locali) il riquadro viene caricato dalla stessa origine della pagina: funziona, ma senza isolamento. Per i test si può forzare l'origine con `window.PDFACILE_FRAME_ORIGIN`.
- Origini: `SITE_URL` (predefinito `https://facilepdf.it`) e `FRAME_URL` (predefinito `https://strumenti.` + dominio) in `npm run build`.

**Configurazione su Cloudflare (una volta sola, gratis):** Workers e Pages → worker `pdfacile` → Impostazioni → Domini e route → Aggiungi → Dominio personalizzato → `strumenti.facilepdf.it`. Lo stesso Worker serve entrambi i nomi; Cloudflare crea da solo il record DNS e il certificato. Finché il dominio non è aggiunto, le pagine strumento di facilepdf.it mostrano un riquadro vuoto.

## SEO

- Titoli e descrizioni con le parole cercate («unire pdf», «comprimere pdf»…), in `meta.js`.
- Testi «a cosa serve», casi d'uso e domande frequenti per ogni strumento, in `content.js`.
- Sezione **Guide** (`guides.js`), collegata agli strumenti; per aggiungere una guida basta un nuovo elemento nell'elenco, poi `node scripts/og.cjs && npm run build`.
- Briciole di pane visibili e nei dati strutturati, immagini 1200×630 per i social, sitemap con tutte le pagine.
- Spazi pubblicitari con altezza riservata, per non spostare la pagina quando l'annuncio si carica.

## Versione inglese (/en/)

- Ogni pagina esiste in italiano e in inglese (`/unisci-pdf/` ↔ `/en/merge-pdf/`), con `hreflang`, sitemap bilingue, manifest e immagini social in inglese.
- Testi inglesi: `meta.en.js` (strumenti), `content.en.js` (pagine), `guides.en.js` (guide).
- Interfaccia degli strumenti: `i18n.js` traduce i testi mostrati a schermo (frasi esatte + schemi con numeri) e i nomi dei file scaricati. Se aggiungi un testo italiano nell'interfaccia, aggiungi la traduzione in `i18n.js`: il test «versione inglese» segnala i testi rimasti in italiano.
- Selettore IT/EN in alto e avviso discreto quando la lingua del browser non coincide con la pagina.

## Strumenti di conversione (tutti nel browser)

Da PDF a Word (.docx), Da PDF a testo, Testo da scansione (OCR con tesseract.js, dati italiano/inglese inclusi nel sito), Da HEIC a PDF, Da HEIC a JPG, Da testo a PDF.
