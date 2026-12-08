# Librerie incluse (vendor)

Le librerie di terze parti sono copiate come file statici in `public/assets/vendor/`. Non passano dal gestore pacchetti, quindi nessun servizio automatico (come Dependabot) avvisa se escono vulnerabilità: **questo file è il registro da controllare a mano**.

Promemoria: ricontrollare le versioni **ogni 3 mesi** (prossimo controllo: **marzo 2027**) e subito se esce una CVE su pdf.js, libheif, qpdf o Tesseract.

| Libreria | Versione | File in `public/assets/vendor/` | Fonte (npm / progetto) | Aggiornata il | Note |
|---|---|---|---|---|---|
| pdf.js (pdfjs-dist), build *legacy* | 6.5.438 | `pdf.min.mjs`, `pdf.worker.min.mjs`, `cmaps/`, `standard_fonts/`, `pdfjs-wasm/`, `pdfjs-iccs/` | `pdfjs-dist` | 2026-12-07 | Build legacy per i dispositivi meno recenti. Non compila mai codice preso dai PDF (scripting spento). `pdfjs-wasm/` contiene solo i decodificatori di immagini (OpenJPEG, JBIG2, qcms), non QuickJS. |
| heic-to (libheif 1.23.7) | 1.6.7 | `heic-to.csp.min.mjs` | `heic-to`, file `dist/csp/heic-to.min.js` | 2026-12-07 | Usare **sempre la build `csp`**: funziona senza `'unsafe-eval'`. Ha sostituito heic2any 0.0.4. |
| qpdf (qpdf-wasm) | qpdf 12.2.0 / qpdf-wasm 0.3.1 | `qpdf.js`, `qpdf.wasm` | `@neslinesli93/qpdf-wasm` (`github.com/neslinesli93/qpdf-wasm`) | 2026-12-07 (verificata) | La versione di qpdf si legge nel file: `strings qpdf.wasm \| grep -E '^1[0-9]\.[0-9]+\.[0-9]+$'`. |
| pdf-lib | 1.17.1 | `pdf-lib.min.js` | `pdf-lib` (anche in `package.json`) | — | Ultima versione; progetto non più mantenuto. |
| JSZip | 3.10.2 | `jszip.min.js` | `jszip` | 2026-12-07 | Il sito crea solo zip, non ne apre. CVE-2022-48285 corretta dalla 3.8.0. |
| Tesseract.js / tesseract.js-core | 7.0.0 | `tesseract/` (`tesseract.min.js`, `worker.min.js`, `tesseract-core-{lstm,simd-lstm,relaxedsimd-lstm}.wasm.js`), `tessdata/` | `tesseract.js`, `tesseract.js-core` | 2026-12-07 | Worker, core e lingue serviti dal sito: nessuna chiamata esterna. Il motore incluso è precedente a Tesseract 5.5.3: le CVE di ottobre 2026 (es. CVE-2026-73066) richiedono un file `.traineddata` manomesso, e i modelli li serve solo il sito. Aggiornare quando esce un core con Tesseract ≥ 5.5.3. Dalla v6 le parole con posizione arrivano solo chiedendo `{ blocks: true }` a `recognize`. |
| SortableJS | 1.15.7 | `Sortable.min.js` | `sortablejs` | 2026-12-07 | Superficie di sicurezza trascurabile. |

## Come aggiornare

1. Scaricare la nuova versione da npm (`npm pack <pacchetto>@<versione>`) e copiare **solo** i file elencati sopra.
2. Aggiornare questa tabella, `public/assets/vendor/LICENSES.txt` e, se cambia un nome di file, `scripts/build.mjs` (`LIBS`, `libFiles`, anteprima `CDN`).
3. `npm run build`, poi `npm test`: le prove usano gli stessi header di sicurezza del sito pubblicato.
4. Controllare che `public/_headers` non contenga `'unsafe-eval'` (a parte `'wasm-unsafe-eval'`): se una nuova libreria ne ha bisogno, cercare un'alternativa prima di accettarla.
