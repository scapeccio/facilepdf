/* FacilePDF — ritaglia-pdf: keep only part of the pages. Manual: drag a rectangle on the preview, applied to all,
   odd, even or only the shown page. Automatic: each page loses its empty margins (paper colour taken from the edges) (found by rendering it small).
   Nothing is redrawn: the visible area (crop box) changes, so quality stays the same. */
(function () {
  const { T, core, fileHeader, plural, loadSingle, radios, val, select, paperColor, isInk } = window.PDFACILE_KIT;
  const MM = 72 / 25.4;
  const MIN = 0.05; // smallest crop side, as a fraction of the page

  T["ritaglia-pdf"] = {
    async onFiles(ctx, [file]) {
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages; this.view = view;
      this.cur = 0;
      this.box = { l: 0.08, t: 0.08, r: 0.92, b: 0.92 };
      this.auto = null; this.raw = null; // per page boxes, filled on demand
      this.sizes = [];
      for (let i = 1; i <= this.n; i++) { const p = await view.getPage(i); const vp = p.getViewport({ scale: 1 }); this.sizes.push([vp.width, vp.height]); }
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + `
        <div class="crop-nav"><button class="btn icon-btn" type="button" id="cr-prev" aria-label="Pagina precedente">←</button><span class="small" id="cr-page"></span><button class="btn icon-btn" type="button" id="cr-next" aria-label="Pagina successiva">→</button></div>
        <div class="crop-stage" id="cr-stage"><div class="crop-box" id="cr-box"><i data-h="nw"></i><i data-h="ne"></i><i data-h="sw"></i><i data-h="se"></i></div></div>
        <p class="small muted" id="cr-hint">Trascina il rettangolo o i suoi angoli; trascina fuori per disegnarne uno nuovo.</p>`;
      ctx.side.innerHTML = `<h3>Ritaglio</h3>
        ${radios("crmode", [["manual", "A mano"], ["auto", "Togli i margini bianchi"]], "manual", "cols")}
        <div id="cr-manual">${select("scope", "Applica a", [["all", "Tutte le pagine"], ["odd", "Pagine dispari"], ["even", "Pagine pari"], ["one", "Solo la pagina mostrata"]], "all")}</div>
        <div id="cr-auto" hidden><div class="field"><label for="pad">Margine da lasciare (mm)</label><input id="pad" type="number" min="0" max="30" value="5"></div>
          <p class="hint small muted">Ogni pagina viene ritagliata sul suo contenuto. Le pagine vuote restano intere.</p></div>
        <p class="small muted" id="cr-size"></p>`;
      ctx.main.querySelector("#cr-prev").onclick = () => this.show(ctx, this.cur - 1);
      ctx.main.querySelector("#cr-next").onclick = () => this.show(ctx, this.cur + 1);
      ctx.side.addEventListener("change", async (e) => {
        if (val(ctx.side, "crmode") === "auto" && !this.auto) await this.analyze(ctx);
        if (e.target.id === "pad" && this.auto) await this.analyze(ctx);
        this.paintBox(ctx);
      });
      this.drag(ctx);
      await this.show(ctx, 0);
    },
    async show(ctx, i) {
      if (i < 0 || i >= this.n) return;
      this.cur = i;
      const stage = ctx.main.querySelector("#cr-stage");
      stage.querySelector("canvas")?.remove();
      const c = await core().renderPage(this.view, i + 1, { width: 420 });
      c.classList.add("crop-canvas");
      stage.prepend(c);
      ctx.main.querySelector("#cr-page").textContent = `Pagina ${i + 1} di ${this.n}`;
      ctx.main.querySelector("#cr-prev").disabled = i === 0;
      ctx.main.querySelector("#cr-next").disabled = i === this.n - 1;
      this.paintBox(ctx);
    },
    /** White-margin boxes for every page, from small renders. */
    async analyze(ctx) {
      const u = core();
      const pad = Math.max(0, Math.min(30, +document.getElementById("pad").value || 0)) * MM;
      if (!this.raw) {
        this.raw = [];
        for (let i = 0; i < this.n; i++) {
          ctx.setStatus(`Cerco i margini: pagina ${i + 1} di ${this.n}`);
          const c = await u.renderPage(this.view, i + 1, { scale: 200 / Math.max(...this.sizes[i]) });
          const w = c.width, h = c.height, d = c.getContext("2d").getImageData(0, 0, w, h).data;
          const paper = paperColor(d, w, h);
          let x0 = w, y0 = h, x1 = -1, y1 = -1;
          // Skip a thin frame (anti-aliased page edge, scanner shadows); content reaching it keeps that side whole.
          const f = Math.max(2, Math.round(Math.min(w, h) * 0.015));
          for (let y = f; y < h - f; y++) for (let x = f; x < w - f; x++) {
            const k = (y * w + x) * 4;
            if (isInk(d, k, paper, 22)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
          }
          this.raw.push(x1 < 0 ? null : { l: x0 <= f ? 0 : x0 / w, t: y0 <= f ? 0 : y0 / h, r: x1 >= w - f - 1 ? 1 : (x1 + 1) / w, b: y1 >= h - f - 1 ? 1 : (y1 + 1) / h });
        }
      }
      this.auto = this.raw.map((b, i) => {
        if (!b) return null;
        const [W, H] = this.sizes[i], px = pad / W, py = pad / H;
        return { l: Math.max(0, b.l - px), t: Math.max(0, b.t - py), r: Math.min(1, b.r + px), b: Math.min(1, b.b + py) };
      });
    },
    current() {
      return val(document, "crmode") === "auto" ? (this.auto && this.auto[this.cur]) || { l: 0, t: 0, r: 1, b: 1 } : this.box;
    },
    paintBox(ctx) {
      const auto = val(ctx.side, "crmode") === "auto";
      ctx.side.querySelector("#cr-manual").hidden = auto;
      ctx.side.querySelector("#cr-auto").hidden = !auto;
      ctx.main.querySelector("#cr-hint").hidden = auto;
      const b = this.current();
      const el = ctx.main.querySelector("#cr-box");
      el.classList.toggle("locked", auto);
      Object.assign(el.style, { left: b.l * 100 + "%", top: b.t * 100 + "%", width: (b.r - b.l) * 100 + "%", height: (b.b - b.t) * 100 + "%" });
      const [W, H] = this.sizes[this.cur];
      ctx.side.querySelector("#cr-size").textContent = `Pagina ${this.cur + 1}: ${Math.round(((b.r - b.l) * W) / MM)} × ${Math.round(((b.b - b.t) * H) / MM)} mm`;
      const n = this.targets().length;
      ctx.setStatus(n ? `${plural(n, "pagina da ritagliare", "pagine da ritagliare")}` : "Nessuna pagina da ritagliare");
      ctx.setReady(n > 0);
    },
    /** [pageIndex, box] pairs to apply. */
    targets() {
      if (val(document, "crmode") === "auto") return (this.auto || []).map((b, i) => [i, b]).filter(([, b]) => b && (b.l > 0.002 || b.t > 0.002 || b.r < 0.998 || b.b < 0.998));
      const scope = document.getElementById("scope").value;
      return Array.from({ length: this.n }, (_, i) => i)
        .filter((i) => scope === "all" || (scope === "odd" && i % 2 === 0) || (scope === "even" && i % 2 === 1) || (scope === "one" && i === this.cur))
        .map((i) => [i, this.box]);
    },
    drag(ctx) {
      const stage = ctx.main.querySelector("#cr-stage");
      let start = null;
      const pos = (e) => { const r = stage.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))]; };
      stage.addEventListener("pointerdown", (e) => {
        if (val(ctx.side, "crmode") === "auto") return;
        const [x, y] = pos(e);
        const h = e.target.dataset && e.target.dataset.h;
        const inBox = e.target.closest("#cr-box");
        start = { x, y, box: { ...this.box }, kind: h || (inBox ? "move" : "new") };
        stage.setPointerCapture(e.pointerId);
        e.preventDefault();
      });
      stage.addEventListener("pointermove", (e) => {
        if (!start) return;
        const [x, y] = pos(e);
        const s = start.box, dx = x - start.x, dy = y - start.y;
        let b;
        if (start.kind === "move") {
          const w = s.r - s.l, hgt = s.b - s.t;
          const l = Math.min(1 - w, Math.max(0, s.l + dx)), t = Math.min(1 - hgt, Math.max(0, s.t + dy));
          b = { l, t, r: l + w, b: t + hgt };
        } else if (start.kind === "new") {
          b = { l: Math.min(start.x, x), t: Math.min(start.y, y), r: Math.max(start.x, x), b: Math.max(start.y, y) };
        } else {
          b = { ...s };
          if (start.kind.includes("w")) b.l = Math.min(s.r - MIN, s.l + dx);
          if (start.kind.includes("e")) b.r = Math.max(s.l + MIN, s.r + dx);
          if (start.kind.includes("n")) b.t = Math.min(s.b - MIN, s.t + dy);
          if (start.kind.includes("s")) b.b = Math.max(s.t + MIN, s.b + dy);
          b = { l: Math.max(0, b.l), t: Math.max(0, b.t), r: Math.min(1, b.r), b: Math.min(1, b.b) };
        }
        if (b.r - b.l >= MIN && b.b - b.t >= MIN) this.box = b;
        this.paintBox(ctx);
      });
      const end = () => { start = null; };
      stage.addEventListener("pointerup", end);
      stage.addEventListener("pointercancel", end);
    },
    async run(ctx) {
      const u = core();
      const { PDFName } = u.lib();
      const doc = await u.openEdit(this.bytes);
      const pages = doc.getPages();
      for (const [i, b] of this.targets()) {
        const p = pages[i];
        const g = u.geom(p);
        const a = g.toPdf(b.l * g.dw, b.t * g.dh), c = g.toPdf(b.r * g.dw, b.b * g.dh);
        const x = Math.min(a[0], c[0]), y = Math.min(a[1], c[1]), w = Math.abs(a[0] - c[0]), h = Math.abs(a[1] - c[1]);
        p.setMediaBox(x, y, w, h);
        p.setCropBox(x, y, w, h);
        for (const box of ["TrimBox", "BleedBox", "ArtBox"]) p.node.delete(PDFName.of(box));
      }
      return [{ blob: await u.savePdf(doc), name: `${u.baseName(this.file.name)}_ritagliato.pdf` }];
    },
    reset() { if (this.view) { this.view.destroy(); this.view = null; } this.raw = null; this.auto = null; },
  };
})();
