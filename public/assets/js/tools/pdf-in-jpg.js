/* FacilePDF — pdf-in-jpg. Loaded only in this tool's work area, after tools/common.js. */
(function () {
  const { T, V, I, esc, core, tr, isEn, pageGrid, fileHeader, radios, val, plural, loadSingle, isHeic, heicToJpeg, pageParagraphs, extractAll, buildDocx, previewPages } = window.PDFACILE_KIT;

  /* ---------- Da PDF a JPG ---------- */
  const PdfToImages = {
    fmt: "jpg",
    busyText: "Conversione in corso…",
    async onFiles(ctx, [file]) {
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + '<p class="small muted">Tocca le pagine per escluderle dalla conversione.</p>';
      const sync = () => {
        const n = this.grid.pages.filter((p) => p.selected).length;
        ctx.setStatus(n ? `${plural(n, "immagine", "immagini")} da creare` : "Seleziona almeno una pagina");
        ctx.setReady(n > 0);
      };
      this.grid = pageGrid(ctx.main, view, { selectable: true, allSelected: true, onChange: sync });
      ctx.side.innerHTML = `<h3>Immagini</h3>
        <div class="field"><span class="label">Formato</span>${radios("fmt", [["jpg", "JPG"], ["png", "PNG"], ["webp", "WebP"]], this.fmt, "cols")}</div>
        <div class="field"><span class="label">Qualità</span>${radios("dpi", [["72", "Bassa"], ["150", "Media"], ["300", "Alta"]], "150", "cols")}<span class="hint">Bassa 72 dpi · Media 150 dpi · Alta 300 dpi (stampa)</span></div>`;
      sync();
    },
    async run(ctx) {
      const u = core();
      const fmt = val(ctx.side, "fmt"), dpi = +val(ctx.side, "dpi");
      const view = await u.openView(this.bytes);
      const pages = this.grid.pages.filter((p) => p.selected);
      const base = u.baseName(this.file.name);
      const outputs = [];
      for (let k = 0; k < pages.length; k++) {
        const n = pages[k].index + 1;
        ctx.progress(k / pages.length, `Pagina ${n}`);
        const canvas = await u.renderPage(view, n, { scale: dpi / 72 });
        const type = { png: "image/png", webp: "image/webp", jpg: "image/jpeg" }[fmt];
        const blob = await new Promise((r) => canvas.toBlob(r, type, 0.9));
        canvas.width = canvas.height = 0;
        // Browsers that cannot write WebP (older Safari) return PNG instead: name the file after what it is.
        const ext = blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg";
        outputs.push({ blob, name: `${base}_pagina-${String(n).padStart(String(this.n).length, "0")}.${ext}` });
      }
      view.destroy();
      return { outputs, zipName: `${base}_immagini` };
    },
  };
  T["pdf-in-jpg"] = PdfToImages;
  T["pdf-in-png"] = Object.assign(Object.create(PdfToImages), { fmt: "png" });
  T["pdf-in-webp"] = Object.assign(Object.create(PdfToImages), { fmt: "webp" });
})();
