/* FacilePDF — aggiungi-pagine-vuote: insert blank pages at the start, at the end, after chosen pages or after every page. */
(function () {
  const { T, core, pageGrid, fileHeader, radios, val, plural, loadSingle, select, PAPER } = window.PDFACILE_KIT;

  T["aggiungi-pagine-vuote"] = {
    async onFiles(ctx, [file]) {
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + '<p class="small muted">Tocca una pagina per aggiungere una pagina vuota dopo di essa.</p>';
      this.grid = pageGrid(ctx.main, view, { selectable: true, onChange: () => this.pick(ctx) });
      ctx.side.innerHTML = `<h3>Dove aggiungerle</h3>
        ${radios("where", [["end", "Alla fine"], ["start", "All'inizio"], ["after", "Dopo le pagine scelte"], ["every", "Dopo ogni pagina"]], "end", "seg-wrap")}
        <div class="field" data-for="after" hidden><label for="after">Dopo le pagine</label><input id="after" type="text" inputmode="numeric" placeholder="es. 1, 4"><span class="hint">Puoi scriverle o toccare le pagine.</span></div>
        <div class="field"><label for="count">Quante pagine vuote ogni volta</label><input id="count" type="number" min="1" max="50" value="1"></div>
        ${select("size", "Formato delle pagine vuote", [["same", "Come la pagina accanto"], ["a4", "A4"], ["letter", "Letter"]], "same")}
        <p class="small muted" id="blank-info"></p>`;
      this.refresh = () => {
        const where = val(ctx.side, "where");
        ctx.side.querySelector('[data-for="after"]').hidden = where !== "after";
        try {
          const at = this.positions(where);
          const k = this.count();
          const added = at.length * k;
          ctx.side.querySelector("#blank-info").textContent = `Il nuovo PDF avrà ${plural(this.n + added, "pagina", "pagine")}.`;
          ctx.setStatus(`${plural(added, "pagina vuota", "pagine vuote")} da aggiungere`);
          ctx.setReady(added > 0);
        } catch (e) {
          ctx.side.querySelector("#blank-info").textContent = e.message;
          ctx.setStatus(e.message);
          ctx.setReady(false);
        }
      };
      ctx.side.querySelector("#after").addEventListener("input", (e) => {
        try {
          const set = new Set();
          if (e.target.value.trim()) core().parseRanges(e.target.value, this.n).forEach(([a, b]) => { for (let i = a; i <= b; i++) set.add(i - 1); });
          this.grid.pages.forEach((p) => (p.selected = set.has(p.index)));
          this.grid.paintAll();
        } catch (err) { /* shown by refresh */ }
      });
      ctx.side.addEventListener("input", this.refresh);
      ctx.side.addEventListener("change", this.refresh);
      this.refresh();
      view.destroy();
    },
    /** A tapped page switches to "after the chosen pages". */
    pick(ctx) {
      const sel = this.grid.pages.filter((p) => p.selected).map((p) => p.index);
      ctx.side.querySelector('input[value="after"]').checked = true;
      ctx.side.querySelector("#after").value = core().rangesToText(sel);
      this.refresh();
    },
    count() {
      const k = parseInt(document.getElementById("count").value, 10);
      if (!(k >= 1 && k <= 50)) throw new Error("Scrivi quante pagine vuote aggiungere (da 1 a 50).");
      return k;
    },
    /** 0-based positions after which to insert (-1 = before the first page). */
    positions(where) {
      if (where === "start") return [-1];
      if (where === "end") return [this.n - 1];
      if (where === "every") return Array.from({ length: this.n }, (_, i) => i);
      const text = document.getElementById("after").value;
      if (!text.trim()) throw new Error("Scegli dopo quali pagine aggiungerle.");
      const set = new Set();
      core().parseRanges(text, this.n).forEach(([a, b]) => { for (let i = a; i <= b; i++) set.add(i - 1); });
      return [...set].sort((a, b) => a - b);
    },
    async run(ctx) {
      const u = core();
      const { PDFDocument } = u.lib();
      const at = new Set(this.positions(val(ctx.side, "where")));
      const k = this.count();
      const size = document.getElementById("size").value;
      const src = await u.openEdit(this.bytes);
      const d = await PDFDocument.create();
      const copied = await d.copyPages(src, src.getPageIndices());
      const blank = (ref) => {
        let w, h;
        if (size === "same" && ref) { const b = ref.getCropBox(); [w, h] = ref.getRotation().angle % 180 ? [b.height, b.width] : [b.width, b.height]; }
        else [w, h] = PAPER[size] || PAPER.a4;
        for (let i = 0; i < k; i++) d.addPage([w, h]);
      };
      if (at.has(-1)) blank(copied[0]);
      copied.forEach((p, i) => { d.addPage(p); if (at.has(i)) blank(p); });
      return [{ blob: await u.savePdf(d), name: `${u.baseName(this.file.name)}_con-vuote.pdf` }];
    },
  };
})();
