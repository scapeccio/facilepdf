/* FacilePDF — dividi-pagine-a-meta: each page becomes two (left/right or top/bottom), e.g. a book scanned two pages at a time.
   Nothing is redrawn: each half is the same page with a smaller visible area (crop box), so text and quality stay as they are. */
(function () {
  const { T, core, pageGrid, fileHeader, radios, val, plural, loadSingle } = window.PDFACILE_KIT;

  T["dividi-pagine-a-meta"] = {
    async onFiles(ctx, [file]) {
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + '<p class="small muted">La linea tratteggiata mostra dove viene tagliata ogni pagina.</p>';
      this.grid = pageGrid(ctx.main, view, {});
      ctx.side.innerHTML = `<h3>Come dividere</h3>
        ${radios("dir", [["v", "Sinistra | destra"], ["h", "Sopra / sotto"]], "v")}
        <label class="check"><input type="checkbox" id="skip-first"> Non dividere la prima pagina (copertina)</label>
        <label class="check"><input type="checkbox" id="skip-last"> Non dividere l'ultima pagina</label>
        <label class="check"><input type="checkbox" id="rtl"> Ordine da destra a sinistra (o dal basso)</label>
        <p class="small muted" id="half-info"></p>`;
      const refresh = () => {
        const dir = val(ctx.side, "dir");
        this.grid.grid.classList.toggle("cut-v", dir === "v");
        this.grid.grid.classList.toggle("cut-h", dir === "h");
        const split = this.splitPages().length;
        ctx.side.querySelector("#half-info").textContent = `Il nuovo PDF avrà ${plural(this.n + split, "pagina", "pagine")}.`;
        ctx.setStatus(`${plural(split, "pagina da dividere", "pagine da dividere")}`);
        ctx.setReady(split > 0);
      };
      ctx.side.addEventListener("change", refresh);
      refresh();
    },
    /** 0-based indices of the pages to cut. */
    splitPages() {
      const first = document.getElementById("skip-first").checked, last = document.getElementById("skip-last").checked;
      return Array.from({ length: this.n }, (_, i) => i).filter((i) => !(first && i === 0) && !(last && i === this.n - 1));
    },
    async run(ctx) {
      const u = core();
      const { PDFDocument, PDFName } = u.lib();
      const dir = val(ctx.side, "dir");
      const rtl = document.getElementById("rtl").checked;
      const cut = new Set(this.splitPages());
      const src = await u.openEdit(this.bytes);
      const d = await PDFDocument.create();
      const indices = [];
      for (let i = 0; i < this.n; i++) indices.push(i, ...(cut.has(i) ? [i] : []));
      const copies = await d.copyPages(src, indices);
      let k = 0;
      for (let i = 0; i < this.n; i++) {
        if (!cut.has(i)) { d.addPage(copies[k++]); continue; }
        const halves = [copies[k++], copies[k++]];
        // Halves in reading order, in the coordinates the reader sees (the page may be rotated).
        const g = u.geom(halves[0]);
        const rects = dir === "v"
          ? [[0, 0, g.dw / 2, g.dh], [g.dw / 2, 0, g.dw, g.dh]]
          : [[0, 0, g.dw, g.dh / 2], [0, g.dh / 2, g.dw, g.dh]];
        if (rtl) rects.reverse();
        halves.forEach((p, h) => {
          const [x0, y0, x1, y1] = rects[h];
          const a = g.toPdf(x0, y0), b = g.toPdf(x1, y1);
          const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), w = Math.abs(a[0] - b[0]), hh = Math.abs(a[1] - b[1]);
          p.setMediaBox(x, y, w, hh);
          p.setCropBox(x, y, w, hh);
          for (const box of ["TrimBox", "BleedBox", "ArtBox"]) p.node.delete(PDFName.of(box));
          d.addPage(p);
        });
      }
      return [{ blob: await u.savePdf(d), name: `${u.baseName(this.file.name)}_mezze-pagine.pdf` }];
    },
  };
})();
