/* FacilePDF — inverti-pagine: the last page becomes the first (whole document or a range). */
(function () {
  const { T, core, pageGrid, fileHeader, radios, val, plural, loadSingle } = window.PDFACILE_KIT;

  T["inverti-pagine"] = {
    async onFiles(ctx, [file]) {
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + '<p class="small muted">Anteprima del nuovo ordine.</p>';
      this.grid = pageGrid(ctx.main, view, {});
      ctx.side.innerHTML = `<h3>Cosa invertire</h3>
        ${radios("what", [["all", "Tutte le pagine"], ["range", "Solo un intervallo"]], "all")}
        <div class="field" data-for="range" hidden><label for="range">Intervallo</label><input id="range" type="text" inputmode="numeric" value="1-${this.n}"><span class="hint">Esempio: 3-8. Le altre pagine restano al loro posto.</span></div>`;
      const refresh = () => {
        ctx.side.querySelector('[data-for="range"]').hidden = val(ctx.side, "what") !== "range";
        try {
          const order = this.order();
          const byIndex = new Map(this.grid.pages.map((p) => [p.index, p.el]));
          order.forEach((i) => this.grid.grid.append(byIndex.get(i)));
          ctx.setStatus(`${plural(this.n, "pagina", "pagine")} in ordine inverso`);
          ctx.setReady(this.n > 1);
        } catch (e) {
          ctx.setStatus(e.message);
          ctx.setReady(false);
        }
      };
      ctx.side.addEventListener("input", refresh);
      ctx.side.addEventListener("change", refresh);
      refresh();
    },
    /** New order as 0-based source indices. */
    order() {
      const idx = Array.from({ length: this.n }, (_, i) => i);
      if (val(document, "what") !== "range") return idx.reverse();
      const r = core().parseRanges(document.getElementById("range").value, this.n);
      if (r.length !== 1) throw new Error("Scrivi un solo intervallo, ad esempio 3-8.");
      const [a, b] = r[0];
      return idx.slice(0, a - 1).concat(idx.slice(a - 1, b).reverse(), idx.slice(b));
    },
    async run(ctx) {
      const u = core();
      const { PDFDocument } = u.lib();
      const src = await u.openEdit(this.bytes);
      const d = await PDFDocument.create();
      (await d.copyPages(src, this.order())).forEach((p) => d.addPage(p));
      return [{ blob: await u.savePdf(d), name: `${u.baseName(this.file.name)}_invertito.pdf` }];
    },
  };
})();
