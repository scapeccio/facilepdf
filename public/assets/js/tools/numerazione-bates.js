/* FacilePDF — numerazione-bates: a progressive code (prefix + zero-padded number + suffix) on every page,
   continuing across several PDFs, as used for legal and court document bundles.
   The code is real text (searchable); pages are not redrawn. */
(function () {
  const { I, T, esc, core, plural, select, val, textWidth } = window.PDFACILE_KIT;

  const POS = { tl: "In alto a sinistra", tc: "In alto al centro", tr: "In alto a destra", bl: "In basso a sinistra", bc: "In basso al centro", br: "In basso a destra" };
  const COLORS = { black: [0, 0, 0], red: [0.75, 0.05, 0.05], blue: [0.05, 0.2, 0.7] };
  const CSS = { black: "#000", red: "#bf0d0d", blue: "#0d33b3" };
  // Characters the standard Helvetica font can write (Windows-1252, roughly Latin-1).
  const SAFE = /^[\x20-\x7e -ÿ€]*$/;

  T["numerazione-bates"] = {
    items: [],
    reset() { this.items = []; },
    async onFiles(ctx, files, { append }) {
      const u = core();
      if (!append) this.items = [];
      for (const f of files) {
        const item = { file: f, bytes: await u.bytes(f), pages: 0 };
        try {
          const v = await u.openView(item.bytes);
          item.pages = v.numPages;
          if (!this.items.some((i) => i.canvas) && !item.canvas) item.canvas = await u.renderPage(v, 1, { width: 360 });
          v.destroy();
        } catch (e) {
          if (!append && files.length === 1) throw e;
          item.error = e.code === "encrypted" ? "Protetto da password" : "File non valido";
        }
        this.items.push(item);
      }
      if (!ctx.side.querySelector("#prefix")) this.form(ctx);
      this.render(ctx);
    },
    form(ctx) {
      ctx.side.innerHTML = `<h3>Numerazione Bates</h3>
        <div class="row" style="flex-wrap:nowrap;gap:8px">
          <div class="field" style="flex:1"><label for="prefix">Prefisso</label><input id="prefix" type="text" maxlength="30" placeholder="DOC-" autocomplete="off"></div>
          <div class="field" style="flex:1"><label for="suffix">Suffisso</label><input id="suffix" type="text" maxlength="30" autocomplete="off"></div>
        </div>
        <div class="row" style="flex-wrap:nowrap;gap:8px">
          <div class="field" style="flex:1"><label for="start">Primo numero</label><input id="start" type="number" min="0" max="999999999" value="1"></div>
          ${select("digits", "Cifre", [3, 4, 5, 6, 7, 8, 9, 10].map((d) => [String(d), String(d)]), "6")}
        </div>
        <div class="field"><span class="label">Posizione</span><div class="seg grid9">
          ${Object.keys(POS).map((p) => `<label><input type="radio" name="pos" value="${p}" ${p === "br" ? "checked" : ""}><span aria-label="${POS[p]}">${p[0] === "t" ? "▔" : "▁"}</span></label>`).join("")}
        </div></div>
        <div class="field"><label for="fsize">Dimensione testo</label><input id="fsize" type="range" min="7" max="18" value="10"></div>
        ${select("color", "Colore", [["black", "Nero"], ["red", "Rosso"], ["blue", "Blu"]], "black")}
        <label class="check"><input type="checkbox" id="box"> Fondo bianco sotto il codice</label>
        <p class="hint small muted" style="margin-top:-4px">Utile sulle scansioni, perché il codice resti leggibile.</p>
        <label class="check"><input type="checkbox" id="name-range"> Aggiungi l'intervallo al nome del file</label>
        <p class="small muted" id="bates-info"></p>`;
      const refresh = () => this.update(ctx);
      ctx.side.addEventListener("input", refresh);
      ctx.side.addEventListener("change", refresh);
    },
    render(ctx) {
      const u = core();
      const many = this.items.length > 1;
      ctx.main.innerHTML = `<div class="panel-title"><strong>${many ? "File da numerare" : "PDF da numerare"}</strong><span class="small muted">${many ? "La numerazione continua da un file al successivo, in quest'ordine" : "Puoi aggiungere altri PDF: la numerazione continua"}</span></div><div class="file-list"></div>`;
      const list = ctx.main.querySelector(".file-list");
      this.items.forEach((it, i) => {
        const row = u.el(`<div class="file"><span>${many ? `<b>${i + 1}.</b> ` : ""}${esc(it.file.name)}</span><span class="row"><small class="bates-range"${it.error ? ' style="color:var(--danger)"' : ""}>${it.error || plural(it.pages, "pagina", "pagine")}</small></span></div>`);
        if (many) {
          const tools = row.querySelector(".row");
          if (i > 0) {
            const up = u.el(`<button class="btn icon-btn" type="button" aria-label="Sposta su ${esc(it.file.name)}" title="Sposta su">↑</button>`);
            up.onclick = () => { [this.items[i - 1], this.items[i]] = [this.items[i], this.items[i - 1]]; this.render(ctx); };
            tools.append(up);
          }
          const del = u.el(`<button class="btn icon-btn danger" type="button" aria-label="Rimuovi ${esc(it.file.name)}">${I.trash}</button>`);
          del.onclick = () => { this.items.splice(i, 1); this.render(ctx); };
          tools.append(del);
        }
        it.rangeEl = row.querySelector(".bates-range");
        list.append(row);
      });
      const add = u.el(`<button class="btn" type="button" style="margin-top:10px">${I.plus} Aggiungi PDF</button>`);
      add.onclick = () => ctx.pickMore();
      ctx.main.append(add);
      const first = this.items.find((i) => i.canvas);
      if (first) {
        const stage = u.el('<div><p class="small muted" style="margin:16px 0 6px">Anteprima sulla prima pagina</p><div class="page-stage" id="bates-stage" style="max-width:360px"></div></div>');
        stage.querySelector("#bates-stage").append(first.canvas);
        ctx.main.append(stage);
      }
      this.update(ctx);
    },
    opts() {
      const s = document.getElementById("start").value;
      return {
        prefix: document.getElementById("prefix").value,
        suffix: document.getElementById("suffix").value,
        start: Math.max(0, Math.floor(+s || 0)),
        digits: +document.getElementById("digits").value,
        pos: val(document, "pos"),
        size: +document.getElementById("fsize").value,
        color: document.getElementById("color").value,
        box: document.getElementById("box").checked,
        nameRange: document.getElementById("name-range").checked,
      };
    },
    code(o, n) { return `${o.prefix}${String(n).padStart(o.digits, "0")}${o.suffix}`; },
    update(ctx) {
      if (!ctx.side.querySelector("#prefix")) return;
      const o = this.opts();
      const info = ctx.side.querySelector("#bates-info");
      if (this.items.some((i) => i.error)) { ctx.setStatus("Rimuovi i file segnati in rosso per continuare"); ctx.setReady(false); return; }
      if (!SAFE.test(o.prefix + o.suffix)) { ctx.setStatus("Il prefisso e il suffisso possono contenere solo lettere, numeri e simboli comuni."); ctx.setReady(false); return; }
      let n = o.start;
      for (const it of this.items) {
        if (it.rangeEl) it.rangeEl.textContent = `${plural(it.pages, "pagina", "pagine")} · ${this.code(o, n)} → ${this.code(o, n + it.pages - 1)}`;
        n += it.pages;
      }
      const total = n - o.start;
      info.textContent = `Esempio: ${this.code(o, o.start)}`;
      // Preview label on the first page.
      const st = ctx.main.querySelector("#bates-stage");
      if (st) {
        st.querySelector(".np")?.remove();
        const p = o.pos;
        const el = core().el(`<span class="np" style="position:absolute;${p[0] === "t" ? "top:3%" : "bottom:3%"};${p[1] === "l" ? "left:5%" : p[1] === "r" ? "right:5%" : "left:50%;transform:translateX(-50%)"};font:${(o.size * 0.8).toFixed(1)}px Helvetica,Arial,sans-serif;color:${CSS[o.color]};background:${o.box ? "#fff" : "var(--mark)"};padding:0 3px;white-space:nowrap">${esc(this.code(o, o.start))}</span>`);
        st.append(el);
      }
      ctx.setStatus(`${plural(this.items.length, "file", "file")} · ${plural(total, "pagina", "pagine")} · ${this.code(o, o.start)} → ${this.code(o, o.start + total - 1)}`);
      ctx.setReady(total > 0);
    },
    async run(ctx) {
      const u = core();
      const { StandardFonts, rgb, degrees } = u.lib();
      const o = this.opts();
      const color = rgb(...COLORS[o.color]);
      const safeName = (s) => s.replace(/[\\/:*?"<>|\s]+/g, "-");
      const outputs = [];
      let n = o.start;
      for (const [k, it] of this.items.entries()) {
        ctx.progress(k / this.items.length, it.file.name);
        const doc = await u.openEdit(it.bytes);
        const font = await doc.embedFont(StandardFonts.Helvetica);
        const first = n;
        for (const page of doc.getPages()) {
          const text = this.code(o, n++);
          const g = u.geom(page);
          const tw = textWidth(font, text, o.size);
          const m = Math.max(14, Math.min(g.dw, g.dh) * 0.03);
          const x = o.pos[1] === "l" ? m : o.pos[1] === "r" ? g.dw - m - tw : (g.dw - tw) / 2;
          const y = o.pos[0] === "t" ? m + o.size : g.dh - m; // baseline, display coords
          if (o.box) {
            const pad = o.size * 0.3;
            // Box corners in display coords → PDF coords (the page may be rotated).
            const a = g.toPdf(x - pad, y + o.size * 0.25 + pad), b = g.toPdf(x + tw + pad, y - o.size * 0.8 - pad);
            page.drawRectangle({ x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), width: Math.abs(a[0] - b[0]), height: Math.abs(a[1] - b[1]), color: rgb(1, 1, 1) });
          }
          const [px, py] = g.toPdf(x, y);
          page.drawText(text, { x: px, y: py, size: o.size, font, color, rotate: degrees(g.rot) });
        }
        const range = o.nameRange ? `_${safeName(this.code(o, first))}-${safeName(this.code(o, n - 1))}` : "_bates";
        outputs.push({ blob: await u.savePdf(doc), name: `${u.baseName(it.file.name)}${range}.pdf` });
      }
      return outputs.length > 1 ? { outputs, zipName: "bates" } : outputs;
    },
  };
})();
