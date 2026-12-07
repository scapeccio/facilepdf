/* FacilePDF — poster-pdf: one page enlarged over several sheets (A4/A3) to print and tape together, with an
   overlap and labels; unisci-in-una-pagina: all pages one after the other on a single long page. Both draw the
   original pages as vector content (no quality loss). */
(function () {
  const { T, core, fileHeader, plural, loadSingle, radios, val, select, PAPER, embedVisible, drawCentered, textWidth } = window.PDFACILE_KIT;
  const MM = 72 / 25.4;
  const MAXPT = 14400; // largest page side most readers accept (200 inches)

  T["poster-pdf"] = {
    async onFiles(ctx, [file]) {
      const u = core();
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      this.sizes = [];
      for (let i = 1; i <= this.n; i++) { const vp = (await view.getPage(i)).getViewport({ scale: 1 }); this.sizes.push([vp.width, vp.height]); }
      this.canvas = await u.renderPage(view, 1, { width: 360 });
      this.view = view;
      ctx.main.innerHTML = fileHeader(file, plural(this.n, "pagina", "pagine")) + '<p class="small muted" style="margin:12px 0 6px">Divisione in fogli</p><div class="page-stage poster-stage" id="ps-stage" style="max-width:360px"></div>';
      ctx.main.querySelector("#ps-stage").append(this.canvas);
      ctx.side.innerHTML = `<h3>Poster</h3>
        ${this.n > 1 ? `<div class="field"><label for="ps-page">Pagina da ingrandire</label><input id="ps-page" type="number" min="1" max="${this.n}" value="1"></div>` : ""}
        <div class="field"><label for="ps-cols">Fogli in larghezza <output class="small muted" id="ps-cols-v">2</output></label><input id="ps-cols" type="range" min="1" max="8" value="2"></div>
        ${select("ps-sheet", "Foglio", [["a4", "A4"], ["a3", "A3"], ["letter", "Lettera"]], "a4")}
        <div class="field"><span class="label">Orientamento dei fogli</span>${radios("ps-orient", [["portrait", "Verticale"], ["landscape", "Orizzontale"]], "portrait", "cols")}</div>
        ${select("ps-overlap", "Sovrapposizione", [["0", "Nessuna"], ["5", "5 mm"], ["10", "10 mm"], ["15", "15 mm"]], "10")}
        <label class="check"><input type="checkbox" id="ps-labels" checked> Numera i fogli e segna dove incollare</label>
        <p class="hint small muted">La sovrapposizione ripete un bordo di ogni foglio sul successivo: serve a incollarli senza spazi bianchi, anche se la stampante non arriva al bordo.</p>`;
      ctx.side.addEventListener("input", () => this.update(ctx));
      ctx.side.addEventListener("change", async (e) => {
        if (e.target.id === "ps-page") {
          const p = Math.max(1, Math.min(this.n, +e.target.value || 1));
          const st = ctx.main.querySelector("#ps-stage");
          this.canvas = await u.renderPage(this.view, p, { width: 360 });
          st.innerHTML = ""; st.append(this.canvas);
        }
        this.update(ctx);
      });
      this.update(ctx);
    },
    reset() { if (this.view) { this.view.destroy(); this.view = null; } },
    layout(ctx) {
      const page = Math.max(1, Math.min(this.n, +(ctx.side.querySelector("#ps-page")?.value || 1))) - 1;
      const cols = +ctx.side.querySelector("#ps-cols").value;
      let [sw, sh] = PAPER[ctx.side.querySelector("#ps-sheet").value];
      if (val(ctx.side, "ps-orient") === "landscape") [sw, sh] = [sh, sw];
      const ov = +ctx.side.querySelector("#ps-overlap").value * MM;
      const [w, h] = this.sizes[page];
      const stepX = sw - ov, stepY = sh - ov;
      const s = (cols * stepX + ov) / w;
      const rows = Math.max(1, Math.ceil((h * s - ov) / stepY - 1e-6));
      return { page, cols, rows, sw, sh, ov, stepX, stepY, s, w, h };
    },
    update(ctx) {
      const o = this.layout(ctx);
      ctx.side.querySelector("#ps-cols-v").textContent = o.cols;
      // Grid over the preview
      const st = ctx.main.querySelector("#ps-stage");
      st.querySelectorAll(".ps-line").forEach((l) => l.remove());
      const W = o.w * o.s, H = o.h * o.s;
      for (let c = 1; c < o.cols; c++) st.insertAdjacentHTML("beforeend", `<span class="ps-line v" style="left:${((c * o.stepX) / W) * 100}%"></span>`);
      for (let r = 1; r < o.rows; r++) if (r * o.stepY < H) st.insertAdjacentHTML("beforeend", `<span class="ps-line h" style="top:${((r * o.stepY) / H) * 100}%"></span>`);
      const sheet = ctx.side.querySelector("#ps-sheet").selectedOptions[0].textContent;
      const cm = (x) => Math.round(x / MM / 10);
      ctx.setStatus(`${plural(o.cols * o.rows, "foglio", "fogli")} ${sheet} (${o.cols} × ${o.rows}) · poster di circa ${cm(W)} × ${cm(H)} cm`);
      ctx.setReady(true);
    },
    async run(ctx) {
      const u = core();
      const L = u.lib();
      const o = this.layout(ctx);
      const labels = ctx.side.querySelector("#ps-labels").checked;
      const src = await u.openEdit(this.bytes);
      const doc = await L.PDFDocument.create();
      const [item] = await embedVisible(doc, [src.getPage(o.page)]);
      const font = await doc.embedFont(L.StandardFonts.Helvetica);
      const gray = L.rgb(0.55, 0.55, 0.55);
      for (let r = 0; r < o.rows; r++) for (let c = 0; c < o.cols; c++) {
        const p = doc.addPage([o.sw, o.sh]);
        // The poster's top-left corner sits at (−c·stepX, sh + r·stepY) in this sheet's coordinates.
        const cx = -c * o.stepX + (item.w * o.s) / 2, cy = o.sh + r * o.stepY - (item.h * o.s) / 2;
        drawCentered(p, item, cx, cy, o.s);
        if (labels) {
          const label = `${String.fromCharCode(65 + (r % 26))}${c + 1}`;
          const t = `${label}  (${r * o.cols + c + 1}/${o.rows * o.cols})`;
          const tw = textWidth(font, t, 8);
          p.drawRectangle({ x: o.sw - tw - 16, y: 8, width: tw + 8, height: 13, color: L.rgb(1, 1, 1), opacity: 0.85 });
          p.drawText(t, { x: o.sw - tw - 12, y: 11.5, size: 8, font, color: gray });
          // Overlap zones: dashed lines where the next sheet starts.
          if (o.ov > 0) {
            const dash = { thickness: 0.5, color: gray, dashArray: [4, 3] };
            if (c < o.cols - 1) p.drawLine({ start: { x: o.sw - o.ov, y: 0 }, end: { x: o.sw - o.ov, y: o.sh }, ...dash });
            if (r < o.rows - 1) p.drawLine({ start: { x: 0, y: o.ov }, end: { x: o.sw, y: o.ov }, ...dash });
          }
        }
      }
      return [{ blob: await u.savePdf(doc), name: `${u.baseName(this.file.name)}_poster.pdf` }];
    },
  };

  T["unisci-in-una-pagina"] = {
    async onFiles(ctx, [file]) {
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      this.sizes = [];
      for (let i = 1; i <= this.n; i++) { const vp = (await view.getPage(i)).getViewport({ scale: 1 }); this.sizes.push([vp.width, vp.height]); }
      ctx.main.innerHTML = fileHeader(file, plural(this.n, "pagina", "pagine"));
      const { previewPages } = window.PDFACILE_KIT;
      await previewPages(ctx, view, 6);
      view.destroy();
      ctx.side.innerHTML = `<h3>Una pagina</h3>
        <div class="field"><span class="label">Direzione</span>${radios("op-dir", [["v", "Una sotto l'altra"], ["h", "Una accanto all'altra"]], "v", "cols")}</div>
        ${select("op-gap", "Spazio tra le pagine", [["0", "Nessuno"], ["10", "Piccolo"], ["30", "Grande"]], "0")}
        <label class="check"><input type="checkbox" id="op-line"> Linea di separazione</label>
        <p class="hint small muted" id="op-note"></p>`;
      ctx.side.addEventListener("change", () => this.update(ctx));
      this.update(ctx);
    },
    dims(ctx) {
      const v = val(ctx.side, "op-dir") === "v", gap = +ctx.side.querySelector("#op-gap").value;
      const along = this.sizes.reduce((s, [w, h]) => s + (v ? h : w), 0) + gap * (this.n - 1);
      const across = Math.max(...this.sizes.map(([w, h]) => (v ? w : h)));
      const s = Math.min(1, MAXPT / along, MAXPT / across);
      return { v, gap, along, across, s };
    },
    update(ctx) {
      const d = this.dims(ctx);
      ctx.side.querySelector("#op-note").textContent = d.s < 1 ? `Il risultato sarebbe più lungo di 5 metri, il massimo che i lettori PDF accettano: le pagine verranno rimpicciolite al ${Math.round(d.s * 100)}%.` : "";
      ctx.setStatus(this.n > 1 ? `${plural(this.n, "pagina", "pagine")} → 1 pagina` : "Il PDF ha una sola pagina");
      ctx.setReady(this.n > 1);
    },
    async run(ctx) {
      const u = core();
      const L = u.lib();
      const d = this.dims(ctx);
      const src = await u.openEdit(this.bytes);
      const doc = await L.PDFDocument.create();
      const items = await embedVisible(doc, src.getPages());
      const W = (d.v ? d.across : d.along) * d.s, H = (d.v ? d.along : d.across) * d.s;
      const page = doc.addPage([W, H]);
      const line = ctx.side.querySelector("#op-line").checked;
      let pos = 0;
      items.forEach((it, i) => {
        const w = it.w * d.s, h = it.h * d.s;
        if (d.v) drawCentered(page, it, W / 2, H - pos - h / 2, d.s);
        else drawCentered(page, it, pos + w / 2, H / 2, d.s);
        pos += (d.v ? h : w) + d.gap * d.s;
        if (line && i < items.length - 1) {
          const at = pos - (d.gap * d.s) / 2;
          if (d.v) page.drawLine({ start: { x: 0, y: H - at }, end: { x: W, y: H - at }, thickness: 0.6, color: L.rgb(0.7, 0.7, 0.7) });
          else page.drawLine({ start: { x: at, y: 0 }, end: { x: at, y: H }, thickness: 0.6, color: L.rgb(0.7, 0.7, 0.7) });
        }
      });
      return [{ blob: await u.savePdf(doc), name: `${u.baseName(this.file.name)}_una-pagina.pdf` }];
    },
  };
})();
