/* FacilePDF — organizza-pdf. Loaded only in this tool's work area, after tools/common.js. */
(function () {
  const { T, V, I, esc, core, tr, isEn, pageGrid, fileHeader, radios, val, plural, loadSingle, isHeic, heicToJpeg, pageParagraphs, extractAll, buildDocx, previewPages } = window.PDFACILE_KIT;

  /* ---------- Organizza pagine ---------- */
  T["organizza-pdf"] = {
    async onFiles(ctx, [file]) {
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + '<p class="small muted">Trascina le pagine per riordinarle. Usa i pulsanti per ruotarle, duplicarle, aggiungere una pagina vuota o eliminarle.</p>';
      const sync = () => {
        const kept = this.grid.pages.filter((p) => !p.deleted).length;
        ctx.setStatus(`${plural(kept, "pagina", "pagine")} nel nuovo PDF`);
        ctx.setReady(kept > 0);
      };
      this.grid = pageGrid(ctx.main, view, { sortable: true, tools: ["rotl", "rotr", "dup", "blank", "delete"], onChange: sync });
      ctx.side.innerHTML = `<h3>Azioni</h3><p class="small muted">Le modifiche si applicano quando premi «Salva PDF».</p>
        <button class="btn" type="button" id="reverse">${I.reverse} Inverti l'ordine</button>
        <button class="btn" type="button" id="reset">Ripristina l'originale</button>`;
      ctx.side.querySelector("#reverse").onclick = () => { this.grid.reverse(); sync(); };
      ctx.side.querySelector("#reset").onclick = () => { this.grid.reset(); sync(); };
      sync();
    },
    async run(ctx) {
      const u = core();
      const { PDFDocument, degrees } = u.lib();
      const src = await u.openEdit(this.bytes);
      const order = this.grid.ordered().filter((p) => !p.deleted);
      const d = await PDFDocument.create();
      const real = order.filter((p) => !p.blank);
      const copied = await d.copyPages(src, real.map((p) => p.index));
      let k = 0, last = null;
      order.forEach((p, i) => {
        if (p.blank) {
          // A blank page shaped like the page before it (or the next one, at the start).
          const ref = last || src.getPage((order.slice(i).find((x) => !x.blank) || { index: 0 }).index);
          const b = ref.getCropBox();
          const side = ref.getRotation().angle % 180 !== 0;
          const pg = d.addPage(side ? [b.height, b.width] : [b.width, b.height]);
          if (p.rotation) pg.setRotation(degrees(p.rotation));
          return;
        }
        const pg = copied[k++];
        if (p.rotation) pg.setRotation(degrees((pg.getRotation().angle + p.rotation) % 360));
        d.addPage(pg);
        last = pg;
      });
      return [{ blob: await u.savePdf(d), name: `${u.baseName(this.file.name)}_organizzato.pdf` }];
    },
  };
})();
