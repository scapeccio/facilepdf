/* FacilePDF — firma-pdf. Loaded only in this tool's work area, after tools/common.js. */
(function () {
  const { T, V, I, esc, core, tr, isEn, pageGrid, fileHeader, radios, val, plural, loadSingle, isHeic, heicToJpeg, pageParagraphs, extractAll, buildDocx, previewPages } = window.PDFACILE_KIT;

  /* ---------- Firma PDF ---------- */
  T["firma-pdf"] = {
    async onFiles(ctx, [file]) {
      const u = core();
      const { bytes, view } = await loadSingle(ctx, file);
      Object.assign(this, { bytes, file, view, page: 1, sig: null, placed: [], selected: null });
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + `
        <p class="small muted" id="place-hint">Crea la firma nel pannello, poi tocca la pagina nel punto in cui inserirla.</p>
        <div class="page-stage" id="stage"></div>
        <div class="pager"><button class="btn icon-btn" type="button" id="prev" aria-label="Pagina precedente">${I.back}</button><span id="pno"></span><button class="btn icon-btn" type="button" id="next" aria-label="Pagina successiva" style="transform:scaleX(-1)">${I.back}</button></div>`;
      ctx.side.innerHTML = `<h3>La tua firma</h3>
        ${radios("sigmode", [["draw", "Disegna"], ["type", "Scrivi"], ["image", "Immagine"]], "draw", "cols")}
        <div data-m="draw" class="field"><canvas class="sig-pad" id="pad" aria-label="Area per disegnare la firma"></canvas>
          <div class="row" style="justify-content:space-between"><span class="seg">${["#111111", "#1f3fbf"].map((c, i) => `<label><input type="radio" name="ink" value="${c}" ${i === 0 ? "checked" : ""}><span><i style="display:inline-block;width:14px;height:14px;border-radius:50%;background:${c};vertical-align:-2px"></i> ${i ? "Blu" : "Nero"}</span></label>`).join("")}</span>
          <button class="btn ghost" type="button" id="clear">Cancella</button></div></div>
        <div data-m="type" class="field" hidden><label for="sigtext">Nome e cognome</label><input id="sigtext" type="text" autocomplete="name" placeholder="Cristiana"></div>
        <div data-m="image" class="field" hidden><label for="sigimg">Immagine della firma (PNG con sfondo trasparente o bianco)</label><input id="sigimg" type="file" accept="image/png,image/jpeg"></div>
        <button class="btn primary" type="button" id="use">Usa questa firma</button>
        <div class="sig-preview" id="sigprev" hidden></div>
        <div class="field" id="sizebox" hidden><label for="sigsize">Dimensione della firma selezionata</label><input id="sigsize" type="range" min="8" max="70" value="28"></div>`;
      this.setupPad(ctx);
      ctx.side.addEventListener("change", (e) => {
        if (e.target.name === "sigmode") ctx.side.querySelectorAll("[data-m]").forEach((el) => (el.hidden = el.dataset.m !== e.target.value));
      });
      ctx.side.querySelector("#use").onclick = () => this.makeSig(ctx).catch((e) => ctx.error(e));
      ctx.side.querySelector("#sigsize").oninput = (e) => {
        const p = this.selected;
        if (!p) return;
        const ratio = p.h / p.w;
        p.w = +e.target.value / 100;
        p.h = p.w * ratio;
        this.drawPlaced();
        this.sync(ctx);
      };
      ctx.main.querySelector("#prev").onclick = () => this.show(ctx, this.page - 1);
      ctx.main.querySelector("#next").onclick = () => this.show(ctx, this.page + 1);
      const stage = ctx.main.querySelector("#stage");
      stage.addEventListener("click", (e) => {
        if (e.target.closest(".placed")) return;
        if (!this.sig) { ctx.error("Crea prima la firma con il pannello «La tua firma»."); return; }
        const r = stage.getBoundingClientRect();
        const w = 0.28, h = w * this.sig.ratio * (r.width / r.height);
        const item = { page: this.page, x: Math.max(0, Math.min(1 - w, (e.clientX - r.left) / r.width - w / 2)), y: Math.max(0, Math.min(1 - h, (e.clientY - r.top) / r.height - h / 2)), w, h, sig: this.sig };
        this.placed.push(item);
        this.selected = item;
        this.drawPlaced();
        this.sync(ctx);
      });
      await this.show(ctx, 1);
      this.sync(ctx);
    },
    reset() { if (this.view) { this.view.destroy(); this.view = null; } },
    setupPad(ctx) {
      const pad = ctx.side.querySelector("#pad");
      const fit = () => {
        const r = pad.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        pad.width = Math.max(1, r.width * dpr);
        pad.height = Math.max(1, r.height * dpr);
        const c = pad.getContext("2d");
        c.scale(dpr, dpr);
        c.lineCap = c.lineJoin = "round";
        this.inked = false;
      };
      requestAnimationFrame(fit);
      let drawing = false, last = null;
      const pos = (e) => { const r = pad.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      pad.addEventListener("pointerdown", (e) => {
        if (!pad.width || pad.width < 2) fit();
        drawing = true; last = pos(e); pad.setPointerCapture(e.pointerId);
      });
      pad.addEventListener("pointermove", (e) => {
        if (!drawing) return;
        const c = pad.getContext("2d");
        const p = pos(e);
        c.strokeStyle = val(ctx.side, "ink") || "#111";
        c.lineWidth = 2.6 * (e.pressure && e.pointerType === "pen" ? 0.6 + e.pressure : 1);
        c.beginPath(); c.moveTo(...last); c.lineTo(...p); c.stroke();
        last = p; this.inked = true;
      });
      ["pointerup", "pointercancel"].forEach((ev) => pad.addEventListener(ev, () => (drawing = false)));
      ctx.side.querySelector("#clear").onclick = fit;
    },
    /** Builds a trimmed PNG of the signature from the chosen mode. */
    async makeSig(ctx) {
      const mode = val(ctx.side, "sigmode");
      let canvas;
      if (mode === "draw") {
        if (!this.inked) throw new Error("Disegna la firma nel riquadro, con il dito o con il mouse.");
        canvas = ctx.side.querySelector("#pad");
      } else if (mode === "type") {
        const text = ctx.side.querySelector("#sigtext").value.trim();
        if (!text) throw new Error("Scrivi il tuo nome per creare la firma.");
        await document.fonts.load('600 96px "Caveat"').catch(() => {});
        canvas = document.createElement("canvas");
        const c = canvas.getContext("2d");
        c.font = '600 96px "Caveat", cursive';
        canvas.width = Math.ceil(c.measureText(text).width) + 40;
        canvas.height = 150;
        c.font = '600 96px "Caveat", cursive';
        c.fillStyle = "#111";
        c.textBaseline = "middle";
        c.fillText(text, 20, 75);
      } else {
        const f = ctx.side.querySelector("#sigimg").files[0];
        if (!f) throw new Error("Scegli l'immagine della firma.");
        const bmp = await createImageBitmap(f);
        canvas = document.createElement("canvas");
        canvas.width = bmp.width; canvas.height = bmp.height;
        const c = canvas.getContext("2d");
        c.drawImage(bmp, 0, 0);
        // Make near-white pixels transparent so a photo of a signature on paper works.
        const d = c.getImageData(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < d.data.length; i += 4) {
          const m = Math.min(d.data[i], d.data[i + 1], d.data[i + 2]);
          if (m > 215) d.data[i + 3] = 0;
        }
        c.putImageData(d, 0, 0);
      }
      const trimmed = trim(canvas);
      const blob = await new Promise((r) => trimmed.toBlob(r, "image/png"));
      const url = URL.createObjectURL(blob);
      this.sig = { blob, url, ratio: trimmed.height / trimmed.width };
      const prev = ctx.side.querySelector("#sigprev");
      prev.innerHTML = `<img alt="Anteprima della firma" src="${url}">`;
      prev.hidden = false;
      ctx.main.querySelector("#place-hint").textContent = "Tocca la pagina nel punto in cui inserire la firma. Trascinala per spostarla.";
      this.sync(ctx);
    },
    async show(ctx, n) {
      const u = core();
      if (n < 1 || n > this.view.numPages) return;
      this.page = n;
      const stage = ctx.main.querySelector("#stage");
      const width = Math.min(820, ctx.main.clientWidth - 34);
      const c = await u.renderPage(this.view, n, { width });
      c.style.width = width + "px";
      stage.querySelector("canvas")?.remove();
      stage.prepend(c);
      ctx.main.querySelector("#pno").textContent = `Pagina ${n} di ${this.view.numPages}`;
      ctx.main.querySelector("#prev").disabled = n === 1;
      ctx.main.querySelector("#next").disabled = n === this.view.numPages;
      this.drawPlaced();
    },
    drawPlaced() {
      const stage = document.getElementById("stage");
      if (!stage) return;
      stage.querySelectorAll(".placed").forEach((e) => e.remove());
      for (const p of this.placed.filter((p) => p.page === this.page)) {
        const el = document.createElement("div");
        el.className = "placed";
        el.style.cssText = `left:${p.x * 100}%;top:${p.y * 100}%;width:${p.w * 100}%;height:${p.h * 100}%;${p === this.selected ? "border-style:solid" : ""}`;
        el.innerHTML = `<img alt="" src="${p.sig.url}"><button class="x" type="button" aria-label="Rimuovi firma">×</button>`;
        el.querySelector(".x").onclick = (e) => {
          e.stopPropagation();
          this.placed = this.placed.filter((x) => x !== p);
          if (this.selected === p) this.selected = null;
          this.drawPlaced();
          this.sync(window.__pdfacileCtx);
        };
        el.addEventListener("pointerdown", (e) => {
          if (e.target.closest(".x")) return;
          e.preventDefault();
          this.selected = p;
          const r = stage.getBoundingClientRect();
          const sx = e.clientX, sy = e.clientY, ox = p.x, oy = p.y;
          el.setPointerCapture(e.pointerId);
          const move = (ev) => {
            p.x = Math.max(0, Math.min(1 - p.w, ox + (ev.clientX - sx) / r.width));
            p.y = Math.max(0, Math.min(1 - p.h, oy + (ev.clientY - sy) / r.height));
            el.style.left = p.x * 100 + "%";
            el.style.top = p.y * 100 + "%";
          };
          const up = () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); this.drawPlaced(); this.sync(window.__pdfacileCtx); };
          el.addEventListener("pointermove", move);
          el.addEventListener("pointerup", up);
        });
        stage.append(el);
      }
    },
    sync(ctx) {
      window.__pdfacileCtx = ctx;
      const n = this.placed.length;
      ctx.setStatus(!this.sig ? "Crea la firma" : n ? `${plural(n, "firma inserita", "firme inserite")}` : "Tocca la pagina per inserire la firma");
      ctx.setReady(n > 0);
      const box = ctx.side.querySelector("#sizebox");
      box.hidden = !this.selected;
      if (this.selected) ctx.side.querySelector("#sigsize").value = Math.round(this.selected.w * 100);
    },
    async run(ctx) {
      const u = core();
      const doc = await u.openEdit(this.bytes);
      const embedded = new Map();
      for (const p of this.placed) {
        if (!embedded.has(p.sig)) embedded.set(p.sig, await doc.embedPng(new Uint8Array(await p.sig.blob.arrayBuffer())));
        const page = doc.getPage(p.page - 1);
        const g = u.geom(page);
        const w = p.w * g.dw, h = p.h * g.dh;
        const [x, y] = g.toPdf(p.x * g.dw, (p.y + p.h) * g.dh);
        page.drawImage(embedded.get(p.sig), { x, y, width: w, height: h, rotate: u.lib().degrees(g.rot) });
      }
      return [{ blob: await u.savePdf(doc), name: `${u.baseName(this.file.name)}_firmato.pdf` }];
    },
  };

  function trim(canvas) {
    const c = canvas.getContext("2d");
    const { width: w, height: h } = canvas;
    const d = c.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 < 0) throw new Error("La firma è vuota.");
    const pad = 6;
    x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
    const out = document.createElement("canvas");
    out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
    out.getContext("2d").drawImage(canvas, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
    return out;
  }
})();
