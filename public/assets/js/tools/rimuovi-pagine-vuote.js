/* FacilePDF — rimuovi-pagine-vuote: find blank or nearly blank pages (rendered small, counting pixels that differ from the paper colour),
   show them already marked for deletion, and save the rest. Useful for duplex scans with empty backs. */
(function () {
  const { T, core, pageGrid, fileHeader, plural, loadSingle, paperColor, isInk } = window.PDFACILE_KIT;

  T["rimuovi-pagine-vuote"] = {
    async onFiles(ctx, [file]) {
      const u = core();
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + '<p class="small muted">Le pagine segnate verranno eliminate. Tocca una pagina per cambiare.</p>';
      this.grid = pageGrid(ctx.main, view, { onClick: (p) => (p.deleted = !p.deleted), onChange: () => this.status(ctx), deleteLabel: "vuota" });
      ctx.side.innerHTML = `<h3>Pagine vuote</h3>
        <div class="field"><label for="sens">Tolleranza <output class="small muted" id="sens-v"></output></label><input id="sens" type="range" min="0" max="20" value="5">
          <span class="hint">Alzala se le scansioni hanno un po' di sporco o il bordo del foglio; abbassala se vengono segnate pagine con poco testo.</span></div>
        <p class="small muted" id="blank-found"></p>`;
      // Share of dark pixels in each page, from small renders.
      this.ink = [];
      for (let i = 1; i <= this.n; i++) {
        ctx.setStatus(`Controllo le pagine: ${i} di ${this.n}`);
        const c = await u.renderPage(view, i, { width: 120 });
        const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
        const paper = paperColor(d, c.width, c.height);
        let dark = 0;
        // Ignore a 4% border, where scanners leave shadows.
        const bx = Math.round(c.width * 0.04), by = Math.round(c.height * 0.04);
        let total = 0;
        for (let y = by; y < c.height - by; y++) for (let x = bx; x < c.width - bx; x++) {
          const k = (y * c.width + x) * 4;
          total++;
          if (isInk(d, k, paper, 55)) dark++;
        }
        this.ink.push(dark / total);
      }
      const mark = () => {
        const tol = +document.getElementById("sens").value;
        ctx.side.querySelector("#sens-v").textContent = `${(tol / 10).toLocaleString(document.documentElement.lang || "it", { minimumFractionDigits: 1 })}%`;
        this.grid.pages.forEach((p) => (p.deleted = this.ink[p.index] <= tol / 1000));
        this.grid.paintAll();
        this.status(ctx);
      };
      ctx.side.querySelector("#sens").addEventListener("input", mark);
      mark();
    },
    status(ctx) {
      const n = this.grid.pages.filter((p) => p.deleted).length;
      ctx.side.querySelector("#blank-found").textContent = n ? `Trovate ${plural(n, "pagina vuota", "pagine vuote")}.` : "Nessuna pagina vuota trovata.";
      if (!n) { ctx.setStatus("Nessuna pagina da eliminare"); ctx.setReady(false); return; }
      if (n >= this.n) { ctx.setStatus("Devi lasciare almeno una pagina"); ctx.setReady(false); return; }
      ctx.setStatus(`${plural(n, "pagina da eliminare", "pagine da eliminare")} · ${plural(this.n - n, "pagina resta", "pagine restano")}`);
      ctx.setReady(true);
    },
    async run(ctx) {
      const u = core();
      const { PDFDocument } = u.lib();
      const keep = this.grid.pages.filter((p) => !p.deleted).map((p) => p.index);
      const src = await u.openEdit(this.bytes);
      const d = await PDFDocument.create();
      (await d.copyPages(src, keep)).forEach((p) => d.addPage(p));
      return [{ blob: await u.savePdf(d), name: `${u.baseName(this.file.name)}_senza-vuote.pdf` }];
    },
  };
})();
