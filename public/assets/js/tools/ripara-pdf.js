/* FacilePDF — ripara-pdf: rebuild damaged PDFs. First qpdf (rebuilds the cross-reference table and recovers
   objects), then pdf-lib's tolerant reader, and as a last resort pages redrawn as images from whatever pdf.js can
   still display. Each step is tried only if the previous one failed. */
(function () {
  const { T, esc, core, fileHeader, rasterize } = window.PDFACILE_KIT;

  async function opens(u, bytes) {
    try { const v = await u.openView(bytes); const n = v.numPages; v.destroy(); return n; } catch (e) { return e.code === "encrypted" ? -1 : 0; }
  }

  T["ripara-pdf"] = {
    busyText: "Riparazione in corso…",
    async onFiles(ctx, [file]) {
      const u = core();
      this.file = file;
      this.bytes = await u.bytes(file);
      const head = new TextDecoder("latin1").decode(this.bytes.subarray(0, 1024));
      const isPdf = head.includes("%PDF");
      const n = isPdf ? await opens(u, this.bytes) : 0;
      if (n === -1) throw u.encryptedError();
      ctx.main.innerHTML = fileHeader(file) + `<div class="notice" style="margin-top:12px">${!isPdf
        ? "<strong>Questo file non sembra un PDF:</strong> manca l'intestazione iniziale. Proverò comunque a recuperare quello che si può."
        : n ? `<strong>Il file si apre (${n} ${n === 1 ? "pagina" : "pagine"}).</strong> La riparazione ricostruisce la sua struttura interna: utile se altri programmi danno errori, lo aprono a metà o non riescono a stamparlo.`
          : "<strong>Il file non si apre.</strong> Proverò a ricostruirne la struttura e a recuperare le pagine leggibili."}</div>
        <p class="small muted" style="margin-top:10px">La riparazione recupera i danni più comuni (download interrotti, file salvati male da alcuni programmi). Se il file è troppo danneggiato, alcune pagine potrebbero non essere recuperabili.</p>`;
      ctx.side.innerHTML = `<h3>Ripara</h3>
        <label class="check"><input type="checkbox" id="rp-raster" checked> Se serve, ricostruisci le pagine come immagini</label>
        <p class="hint small muted">Ultima risorsa, usata solo se gli altri metodi non bastano: le pagine restano leggibili ma il testo non è più selezionabile.</p>`;
      ctx.setStatus("Pronto per la riparazione");
      ctx.setReady(true);
    },
    async run(ctx) {
      const u = core();
      const L = u.lib();
      const name = `${u.baseName(this.file.name)}_riparato.pdf`;
      const before = await opens(u, this.bytes);
      // 1. qpdf
      try {
        ctx.progress(null, "Ricostruisco la struttura del file…");
        const r = await u.runQpdf(this.bytes, ["IN", "--object-streams=preserve", "OUT"]);
        if (r.ok) {
          const n = await opens(u, r.out);
          if (n > 0) {
            return { title: "PDF riparato", html: `<p class="small muted">${esc(before > 0 ? `Struttura ricostruita. ${n} ${n === 1 ? "pagina" : "pagine"}.` : `Struttura ricostruita: ${n} ${n === 1 ? "pagina recuperata" : "pagine recuperate"}.`)}</p>`, outputs: [{ blob: u.pdfBlob(r.out), name }] };
          }
        }
      } catch (e) { /* qpdf unavailable: next method */ }
      // 2. pdf-lib, tolerant
      try {
        ctx.progress(null, "Provo un secondo metodo…");
        const doc = await L.PDFDocument.load(this.bytes, { updateMetadata: false, throwOnInvalidObject: false, ignoreEncryption: false });
        const fresh = await L.PDFDocument.create();
        const pages = await fresh.copyPages(doc, doc.getPageIndices());
        pages.forEach((p) => fresh.addPage(p));
        if (pages.length) {
          const bytes = await fresh.save();
          const n = await opens(u, bytes);
          if (n > 0) return { title: "PDF riparato", html: `<p class="small muted">${esc(`Pagine copiate in un file nuovo: ${n} ${n === 1 ? "pagina recuperata" : "pagine recuperate"}.`)}</p>`, outputs: [{ blob: u.pdfBlob(bytes), name }] };
        }
      } catch (e) { /* next */ }
      // 3. Images from what pdf.js can still render
      if (before > 0 && ctx.side.querySelector("#rp-raster").checked) {
        const blob = await rasterize(ctx, this.bytes, { dpi: 200, quality: 0.85 });
        return { title: "PDF ricostruito", html: `<p class="small muted">${esc(`${before === 1 ? "La pagina leggibile è stata ricostruita come immagine" : `Le ${before} pagine leggibili sono state ricostruite come immagini`}: l'aspetto è lo stesso, ma il testo non è più selezionabile. Puoi renderlo di nuovo ricercabile con «Testo da scansione (OCR)».`)}</p>`, outputs: [{ blob, name }] };
      }
      throw new Error("Non sono riuscito a riparare questo file: è troppo danneggiato oppure non è un PDF.");
    },
  };
})();
