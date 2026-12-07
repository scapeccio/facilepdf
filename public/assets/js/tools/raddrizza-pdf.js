/* FacilePDF — raddrizza-pdf: straighten tilted scans. Each page is rendered small, its text lines are found by a
   projection profile (the angle at which ink rows are sharpest), and the page content is rotated by that angle
   around the page centre. Nothing is redrawn as an image: quality stays the same. */
(function () {
  const { T, core, fileHeader, plural, loadSingle, pageGrid, paperColor, isInk, wrapPage } = window.PDFACILE_KIT;
  const MAX = 8; // degrees searched each way

  /** Skew angle of a rendered page, in degrees (positive = content turned clockwise on screen). null if no lines. */
  function skewOf(canvas) {
    const w = canvas.width, h = canvas.height;
    const d = canvas.getContext("2d").getImageData(0, 0, w, h).data;
    const paper = paperColor(d, w, h);
    const f = Math.round(Math.min(w, h) * 0.03);
    let xs = [], ys = [];
    for (let y = f; y < h - f; y++) for (let x = f; x < w - f; x++) if (isInk(d, (y * w + x) * 4, paper, 70)) { xs.push(x); ys.push(y); }
    if (xs.length < 200) return null;
    // Keep at most ~60k points.
    const step = Math.ceil(xs.length / 60000);
    if (step > 1) { xs = xs.filter((_, i) => i % step === 0); ys = ys.filter((_, i) => i % step === 0); }
    const cx = w / 2;
    const score = (deg) => {
      const t = Math.tan((deg * Math.PI) / 180);
      const bins = new Float64Array(h * 2 + 2);
      for (let i = 0; i < xs.length; i++) { const yy = Math.round(ys[i] - (xs[i] - cx) * t) + h; if (yy >= 0 && yy < bins.length) bins[yy]++; }
      let s = 0; for (let i = 0; i < bins.length; i++) s += bins[i] * bins[i];
      return s;
    };
    let best = 0, bestS = -1;
    for (let a = -MAX; a <= MAX + 1e-9; a += 0.25) { const s = score(a); if (s > bestS) { bestS = s; best = a; } }
    let fine = best;
    for (let a = best - 0.25; a <= best + 0.25 + 1e-9; a += 0.025) { const s = score(a); if (s > bestS) { bestS = s; fine = a; } }
    // A flat profile (no real lines) gives no answer.
    const flat = score(fine + 3);
    if (bestS < flat * 1.08) return null;
    return Math.round(fine * 100) / 100;
  }

  const fmt = (a) => `${a > 0 ? "+" : ""}${a.toLocaleString(document.documentElement.lang || "it", { maximumFractionDigits: 1, minimumFractionDigits: 1 })}°`;

  T["raddrizza-pdf"] = {
    async onFiles(ctx, [file]) {
      const u = core();
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + '<p class="small muted">Le pagine inclinate sono segnate con l\'angolo trovato e mostrate già dritte. Tocca una pagina per escluderla.</p>';
      this.angles = [];
      this.grid = pageGrid(ctx.main, view, { selectable: true, onChange: () => this.paint(ctx) });
      ctx.side.innerHTML = `<h3>Raddrizza</h3>
        <div class="field"><label for="min-angle">Correggi da <output class="small muted" id="min-angle-v"></output></label><input id="min-angle" type="range" min="1" max="20" value="2">
          <span class="hint">Le pagine inclinate meno di così restano come sono.</span></div>
        <p class="small muted" id="sk-found"></p>`;
      for (let i = 1; i <= this.n; i++) {
        ctx.setStatus(`Misuro l'inclinazione: pagina ${i} di ${this.n}`);
        const page = await view.getPage(i);
        const vp = page.getViewport({ scale: 1 });
        const c = await u.renderPage(view, i, { scale: 1100 / Math.max(vp.width, vp.height) });
        this.angles.push(skewOf(c));
        c.width = c.height = 0;
      }
      const select = () => {
        const min = +ctx.side.querySelector("#min-angle").value / 10;
        ctx.side.querySelector("#min-angle-v").textContent = fmt(min).replace("+", "");
        this.grid.pages.forEach((p) => (p.selected = this.angles[p.index] != null && Math.abs(this.angles[p.index]) >= min));
        this.grid.paintAll();
        this.paint(ctx);
      };
      ctx.side.querySelector("#min-angle").addEventListener("input", select);
      select();
    },
    paint(ctx) {
      for (const p of this.grid.pages) {
        const a = this.angles[p.index];
        const cap = p.el.querySelector(".cap");
        cap.textContent = a != null && Math.abs(a) >= 0.05 ? `${p.index + 1} · ${fmt(a)}` : `${p.index + 1}`;
        // Turn the sheet, not the canvas: thumbnails arrive later and get their own transform.
        p.el.querySelector(".sheet").style.transform = p.selected && a ? `rotate(${-a}deg)` : "";
      }
      const n = this.grid.pages.filter((p) => p.selected).length;
      ctx.side.querySelector("#sk-found").textContent = n ? `${plural(n, "pagina inclinata", "pagine inclinate")} da raddrizzare.` : "Nessuna pagina da raddrizzare.";
      ctx.setStatus(n ? `${plural(n, "pagina", "pagine")} da raddrizzare` : "Nessuna pagina selezionata");
      ctx.setReady(n > 0);
    },
    async run(ctx) {
      const u = core();
      const L = u.lib();
      const doc = await u.openEdit(this.bytes);
      const pages = doc.getPages();
      for (const p of this.grid.pages.filter((q) => q.selected)) {
        const a = this.angles[p.index];
        if (!a) continue;
        const page = pages[p.index];
        const box = page.getCropBox();
        const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
        const r = (a * Math.PI) / 180, cos = Math.cos(r), sin = Math.sin(r);
        // Rotate counter-clockwise (as seen) by the skew, around the centre of the visible area.
        wrapPage(doc, page, [L.concatTransformationMatrix(cos, sin, -sin, cos, cx - cos * cx + sin * cy, cy - sin * cx - cos * cy)]);
      }
      return [{ blob: await u.savePdf(doc), name: `${u.baseName(this.file.name)}_raddrizzato.pdf` }];
    },
  };
})();
