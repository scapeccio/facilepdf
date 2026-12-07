/* FacilePDF — carta-intestata-pdf: put a letterhead (a PDF page, or an image) under every page of a document, or
   over it with a multiply blend so a white page background does not hide it. A two-page letterhead can use its
   first page for the first page of the document and its second page for the others. Text stays text. */
(function () {
  const { T, esc, core, fileHeader, plural, loadSingle, radios, val, embedVisible, drawCentered } = window.PDFACILE_KIT;

  T["carta-intestata-pdf"] = {
    reset() { this.lh = null; },
    async onFiles(ctx, [file]) {
      const u = core();
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages; this.view = view;
      this.lh = null;
      this.docCanvas = await u.renderPage(view, 1, { width: 360 });
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + `
        <div class="lh-pick">
          <label class="btn primary" for="lh-file">Scegli la carta intestata</label>
          <input type="file" id="lh-file" accept="application/pdf,.pdf,image/png,image/jpeg" hidden>
          <span class="small muted" id="lh-name">PDF oppure immagine PNG o JPG, ad esempio esportata da Word</span>
        </div>
        <p class="small muted" style="margin:14px 0 6px">Anteprima sulla prima pagina</p>
        <div class="page-stage" id="lh-stage" style="max-width:360px"></div>`;
      ctx.side.innerHTML = `<h3>Carta intestata</h3>
        <div class="field"><span class="label">Posizione</span>${radios("lhpos", [["under", "Sotto il testo"], ["over", "Sopra, in trasparenza"]], "under")}
          <span class="hint" id="lh-pos-hint"></span></div>
        <div class="field"><span class="label">Pagine</span>${radios("lhpages", [["all", "Tutte"], ["first", "Solo la prima"], ["firstdiff", "Prima pagina diversa"]], "all")}
          <span class="hint" id="lh-diff-hint"></span></div>`;
      ctx.main.querySelector("#lh-file").addEventListener("change", (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) this.loadLetterhead(ctx, f).catch((err) => ctx.error ? ctx.error(err) : alert(err.message)); });
      ctx.side.addEventListener("change", () => this.update(ctx));
      this.update(ctx);
    },
    async loadLetterhead(ctx, f) {
      const u = core();
      const bytes = await u.bytes(f);
      const isPdf = u.isPdf(f);
      const lh = { file: f, bytes, isPdf, pages: 1, canvases: [] };
      if (isPdf) {
        const v = await u.openView(bytes);
        lh.pages = v.numPages;
        for (let i = 1; i <= Math.min(2, v.numPages); i++) lh.canvases.push(await u.renderPage(v, i, { width: 360 }));
        v.destroy();
      } else {
        const bmp = await createImageBitmap(f).catch(() => { throw new Error("Non riesco a leggere questa immagine."); });
        const c = document.createElement("canvas");
        c.width = bmp.width; c.height = bmp.height;
        c.getContext("2d").drawImage(bmp, 0, 0);
        lh.canvases.push(c);
        lh.png = /png/i.test(f.type) || /\.png$/i.test(f.name);
      }
      this.lh = lh;
      ctx.main.querySelector("#lh-name").textContent = `${f.name}${isPdf ? ` · ${plural(lh.pages, "pagina", "pagine")}` : ""}`;
      ctx.main.querySelector('label[for="lh-file"]').textContent = "Cambia carta intestata";
      ctx.main.querySelector('label[for="lh-file"]').classList.remove("primary");
      this.update(ctx);
    },
    update(ctx) {
      const pos = val(ctx.side, "lhpos"), which = val(ctx.side, "lhpages");
      ctx.side.querySelector("#lh-pos-hint").textContent = pos === "under"
        ? "Come stampare su carta intestata. Se il documento ha uno sfondo bianco pieno (alcune scansioni), scegli «Sopra, in trasparenza»."
        : "La carta intestata si fonde con la pagina: il testo resta leggibile anche se la pagina ha uno sfondo bianco.";
      const two = this.lh && this.lh.pages >= 2;
      const diff = ctx.side.querySelector('input[name="lhpages"][value="firstdiff"]');
      diff.disabled = !two;
      if (!two && which === "firstdiff") ctx.side.querySelector('input[name="lhpages"][value="all"]').checked = true;
      ctx.side.querySelector("#lh-diff-hint").textContent = two ? "Pagina 1 della carta intestata sulla prima pagina, pagina 2 sulle altre." : "«Prima pagina diversa» richiede una carta intestata PDF di due pagine.";
      // Preview
      const st = ctx.main.querySelector("#lh-stage");
      const c = document.createElement("canvas");
      const d = this.docCanvas;
      c.width = d.width; c.height = d.height;
      c.style.cssText = d.style.cssText;
      const g = c.getContext("2d");
      g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
      if (this.lh) {
        const l = this.lh.canvases[0];
        const s = Math.min(c.width / l.width, c.height / l.height);
        g.drawImage(l, (c.width - l.width * s) / 2, 0, l.width * s, l.height * s);
        g.globalCompositeOperation = "multiply";
      }
      g.drawImage(d, 0, 0);
      st.innerHTML = "";
      st.append(c);
      const n = !this.lh ? 0 : val(ctx.side, "lhpages") === "first" ? 1 : this.n;
      ctx.setStatus(this.lh ? `Carta intestata su ${plural(n, "pagina", "pagine")}` : "Scegli il file della carta intestata");
      ctx.setReady(!!this.lh);
    },
    async run(ctx) {
      const u = core();
      const L = u.lib();
      const doc = await u.openEdit(this.bytes);
      const pos = val(ctx.side, "lhpos"), which = val(ctx.side, "lhpages");
      let items;
      if (this.lh.isPdf) {
        const src = await u.openEdit(this.lh.bytes);
        items = await embedVisible(doc, src.getPages().slice(0, which === "firstdiff" ? 2 : 1));
      } else {
        const img = this.lh.png ? await doc.embedPng(this.lh.bytes) : await doc.embedJpg(this.lh.bytes);
        items = [{ img, rot: 0, w: img.width, h: img.height }];
      }
      const gs = pos === "over" ? doc.context.register(doc.context.obj({ Type: "ExtGState", BM: "Multiply" })) : null;
      const pages = doc.getPages();
      pages.forEach((page, i) => {
        if (which === "first" && i > 0) return;
        const item = which === "firstdiff" && i > 0 ? items[1] : items[0];
        const g = u.geom(page);
        const s = Math.min(g.dw / item.w, g.dh / item.h);
        // Top-aligned and centred horizontally, as the reader sees the page.
        const [cx, cy] = g.toPdf(g.dw / 2, (item.h * s) / 2);
        if (gs) page.pushOperators(L.pushGraphicsState(), L.setGraphicsState(page.node.newExtGState("FacileLh", gs)));
        if (item.img) {
          const a = (g.rot * Math.PI) / 180, w = item.w * s, h = item.h * s;
          const x = cx - (Math.cos(a) * w) / 2 + (Math.sin(a) * h) / 2, y = cy - (Math.sin(a) * w) / 2 - (Math.cos(a) * h) / 2;
          page.drawImage(item.img, { x, y, width: w, height: h, rotate: L.degrees(g.rot) });
        } else {
          drawCentered(page, item, cx, cy, s, -g.rot);
        }
        if (gs) page.pushOperators(L.popGraphicsState());
        if (pos === "under") {
          // pdf-lib appended our drawing as the page's last content stream: move it first, under the content.
          const contents = page.node.Contents();
          const ref = page.contentStreamRef;
          if (contents instanceof L.PDFArray && ref) {
            const idx = contents.indexOf(ref);
            if (idx > 0) { contents.remove(idx); contents.insert(0, ref); }
          }
        }
      });
      return [{ blob: await u.savePdf(doc), name: `${u.baseName(this.file.name)}_carta-intestata.pdf` }];
    },
  };
})();
