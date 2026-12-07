/* FacilePDF — timbri-pdf: ready-made stamps (Approved, Paid, Certified copy, Received with the date, Draft),
   a custom text or an image, placed on the pages like a rubber stamp. */
(function () {
  const { T, core, isEn, fileHeader, plural, radios, val, boxEditor } = window.PDFACILE_KIT;

  const PRESETS = () => {
    const en = isEn();
    return {
      ok: { text: en ? "APPROVED" : "APPROVATO", color: "#12825a", date: false },
      paid: { text: en ? "PAID" : "PAGATO", color: "#c62828", date: true },
      copy: { text: en ? "CERTIFIED COPY" : "COPIA CONFORME", color: "#1f45d1", date: false },
      recv: { text: en ? "RECEIVED" : "RICEVUTO", color: "#1f45d1", date: true },
      draft: { text: en ? "DRAFT" : "BOZZA", color: "#6b7280", date: false },
    };
  };

  /** The stamp as a trimmed transparent PNG. */
  async function drawStamp({ text, color, date, tilt }) {
    const c = document.createElement("canvas");
    const g = c.getContext("2d");
    const big = 120, small = 48, padX = 50, padY = 34;
    g.font = `800 ${big}px Helvetica, Arial, sans-serif`;
    const tw = g.measureText(text).width;
    g.font = `700 ${small}px Helvetica, Arial, sans-serif`;
    const dw = date ? g.measureText(date).width : 0;
    const w = Math.max(tw, dw) + padX * 2, h = big + (date ? small + 22 : 0) + padY * 2;
    const diag = Math.ceil(Math.hypot(w, h)) + 20;
    c.width = c.height = diag;
    g.translate(diag / 2, diag / 2);
    if (tilt) g.rotate((-8 * Math.PI) / 180);
    g.strokeStyle = g.fillStyle = color;
    g.globalAlpha = 0.88;
    const rr = (x, y, ww, hh, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + ww, y, x + ww, y + hh, r); g.arcTo(x + ww, y + hh, x, y + hh, r); g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + ww, y, r); g.closePath(); };
    g.lineWidth = 12; rr(-w / 2, -h / 2, w, h, 28); g.stroke();
    g.lineWidth = 4; rr(-w / 2 + 16, -h / 2 + 16, w - 32, h - 32, 18); g.stroke();
    g.textAlign = "center"; g.textBaseline = "alphabetic";
    g.font = `800 ${big}px Helvetica, Arial, sans-serif`;
    g.fillText(text, 0, -h / 2 + padY + big * 0.86);
    if (date) { g.font = `700 ${small}px Helvetica, Arial, sans-serif`; g.fillText(date, 0, h / 2 - padY - 4); }
    return trim(c);
  }
  function trim(canvas) {
    const g = canvas.getContext("2d");
    const { width: w, height: h } = canvas;
    const d = g.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const out = document.createElement("canvas");
    out.width = Math.max(1, x1 - x0 + 3); out.height = Math.max(1, y1 - y0 + 3);
    out.getContext("2d").drawImage(canvas, x0 - 1, y0 - 1, out.width, out.height, 0, 0, out.width, out.height);
    return out;
  }

  T["timbri-pdf"] = {
    async onFiles(ctx, [file]) {
      const u = core();
      this.file = file;
      this.bytes = await u.bytes(file);
      this.view = await u.openView(this.bytes);
      this.stamp = null;
      const today = new Date().toISOString().slice(0, 10);
      ctx.main.innerHTML = fileHeader(file, plural(this.view.numPages, "pagina", "pagine")) + `<p class="small muted">Tocca la pagina dove mettere il timbro. Trascinalo per spostarlo, allargalo dall'angolo.</p><div id="st-ed"></div>`;
      ctx.side.innerHTML = `<h3>Timbro</h3>
        ${radios("stkind", [["ok", "Approvato"], ["paid", "Pagato"], ["copy", "Copia conforme"], ["recv", "Ricevuto"], ["draft", "Bozza"], ["custom", "Testo libero"], ["image", "Immagine"]], "ok", "stamps")}
        <div class="field" data-for="custom" hidden><label for="st-text">Testo del timbro</label><input id="st-text" type="text" maxlength="40" placeholder="DOC-RISERVATO"></div>
        <div class="field" data-for="custom" hidden><label for="st-color">Colore</label><input id="st-color" type="color" value="#7b3fc9"></div>
        <div class="field" data-for="image" hidden><label for="st-img">Immagine del timbro (PNG o JPG)</label><input id="st-img" type="file" accept="image/png,image/jpeg"><p class="hint small muted">Lo sfondo bianco diventa trasparente.</p></div>
        <div data-for="text"><label class="check"><input type="checkbox" id="st-date"> Aggiungi la data</label>
          <div class="field" id="st-date-box" hidden><input id="st-day" type="date" value="${today}" aria-label="Data del timbro"></div>
          <label class="check"><input type="checkbox" id="st-tilt" checked> Inclinato, come un timbro vero</label></div>
        <div class="sig-preview" id="st-prev"></div>
        <label class="check"><input type="checkbox" id="st-all"> Metti i timbri su tutte le pagine</label>`;
      this.ed = boxEditor(ctx, this.view, ctx.main.querySelector("#st-ed"), {
        tap: (x, y) => {
          if (!this.stamp) { ctx.error("Scegli prima l'immagine del timbro."); return null; }
          const p = this.ed.sizes[this.ed.page];
          const w = Math.min(0.9, 180 / p.w), h = (w * p.w * this.stamp.ratio) / p.h;
          return { stamp: this.stamp, x: Math.max(0, Math.min(1 - w, x - w / 2)), y: Math.max(0, Math.min(1 - h, y - h / 2)), w, h };
        },
        ratio: (it) => it.stamp.ratio,
        paint: (el, it) => el.insertAdjacentHTML("afterbegin", `<img alt="" src="${it.stamp.url}">`),
        change: () => this.sync(ctx),
      });
      ctx.side.addEventListener("change", (e) => {
        if (e.target.id === "st-img" || e.target.id === "st-all") return;
        if (e.target.name === "stkind") { const p = PRESETS()[e.target.value]; if (p) ctx.side.querySelector("#st-date").checked = p.date; }
        this.make(ctx).catch((err) => ctx.error(err));
      });
      ctx.side.querySelector("#st-text").addEventListener("input", () => this.make(ctx).catch((err) => ctx.error(err)));
      ctx.side.querySelector("#st-img").onchange = () => this.make(ctx).catch((err) => ctx.error(err));
      ctx.side.querySelector("#st-all").onchange = () => this.sync(ctx);
      await this.make(ctx);
      await this.ed.show(1);
      this.sync(ctx);
    },
    reset() { if (this.view) { this.view.destroy(); this.view = null; } },
    async make(ctx) {
      const kind = val(ctx.side, "stkind");
      ctx.side.querySelectorAll('[data-for="custom"]').forEach((e) => (e.hidden = kind !== "custom"));
      ctx.side.querySelector('[data-for="image"]').hidden = kind !== "image";
      ctx.side.querySelector('[data-for="text"]').hidden = kind === "image";
      const withDate = ctx.side.querySelector("#st-date").checked;
      ctx.side.querySelector("#st-date-box").hidden = !withDate;
      let canvas;
      if (kind === "image") {
        const f = ctx.side.querySelector("#st-img").files[0];
        if (!f) { this.stamp = null; ctx.side.querySelector("#st-prev").innerHTML = ""; this.sync(ctx); return; }
        const bmp = await createImageBitmap(f);
        canvas = document.createElement("canvas");
        canvas.width = bmp.width; canvas.height = bmp.height;
        const g = canvas.getContext("2d");
        g.drawImage(bmp, 0, 0);
        const d = g.getImageData(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < d.data.length; i += 4) if (Math.min(d.data[i], d.data[i + 1], d.data[i + 2]) > 225) d.data[i + 3] = 0;
        g.putImageData(d, 0, 0);
        canvas = trim(canvas);
      } else {
        const p = PRESETS()[kind] || { text: (ctx.side.querySelector("#st-text").value.trim() || (isEn() ? "STAMP" : "TIMBRO")).toUpperCase(), color: ctx.side.querySelector("#st-color").value };
        const day = ctx.side.querySelector("#st-day").value;
        const date = withDate && day ? new Date(day + "T12:00:00").toLocaleDateString(isEn() ? "en-GB" : "it-IT", { day: "2-digit", month: "2-digit", year: "numeric" }) : "";
        canvas = await drawStamp({ text: p.text, color: p.color, date, tilt: ctx.side.querySelector("#st-tilt").checked });
      }
      const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
      const stamp = { blob, url: URL.createObjectURL(blob), ratio: canvas.height / canvas.width };
      this.stamp = stamp;
      ctx.side.querySelector("#st-prev").innerHTML = `<img alt="Anteprima del timbro" src="${stamp.url}">`;
      // The selected stamp on the page follows the new design.
      const sel = this.ed && this.ed.selected;
      if (sel) {
        const p = this.ed.sizes[sel.page];
        sel.stamp = stamp;
        sel.h = Math.min(1 - sel.y, (sel.w * p.w * stamp.ratio) / p.h);
        this.ed.draw();
      }
      this.sync(ctx);
    },
    sync(ctx) {
      const n = this.ed ? this.ed.items.length : 0;
      const all = ctx.side.querySelector("#st-all").checked;
      ctx.setStatus(!this.stamp ? "Scegli il timbro" : n ? (all ? `${plural(n, "timbro", "timbri")} su tutte le pagine` : plural(n, "timbro", "timbri")) : "Tocca la pagina per mettere il timbro");
      ctx.setReady(n > 0);
    },
    async run(ctx) {
      const u = core();
      const L = u.lib();
      const doc = await u.openEdit(this.bytes);
      const all = ctx.side.querySelector("#st-all").checked;
      const emb = new Map();
      for (const it of this.ed.items) {
        if (!emb.has(it.stamp)) emb.set(it.stamp, await doc.embedPng(new Uint8Array(await it.stamp.blob.arrayBuffer())));
        const pages = all ? doc.getPages() : [doc.getPage(it.page - 1)];
        for (const page of pages) {
          const g = u.geom(page);
          // Same width relative to the page, proportions kept on pages of other sizes.
          const w = it.w * g.dw, h = w * it.stamp.ratio;
          const [x, y] = g.toPdf(it.x * g.dw, Math.min(g.dh, it.y * g.dh + h));
          page.drawImage(emb.get(it.stamp), { x, y, width: w, height: h, rotate: L.degrees(g.rot) });
        }
      }
      return [{ blob: await u.savePdf(doc), name: `${u.baseName(this.file.name)}_timbrato.pdf` }];
    },
  };
})();
