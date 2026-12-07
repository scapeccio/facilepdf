/* FacilePDF — elimina-pagine: tap the pages to delete (or type their numbers) and save the rest. */
(function () {
  const { T, core, pageGrid, fileHeader, plural, loadSingle } = window.PDFACILE_KIT;

  T["elimina-pagine"] = {
    async onFiles(ctx, [file]) {
      const u = core();
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + '<p class="small muted">Tocca le pagine da eliminare.</p>';
      const sync = () => {
        const del = this.grid.pages.filter((p) => p.deleted).map((p) => p.index);
        ctx.side.querySelector("#del").value = u.rangesToText(del);
        this.status(ctx, del.length);
      };
      this.grid = pageGrid(ctx.main, view, { onClick: (p) => (p.deleted = !p.deleted), onChange: sync, deleteLabel: "da eliminare" });
      ctx.side.innerHTML = `<h3>Pagine da eliminare</h3>
        <div class="field"><label for="del">Numeri di pagina</label><input id="del" type="text" inputmode="numeric" placeholder="es. 2, 5-7"><span class="hint">Puoi scriverli o toccare le pagine.</span></div>
        <div class="row"><button class="btn" type="button" data-a="odd">Dispari</button><button class="btn" type="button" data-a="even">Pari</button><button class="btn" type="button" data-a="none">Nessuna</button></div>`;
      ctx.side.querySelector("#del").addEventListener("input", (e) => {
        try {
          const set = new Set();
          if (e.target.value.trim()) u.parseRanges(e.target.value, this.n).forEach(([a, b]) => { for (let i = a; i <= b; i++) set.add(i - 1); });
          this.grid.pages.forEach((p) => (p.deleted = set.has(p.index)));
          this.grid.paintAll();
          this.status(ctx, set.size);
        } catch (err) {
          ctx.setStatus(err.message);
          ctx.setReady(false);
        }
      });
      ctx.side.querySelectorAll("[data-a]").forEach((b) => (b.onclick = () => {
        const a = b.dataset.a;
        this.grid.pages.forEach((p) => (p.deleted = (a === "odd" && p.index % 2 === 0) || (a === "even" && p.index % 2 === 1)));
        this.grid.paintAll();
        sync();
      }));
      sync();
    },
    status(ctx, n) {
      if (!n) { ctx.setStatus("Seleziona almeno una pagina"); ctx.setReady(false); return; }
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
      return [{ blob: await u.savePdf(d), name: `${u.baseName(this.file.name)}_ridotto.pdf` }];
    },
  };
})();
