/* FacilePDF — estrai-pagine. Loaded only in this tool's work area, after tools/common.js. */
(function () {
  const { T, V, I, esc, core, tr, isEn, pageGrid, fileHeader, radios, val, plural, loadSingle, isHeic, heicToJpeg, pageParagraphs, extractAll, buildDocx, previewPages } = window.PDFACILE_KIT;

  /* ---------- Estrai pagine ---------- */
  T["estrai-pagine"] = {
    async onFiles(ctx, [file]) {
      const u = core();
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + '<p class="small muted">Tocca le pagine da tenere.</p>';
      const sync = () => {
        const sel = this.grid.pages.filter((p) => p.selected).map((p) => p.index);
        ctx.side.querySelector("#pick").value = u.rangesToText(sel);
        ctx.setStatus(sel.length ? `${plural(sel.length, "pagina selezionata", "pagine selezionate")}` : "Seleziona almeno una pagina");
        ctx.setReady(sel.length > 0);
      };
      this.grid = pageGrid(ctx.main, view, { selectable: true, onChange: sync });
      ctx.side.innerHTML = `<h3>Pagine da estrarre</h3>
        <div class="field"><label for="pick">Numeri di pagina</label><input id="pick" type="text" inputmode="numeric" placeholder="es. 1, 3, 5-7"><span class="hint">Puoi scriverli o toccare le pagine.</span></div>
        <div class="row"><button class="btn" type="button" data-a="all">Tutte</button><button class="btn" type="button" data-a="none">Nessuna</button><button class="btn" type="button" data-a="odd">Dispari</button><button class="btn" type="button" data-a="even">Pari</button></div>
        <label class="check"><input type="checkbox" id="separate"> Un file per ogni pagina</label>`;
      ctx.side.querySelector("#pick").addEventListener("input", (e) => {
        try {
          const ranges = u.parseRanges(e.target.value, this.n);
          const set = new Set();
          ranges.forEach(([a, b]) => { for (let i = a; i <= b; i++) set.add(i - 1); });
          this.grid.pages.forEach((p) => (p.selected = set.has(p.index)));
          this.grid.paintAll();
          ctx.setStatus(`${plural(set.size, "pagina selezionata", "pagine selezionate")}`);
          ctx.setReady(set.size > 0);
        } catch (err) {
          ctx.setStatus(err.message);
          ctx.setReady(false);
        }
      });
      ctx.side.querySelectorAll("[data-a]").forEach((b) => (b.onclick = () => {
        const a = b.dataset.a;
        this.grid.pages.forEach((p) => (p.selected = a === "all" || (a === "odd" && p.index % 2 === 0) || (a === "even" && p.index % 2 === 1)));
        this.grid.paintAll();
        sync();
      }));
      sync();
    },
    async run(ctx) {
      const u = core();
      const { PDFDocument } = u.lib();
      const idx = this.grid.pages.filter((p) => p.selected).map((p) => p.index).sort((a, b) => a - b);
      const src = await u.openEdit(this.bytes);
      const base = u.baseName(this.file.name);
      if (document.getElementById("separate").checked) {
        const outputs = [];
        for (const i of idx) {
          const d = await PDFDocument.create();
          const [p] = await d.copyPages(src, [i]);
          d.addPage(p);
          outputs.push({ blob: await u.savePdf(d), name: `${base}_pagina-${i + 1}.pdf` });
        }
        return { outputs, zipName: `${base}_pagine` };
      }
      const d = await PDFDocument.create();
      (await d.copyPages(src, idx)).forEach((p) => d.addPage(p));
      return [{ blob: await u.savePdf(d), name: `${base}_estratto.pdf` }];
    },
  };
})();
