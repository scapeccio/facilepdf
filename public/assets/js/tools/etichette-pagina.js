/* FacilePDF — etichette-pagina: the page "names" PDF readers show in their page box (i, ii, iii… then 1, 2, 3…),
   stored in the document's /PageLabels. Nothing is printed on the pages. */
(function () {
  const { T, I, esc, core, pageGrid, fileHeader, plural, loadSingle, select } = window.PDFACILE_KIT;

  const STYLES = [["D", "1, 2, 3"], ["r", "i, ii, iii"], ["R", "I, II, III"], ["a", "a, b, c"], ["A", "A, B, C"], ["", "Nessun numero (solo prefisso)"]];

  function roman(n) {
    const t = [[1000, "m"], [900, "cm"], [500, "d"], [400, "cd"], [100, "c"], [90, "xc"], [50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]];
    let s = "";
    for (const [v, r] of t) while (n >= v) { s += r; n -= v; }
    return s;
  }
  // PDF letters: a…z, then aa…zz, aaa…
  const letters = (n) => String.fromCharCode(97 + ((n - 1) % 26)).repeat(Math.floor((n - 1) / 26) + 1);
  function label(r, n) {
    const num = r.style === "D" ? String(n) : r.style === "r" ? roman(n) : r.style === "R" ? roman(n).toUpperCase() : r.style === "a" ? letters(n) : r.style === "A" ? letters(n).toUpperCase() : "";
    return (r.prefix || "") + num;
  }

  T["etichette-pagina"] = {
    async onFiles(ctx, [file]) {
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      const existing = await view.getPageLabels().catch(() => null);
      this.had = !!existing;
      this.ranges = [{ from: 1, style: "D", prefix: "", start: 1 }];
      // Suggest a common book layout when there are enough pages and no labels yet.
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine"))
        + `<p class="small muted">${existing ? "Il PDF ha già delle etichette: sotto ogni pagina vedi quella nuova." : "Sotto ogni pagina vedi l'etichetta che il lettore PDF mostrerà."}</p>`;
      this.grid = pageGrid(ctx.main, view, {});
      ctx.side.innerHTML = `<h3>Intervalli di pagine</h3>
        <p class="hint small muted" style="margin-top:0">Ogni intervallo vale dalla sua pagina fino all'inizio del successivo.</p>
        <div id="lb-ranges"></div>
        <button class="btn" type="button" id="lb-add" style="width:100%">${I.plus} Aggiungi intervallo</button>
        <div class="row" style="margin-top:10px"><button class="btn ghost" type="button" id="lb-book">Esempio: premessa in i, ii…</button></div>
        ${this.had ? '<label class="check"><input type="checkbox" id="lb-remove"> Togli le etichette (torna a 1, 2, 3…)</label>' : ""}`;
      ctx.side.querySelector("#lb-add").onclick = () => {
        const last = this.ranges[this.ranges.length - 1];
        this.ranges.push({ from: Math.min(this.n, last.from + 1), style: "D", prefix: "", start: 1 });
        this.renderRanges(ctx);
      };
      ctx.side.querySelector("#lb-book").onclick = () => {
        const cut = Math.min(4, Math.max(1, this.n - 1));
        this.ranges = [{ from: 1, style: "r", prefix: "", start: 1 }, { from: cut + 1, style: "D", prefix: "", start: 1 }].filter((r) => r.from <= this.n);
        this.renderRanges(ctx);
      };
      ctx.side.addEventListener("change", (e) => { if (e.target.id === "lb-remove") this.update(ctx); });
      this.renderRanges(ctx);
    },
    renderRanges(ctx) {
      const u = core();
      const box = ctx.side.querySelector("#lb-ranges");
      box.innerHTML = "";
      this.ranges.forEach((r, i) => {
        const row = u.el(`<div class="lb-range">
          <div class="lb-head"><strong class="small">Intervallo ${i + 1}</strong>${i ? `<button class="btn icon-btn danger" type="button" aria-label="Elimina intervallo ${i + 1}">${I.trash}</button>` : ""}</div>
          <div class="row" style="flex-wrap:nowrap;gap:8px">
            <div class="field" style="flex:1"><label for="lb-from-${i}">Dalla pagina</label><input id="lb-from-${i}" data-k="from" type="number" min="1" max="${this.n}" value="${r.from}"${i ? "" : " disabled"}></div>
            <div class="field" style="flex:1"><label for="lb-start-${i}">Parte da</label><input id="lb-start-${i}" data-k="start" type="number" min="1" value="${r.start}"></div>
          </div>
          ${select(`lb-style-${i}`, "Stile", STYLES, r.style).replace("<select ", '<select data-k="style" ')}
          <div class="field"><label for="lb-prefix-${i}">Prefisso (facoltativo)</label><input id="lb-prefix-${i}" data-k="prefix" type="text" maxlength="30" placeholder="es. A-" value="${esc(r.prefix)}"></div>
        </div>`);
        row.querySelectorAll("[data-k]").forEach((el) => {
          el.addEventListener("input", () => {
            const k = el.dataset.k;
            r[k] = k === "from" || k === "start" ? Math.max(1, Math.round(+el.value) || 1) : el.value;
            this.update(ctx);
          });
          el.addEventListener("change", () => this.update(ctx));
        });
        const del = row.querySelector(".danger");
        if (del) del.onclick = () => { this.ranges.splice(i, 1); this.renderRanges(ctx); };
        box.append(row);
      });
      this.update(ctx);
    },
    /** Ranges sorted by first page, with a valid first page each. Throws on overlaps. */
    sorted() {
      const rs = this.ranges.map((r) => ({ ...r })).sort((a, b) => a.from - b.from);
      rs[0].from = 1;
      for (let i = 1; i < rs.length; i++) {
        if (rs[i].from > this.n) throw new Error(`L'intervallo inizia dopo l'ultima pagina (${this.n}).`);
        if (rs[i].from === rs[i - 1].from) throw new Error("Due intervalli iniziano dalla stessa pagina.");
      }
      return rs;
    },
    labels() {
      const rs = this.sorted();
      return Array.from({ length: this.n }, (_, p) => {
        const r = [...rs].reverse().find((x) => x.from <= p + 1);
        return label(r, r.start + (p + 1 - r.from));
      });
    },
    update(ctx) {
      const remove = document.getElementById("lb-remove")?.checked;
      ctx.side.querySelector("#lb-ranges").style.opacity = remove ? 0.4 : "";
      let labels;
      try { labels = remove ? this.grid.pages.map((p) => String(p.index + 1)) : this.labels(); } catch (e) { ctx.setStatus(e.message); ctx.setReady(false); return; }
      this.grid.pages.forEach((p) => { p.el.querySelector(".cap").textContent = `${p.index + 1} → ${labels[p.index] || "—"}`; });
      const shown = labels.slice(0, 3).join(", ") + (labels.length > 3 ? "…" : "");
      ctx.setStatus(remove ? "Le etichette verranno tolte" : `Etichette: ${shown}`);
      ctx.setReady(true);
    },
    async run(ctx) {
      const u = core();
      const { PDFName, PDFHexString, PDFNumber } = u.lib();
      const doc = await u.openEdit(this.bytes);
      const C = doc.context;
      doc.catalog.delete(PDFName.of("PageLabels"));
      if (!document.getElementById("lb-remove")?.checked) {
        const nums = [];
        for (const r of this.sorted()) {
          const d = C.obj({});
          if (r.style) d.set(PDFName.of("S"), PDFName.of(r.style));
          if (r.prefix) d.set(PDFName.of("P"), PDFHexString.fromText(r.prefix));
          if (r.start !== 1) d.set(PDFName.of("St"), PDFNumber.of(r.start));
          nums.push(PDFNumber.of(r.from - 1), d);
        }
        doc.catalog.set(PDFName.of("PageLabels"), C.register(C.obj({ Nums: nums })));
      }
      return [{ blob: await u.savePdf(doc), name: `${u.baseName(this.file.name)}_etichette.pdf` }];
    },
  };
})();
