/* FacilePDF — sovrapponi-pdf: the pages of one PDF drawn over (or under) the pages of another, as vector content:
   a form over a template, a drawing over a map, a revision over the original. */
(function () {
  const { T, esc, core, fileHeader, plural, radios, val, embedVisible, drawCentered } = window.PDFACILE_KIT;

  T["sovrapponi-pdf"] = {
    busyText: "Sovrapposizione in corso…",
    async onFiles(ctx, files) {
      const u = core();
      this.docs = [];
      for (const f of files.slice(0, 2)) this.docs.push(await this.load(f));
      ctx.side.innerHTML = `<h3>Sovrapponi</h3>
        <div class="field"><span class="label">Il secondo PDF va</span>${radios("ovpos", [["over", "Sopra"], ["under", "Sotto"]], "over", "cols")}</div>
        <label class="check" id="ov-mul-box"><input type="checkbox" id="ov-mul" checked> Lascia vedere sotto le parti bianche</label>
        <div class="field"><span class="label">Pagine</span>${radios("ovpages", [["first", "La sua prima pagina su tutte"], ["each", "Pagina per pagina"], ["cycle", "Pagina per pagina, ripetendo"]], "first")}</div>
        <div class="field"><span class="label">Dimensione</span>${radios("ovfit", [["fit", "Adatta alla pagina"], ["keep", "Dimensione originale"]], "fit", "cols")}</div>
        <p class="hint small muted" id="ov-hint"></p>`;
      ctx.side.addEventListener("change", () => this.sync(ctx));
      this.paint(ctx);
    },
    async load(file) {
      const u = core();
      const bytes = await u.bytes(file);
      const view = await u.openView(bytes);
      const thumb = await u.renderPage(view, 1, { width: 150 });
      const n = view.numPages;
      view.destroy();
      return { file, bytes, n, thumb };
    },
    paint(ctx) {
      const [a, b] = this.docs;
      const card = (d, label) => d ? `<div class="ov-card"><div class="ov-thumb"></div><div><span class="small muted">${label}</span><br><strong>${esc(d.file.name)}</strong><div class="small muted">${plural(d.n, "pagina", "pagine")}</div></div></div>` : "";
      ctx.main.innerHTML = `<div class="ov-pair">${card(a, "Documento di base")}
        ${b ? `<button class="btn ghost" type="button" id="ov-swap">⇅ Scambia</button>${card(b, "Da sovrapporre")}` : `<div class="field"><label for="ov-add">Scegli il PDF da sovrapporre</label><input id="ov-add" type="file" accept="application/pdf"></div>`}</div>`;
      ctx.main.querySelectorAll(".ov-thumb").forEach((el, i) => el.append(this.docs[i].thumb));
      const add = ctx.main.querySelector("#ov-add");
      if (add) add.onchange = async () => { if (!add.files[0]) return; try { this.docs[1] = await this.load(add.files[0]); this.paint(ctx); } catch (e) { ctx.error(e); } };
      const swap = ctx.main.querySelector("#ov-swap");
      if (swap) swap.onclick = () => { this.docs.reverse(); this.paint(ctx); };
      this.sync(ctx);
    },
    sync(ctx) {
      const [a, b] = this.docs;
      const pos = val(ctx.side, "ovpos");
      ctx.side.querySelector("#ov-mul-box").hidden = pos !== "over";
      const mode = val(ctx.side, "ovpages");
      ctx.side.querySelector("#ov-hint").textContent = !b ? "" : mode === "first"
        ? `La prima pagina di «${b.file.name}» va su tutte le ${a.n} pagine.`
        : mode === "each" ? `Pagina 1 su pagina 1, pagina 2 su pagina 2 e così via${b.n < a.n ? `: le ultime ${a.n - b.n} pagine restano come sono` : ""}.`
          : `Pagina 1 su pagina 1, pagina 2 su pagina 2…${b.n < a.n ? ` e poi di nuovo dalla prima, ogni ${plural(b.n, "pagina", "pagine")}` : ""}.`;
      ctx.setStatus(b ? "Pronto" : "Scegli il secondo PDF");
      ctx.setReady(!!b);
    },
    async run(ctx) {
      const u = core();
      const L = u.lib();
      const [a, b] = this.docs;
      const doc = await u.openEdit(a.bytes);
      const src = await u.openEdit(b.bytes);
      const pos = val(ctx.side, "ovpos"), mode = val(ctx.side, "ovpages"), fit = val(ctx.side, "ovfit") === "fit";
      const mul = pos === "over" && ctx.side.querySelector("#ov-mul").checked;
      const srcPages = src.getPages();
      const pick = (i) => (mode === "first" ? 0 : mode === "each" ? (i < srcPages.length ? i : -1) : i % srcPages.length);
      const used = [...new Set(doc.getPages().map((_, i) => pick(i)).filter((x) => x >= 0))];
      const embedded = new Map((await embedVisible(doc, used.map((i) => srcPages[i]))).map((e, k) => [used[k], e]));
      const gs = mul ? doc.context.register(doc.context.obj({ Type: "ExtGState", BM: "Multiply" })) : null;
      doc.getPages().forEach((page, i) => {
        const k = pick(i);
        if (k < 0) return;
        const item = embedded.get(k);
        const g = u.geom(page);
        const s = fit ? Math.min(g.dw / item.w, g.dh / item.h) : 1;
        const [cx, cy] = g.toPdf(g.dw / 2, g.dh / 2);
        if (gs) page.pushOperators(L.pushGraphicsState(), L.setGraphicsState(page.node.newExtGState("FacileOv", gs)));
        drawCentered(page, item, cx, cy, s, -g.rot);
        if (gs) page.pushOperators(L.popGraphicsState());
        if (pos === "under") {
          const contents = page.node.Contents();
          const ref = page.contentStreamRef;
          if (contents instanceof L.PDFArray && ref) {
            const idx = contents.indexOf(ref);
            if (idx > 0) { contents.remove(idx); contents.insert(0, ref); }
          }
        }
      });
      return [{ blob: await u.savePdf(doc), name: `${u.baseName(a.file.name)}_sovrapposto.pdf` }];
    },
  };
})();
