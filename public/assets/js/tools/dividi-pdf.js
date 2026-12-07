/* FacilePDF — dividi-pdf. Loaded only in this tool's work area, after tools/common.js. */
(function () {
  const { T, V, I, esc, core, tr, isEn, pageGrid, fileHeader, radios, val, plural, loadSingle, isHeic, heicToJpeg, pageParagraphs, extractAll, buildDocx, previewPages } = window.PDFACILE_KIT;

  /* ---------- Dividi PDF ---------- */
  T["dividi-pdf"] = {
    sideFirst: true,
    async onFiles(ctx, [file]) {
      const u = core();
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine"));
      pageGrid(ctx.main, view, {});
      ctx.side.innerHTML = `<h3>Come dividere</h3>
        ${radios("mode", [["ranges", "Per intervalli"], ["every", "Ogni N pagine"], ["all", "Una pagina per file"]], "ranges")}
        <div class="field" data-for="ranges"><label for="ranges">Intervalli</label><input id="ranges" type="text" inputmode="numeric" value="${this.n > 1 ? `1-${Math.ceil(this.n / 2)}, ${Math.ceil(this.n / 2) + 1}-${this.n}` : "1"}"><span class="hint">Un file per intervallo. Esempio: 1-3, 4, 5-12</span></div>
        <div class="field" data-for="every" hidden><label for="every">Pagine per file</label><input id="every" type="number" min="1" max="${this.n}" value="${Math.min(2, this.n)}"></div>
        <p class="small muted" id="split-info"></p>`;
      const refresh = () => {
        const mode = val(ctx.side, "mode");
        ctx.side.querySelectorAll("[data-for]").forEach((el) => (el.hidden = el.dataset.for !== mode));
        try {
          const groups = this.groups(mode);
          ctx.side.querySelector("#split-info").textContent = `Otterrai ${plural(groups.length, "file", "file")}${groups.length > 1 ? " in un archivio ZIP" : ""}.`;
          ctx.setStatus(`${plural(groups.length, "file", "file")} da ${plural(this.n, "pagina", "pagine")}`);
          ctx.setReady(true);
        } catch (e) {
          ctx.side.querySelector("#split-info").textContent = e.message;
          ctx.setStatus("Correggi gli intervalli");
          ctx.setReady(false);
        }
      };
      ctx.side.addEventListener("input", refresh);
      ctx.side.addEventListener("change", refresh);
      refresh();
      view.destroy();
    },
    groups(mode) {
      const u = core();
      if (mode === "all") return Array.from({ length: this.n }, (_, i) => [i + 1, i + 1]);
      if (mode === "every") {
        const k = parseInt(document.getElementById("every").value, 10);
        if (!(k >= 1)) throw new Error("Scrivi quante pagine mettere in ogni file.");
        const g = [];
        for (let a = 1; a <= this.n; a += k) g.push([a, Math.min(this.n, a + k - 1)]);
        return g;
      }
      return u.parseRanges(document.getElementById("ranges").value, this.n);
    },
    async run(ctx) {
      const u = core();
      const { PDFDocument } = u.lib();
      const groups = this.groups(val(ctx.side, "mode"));
      const src = await u.openEdit(this.bytes);
      const base = u.baseName(this.file.name);
      const outputs = [];
      for (let g = 0; g < groups.length; g++) {
        const [a, b] = groups[g];
        ctx.progress(g / groups.length, `File ${g + 1} di ${groups.length}`);
        const doc = await PDFDocument.create();
        const pages = await doc.copyPages(src, Array.from({ length: b - a + 1 }, (_, i) => a - 1 + i));
        pages.forEach((p) => doc.addPage(p));
        outputs.push({ blob: await u.savePdf(doc), name: `${base}_${a === b ? `pagina-${a}` : `pagine-${a}-${b}`}.pdf` });
      }
      return { outputs, zipName: `${base}_diviso` };
    },
  };
})();
