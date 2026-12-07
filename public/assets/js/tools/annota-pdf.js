/* FacilePDF — annota-pdf: free text, highlighter, underline, strike-through, arrows, rectangles, circles and
   images drawn on the pages as vector content (the existing text is not edited). */
(function () {
  const { T, esc, core, isEn, fileHeader, plural, radios, val, toWinAnsi, boxEditor, boxToPdf } = window.PDFACILE_KIT;

  const TOOLS = [["text", "Testo"], ["highlight", "Evidenzia"], ["underline", "Sottolinea"], ["strike", "Barra"], ["arrow", "Freccia"], ["rect", "Rettangolo"], ["ellipse", "Cerchio"], ["image", "Immagine"]];
  const COLORS = [["#e5262b", "Rosso"], ["#1f45d1", "Blu"], ["#111111", "Nero"], ["#12825a", "Verde"], ["#ffd400", "Giallo"]];
  const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const LH = 1.2;
  let measurer;
  const measure = (text, size) => {
    measurer = measurer || document.createElement("canvas").getContext("2d");
    measurer.font = `${size}px Helvetica, Arial, sans-serif`;
    return Math.max(...text.split("\n").map((l) => measurer.measureText(l || " ").width));
  };

  T["annota-pdf"] = {
    async onFiles(ctx, [file]) {
      const u = core();
      this.file = file;
      this.bytes = await u.bytes(file);
      this.view = await u.openView(this.bytes);
      this.image = null;
      ctx.main.innerHTML = fileHeader(file, plural(this.view.numPages, "pagina", "pagine")) + `<p class="small muted" id="an-hint"></p><div id="an-ed"></div>`;
      ctx.side.innerHTML = `<h3>Strumento</h3>
        <div class="tool-pick">${radios("antool", TOOLS, "text")}</div>
        <div class="field"><span class="label">Colore</span><span class="swatches">${COLORS.map(([c, n], i) => `<label title="${n}"><input type="radio" name="ancol" value="${c}" ${i === 0 ? "checked" : ""}><i style="background:${c}" aria-label="${n}"></i></label>`).join("")}</span></div>
        <div class="field" data-for="text"><label for="an-text">Testo</label><textarea id="an-text" rows="3">${isEn() ? "Text" : "Testo"}</textarea>
          <label for="an-size">Dimensione del testo</label><input id="an-size" type="range" min="6" max="48" value="14"></div>
        <div class="field" data-for="line"><label for="an-width">Spessore della linea</label><input id="an-width" type="range" min="0.5" max="8" step="0.5" value="2"></div>
        <div class="field" data-for="image"><label for="an-img">Immagine (PNG o JPG)</label><input id="an-img" type="file" accept="image/png,image/jpeg"></div>
        <p class="hint small muted">Le annotazioni diventano parte delle pagine: si vedono e si stampano in tutti i programmi. Il testo già presente nel PDF non si modifica.</p>`;
      const self = this;
      this.ed = boxEditor(ctx, this.view, ctx.main.querySelector("#an-ed"), {
        mode() { const t = val(ctx.side, "antool"); return t === "text" || t === "image" ? null : t; },
        tap(x, y, r) { return self.place(ctx, x, y, r); },
        made(it) { return { ...it, color: self.color(ctx, it.type), width: +ctx.side.querySelector("#an-width").value }; },
        paint: (el, it, sc) => this.paint(el, it, sc),
        ratio: (it) => (it.type === "text" || it.type === "image" ? (it.h * this.stageH()) / (it.w * this.stageW()) : null),
        select: (it) => this.pick(ctx, it),
        change: () => { this.fitText(); this.sync(ctx); },
      });
      ctx.side.addEventListener("change", (e) => {
        if (e.target.name === "antool") { this.ed.selected = null; this.ed.draw(); this.panel(ctx); }
        if (e.target.name === "ancol" && this.ed.selected) { this.ed.selected.color = e.target.value; this.ed.draw(); }
      });
      ctx.side.querySelector("#an-img").onchange = (e) => this.loadImage(ctx, e.target.files[0]).catch((err) => ctx.error(err));
      ctx.side.querySelector("#an-text").addEventListener("input", (e) => { const it = this.ed.selected; if (it && it.type === "text") { it.text = e.target.value || " "; this.sizeText(it); this.ed.draw(); } });
      ctx.side.querySelector("#an-size").addEventListener("input", (e) => { const it = this.ed.selected; if (it && it.type === "text") { it.size = +e.target.value; this.sizeText(it); this.ed.draw(); } });
      ctx.side.querySelector("#an-width").addEventListener("input", (e) => { const it = this.ed.selected; if (it && it.width) { it.width = +e.target.value; this.ed.draw(); } });
      this.panel(ctx);
      await this.ed.show(1);
      this.sync(ctx);
    },
    reset() { if (this.view) { this.view.destroy(); this.view = null; } },
    stageW() { return document.getElementById("stage").getBoundingClientRect().width; },
    stageH() { return document.getElementById("stage").getBoundingClientRect().height; },
    pts() { return this.ed.sizes[this.ed.page]; },
    color(ctx, type) { const c = val(ctx.side, "ancol"); return type === "highlight" && c === "#e5262b" ? "#ffd400" : c; },
    panel(ctx) {
      const t = val(ctx.side, "antool");
      ctx.side.querySelector('[data-for="text"]').hidden = t !== "text";
      ctx.side.querySelector('[data-for="line"]').hidden = !["underline", "strike", "arrow", "rect", "ellipse"].includes(t);
      ctx.side.querySelector('[data-for="image"]').hidden = t !== "image";
      if (t === "highlight") ctx.side.querySelector('[name="ancol"][value="#ffd400"]').checked = true;
      ctx.main.querySelector("#an-hint").textContent = t === "text" ? "Tocca la pagina dove scrivere, poi modifica il testo nel pannello."
        : t === "image" ? (this.image ? "Tocca la pagina dove mettere l'immagine." : "Scegli l'immagine nel pannello, poi tocca la pagina.")
          : t === "arrow" ? "Trascina dal punto di partenza alla punta della freccia."
            : "Trascina sulla pagina per disegnare.";
    },
    pick(ctx, it) {
      if (!it) return;
      if (it.type === "text") { ctx.side.querySelector("#an-text").value = it.text; ctx.side.querySelector("#an-size").value = Math.round(it.size); }
      if (it.width) ctx.side.querySelector("#an-width").value = it.width;
      const sw = ctx.side.querySelector(`[name="ancol"][value="${it.color}"]`);
      if (sw) sw.checked = true;
    },
    sizeText(it) {
      const p = this.ed.sizes[it.page];
      const lines = it.text.split("\n").length;
      it.w = Math.min(1 - it.x, (measure(it.text, it.size) + 2) / p.w);
      it.h = Math.min(1 - it.y, (lines * it.size * LH) / p.h);
    },
    /** After a resize with the corner handle, the text size follows the new height. */
    fitText() {
      for (const it of this.ed.items) if (it.type === "text") {
        const p = this.ed.sizes[it.page];
        it.size = Math.max(4, (it.h * p.h) / (it.text.split("\n").length * LH));
      }
    },
    place(ctx, x, y) {
      const t = val(ctx.side, "antool");
      const p = this.pts();
      if (t === "text") {
        const it = { type: "text", text: ctx.side.querySelector("#an-text").value || (isEn() ? "Text" : "Testo"), size: +ctx.side.querySelector("#an-size").value, color: this.color(ctx, "text"), x, y };
        it.page = this.ed.page;
        this.sizeText(it);
        it.y = Math.max(0, Math.min(1 - it.h, y - it.h / 2));
        return it;
      }
      if (t === "image") {
        if (!this.image) { ctx.error("Scegli prima l'immagine nel pannello."); return null; }
        const w = 0.3, h = (w * p.w * this.image.ratio) / p.h;
        return { type: "image", img: this.image, x: Math.max(0, Math.min(1 - w, x - w / 2)), y: Math.max(0, Math.min(1 - h, y - h / 2)), w, h };
      }
      return null;
    },
    async loadImage(ctx, f) {
      if (!f) return;
      const bmp = await createImageBitmap(f);
      const png = /png/i.test(f.type);
      this.image = { bytes: new Uint8Array(await f.arrayBuffer()), png, url: URL.createObjectURL(f), ratio: bmp.height / bmp.width };
      bmp.close && bmp.close();
      ctx.side.querySelector('[name="antool"][value="image"]').checked = true;
      this.panel(ctx);
    },
    paint(el, it, sc) {
      const w = (it.width || 2) * sc;
      const c = it.color;
      if (it.type === "highlight") el.style.background = c + "66";
      else if (it.type === "rect") el.style.boxShadow = `inset 0 0 0 ${w}px ${c}`;
      else if (it.type === "ellipse") el.insertAdjacentHTML("afterbegin", `<span class="an-shape" style="border:${w}px solid ${c};border-radius:50%"></span>`);
      else if (it.type === "underline" || it.type === "strike") el.insertAdjacentHTML("afterbegin", `<span class="an-shape" style="border-bottom:${w}px solid ${c};${it.type === "strike" ? "height:50%;transform:translateY(" + w / 2 + "px)" : ""}"></span>`);
      else if (it.type === "arrow") {
        const r = el.parentElement ? el.parentElement.getBoundingClientRect() : document.getElementById("stage").getBoundingClientRect();
        const W = Math.max(1, it.w * r.width), H = Math.max(1, it.h * r.height);
        const [x1, y1, x2, y2] = [it.fx ? W : 0, it.fy ? H : 0, it.fx ? 0 : W, it.fy ? 0 : H];
        const hd = arrowHead(x1, y1, x2, y2, Math.max(8, w * 4));
        el.insertAdjacentHTML("afterbegin", `<svg class="an-shape" viewBox="0 0 ${W} ${H}" style="overflow:visible"><line x1="${x1}" y1="${y1}" x2="${hd.bx}" y2="${hd.by}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/><polygon points="${hd.pts.map((p) => p.join(",")).join(" ")}" fill="${c}"/></svg>`);
      } else if (it.type === "text") el.insertAdjacentHTML("afterbegin", `<span class="an-text" style="color:${c};font-size:${it.size * sc}px;line-height:${LH}">${esc(it.text)}</span>`);
      else if (it.type === "image") el.insertAdjacentHTML("afterbegin", `<img alt="" src="${it.img.url}">`);
    },
    sync(ctx) {
      const n = this.ed.items.length;
      ctx.setStatus(n ? plural(n, "annotazione", "annotazioni") : "Aggiungi le annotazioni");
      ctx.setReady(n > 0);
    },
    async run(ctx) {
      const u = core();
      const L = u.lib();
      const doc = await u.openEdit(this.bytes);
      const font = await doc.embedFont(L.StandardFonts.Helvetica);
      const imgs = new Map();
      for (const it of this.ed.items) {
        const page = doc.getPage(it.page - 1);
        const g = u.geom(page);
        const col = L.rgb(...hexRgb(it.color || "#000000"));
        const P = (fx, fy) => g.toPdf(fx * g.dw, fy * g.dh);
        const r = boxToPdf(page, it);
        const bw = it.width || 2;
        if (it.type === "highlight") page.drawRectangle({ ...r, color: col, opacity: 0.4, blendMode: L.BlendMode.Multiply });
        else if (it.type === "rect") page.drawRectangle({ x: r.x + bw / 2, y: r.y + bw / 2, width: Math.max(0, r.width - bw), height: Math.max(0, r.height - bw), borderColor: col, borderWidth: bw });
        else if (it.type === "ellipse") page.drawEllipse({ x: r.x + r.width / 2, y: r.y + r.height / 2, xScale: Math.max(0, r.width / 2 - bw / 2), yScale: Math.max(0, r.height / 2 - bw / 2), borderColor: col, borderWidth: bw });
        else if (it.type === "underline" || it.type === "strike") {
          const fy = it.type === "strike" ? it.y + it.h / 2 : it.y + it.h;
          const [ax, ay] = P(it.x, fy), [bx, by] = P(it.x + it.w, fy);
          page.drawLine({ start: { x: ax, y: ay }, end: { x: bx, y: by }, thickness: bw, color: col });
        } else if (it.type === "arrow") {
          const [x1, y1] = P(it.fx ? it.x + it.w : it.x, it.fy ? it.y + it.h : it.y);
          const [x2, y2] = P(it.fx ? it.x : it.x + it.w, it.fy ? it.y : it.y + it.h);
          const hd = arrowHead(x1, y1, x2, y2, Math.max(8, bw * 4));
          page.drawLine({ start: { x: x1, y: y1 }, end: { x: hd.bx, y: hd.by }, thickness: bw, color: col, lineCap: L.LineCapStyle.Round });
          page.drawSvgPath(`M ${hd.pts.map(([x, y]) => `${x} ${-y}`).join(" L ")} Z`, { x: 0, y: 0, color: col });
        } else if (it.type === "text") {
          const lines = it.text.split("\n");
          const size = (it.h * g.dh) / (lines.length * LH);
          lines.forEach((line, i) => {
            const s = toWinAnsi(line);
            if (!s.trim()) return;
            const [x, y] = g.toPdf(it.x * g.dw + 1, it.y * g.dh + size * (0.1 + 0.8 + i * LH));
            page.drawText(s, { x, y, size, font, color: col, rotate: L.degrees(g.rot) });
          });
        } else if (it.type === "image") {
          if (!imgs.has(it.img)) imgs.set(it.img, it.img.png ? await doc.embedPng(it.img.bytes) : await doc.embedJpg(it.img.bytes));
          const [x, y] = g.toPdf(it.x * g.dw, (it.y + it.h) * g.dh);
          page.drawImage(imgs.get(it.img), { x, y, width: it.w * g.dw, height: it.h * g.dh, rotate: L.degrees(g.rot) });
        }
      }
      return [{ blob: await u.savePdf(doc), name: `${u.baseName(this.file.name)}_annotato.pdf` }];
    },
  };

  /** Arrow head at (x2, y2): the triangle's points and where the shaft should stop. Works in any y direction. */
  function arrowHead(x1, y1, x2, y2, len) {
    const a = Math.atan2(y2 - y1, x2 - x1), sp = 0.45;
    const l = Math.min(len, Math.hypot(x2 - x1, y2 - y1) * 0.6);
    const pts = [[x2, y2], [x2 - l * Math.cos(a - sp), y2 - l * Math.sin(a - sp)], [x2 - l * Math.cos(a + sp), y2 - l * Math.sin(a + sp)]];
    return { pts, bx: x2 - l * 0.8 * Math.cos(a), by: y2 - l * 0.8 * Math.sin(a) };
  }
})();
