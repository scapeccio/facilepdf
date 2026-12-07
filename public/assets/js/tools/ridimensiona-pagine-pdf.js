/* FacilePDF — ridimensiona-pagine-pdf: bring every page to one paper size (A4, Letter…), scaling and centring the
   content with an optional margin. Pages are changed in place (content wrapped in a transform, links moved with
   it), so text, forms and links survive. */
(function () {
  const { T, core, fileHeader, plural, loadSingle, radios, val, select, PAPER, wrapPage } = window.PDFACILE_KIT;
  const MM = 72 / 25.4;
  const NAMES = { a4: "A4", a3: "A3", a5: "A5", letter: "Lettera", legal: "Legal" };

  T["ridimensiona-pagine-pdf"] = {
    async onFiles(ctx, [file]) {
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      // Page sizes as the reader sees them, for the summary.
      const sizes = new Map();
      for (let i = 1; i <= view.numPages; i++) {
        const p = await view.getPage(i);
        const vp = p.getViewport({ scale: 1 });
        const key = `${Math.round(vp.width / MM)} × ${Math.round(vp.height / MM)} mm`;
        sizes.set(key, (sizes.get(key) || 0) + 1);
        if (i === 1) this.first = [vp.width, vp.height];
      }
      view.destroy();
      const list = [...sizes.entries()].sort((a, b) => b[1] - a[1]);
      ctx.main.innerHTML = fileHeader(file, plural(this.n, "pagina", "pagine")) + `<p class="small muted" style="margin-top:12px">${list.length > 1 ? "Formati diversi nel file:" : "Formato delle pagine:"}</p>
        <ul class="size-list">${list.slice(0, 8).map(([k, n]) => `<li><strong>${k}</strong> <span class="muted">${guess(k)}</span> · ${plural(n, "pagina", "pagine")}</li>`).join("")}</ul>`;
      ctx.side.innerHTML = `<h3>Nuovo formato</h3>
        ${select("rs-size", "Formato", [["a4", "A4"], ["letter", "Lettera"], ["a3", "A3"], ["a5", "A5"], ["legal", "Legal"], ["first", "Come la prima pagina"]], "a4")}
        <div class="field"><span class="label">Orientamento</span>${radios("rs-orient", [["auto", "Come l'originale"], ["portrait", "Verticale"], ["landscape", "Orizzontale"]], "auto")}</div>
        ${select("rs-margin", "Margine", [["0", "Nessuno"], ["5", "5 mm"], ["10", "10 mm"], ["20", "20 mm"]], "0")}
        <label class="check"><input type="checkbox" id="rs-grow" checked> Ingrandisci anche le pagine più piccole</label>
        <p class="hint small muted">Il contenuto viene adattato e centrato senza deformarlo: testo e link restano come sono.</p>`;
      ctx.side.addEventListener("change", () => this.update(ctx));
      this.update(ctx);
    },
    update(ctx) {
      const size = ctx.side.querySelector("#rs-size").value;
      ctx.setStatus(`${plural(this.n, "pagina", "pagine")} → ${size === "first" ? "formato della prima pagina" : NAMES[size]}`);
      ctx.setReady(true);
    },
    async run(ctx) {
      const u = core();
      const L = u.lib();
      const doc = await u.openEdit(this.bytes);
      const size = ctx.side.querySelector("#rs-size").value, orient = val(ctx.side, "rs-orient");
      const m = +ctx.side.querySelector("#rs-margin").value * MM, grow = ctx.side.querySelector("#rs-grow").checked;
      const base = size === "first" ? [Math.min(...this.first), Math.max(...this.first)] : PAPER[size];
      for (const page of doc.getPages()) {
        const box = page.getCropBox();
        const rot = (((page.getRotation().angle || 0) % 360) + 360) % 360;
        const dw = rot % 180 ? box.height : box.width, dh = rot % 180 ? box.width : box.height;
        const land = orient === "landscape" || (orient === "auto" && dw > dh);
        // Target as the reader sees it, then in the page's own (unrotated) space.
        const [tw, th] = land ? [base[1], base[0]] : [base[0], base[1]];
        const [W, H] = rot % 180 ? [th, tw] : [tw, th];
        let s = Math.min((W - 2 * m) / box.width, (H - 2 * m) / box.height);
        if (!grow) s = Math.min(s, 1);
        const tx = (W - box.width * s) / 2 - box.x * s, ty = (H - box.height * s) / 2 - box.y * s;
        wrapPage(doc, page, [L.concatTransformationMatrix(s, 0, 0, s, tx, ty)]);
        page.setMediaBox(0, 0, W, H);
        page.setCropBox(0, 0, W, H);
        for (const k of ["TrimBox", "BleedBox", "ArtBox"]) page.node.delete(L.PDFName.of(k));
        // Annotations (links, comments, form fields) follow the content.
        const annots = page.node.Annots();
        if (annots) for (const r of annots.asArray()) {
          const a = doc.context.lookup(r);
          if (!(a instanceof L.PDFDict)) continue;
          for (const key of ["Rect", "QuadPoints"]) {
            const arr = a.lookup(L.PDFName.of(key));
            if (!(arr instanceof L.PDFArray)) continue;
            const nums = arr.asArray().map((v, i) => { const x = doc.context.lookup(v).asNumber(); return i % 2 ? x * s + ty : x * s + tx; });
            a.set(L.PDFName.of(key), doc.context.obj(nums));
          }
        }
      }
      return [{ blob: await u.savePdf(doc), name: `${u.baseName(this.file.name)}_${size === "first" ? "ridimensionato" : NAMES[size].toLowerCase()}.pdf` }];
    },
  };

  /** "210 × 297 mm" → "A4" etc., when it is a known paper size. */
  function guess(k) {
    const [w, h] = k.match(/\d+/g).map(Number);
    const known = { "210x297": "A4", "297x420": "A3", "148x210": "A5", "216x279": "Lettera", "216x356": "Legal" };
    const key = `${Math.min(w, h)}x${Math.max(w, h)}`;
    return known[key] ? `(${known[key]}${w > h ? ", orizzontale" : ""})` : "";
  }
})();
