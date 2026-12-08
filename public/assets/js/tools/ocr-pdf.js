/* FacilePDF — ocr-pdf. Loaded only in this tool's work area, after tools/common.js. */
(function () {
  const { T, V, I, esc, core, tr, isEn, pageGrid, fileHeader, radios, val, plural, loadSingle, isHeic, heicToJpeg, pageParagraphs, extractAll, buildDocx, previewPages } = window.PDFACILE_KIT;

  /* ---------- OCR (tesseract.js, runs on the device) ---------- */
  let tessLoading = null;
  async function loadTesseract() {
    const u = core();
    if (!window.Tesseract) {
      tessLoading = tessLoading || u.loadScript(u.BASE + "vendor/tesseract/tesseract.min.js");
      await tessLoading;
    }
    return window.Tesseract;
  }
  const latin = (t) => t.replace(/[^\x20-\x7E -ÿ€]/g, "");
  T["ocr-pdf"] = {
    needsEngine: true,
    busyText: "Riconoscimento del testo…",
    sources: [],
    reset() { this.sources = []; },
    async onFiles(ctx, files, { append }) {
      const u = core();
      const pdf = files.find(u.isPdf);
      if (!append || pdf) this.sources = [];
      if (pdf) {
        const bytes = await u.bytes(pdf);
        const view = await u.openView(bytes);
        this.sources = [{ kind: "pdf", file: pdf, bytes, pages: view.numPages }];
        ctx.main.innerHTML = fileHeader(pdf, plural(view.numPages, "pagina", "pagine"));
        await previewPages(ctx, view);
        view.destroy();
      } else {
        if (!append) ctx.main.innerHTML = `<div class="panel-title"><strong>Immagini</strong></div><div class="thumbs" id="ocr-list"></div>`;
        const list = ctx.main.querySelector("#ocr-list");
        for (const f of files) {
          this.sources.push({ kind: "img", file: f });
          list.append(u.el(`<div class="thumb"><div class="sheet"><img alt="" src="${URL.createObjectURL(f)}"></div><div class="cap">${esc(f.name)}</div></div>`));
        }
      }
      ctx.side.innerHTML = `<h3>Riconoscimento</h3>
        <div class="field"><span class="label">Lingua del testo</span>${radios("lang", [["ita", "Italiano"], ["eng", "Inglese"], ["ita+eng", "Entrambe"]], isEn() ? "eng" : "ita")}</div>
        <div class="field"><span class="label">Risultato</span>${radios("out", [["pdf", "PDF ricercabile"], ["txt", "File di testo"]], "pdf", "cols")}</div>
        <p class="small muted">Il riconoscimento avviene sul tuo dispositivo: servono alcuni secondi per pagina. La prima volta vengono scaricati i dati della lingua (2–5 MB).</p>`;
      const n = this.sources.reduce((s, x) => s + (x.pages || 1), 0);
      ctx.setStatus(plural(n, "pagina da riconoscere", "pagine da riconoscere"));
      ctx.setReady(n > 0);
    },
    async run(ctx) {
      const u = core();
      const L = u.lib();
      const lang = val(ctx.side, "lang"), out = val(ctx.side, "out");
      ctx.progress(null, "Carico il motore di riconoscimento…");
      const Tesseract = await loadTesseract();
      const abs = (p) => new URL(u.BASE + p, location.href).href;
      let current = { i: 0, n: 1 };
      // The Italian model asks for an "ita.special-words" list that tessdata doesn't ship: skip it.
      const NO_USER_WORDS = { user_words_suffix: "" };
      const worker = await Tesseract.createWorker(lang, 1, {
        workerPath: abs("vendor/tesseract/worker.min.js"),
        corePath: abs("vendor/tesseract/"),
        langPath: abs("vendor/tessdata"),
        logger: (m) => {
          if (m.status === "recognizing text") ctx.progress((current.i + m.progress) / current.n, `Pagina ${current.i + 1} di ${current.n}`);
          else if (/loading/.test(m.status)) ctx.progress(null, "Carico i dati della lingua…");
        },
      }, NO_USER_WORDS);
      // Collect page images.
      const jobs = [];
      for (const src of this.sources) {
        if (src.kind === "pdf") for (let i = 1; i <= src.pages; i++) jobs.push({ src, page: i });
        else jobs.push({ src });
      }
      current.n = jobs.length;
      const doc = out === "pdf" ? await L.PDFDocument.create() : null;
      const font = doc ? await doc.embedFont(L.StandardFonts.Helvetica) : null;
      const texts = [];
      let view = null;
      try {
        for (let k = 0; k < jobs.length; k++) {
          current.i = k;
          const job = jobs[k];
          let canvas, wPt, hPt;
          if (job.src.kind === "pdf") {
            view = view || (await u.openView(job.src.bytes));
            const page = await view.getPage(job.page);
            const vp = page.getViewport({ scale: 1 });
            wPt = vp.width; hPt = vp.height;
            canvas = await u.renderPage(view, job.page, { scale: 2.5 });
          } else {
            const bmp = await createImageBitmap(job.src.file);
            const s = Math.min(1, 3000 / Math.max(bmp.width, bmp.height));
            canvas = document.createElement("canvas");
            canvas.width = Math.round(bmp.width * s); canvas.height = Math.round(bmp.height * s);
            const c2 = canvas.getContext("2d");
            c2.fillStyle = "#fff"; c2.fillRect(0, 0, canvas.width, canvas.height);
            c2.drawImage(bmp, 0, 0, canvas.width, canvas.height);
            wPt = (canvas.width / s) * 0.75; hPt = wPt * canvas.height / canvas.width;
            const maxSide = 842; // keep image pages near A4 size
            const k2 = Math.min(1, maxSide / Math.max(wPt, hPt));
            wPt *= k2; hPt *= k2;
          }
          const { data } = await worker.recognize(canvas, {}, { text: true, blocks: true });
          texts.push(data.text.trim());
          if (doc) {
            const jpg = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.75));
            const img = await doc.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
            const pg = doc.addPage([wPt, hPt]);
            pg.drawImage(img, { x: 0, y: 0, width: wPt, height: hPt });
            const sx = wPt / canvas.width, sy = hPt / canvas.height;
            const words = data.words || (data.blocks || []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words)));
            for (const w of words) {
              const t = latin(w.text || "").trim();
              if (!t) continue;
              const { x0, y0, x1, y1 } = w.bbox;
              const h = (y1 - y0) * sy;
              const target = (x1 - x0) * sx;
              const unit = font.widthOfTextAtSize(t, 1);
              if (!unit || h <= 0) continue;
              const size = Math.max(1, Math.min(h * 1.2, target / unit));
              pg.drawText(t, { x: x0 * sx, y: hPt - y1 * sy + h * 0.15, size, font, opacity: 0 });
            }
          }
          canvas.width = canvas.height = 0;
        }
      } finally {
        if (view) view.destroy();
        await worker.terminate();
      }
      const base = u.baseName(this.sources[0].file.name);
      const words = texts.join(" ").split(/\s+/).filter(Boolean).length;
      const html = `<p class="small muted">${words.toLocaleString("it-IT")} parole riconosciute.</p>`;
      if (!words) throw new Error("Non ho riconosciuto nessun testo. Controlla che la scansione sia nitida e che la lingua scelta sia giusta.");
      if (doc) return { title: "PDF ricercabile pronto", html, outputs: [{ blob: await u.savePdf(doc), name: `${base}_ricercabile.pdf` }] };
      return { title: "Testo riconosciuto", html: html + `<pre class="text-preview">${esc(texts.join("\n\n").slice(0, 1500))}</pre>`, outputs: [{ blob: new Blob([texts.join("\n\n")], { type: "text/plain;charset=utf-8" }), name: `${base}.txt` }] };
    },
  };
})();
