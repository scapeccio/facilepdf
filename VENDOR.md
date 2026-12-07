# Librerie incluse (vendor)

Le librerie di terze parti sono copiate come file statici in `public/assets/vendor/`. Non passano dal gestore pacchetti, quindi nessun servizio automatico (come Dependabot) avvisa se escono vulnerabilità: **questo file è il registro da controllare a mano**.

Promemoria: ricontrollare le versioni **ogni 3 mesi** (prossimo controllo: **marzo 2027**) e subito se esce una CVE su pdf.js, libheif, qpdf o Tesseract.

| Libreria | Versione | File in `public/assets/vendor/` | Fonte (npm / progetto) | Aggiornata il | Note |
|---|---|---|---|---|---|
| pdf.js (pdfjs-dist), build *legacy* | 6.5.438 | `pdf.min.mjs`, `pdf.worker.min.mjs`, `cmaps/`, `standard_fonts/`, `pdfjs-wasm/`, `pdfjs-iccs/` | `pdfjs-dist` | 2026-12-07 | Build legacy per i dispositivi meno recenti. Non compila mai codice preso dai PDF (scripting spento). `pdfjs-wasm/` contiene solo i decodificatori di immagini (OpenJPEG, JBIG2, qcms), non QuickJS. |
| heic-to (libheif 1.23.7) | 1.6.7 | `heic-to.csp.min.mjs` | `heic-to`, file `dist/csp/heic-to.min.js` | 2026-12-07 | Usare **sempre la build `csp`**: funziona senza `'unsafe-eval'`. Ha sostituito heic2any 0.0.4. |
| qpdf (qpdf-wasm) | qpdf 11.7.0 / qpdf-wasm 0.3.1 | `qpdf.js`, `qpdf.wasm` | `github.com/neslinesli93/qpdf-wasm` | — | Un po' indietro rispetto a qpdf 11.9/11.10; aggiornare quando esce una build WASM più recente. |
| pdf-lib | 1.17.1 | `pdf-lib.min.js` | `pdf-lib` (anche in `package.json`) | — | Ultima versione; progetto non più mantenuto. |
| JSZip | 3.10.1 | `jszip.min.js` | `jszip` | — | Corregge CVE-2022-48285. |
| Tesseract.js / tesseract.js-core | 5.1.1 | `tesseract/`, `tessdata/` | `tesseract.js`, `tesseract.js-core` | — | Worker, core e lingue serviti dal sito: nessuna chiamata esterna. |
| SortableJS | 1.15.6 | `Sortable.min.js` | `sortablejs` | — | Superficie di sicurezza trascurabile. |

## Come aggiornare

1. Scaricare la nuova versione da npm (`npm pack <pacchetto>@<versione>`) e copiare **solo** i file elencati sopra.
2. Aggiornare questa tabella, `public/assets/vendor/LICENSES.txt` e, se cambia un nome di file, `scripts/build.mjs` (`LIBS`, `libFiles`, anteprima `CDN`).
3. `npm run build`, poi `npm test`: le prove usano gli stessi header di sicurezza del sito pubblicato.
4. Controllare che `public/_headers` non contenga `'unsafe-eval'` (a parte `'wasm-unsafe-eval'`): se una nuova libreria ne ha bisogno, cercare un'alternativa prima di accettarla.
