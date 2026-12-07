/* FacilePDF — ruota-pdf. Loaded only in this tool's work area, after tools/common.js. */
(function () {
  const { T, V, I, esc, core, tr, isEn, pageGrid, fileHeader, radios, val, plural, loadSingle, embedVisible, drawCentered, isHeic, heicToJpeg, pageParagraphs, extractAll, buildDocx, previewPages } = window.PDFACILE_KIT;

  /* ---------- Ruota PDF ---------- */
  T["ruota-pdf"] = {
    async onFiles(ctx, [file]) {
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + '<p class="small muted">Tocca una pagina per ruotarla di 90° in senso orario.</p>';
      const sync = () => {
        const n = this.grid.pages.filter((p) => p.rotation).length;
        const free = this.free();
        this.grid.pages.forEach((p) => this.tilt(p, free));
        ctx.setStatus(free ? `Tutte le pagine ruotate di ${String(free).replace(".", ",")}°${n ? ` · ${plural(n, "pagina ruotata", "pagine ruotate")} di 90°` : ""}` : n ? `${plural(n, "pagina ruotata", "pagine ruotate")}` : "Nessuna pagina ruotata");
        ctx.setReady(n > 0 || !!free);
      };
      this.sync = sync;
      this.grid = pageGrid(ctx.main, view, { onClick: (p) => (p.rotation = (p.rotation + 90) % 360), onChange: sync });
      ctx.side.innerHTML = `<h3>Tutte le pagine</h3><div class="row">
        <button class="btn" type="button" data-r="270">${I.rotl} Sinistra</button>
        <button class="btn" type="button" data-r="90">${I.rotr} Destra</button>
        <button class="btn" type="button" data-r="180">180°</button></div>
        <h3 style="margin-top:8px">Angolo libero</h3>
        <div class="field"><label for="free">Gradi (+ orario, − antiorario)</label>
          <div class="row" style="flex-wrap:nowrap"><input id="free-range" type="range" min="-45" max="45" step="0.5" value="0" style="flex:1"><input id="free" type="number" min="-180" max="180" step="0.5" value="0" style="width:5.5em"></div>
          <span class="hint">Per raddrizzare una scansione storta, di solito bastano pochi gradi.</span></div>
        <label class="check"><input type="checkbox" id="fit"> Rimpicciolisci per non tagliare gli angoli</label>
        <p class="hint small muted" id="free-note" hidden>Con l'angolo libero le pagine vengono ridisegnate: il testo resta selezionabile, ma link e campi dei moduli non vengono mantenuti.</p>
        <button class="btn ghost" type="button" id="reset">Annulla rotazioni</button>`;
      ctx.side.querySelectorAll("[data-r]").forEach((b) => (b.onclick = () => {
        this.grid.pages.forEach((p) => (p.rotation = (p.rotation + +b.dataset.r) % 360));
        this.grid.paintAll();
        sync();
      }));
      const range = ctx.side.querySelector("#free-range"), num = ctx.side.querySelector("#free");
      range.addEventListener("input", () => { num.value = range.value; sync(); });
      num.addEventListener("input", () => { range.value = num.value; sync(); });
      ctx.side.querySelector("#fit").addEventListener("change", sync);
      ctx.side.querySelector("#reset").onclick = () => { this.grid.reset(); num.value = range.value = 0; sync(); };
      sync();
    },
    /** The free angle in degrees (0 when empty or invalid). */
    free() {
      const v = parseFloat(String(document.getElementById("free")?.value || "0").replace(",", "."));
      const ok = Number.isFinite(v) && Math.abs(v) <= 180 ? Math.round(v * 10) / 10 : 0;
      const note = document.getElementById("free-note");
      if (note) note.hidden = !ok;
      return ok;
    },
    /** Thumbnail preview of the 90° steps plus the free angle. */
    tilt(p, free) {
      const c = p.canvas;
      if (!c) return;
      core().rotateThumb(c, p.rotation);
      if (!free) return;
      const side = p.rotation % 180 !== 0;
      const r = Math.min(c.width, c.height) / Math.max(c.width, c.height);
      const fit = document.getElementById("fit").checked ? 0.8 : 1;
      c.style.transform = `rotate(${p.rotation + free}deg) scale(${((side ? r : 1) * fit).toFixed(3)})`;
    },
    async run(ctx) {
      const u = core();
      const { degrees, PDFDocument } = u.lib();
      const free = this.free();
      const doc = await u.openEdit(this.bytes);
      if (!free) {
        doc.getPages().forEach((pg, i) => {
          const r = this.grid.pages[i].rotation;
          if (r) pg.setRotation(degrees((pg.getRotation().angle + r) % 360));
        });
        return [{ blob: await u.savePdf(doc), name: `${u.baseName(this.file.name)}_ruotato.pdf` }];
      }
      // Free angle: each page is drawn turned on a page of the same size (as seen after the 90° steps).
      const fit = document.getElementById("fit").checked;
      const d = await PDFDocument.create();
      const items = await embedVisible(d, doc.getPages());
      const rad = (Math.abs(free) * Math.PI) / 180;
      items.forEach((it, i) => {
        const r = this.grid.pages[i].rotation;
        const [W, H] = r % 180 ? [it.h, it.w] : [it.w, it.h];
        const s = fit ? Math.min(W / (W * Math.cos(rad) + H * Math.sin(rad)), H / (W * Math.sin(rad) + H * Math.cos(rad))) : 1;
        drawCentered(d.addPage([W, H]), it, W / 2, H / 2, s, r + free);
      });
      return [{ blob: await u.savePdf(d), name: `${u.baseName(this.file.name)}_ruotato.pdf` }];
    },
  };
})();
