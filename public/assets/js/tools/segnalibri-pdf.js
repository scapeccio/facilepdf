/* FacilePDF — segnalibri-pdf: edit the bookmarks (outline) shown in the side panel of PDF readers, and optionally
   add a printable table of contents at the start, with clickable entries. Also registers the variant crea-indice-pdf. */
(function () {
  const { T, I, esc, core, isEn, pageGrid, fileHeader, plural, loadSingle, toWinAnsi, textWidth } = window.PDFACILE_KIT;
  const MAX_LEVEL = 3;

  /** Existing outline as a flat list [{title, page (0-based), level}], read with pdf.js. */
  async function readOutline(view) {
    const out = [];
    const tree = (await view.getOutline()) || [];
    async function walk(items, level) {
      for (const it of items) {
        let page = null;
        try {
          let dest = it.dest;
          if (typeof dest === "string") dest = await view.getDestination(dest);
          if (Array.isArray(dest) && dest[0]) page = typeof dest[0] === "number" ? dest[0] : await view.getPageIndex(dest[0]);
        } catch (e) { /* bookmark without a usable target */ }
        if (page !== null) out.push({ title: it.title || "", page, level: Math.min(level, MAX_LEVEL - 1) });
        if (it.items && it.items.length) await walk(it.items, page !== null ? level + 1 : level);
      }
    }
    await walk(tree, 0);
    // A child can't be more than one level below the previous entry.
    out.forEach((e, i) => { e.level = i ? Math.min(e.level, out[i - 1].level + 1) : 0; });
    return out;
  }

  const Bookmarks = {
    withIndex: false,
    async onFiles(ctx, [file]) {
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      this.items = await readOutline(view);
      this.hadOutline = this.items.length > 0;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + `
        <div class="panel-title" style="margin-top:12px"><strong>Segnalibri</strong><span class="small muted" id="bm-count"></span></div>
        <div class="bm-list" id="bm-list"></div>
        <p class="small muted" style="margin:14px 0 8px">Tocca una pagina per aggiungere un segnalibro che porta lì.</p>`;
      this.grid = pageGrid(ctx.main, view, { onClick: (p) => { this.add(ctx, p.index); return false; } });
      ctx.side.innerHTML = `<h3>Opzioni</h3>
        <label class="check"><input type="checkbox" id="toc"${this.withIndex ? " checked" : ""}> Aggiungi una pagina di indice all'inizio</label>
        <div class="field" id="toc-title-field"><label for="toc-title">Titolo dell'indice</label><input id="toc-title" type="text" maxlength="60" value="${isEn() ? "Contents" : "Indice"}"></div>
        <p class="hint small muted" id="toc-note">Le voci dell'indice sono cliccabili e i numeri tengono conto delle pagine aggiunte.</p>
        <label class="check"><input type="checkbox" id="open-panel" checked> Mostra i segnalibri quando si apre il PDF</label>
        <div class="row" style="margin-top:6px"><button class="btn" type="button" id="bm-sort">Ordina per pagina</button><button class="btn" type="button" id="bm-clear">Elimina tutti</button></div>`;
      ctx.side.querySelector("#bm-sort").onclick = () => { this.items.sort((a, b) => a.page - b.page); this.items.forEach((e, i) => { if (!i) e.level = 0; else e.level = Math.min(e.level, this.items[i - 1].level + 1); }); this.render(ctx); };
      ctx.side.querySelector("#bm-clear").onclick = () => { this.items = []; this.render(ctx); };
      ctx.side.addEventListener("change", () => this.update(ctx));
      this.render(ctx);
    },
    add(ctx, page) {
      const at = this.items.findIndex((e) => e.page > page);
      const i = at < 0 ? this.items.length : at;
      const level = i ? this.items[i - 1].level : 0;
      this.items.splice(i, 0, { title: `${isEn() ? "Page" : "Pagina"} ${page + 1}`, page, level });
      this.render(ctx);
      const input = ctx.main.querySelectorAll(".bm-row input[type=text]")[i];
      if (input) { input.focus(); input.select(); input.scrollIntoView({ block: "nearest" }); }
    },
    render(ctx) {
      const u = core();
      const list = ctx.main.querySelector("#bm-list");
      list.innerHTML = this.items.length ? "" : `<p class="small muted bm-empty">${this.hadOutline ? "Hai eliminato tutti i segnalibri: il PDF verrà salvato senza." : "Questo PDF non ha segnalibri. Tocca una pagina qui sotto per aggiungerne uno."}</p>`;
      this.items.forEach((e, i) => {
        const row = u.el(`<div class="bm-row" style="--lvl:${e.level}">
          <input type="text" maxlength="200" aria-label="Titolo del segnalibro ${i + 1}" value="${esc(e.title)}">
          <label class="bm-page"><span class="small muted">p.</span><input type="number" min="1" max="${this.n}" value="${e.page + 1}" aria-label="Pagina del segnalibro ${i + 1}"></label>
          <span class="bm-tools">
            <button class="btn icon-btn" type="button" data-a="out" aria-label="Sposta a sinistra" title="Sposta a sinistra"${e.level ? "" : " disabled"}>←</button>
            <button class="btn icon-btn" type="button" data-a="in" aria-label="Rendi sottocapitolo" title="Rendi sottocapitolo"${i && e.level <= this.items[i - 1].level && e.level < MAX_LEVEL - 1 ? "" : " disabled"}>→</button>
            <button class="btn icon-btn" type="button" data-a="up" aria-label="Sposta su" title="Sposta su"${i ? "" : " disabled"}>↑</button>
            <button class="btn icon-btn danger" type="button" data-a="del" aria-label="Elimina segnalibro" title="Elimina segnalibro">${I.trash}</button>
          </span></div>`);
        const [title, page] = row.querySelectorAll("input");
        title.oninput = () => { e.title = title.value; this.update(ctx); };
        page.oninput = () => { const v = Math.round(+page.value); if (v >= 1 && v <= this.n) { e.page = v - 1; this.update(ctx); } };
        row.querySelectorAll("[data-a]").forEach((b) => (b.onclick = () => {
          const a = b.dataset.a;
          if (a === "del") {
            this.items.splice(i, 1);
          } else if (a === "in") {
            e.level++;
          } else if (a === "out") {
            // Its children move left with it.
            for (let k = i + 1; k < this.items.length && this.items[k].level > e.level; k++) this.items[k].level--;
            e.level--;
          } else if (a === "up") {
            [this.items[i - 1], this.items[i]] = [this.items[i], this.items[i - 1]];
          }
          this.items.forEach((x, k) => { x.level = k ? Math.min(x.level, this.items[k - 1].level + 1) : 0; });
          this.render(ctx);
        }));
        list.append(row);
      });
      this.update(ctx);
    },
    update(ctx) {
      const toc = document.getElementById("toc").checked;
      ctx.side.querySelector("#toc-title-field").hidden = !toc;
      ctx.side.querySelector("#toc-note").hidden = !toc;
      ctx.main.querySelector("#bm-count").textContent = plural(this.items.length, "segnalibro", "segnalibri");
      if (this.items.some((e) => !e.title.trim())) { ctx.setStatus("Dai un titolo a ogni segnalibro"); ctx.setReady(false); return; }
      if (toc && !this.items.length) { ctx.setStatus("Aggiungi almeno un segnalibro per creare l'indice"); ctx.setReady(false); return; }
      ctx.setStatus(toc ? `${plural(this.items.length, "segnalibro", "segnalibri")} · con indice` : plural(this.items.length, "segnalibro", "segnalibri"));
      ctx.setReady(this.items.length > 0 || this.hadOutline);
    },
    async run(ctx) {
      const u = core();
      const { PDFName, PDFHexString, PDFArray, PDFNull, StandardFonts, rgb, PDFNumber } = u.lib();
      const doc = await u.openEdit(this.bytes);
      const C = doc.context;
      const refs = doc.getPages().map((p) => p.ref);
      const items = this.items.map((e) => ({ ...e, title: e.title.trim() }));

      // Table of contents pages, inserted before the first page (sized like it).
      let tocPages = 0;
      if (document.getElementById("toc").checked && items.length) {
        const first = doc.getPage(0);
        const g = u.geom(first);
        const W = g.dw, H = g.dh;
        const font = await doc.embedFont(StandardFonts.Helvetica);
        const bold = await doc.embedFont(StandardFonts.HelveticaBold);
        const m = Math.max(48, W * 0.09), size = 11, lh = size * 1.75, titleSize = 20;
        const perFirst = Math.floor((H - 2 * m - titleSize * 2.4) / lh), per = Math.floor((H - 2 * m) / lh);
        tocPages = items.length <= perFirst ? 1 : 1 + Math.ceil((items.length - perFirst) / per);
        const pages = [];
        for (let k = 0; k < tocPages; k++) pages.push(doc.insertPage(k, [W, H]));
        const title = toWinAnsi(document.getElementById("toc-title").value.trim() || (isEn() ? "Contents" : "Indice"));
        pages[0].drawText(title, { x: m, y: H - m - titleSize, size: titleSize, font: bold, color: rgb(0.08, 0.12, 0.19) });
        let pi = 0, y = H - m - titleSize * 2.4;
        items.forEach((e) => {
          if (y < m + size) { pi++; y = H - m; }
          const page = pages[pi];
          const indent = e.level * 18;
          const num = String(e.page + 1 + tocPages);
          const f = e.level ? font : bold;
          const nw = textWidth(font, num, size);
          const maxTitle = W - 2 * m - indent - nw - 24;
          let t = toWinAnsi(e.title);
          while (t.length > 1 && textWidth(f, t, size) > maxTitle) t = t.slice(0, -2) + "…";
          const tw = textWidth(f, t, size);
          const baseline = y - size;
          page.drawText(t, { x: m + indent, y: baseline, size, font: f, color: rgb(0.08, 0.12, 0.19) });
          page.drawText(num, { x: W - m - nw, y: baseline, size, font, color: rgb(0.08, 0.12, 0.19) });
          // Dot leaders between title and number.
          const dot = textWidth(font, ". ", size);
          const from = m + indent + tw + 6, to = W - m - nw - 6;
          if (to - from > dot * 2) {
            const dots = ". ".repeat(Math.floor((to - from) / dot)).trim();
            page.drawText(dots, { x: to - textWidth(font, dots, size), y: baseline, size, font, color: rgb(0.6, 0.63, 0.68) });
          }
          // The whole line links to the bookmark's page.
          const link = C.obj({ Type: "Annot", Subtype: "Link", Rect: [m + indent, baseline - 3, W - m, baseline + size], Border: [0, 0, 0], Dest: [refs[e.page], PDFName.of("Fit")] });
          const annots = page.node.lookupMaybe(PDFName.of("Annots"), PDFArray) || (() => { const a = C.obj([]); page.node.set(PDFName.of("Annots"), a); return a; })();
          annots.push(C.register(link));
          y -= lh;
        });
        // The contents page gets its own bookmark at the top.
        items.unshift({ title: title, page: -1, level: 0, ref: pages[0].ref });
      }

      // Outline tree from the flat list (levels), written as PDF objects.
      const catalog = doc.catalog;
      catalog.delete(PDFName.of("Outlines"));
      if (items.length) {
        const root = C.obj({ Type: "Outlines" });
        const rootRef = C.register(root);
        const nodes = items.map((e) => {
          const target = e.ref || refs[e.page];
          const dict = C.obj({ Title: PDFHexString.fromText(e.title), Dest: [target, PDFName.of("XYZ"), PDFNull, PDFNull, PDFNull] });
          return { e, dict, ref: C.register(dict), kids: [] };
        });
        // Contents bookmark is a sibling of the top level, not a parent.
        const stack = [{ kids: [], ref: rootRef, dict: root, level: -1 }];
        nodes.forEach((nd) => {
          while (stack.length > 1 && stack[stack.length - 1].e.level >= nd.e.level) stack.pop();
          const parent = stack[stack.length - 1];
          parent.kids.push(nd);
          stack.push(nd);
        });
        const link = (parent) => {
          let total = 0;
          parent.kids.forEach((k, i) => {
            k.dict.set(PDFName.of("Parent"), parent.ref);
            if (i > 0) k.dict.set(PDFName.of("Prev"), parent.kids[i - 1].ref);
            if (i < parent.kids.length - 1) k.dict.set(PDFName.of("Next"), parent.kids[i + 1].ref);
            const sub = link(k);
            total += 1 + sub;
          });
          if (parent.kids.length) {
            parent.dict.set(PDFName.of("First"), parent.kids[0].ref);
            parent.dict.set(PDFName.of("Last"), parent.kids[parent.kids.length - 1].ref);
            parent.dict.set(PDFName.of("Count"), PDFNumber.of(total));
          }
          return total;
        };
        link(stack[0]);
        catalog.set(PDFName.of("Outlines"), rootRef);
        if (document.getElementById("open-panel").checked) catalog.set(PDFName.of("PageMode"), PDFName.of("UseOutlines"));
      } else if (catalog.get(PDFName.of("PageMode")) === PDFName.of("UseOutlines")) {
        catalog.delete(PDFName.of("PageMode"));
      }
      const suffix = tocPages ? "_con-indice" : "_segnalibri";
      return [{ blob: await u.savePdf(doc), name: `${u.baseName(this.file.name)}${suffix}.pdf` }];
    },
  };

  T["segnalibri-pdf"] = Bookmarks;
  T["crea-indice-pdf"] = Object.assign(Object.create(Bookmarks), { withIndex: true });
})();
