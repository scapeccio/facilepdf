/* FacilePDF — piu-pagine-per-foglio (N-up): 2, 4, 6, 8, 9 or 16 pages on each sheet, to print less paper.
   Pages are embedded as they are (vector, text stays selectable), scaled to fit their cell. */
(function () {
  const { T, core, fileHeader, plural, loadSingle, select, PAPER, embedVisible, drawCentered } = window.PDFACILE_KIT;

  const LAYOUTS = { 2: [[2, 1], [1, 2]], 4: [[2, 2]], 6: [[3, 2], [2, 3]], 8: [[4, 2], [2, 4]], 9: [[3, 3]], 16: [[4, 4]] };
  const MM = 72 / 25.4;

  T["piu-pagine-per-foglio"] = {
    async onFiles(ctx, [file]) {
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      const p1 = await view.getPage(1);
      const vp = p1.getViewport({ scale: 1 });
      this.ratio = vp.width / vp.height;
      this.firstSize = [vp.width, vp.height];
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + '<div class="nup-preview" id="nup-preview"></div><p class="small muted">Come saranno disposte le pagine sul primo foglio.</p>';
      ctx.side.innerHTML = `<h3>Impaginazione</h3>
        ${select("per", "Pagine per foglio", [["2", "2"], ["4", "4"], ["6", "6"], ["8", "8"], ["9", "9"], ["16", "16"]], "2")}
        ${select("paper", "Foglio", [["a4", "A4"], ["a3", "A3"], ["letter", "Letter"], ["same", "Come la prima pagina"]], "a4")}
        ${select("orient", "Orientamento", [["auto", "Automatico"], ["portrait", "Verticale"], ["landscape", "Orizzontale"]], "auto")}
        ${select("order", "Ordine delle pagine", [["row", "Per righe (→ poi ↓)"], ["col", "Per colonne (↓ poi →)"]], "row")}
        <div class="field"><label for="margin">Margine (mm)</label><input id="margin" type="number" min="0" max="40" value="8"></div>
        <label class="check"><input type="checkbox" id="border"> Bordo intorno a ogni pagina</label>`;
      const refresh = () => {
        const L = this.layout();
        this.preview(ctx, L);
        const sheets = Math.ceil(this.n / L.per);
        ctx.setStatus(`${plural(this.n, "pagina", "pagine")} → ${plural(sheets, "foglio", "fogli")}`);
        ctx.setReady(true);
      };
      ctx.side.addEventListener("input", refresh);
      ctx.side.addEventListener("change", refresh);
      refresh();
      view.destroy();
    },
    /** Sheet size, grid and cell size giving the largest pages (for the first page's shape). */
    layout() {
      const per = +document.getElementById("per").value;
      const paper = document.getElementById("paper").value;
      const orient = document.getElementById("orient").value;
      const margin = Math.max(0, Math.min(40, +document.getElementById("margin").value || 0)) * MM;
      const gap = margin ? Math.min(margin, 4 * MM) : 0;
      let [pw, ph] = paper === "same" ? this.firstSize : PAPER[paper];
      if (pw > ph) [pw, ph] = [ph, pw];
      let best = null;
      for (const [W, H] of [[pw, ph], [ph, pw]]) {
        if (orient === "portrait" && W > H) continue;
        if (orient === "landscape" && W < H) continue;
        for (const [cols, rows] of LAYOUTS[per]) {
          const cw = (W - 2 * margin - (cols - 1) * gap) / cols, chh = (H - 2 * margin - (rows - 1) * gap) / rows;
          const s = Math.min(cw / this.ratio, chh);
          if (!best || s > best.s) best = { W, H, cols, rows, cw, ch: chh, s, margin, gap, per };
        }
      }
      return best;
    },
    preview(ctx, L) {
      const box = ctx.main.querySelector("#nup-preview");
      const k = 220 / Math.max(L.W, L.H);
      const order = document.getElementById("order").value;
      box.style.width = Math.round(L.W * k) + "px";
      box.style.height = Math.round(L.H * k) + "px";
      box.innerHTML = "";
      for (let i = 0; i < Math.min(L.per, this.n); i++) {
        const [c, r] = order === "col" ? [Math.floor(i / L.rows), i % L.rows] : [i % L.cols, Math.floor(i / L.cols)];
        const cell = document.createElement("div");
        cell.className = "nup-cell";
        Object.assign(cell.style, { left: (L.margin + c * (L.cw + L.gap)) * k + "px", top: (L.margin + r * (L.ch + L.gap)) * k + "px", width: L.cw * k + "px", height: L.ch * k + "px" });
        cell.textContent = i + 1;
        box.append(cell);
      }
    },
    async run(ctx) {
      const u = core();
      const { PDFDocument, rgb } = u.lib();
      const src = await u.openEdit(this.bytes);
      const pages = src.getPages();
      const g0 = u.geom(pages[0]);
      this.firstSize = [g0.dw, g0.dh];
      const L = this.layout();
      const order = document.getElementById("order").value;
      const border = document.getElementById("border").checked;
      const d = await PDFDocument.create();
      const items = await embedVisible(d, pages);
      let sheet = null;
      items.forEach((it, i) => {
        const k = i % L.per;
        if (!k) { sheet = d.addPage([L.W, L.H]); ctx.progress(i / items.length); }
        const [c, r] = order === "col" ? [Math.floor(k / L.rows), k % L.rows] : [k % L.cols, Math.floor(k / L.cols)];
        const x = L.margin + c * (L.cw + L.gap), yTop = L.margin + r * (L.ch + L.gap);
        const s = Math.min(L.cw / it.w, L.ch / it.h);
        const cx = x + L.cw / 2, cy = L.H - (yTop + L.ch / 2);
        drawCentered(sheet, it, cx, cy, s);
        if (border) sheet.drawRectangle({ x: cx - (it.w * s) / 2, y: cy - (it.h * s) / 2, width: it.w * s, height: it.h * s, borderColor: rgb(0.6, 0.6, 0.6), borderWidth: 0.6 });
      });
      return [{ blob: await u.savePdf(d), name: `${u.baseName(this.file.name)}_${L.per}-per-foglio.pdf` }];
    },
  };
})();
