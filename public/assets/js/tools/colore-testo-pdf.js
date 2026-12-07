/* FacilePDF — colore-testo-pdf: all the text in one colour (black for printing, or any other). Inside every text
   object (BT … ET) the colour operators are dropped and the chosen colour is set; after ET the colour the page
   would have had is set again, so lines, shapes and images keep theirs. Scanned pages are images: not changed. */
(function () {
  const { T, core, fileHeader, plural, radios, val, csTokens, eachContent, prune } = window.PDFACILE_KIT;

  const FILL = new Set(["g", "rg", "k", "sc", "scn"]), STROKE = new Set(["G", "RG", "K", "SC", "SCN"]);

  /** Rewrites one content stream. `known`: whether the colour at the start is the default black (pages) or
     inherited and unknown (form XObjects). */
  function recolor(src, color, known) {
    const toks = csTokens(src);
    const set = `${color.map((c) => +c.toFixed(4)).join(" ")} rg ${color.map((c) => +c.toFixed(4)).join(" ")} RG`;
    const start = () => ({ fcs: "", f: known ? "0 g" : "", scs: "", s: known ? "0 G" : "" });
    let st = start();
    const stack = [];
    let out = "", at = 0, inText = false, ops = [], changed = false;
    const opText = (t) => src.slice(ops.length ? ops[0].s : t.s, t.e);
    for (const t of toks) {
      if (t.k !== "op") { ops.push(t); continue; }
      const v = t.v;
      const begin = ops.length ? ops[0].s : t.s;
      if (v === "q" && !inText) stack.push({ ...st });
      else if (v === "Q" && !inText) st = stack.pop() || start();
      else if (v === "cs") { st.fcs = opText(t); st.f = ""; }
      else if (v === "CS") { st.scs = opText(t); st.s = ""; }
      else if (FILL.has(v)) { st.f = opText(t); if (v === "g" || v === "rg" || v === "k") st.fcs = ""; }
      else if (STROKE.has(v)) { st.s = opText(t); if (v === "G" || v === "RG" || v === "K") st.scs = ""; }
      if (v === "BT") {
        out += src.slice(at, t.e) + " " + set + " ";
        at = t.e; inText = true; changed = true;
      } else if (v === "ET" && inText) {
        out += src.slice(at, t.e) + " " + [st.fcs, st.f, st.scs, st.s].filter(Boolean).join(" ") + " ";
        at = t.e; inText = false;
      } else if (inText && (FILL.has(v) || STROKE.has(v) || v === "cs" || v === "CS")) {
        out += src.slice(at, begin) + " ";
        at = t.e;
      }
      ops = [];
    }
    return changed ? out + src.slice(at) : undefined;
  }
  const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

  T["colore-testo-pdf"] = {
    busyText: "Cambio il colore del testo…",
    async onFiles(ctx, [file]) {
      const u = core();
      this.file = file;
      this.bytes = await u.bytes(file);
      const view = await u.openView(this.bytes);
      this.n = view.numPages;
      let textPages = 0;
      for (let i = 1; i <= view.numPages; i++) {
        const tc = await (await view.getPage(i)).getTextContent();
        if (tc.items.some((it) => it.str && it.str.trim())) textPages++;
      }
      view.destroy();
      if (!textPages) throw new Error("Questo PDF non contiene testo: probabilmente è una scansione, e il colore delle scansioni non si può cambiare così. Per renderle più nitide usa «Migliora scansione».");
      this.src = await u.openEdit(this.bytes);
      this.page = 0;
      ctx.main.innerHTML = fileHeader(file, plural(this.n, "pagina", "pagine")) + `
        ${textPages < this.n ? `<div class="notice" style="margin:8px 0">${plural(this.n - textPages, "pagina non contiene", "pagine non contengono")} testo (scansioni o immagini): resteranno com'erano.</div>` : ""}
        <div class="ba-grid"><figure><figcaption class="small muted">Prima</figcaption><div class="page-stage" id="ct-before"></div></figure><figure><figcaption class="small muted">Dopo</figcaption><div class="page-stage" id="ct-after"></div></figure></div>
        <div class="pager"><button class="btn icon-btn" type="button" id="ct-prev" aria-label="Pagina precedente">←</button><span id="ct-pno"></span><button class="btn icon-btn" type="button" id="ct-next" aria-label="Pagina successiva">→</button></div>`;
      ctx.side.innerHTML = `<h3>Colore del testo</h3>
        ${radios("tcol", [["#000000", "Nero"], ["#1f3a8a", "Blu scuro"], ["custom", "Altro"]], "#000000", "cols")}
        <div class="field" id="ct-custom" hidden><label for="ct-pick">Scegli il colore</label><input id="ct-pick" type="color" value="#7a1f1f"></div>
        <p class="hint small muted">Cambia il colore di tutto il testo: utile per stampare in nero un documento con scritte colorate o grigio chiaro. Linee, riquadri e immagini restano come sono.</p>`;
      ctx.side.addEventListener("input", () => { ctx.side.querySelector("#ct-custom").hidden = val(ctx.side, "tcol") !== "custom"; this.preview(ctx); });
      ctx.main.querySelector("#ct-prev").onclick = () => { if (this.page > 0) { this.page--; this.preview(ctx); } };
      ctx.main.querySelector("#ct-next").onclick = () => { if (this.page < this.n - 1) { this.page++; this.preview(ctx); } };
      ctx.setStatus(plural(textPages, "pagina con testo", "pagine con testo"));
      ctx.setReady(true);
      await this.preview(ctx);
    },
    color(ctx) { const v = val(ctx.side, "tcol"); return hexRgb(v === "custom" ? ctx.side.querySelector("#ct-pick").value : v); },
    apply(doc, color) {
      for (const page of doc.getPages()) eachContent(doc, page, (src, res, holder) => recolor(src, color, holder === page));
    },
    async preview(ctx) {
      const u = core();
      const L = u.lib();
      const token = (this.token = {});
      const width = Math.min(400, (ctx.main.clientWidth - 50) / 2);
      const one = await L.PDFDocument.create();
      const [p] = await one.copyPages(this.src, [this.page]);
      one.addPage(p);
      const before = await one.save();
      this.apply(one, this.color(ctx));
      const after = await one.save();
      const canv = [];
      for (const b of [before, after]) { const v = await u.openView(b); canv.push(await u.renderPage(v, 1, { width })); v.destroy(); }
      if (token !== this.token) return;
      canv.forEach((c) => (c.style.width = width + "px"));
      ctx.main.querySelector("#ct-before").replaceChildren(canv[0]);
      ctx.main.querySelector("#ct-after").replaceChildren(canv[1]);
      ctx.main.querySelector("#ct-pno").textContent = `Pagina ${this.page + 1} di ${this.n}`;
      ctx.main.querySelector("#ct-prev").disabled = this.page === 0;
      ctx.main.querySelector("#ct-next").disabled = this.page === this.n - 1;
    },
    async run(ctx) {
      const u = core();
      const doc = await u.openEdit(this.bytes);
      this.apply(doc, this.color(ctx));
      await doc.flush();
      prune(doc);
      const name = val(ctx.side, "tcol") === "#000000" ? "_testo-nero" : "_colore-testo";
      return [{ blob: new Blob([await doc.save({ useObjectStreams: true })], { type: "application/pdf" }), name: `${u.baseName(this.file.name)}${name}.pdf` }];
    },
  };
})();
