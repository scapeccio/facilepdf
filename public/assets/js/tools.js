/* FacilePDF — the tools. Each entry: { onFiles(ctx, files, {append}), run(ctx) → outputs, reset?, side? }.
   Everything runs in the browser with pdf-lib, pdf.js, JSZip and qpdf (WebAssembly). */
(function () {
  const { U } = window.PDFACILE_CORE || {};
  const T = (window.PDFACILE_TOOLS = window.PDFACILE_TOOLS || {});
  const V = window.PDFACILE_VIEWS;
  const I = V.ICONS;
  const esc = V.esc;
  const core = () => window.PDFACILE_CORE.U;
  const tr = (x) => (window.PDFACILE_T ? window.PDFACILE_T(x) : x); // for text written into output files
  const isEn = () => window.PDFACILE_I18N && window.PDFACILE_I18N.lang() === "en";

  /* ---------- shared widgets ---------- */

  /** A grid of page thumbnails with optional selection, drag-to-sort and per-page buttons. */
  function pageGrid(container, view, opts = {}) {
    const u = core();
    const pages = [];
    const grid = u.el('<div class="thumbs"></div>');
    container.append(grid);
    const entries = [];
    for (let i = 0; i < view.numPages; i++) {
      const p = { index: i, rotation: 0, selected: !!opts.allSelected, deleted: false, canvas: null };
      const el = u.el(`<div class="thumb${opts.selectable ? " selectable" : ""}${opts.sortable ? " draggable" : ""}" data-i="${i}" tabindex="0" role="${opts.selectable ? "checkbox" : "group"}" aria-label="Pagina ${i + 1}">
          <div class="sheet"></div><div class="cap">${i + 1}</div></div>`);
      if (opts.tools && opts.tools.length) {
        const bar = u.el('<div class="tools"></div>');
        for (const t of opts.tools) {
          const label = { rotl: "Ruota a sinistra", rotr: "Ruota a destra", delete: "Elimina pagina" }[t];
          const b = u.el(`<button class="btn icon-btn${t === "delete" ? " danger" : ""}" type="button" aria-label="${label}" title="${label}">${I[t === "delete" ? "trash" : t]}</button>`);
          b.onclick = (e) => {
            e.stopPropagation();
            if (t === "rotl") p.rotation = (p.rotation + 270) % 360;
            if (t === "rotr") p.rotation = (p.rotation + 90) % 360;
            if (t === "delete") p.deleted = !p.deleted;
            paint(p);
            opts.onChange && opts.onChange();
          };
          bar.append(b);
        }
        el.append(bar);
      }
      if (opts.selectable || opts.onClick) {
        const act = () => {
          if (opts.selectable) p.selected = !p.selected;
          opts.onClick && opts.onClick(p);
          paint(p);
          opts.onChange && opts.onChange();
        };
        el.addEventListener("click", act);
        el.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); act(); } });
      }
      p.el = el;
      pages.push(p);
      grid.append(el);
      entries.push({ n: i + 1, sheet: el.querySelector(".sheet"), onDone: (c) => { p.canvas = c; u.rotateThumb(c, p.rotation); } });
    }
    function paint(p) {
      p.el.classList.toggle("selected", !!(opts.selectable && p.selected));
      p.el.classList.toggle("dimmed", p.deleted);
      if (opts.selectable) p.el.setAttribute("aria-checked", String(!!p.selected));
      const del = p.el.querySelector(".danger");
      if (del) del.setAttribute("aria-label", p.deleted ? "Ripristina pagina" : "Elimina pagina");
      p.el.querySelector(".cap").textContent = `${p.index + 1}${p.deleted ? " · eliminata" : ""}${p.rotation ? ` · ${p.rotation}°` : ""}`;
      u.rotateThumb(p.canvas, p.rotation);
    }
    pages.forEach(paint);
    u.lazyThumbs(view, entries);
    if (opts.sortable && window.Sortable) {
      window.Sortable.create(grid, { animation: 150, delay: 120, delayOnTouchOnly: true, filter: ".tools", preventOnFilter: false, onEnd: () => opts.onChange && opts.onChange() });
    }
    return {
      pages,
      grid,
      ordered() {
        return [...grid.children].map((el) => pages[+el.dataset.i]);
      },
      paintAll() { pages.forEach(paint); },
      reset() {
        pages.forEach((p) => { p.rotation = 0; p.deleted = false; p.selected = !!opts.allSelected; });
        [...pages].sort((a, b) => a.index - b.index).forEach((p) => grid.append(p.el));
        pages.forEach(paint);
      },
    };
  }

  function fileHeader(file, extra = "") {
    return `<div class="panel-title"><div><strong>${esc(file.name)}</strong><div class="small muted">${core().fmtSize(file.size)}${extra ? " · " + extra : ""}</div></div></div>`;
  }
  function radios(name, items, value, cls = "") {
    return `<div class="seg ${cls}" role="radiogroup">${items.map(([v, label]) => `<label><input type="radio" name="${name}" value="${v}" ${v === value ? "checked" : ""}><span>${esc(label)}</span></label>`).join("")}</div>`;
  }
  const val = (root, name) => root.querySelector(`[name="${name}"]:checked`)?.value;
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  /** Loads the first file as a pdf.js view (thumbnails) — throws a friendly error if protected. */
  async function loadSingle(ctx, file) {
    const u = core();
    const bytes = await u.bytes(file);
    const view = await u.openView(bytes);
    return { bytes, view };
  }

  /* ---------- Unisci PDF ---------- */
  T["unisci-pdf"] = {
    side: false,
    items: [],
    reset() { this.items = []; },
    async onFiles(ctx, files, { append }) {
      const u = core();
      if (!append) {
        this.items = [];
        ctx.main.innerHTML = `<div class="panel-title"><strong>File da unire</strong><span class="small muted">Trascina per cambiare l'ordine</span></div><div class="thumbs" id="merge-list"></div>`;
        const list = ctx.main.querySelector("#merge-list");
        const add = u.el(`<button class="add-tile" type="button">${I.plus}Aggiungi PDF</button>`);
        add.onclick = () => ctx.pickMore();
        list.append(add);
        if (window.Sortable) window.Sortable.create(list, { animation: 150, delay: 120, delayOnTouchOnly: true, filter: ".add-tile,.tools", preventOnFilter: false, onEnd: () => list.append(add) });
      }
      const list = ctx.main.querySelector("#merge-list");
      const add = list.querySelector(".add-tile");
      for (const f of files) {
        const item = { file: f, bytes: await u.bytes(f), pages: 0, id: Math.random().toString(36).slice(2) };
        const el = u.el(`<div class="thumb file-thumb draggable" data-id="${item.id}"><div class="sheet"></div><div class="cap"><strong>${esc(f.name)}</strong><span class="pc">…</span></div>
          <div class="tools"><button class="btn icon-btn danger" type="button" aria-label="Rimuovi ${esc(f.name)}">${I.trash}</button></div></div>`);
        el.querySelector(".danger").onclick = () => {
          this.items = this.items.filter((x) => x !== item);
          el.remove();
          this.update(ctx);
        };
        list.insertBefore(el, add);
        item.el = el;
        this.items.push(item);
        try {
          const view = await u.openView(item.bytes);
          item.pages = view.numPages;
          el.querySelector(".pc").textContent = plural(view.numPages, "pagina", "pagine");
          const c = await u.renderPage(view, 1, { width: 150 });
          el.querySelector(".sheet").append(c);
          view.destroy();
        } catch (e) {
          item.error = e;
          el.querySelector(".pc").textContent = e.code === "encrypted" ? "Protetto da password" : "File non valido";
          el.querySelector(".pc").style.color = "var(--danger)";
        }
      }
      this.update(ctx);
    },
    update(ctx) {
      const ok = this.items.filter((i) => !i.error);
      const pages = ok.reduce((s, i) => s + i.pages, 0);
      ctx.setStatus(`${plural(this.items.length, "file", "file")} · ${plural(pages, "pagina", "pagine")}`);
      ctx.setReady(ok.length >= 2 && ok.length === this.items.length);
      if (this.items.some((i) => i.error)) ctx.setStatus("Rimuovi i file segnati in rosso per continuare");
      else if (this.items.length < 2) ctx.setStatus("Aggiungi almeno un altro PDF");
    },
    async run(ctx) {
      const u = core();
      const { PDFDocument } = u.lib();
      const order = [...ctx.main.querySelectorAll("#merge-list [data-id]")].map((el) => this.items.find((i) => i.id === el.dataset.id));
      const out = await PDFDocument.create();
      let k = 0;
      for (const item of order) {
        ctx.progress(k++ / order.length, `Aggiungo ${item.file.name}`);
        const src = await u.openEdit(item.bytes);
        const copied = await out.copyPages(src, src.getPageIndices());
        copied.forEach((p) => out.addPage(p));
      }
      ctx.progress(1, "Salvataggio…");
      return [{ blob: await u.savePdf(out), name: `${u.baseName(order[0].file.name)}_unito.pdf` }];
    },
  };

  /* ---------- Dividi PDF ---------- */
  T["dividi-pdf"] = {
    sideFirst: true,
    async onFiles(ctx, [file]) {
      const u = core();
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine"));
      pageGrid(ctx.main, view, {});
      ctx.side.innerHTML = `<h3>Come dividere</h3>
        ${radios("mode", [["ranges", "Per intervalli"], ["every", "Ogni N pagine"], ["all", "Una pagina per file"]], "ranges")}
        <div class="field" data-for="ranges"><label for="ranges">Intervalli</label><input id="ranges" type="text" inputmode="numeric" value="${this.n > 1 ? `1-${Math.ceil(this.n / 2)}, ${Math.ceil(this.n / 2) + 1}-${this.n}` : "1"}"><span class="hint">Un file per intervallo. Esempio: 1-3, 4, 5-12</span></div>
        <div class="field" data-for="every" hidden><label for="every">Pagine per file</label><input id="every" type="number" min="1" max="${this.n}" value="${Math.min(2, this.n)}"></div>
        <p class="small muted" id="split-info"></p>`;
      const refresh = () => {
        const mode = val(ctx.side, "mode");
        ctx.side.querySelectorAll("[data-for]").forEach((el) => (el.hidden = el.dataset.for !== mode));
        try {
          const groups = this.groups(mode);
          ctx.side.querySelector("#split-info").textContent = `Otterrai ${plural(groups.length, "file", "file")}${groups.length > 1 ? " in un archivio ZIP" : ""}.`;
          ctx.setStatus(`${plural(groups.length, "file", "file")} da ${plural(this.n, "pagina", "pagine")}`);
          ctx.setReady(true);
        } catch (e) {
          ctx.side.querySelector("#split-info").textContent = e.message;
          ctx.setStatus("Correggi gli intervalli");
          ctx.setReady(false);
        }
      };
      ctx.side.addEventListener("input", refresh);
      ctx.side.addEventListener("change", refresh);
      refresh();
      view.destroy();
    },
    groups(mode) {
      const u = core();
      if (mode === "all") return Array.from({ length: this.n }, (_, i) => [i + 1, i + 1]);
      if (mode === "every") {
        const k = parseInt(document.getElementById("every").value, 10);
        if (!(k >= 1)) throw new Error("Scrivi quante pagine mettere in ogni file.");
        const g = [];
        for (let a = 1; a <= this.n; a += k) g.push([a, Math.min(this.n, a + k - 1)]);
        return g;
      }
      return u.parseRanges(document.getElementById("ranges").value, this.n);
    },
    async run(ctx) {
      const u = core();
      const { PDFDocument } = u.lib();
      const groups = this.groups(val(ctx.side, "mode"));
      const src = await u.openEdit(this.bytes);
      const base = u.baseName(this.file.name);
      const outputs = [];
      for (let g = 0; g < groups.length; g++) {
        const [a, b] = groups[g];
        ctx.progress(g / groups.length, `File ${g + 1} di ${groups.length}`);
        const doc = await PDFDocument.create();
        const pages = await doc.copyPages(src, Array.from({ length: b - a + 1 }, (_, i) => a - 1 + i));
        pages.forEach((p) => doc.addPage(p));
        outputs.push({ blob: await u.savePdf(doc), name: `${base}_${a === b ? `pagina-${a}` : `pagine-${a}-${b}`}.pdf` });
      }
      return { outputs, zipName: `${base}_diviso` };
    },
  };

  /* ---------- Estrai pagine ---------- */
  T["estrai-pagine"] = {
    async onFiles(ctx, [file]) {
      const u = core();
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + '<p class="small muted">Tocca le pagine da tenere.</p>';
      const sync = () => {
        const sel = this.grid.pages.filter((p) => p.selected).map((p) => p.index);
        ctx.side.querySelector("#pick").value = u.rangesToText(sel);
        ctx.setStatus(sel.length ? `${plural(sel.length, "pagina selezionata", "pagine selezionate")}` : "Seleziona almeno una pagina");
        ctx.setReady(sel.length > 0);
      };
      this.grid = pageGrid(ctx.main, view, { selectable: true, onChange: sync });
      ctx.side.innerHTML = `<h3>Pagine da estrarre</h3>
        <div class="field"><label for="pick">Numeri di pagina</label><input id="pick" type="text" inputmode="numeric" placeholder="es. 1, 3, 5-7"><span class="hint">Puoi scriverli o toccare le pagine.</span></div>
        <div class="row"><button class="btn" type="button" data-a="all">Tutte</button><button class="btn" type="button" data-a="none">Nessuna</button><button class="btn" type="button" data-a="odd">Dispari</button><button class="btn" type="button" data-a="even">Pari</button></div>
        <label class="check"><input type="checkbox" id="separate"> Un file per ogni pagina</label>`;
      ctx.side.querySelector("#pick").addEventListener("input", (e) => {
        try {
          const ranges = u.parseRanges(e.target.value, this.n);
          const set = new Set();
          ranges.forEach(([a, b]) => { for (let i = a; i <= b; i++) set.add(i - 1); });
          this.grid.pages.forEach((p) => (p.selected = set.has(p.index)));
          this.grid.paintAll();
          ctx.setStatus(`${plural(set.size, "pagina selezionata", "pagine selezionate")}`);
          ctx.setReady(set.size > 0);
        } catch (err) {
          ctx.setStatus(err.message);
          ctx.setReady(false);
        }
      });
      ctx.side.querySelectorAll("[data-a]").forEach((b) => (b.onclick = () => {
        const a = b.dataset.a;
        this.grid.pages.forEach((p) => (p.selected = a === "all" || (a === "odd" && p.index % 2 === 0) || (a === "even" && p.index % 2 === 1)));
        this.grid.paintAll();
        sync();
      }));
      sync();
    },
    async run(ctx) {
      const u = core();
      const { PDFDocument } = u.lib();
      const idx = this.grid.pages.filter((p) => p.selected).map((p) => p.index).sort((a, b) => a - b);
      const src = await u.openEdit(this.bytes);
      const base = u.baseName(this.file.name);
      if (document.getElementById("separate").checked) {
        const outputs = [];
        for (const i of idx) {
          const d = await PDFDocument.create();
          const [p] = await d.copyPages(src, [i]);
          d.addPage(p);
          outputs.push({ blob: await u.savePdf(d), name: `${base}_pagina-${i + 1}.pdf` });
        }
        return { outputs, zipName: `${base}_pagine` };
      }
      const d = await PDFDocument.create();
      (await d.copyPages(src, idx)).forEach((p) => d.addPage(p));
      return [{ blob: await u.savePdf(d), name: `${base}_estratto.pdf` }];
    },
  };

  /* ---------- Organizza pagine ---------- */
  T["organizza-pdf"] = {
    async onFiles(ctx, [file]) {
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + '<p class="small muted">Trascina le pagine per riordinarle. Usa i pulsanti per ruotarle o eliminarle.</p>';
      const sync = () => {
        const kept = this.grid.pages.filter((p) => !p.deleted).length;
        ctx.setStatus(`${plural(kept, "pagina", "pagine")} nel nuovo PDF`);
        ctx.setReady(kept > 0);
      };
      this.grid = pageGrid(ctx.main, view, { sortable: true, tools: ["rotl", "rotr", "delete"], onChange: sync });
      ctx.side.innerHTML = `<h3>Azioni</h3><p class="small muted">Le modifiche si applicano quando premi «Salva PDF».</p><button class="btn" type="button" id="reset">Ripristina l'originale</button>`;
      ctx.side.querySelector("#reset").onclick = () => { this.grid.reset(); sync(); };
      sync();
    },
    async run(ctx) {
      const u = core();
      const { PDFDocument, degrees } = u.lib();
      const src = await u.openEdit(this.bytes);
      const order = this.grid.ordered().filter((p) => !p.deleted);
      const d = await PDFDocument.create();
      const copied = await d.copyPages(src, order.map((p) => p.index));
      copied.forEach((pg, i) => {
        const extra = order[i].rotation;
        if (extra) pg.setRotation(degrees((pg.getRotation().angle + extra) % 360));
        d.addPage(pg);
      });
      return [{ blob: await u.savePdf(d), name: `${u.baseName(this.file.name)}_organizzato.pdf` }];
    },
  };

  /* ---------- Ruota PDF ---------- */
  T["ruota-pdf"] = {
    async onFiles(ctx, [file]) {
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + '<p class="small muted">Tocca una pagina per ruotarla di 90° in senso orario.</p>';
      const sync = () => {
        const n = this.grid.pages.filter((p) => p.rotation).length;
        ctx.setStatus(n ? `${plural(n, "pagina ruotata", "pagine ruotate")}` : "Nessuna pagina ruotata");
        ctx.setReady(n > 0);
      };
      this.grid = pageGrid(ctx.main, view, { onClick: (p) => (p.rotation = (p.rotation + 90) % 360), onChange: sync });
      ctx.side.innerHTML = `<h3>Tutte le pagine</h3><div class="row">
        <button class="btn" type="button" data-r="270">${I.rotl} Sinistra</button>
        <button class="btn" type="button" data-r="90">${I.rotr} Destra</button>
        <button class="btn" type="button" data-r="180">180°</button></div>
        <button class="btn ghost" type="button" id="reset">Annulla rotazioni</button>`;
      ctx.side.querySelectorAll("[data-r]").forEach((b) => (b.onclick = () => {
        this.grid.pages.forEach((p) => (p.rotation = (p.rotation + +b.dataset.r) % 360));
        this.grid.paintAll();
        sync();
      }));
      ctx.side.querySelector("#reset").onclick = () => { this.grid.reset(); sync(); };
      sync();
    },
    async run(ctx) {
      const u = core();
      const { degrees } = u.lib();
      const doc = await u.openEdit(this.bytes);
      doc.getPages().forEach((pg, i) => {
        const r = this.grid.pages[i].rotation;
        if (r) pg.setRotation(degrees((pg.getRotation().angle + r) % 360));
      });
      return [{ blob: await u.savePdf(doc), name: `${u.baseName(this.file.name)}_ruotato.pdf` }];
    },
  };

  /* ---------- Comprimi PDF ---------- */
  /** Lossless compression without qpdf: deflates uncompressed streams and packs objects into object streams. */
  async function lightCompressJs(bytes) {
    const u = core();
    const L = u.lib();
    const doc = await u.openEdit(bytes);
    if (window.CompressionStream) {
      for (const [ref, obj] of doc.context.enumerateIndirectObjects()) {
        if (!(obj instanceof L.PDFRawStream)) continue;
        const dict = obj.dict;
        const type = dict.get(L.PDFName.of("Type"));
        if (dict.get(L.PDFName.of("Filter")) || (type && /XRef|ObjStm/.test(type.toString()))) continue;
        const data = obj.contents;
        if (data.length < 256) continue;
        const z = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
        if (z.length >= data.length * 0.9) continue;
        dict.set(L.PDFName.of("Filter"), L.PDFName.of("FlateDecode"));
        dict.set(L.PDFName.of("Length"), L.PDFNumber.of(z.length));
        doc.context.assign(ref, L.PDFRawStream.of(dict, z));
      }
    }
    return doc.save({ useObjectStreams: true });
  }

  T["comprimi-pdf"] = {
    busyText: "Compressione in corso…",
    async onFiles(ctx, [file]) {
      const u = core();
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine"));
      const prev = u.el('<div class="thumbs"></div>');
      ctx.main.append(prev);
      for (let i = 1; i <= Math.min(4, view.numPages); i++) {
        const t = u.el('<div class="thumb"><div class="sheet"></div></div>');
        prev.append(t);
        t.firstElementChild.append(await u.renderPage(view, i, { width: 150 }));
      }
      view.destroy();
      ctx.side.innerHTML = `<h3>Livello di compressione</h3>
        <div class="seg" style="display:grid;gap:8px">
          ${[["light", "Leggera", "Aspetto identico, testo selezionabile. Ideale per documenti digitali."],
             ["medium", "Media", "Pagine trasformate in immagini a 130 dpi. Molto più leggero, ottimo per scansioni."],
             ["strong", "Forte", "Immagini a 96 dpi. Il file più leggero, qualità sufficiente per lo schermo."]]
            .map(([v, l, h]) => `<label><input type="radio" name="level" value="${v}" ${v === "light" ? "checked" : ""}><span style="display:grid;gap:2px;width:100%"><strong>${l}</strong><small class="muted" style="font-weight:400">${h}</small></span></label>`).join("")}
        </div>`;
      ctx.setStatus(`Peso attuale: ${u.fmtSize(file.size)}`);
      ctx.setReady(true);
    },
    async run(ctx) {
      const u = core();
      const level = val(ctx.side, "level");
      let out;
      if (level === "light") {
        ctx.progress(null, "Ottimizzo la struttura del file…");
        if (window.PDFACILE_PREVIEW) {
          out = await lightCompressJs(this.bytes);
        } else {
        const r = await u.runQpdf(this.bytes, ["IN", "--object-streams=generate", "--compress-streams=y", "--recompress-flate", "--compression-level=9", "--remove-unreferenced-resources=yes", "OUT"]);
        if (!r.ok) {
          if ((await u.encryption(this.bytes)) !== "plain") throw u.encryptedError();
          throw new Error("Non sono riuscito a comprimere questo PDF.");
        }
        out = r.out;
        }
      } else {
        const { PDFDocument } = u.lib();
        const dpi = level === "medium" ? 130 : 96;
        const quality = level === "medium" ? 0.68 : 0.5;
        const view = await u.openView(this.bytes);
        const doc = await PDFDocument.create();
        for (let i = 1; i <= view.numPages; i++) {
          ctx.progress((i - 1) / view.numPages, `Pagina ${i} di ${view.numPages}`);
          const page = await view.getPage(i);
          const vp1 = page.getViewport({ scale: 1 });
          const canvas = await u.renderPage(view, i, { scale: dpi / 72 });
          const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", quality));
          const img = await doc.embedJpg(new Uint8Array(await blob.arrayBuffer()));
          const pg = doc.addPage([vp1.width, vp1.height]);
          pg.drawImage(img, { x: 0, y: 0, width: vp1.width, height: vp1.height });
          canvas.width = canvas.height = 0;
        }
        view.destroy();
        out = await doc.save({ useObjectStreams: true });
      }
      const before = this.file.size;
      let after = out.length;
      let note = "";
      if (after >= before) {
        out = this.bytes;
        after = before;
        note = `<p class="small muted">Il file era già ottimizzato: ti restituisco l'originale.${level === "light" ? " Prova il livello «Media» per ridurlo di più." : ""}</p>`;
      }
      const saved = Math.round((1 - after / before) * 100);
      return {
        title: saved > 0 ? `Ridotto del ${saved}%` : "Nessuna riduzione possibile",
        html: `<p class="compare">${u.fmtSize(before)} → <b>${u.fmtSize(after)}</b></p>${note}`,
        outputs: [{ blob: u.pdfBlob(out), name: `${u.baseName(this.file.name)}_compresso.pdf` }],
      };
    },
  };

  /* ---------- Da JPG a PDF ---------- */
  const imagesToPdf = {
    items: [],
    reset() { this.items.forEach((i) => URL.revokeObjectURL(i.url)); this.items = []; },
    async onFiles(ctx, files, { append }) {
      const u = core();
      if (!append) {
        this.reset();
        ctx.main.innerHTML = `<div class="panel-title"><strong>Immagini</strong><span class="small muted">Trascina per cambiare l'ordine</span></div><div class="thumbs" id="img-list"></div>`;
        const list = ctx.main.querySelector("#img-list");
        const add = u.el(`<button class="add-tile" type="button">${I.plus}Aggiungi immagini</button>`);
        add.onclick = () => ctx.pickMore();
        list.append(add);
        if (window.Sortable) window.Sortable.create(list, { animation: 150, delay: 120, delayOnTouchOnly: true, filter: ".add-tile,.tools", preventOnFilter: false, onEnd: () => list.append(add) });
        ctx.side.innerHTML = `<h3>Impaginazione</h3>
          <div class="field"><span class="label">Formato pagina</span>${radios("size", [["fit", "Come l'immagine"], ["a4", "A4"], ["letter", "Lettera"]], "a4")}</div>
          <div class="field" data-o><span class="label">Orientamento</span>${radios("orient", [["auto", "Automatico"], ["portrait", "Verticale"], ["landscape", "Orizzontale"]], "auto")}</div>
          <div class="field" data-o><span class="label">Margini</span>${radios("margin", [["0", "Nessuno"], ["20", "Piccoli"], ["40", "Grandi"]], "0")}</div>`;
        ctx.side.addEventListener("change", () => ctx.side.querySelectorAll("[data-o]").forEach((el) => (el.hidden = val(ctx.side, "size") === "fit")));
      }
      const list = ctx.main.querySelector("#img-list");
      const add = list.querySelector(".add-tile");
      for (let f of files) {
        if (isHeic(f)) {
          ctx.setStatus(`Converto ${f.name}…`);
          f = new File([await heicToJpeg(f)], f.name.replace(/\.hei[cf]$/i, ".jpg"), { type: "image/jpeg" });
        }
        const item = { file: f, url: URL.createObjectURL(f), id: Math.random().toString(36).slice(2) };
        const el = u.el(`<div class="thumb draggable" data-id="${item.id}"><div class="sheet"><img alt="" src="${item.url}"></div><div class="cap">${esc(f.name)}</div>
          <div class="tools"><button class="btn icon-btn danger" type="button" aria-label="Rimuovi ${esc(f.name)}">${I.trash}</button></div></div>`);
        el.querySelector(".danger").onclick = () => {
          this.items = this.items.filter((x) => x !== item);
          URL.revokeObjectURL(item.url);
          el.remove();
          this.update(ctx);
        };
        list.insertBefore(el, add);
        this.items.push(item);
      }
      this.update(ctx);
    },
    update(ctx) {
      ctx.setStatus(this.items.length ? plural(this.items.length, "immagine", "immagini") : "Aggiungi almeno un'immagine");
      ctx.setReady(this.items.length > 0);
    },
    async run(ctx) {
      const u = core();
      const { PDFDocument, PageSizes } = u.lib();
      const order = [...ctx.main.querySelectorAll("#img-list [data-id]")].map((el) => this.items.find((i) => i.id === el.dataset.id));
      const size = val(ctx.side, "size"), orient = val(ctx.side, "orient"), margin = +val(ctx.side, "margin");
      const doc = await PDFDocument.create();
      for (let k = 0; k < order.length; k++) {
        ctx.progress(k / order.length, `Immagine ${k + 1} di ${order.length}`);
        const f = order[k].file;
        // Drawing through a canvas applies the photo's EXIF orientation and converts any format.
        const bmp = await createImageBitmap(f).catch(async () => {
          const img = new Image();
          img.src = order[k].url;
          await img.decode();
          return img;
        });
        const w = bmp.width, h = bmp.height;
        const canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        const c2 = canvas.getContext("2d");
        const png = /png|gif/i.test(f.type);
        if (!png) { c2.fillStyle = "#fff"; c2.fillRect(0, 0, w, h); }
        c2.drawImage(bmp, 0, 0);
        bmp.close && bmp.close();
        const blob = await new Promise((r) => canvas.toBlob(r, png ? "image/png" : "image/jpeg", 0.92));
        const data = new Uint8Array(await blob.arrayBuffer());
        const img = png ? await doc.embedPng(data) : await doc.embedJpg(data);
        canvas.width = canvas.height = 0;
        if (size === "fit") {
          const pw = w * 0.75, ph = h * 0.75;
          doc.addPage([pw, ph]).drawImage(img, { x: 0, y: 0, width: pw, height: ph });
          continue;
        }
        let [pw, ph] = size === "letter" ? PageSizes.Letter : PageSizes.A4;
        const land = orient === "landscape" || (orient === "auto" && w > h);
        if (land) [pw, ph] = [ph, pw];
        const s = Math.min((pw - 2 * margin) / w, (ph - 2 * margin) / h);
        const dw = w * s, dh = h * s;
        doc.addPage([pw, ph]).drawImage(img, { x: (pw - dw) / 2, y: (ph - dh) / 2, width: dw, height: dh });
      }
      return [{ blob: await u.savePdf(doc), name: `${u.baseName(order[0].file.name)}${order.length > 1 ? "_e_altre" : ""}.pdf` }];
    },
  };
  T["jpg-in-pdf"] = imagesToPdf;
  T["heic-in-pdf"] = imagesToPdf;

  /* ---------- Da PDF a JPG ---------- */
  T["pdf-in-jpg"] = {
    busyText: "Conversione in corso…",
    async onFiles(ctx, [file]) {
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + '<p class="small muted">Tocca le pagine per escluderle dalla conversione.</p>';
      const sync = () => {
        const n = this.grid.pages.filter((p) => p.selected).length;
        ctx.setStatus(n ? `${plural(n, "immagine", "immagini")} da creare` : "Seleziona almeno una pagina");
        ctx.setReady(n > 0);
      };
      this.grid = pageGrid(ctx.main, view, { selectable: true, allSelected: true, onChange: sync });
      ctx.side.innerHTML = `<h3>Immagini</h3>
        <div class="field"><span class="label">Formato</span>${radios("fmt", [["jpg", "JPG"], ["png", "PNG"]], "jpg", "cols")}</div>
        <div class="field"><span class="label">Qualità</span>${radios("dpi", [["72", "Bassa"], ["150", "Media"], ["300", "Alta"]], "150", "cols")}<span class="hint">Bassa 72 dpi · Media 150 dpi · Alta 300 dpi (stampa)</span></div>`;
      sync();
    },
    async run(ctx) {
      const u = core();
      const fmt = val(ctx.side, "fmt"), dpi = +val(ctx.side, "dpi");
      const view = await u.openView(this.bytes);
      const pages = this.grid.pages.filter((p) => p.selected);
      const base = u.baseName(this.file.name);
      const outputs = [];
      for (let k = 0; k < pages.length; k++) {
        const n = pages[k].index + 1;
        ctx.progress(k / pages.length, `Pagina ${n}`);
        const canvas = await u.renderPage(view, n, { scale: dpi / 72 });
        const blob = await new Promise((r) => canvas.toBlob(r, fmt === "png" ? "image/png" : "image/jpeg", 0.9));
        canvas.width = canvas.height = 0;
        outputs.push({ blob, name: `${base}_pagina-${String(n).padStart(String(this.n).length, "0")}.${fmt}` });
      }
      view.destroy();
      return { outputs, zipName: `${base}_immagini` };
    },
  };

  /* ---------- HEIC (iPhone photos) ---------- */
  const isHeic = (f) => /image\/hei[cf]/i.test(f.type || "") || /\.hei[cf]$/i.test(f.name || "");
  let heicLoading = null;
  /** HEIC → JPEG blob. Safari decodes HEIC natively; elsewhere heic2any (libheif) does it. */
  async function heicToJpeg(file, quality = 0.92) {
    try {
      const bmp = await createImageBitmap(file);
      const c = document.createElement("canvas");
      c.width = bmp.width; c.height = bmp.height;
      c.getContext("2d").drawImage(bmp, 0, 0);
      const b = await new Promise((r) => c.toBlob(r, "image/jpeg", quality));
      if (b) return b;
    } catch (e) { /* not supported natively */ }
    if (!window.heic2any) {
      heicLoading = heicLoading || core().loadScript(window.PDFACILE_HEIC || core().BASE + "vendor/heic2any.min.js");
      await heicLoading;
    }
    try {
      const out = await window.heic2any({ blob: file, toType: "image/jpeg", quality });
      return Array.isArray(out) ? out[0] : out;
    } catch (e) {
      throw new Error(`Non riesco a leggere «${file.name}»: non sembra una foto HEIC valida.`);
    }
  }

  T["heic-in-jpg"] = {
    busyText: "Conversione in corso…",
    items: [],
    reset() { this.items = []; },
    async onFiles(ctx, files, { append }) {
      const u = core();
      if (!append) {
        this.items = [];
        ctx.main.innerHTML = `<div class="panel-title"><strong>Foto HEIC</strong></div><div class="thumbs" id="heic-list"></div>`;
        const add = u.el(`<button class="add-tile" type="button">${I.plus}Aggiungi foto</button>`);
        add.onclick = () => ctx.pickMore();
        ctx.main.querySelector("#heic-list").append(add);
        ctx.side.innerHTML = `<h3>Qualità</h3>${radios("q", [["0.92", "Alta"], ["0.8", "Media"]], "0.92", "cols")}<p class="small muted">«Media» crea file più leggeri, adatti a email e siti con limiti di dimensione.</p>`;
      }
      const list = ctx.main.querySelector("#heic-list");
      const add = list.querySelector(".add-tile");
      for (const f of files) {
        const item = { file: f };
        const el = u.el(`<div class="thumb"><div class="sheet">${I.heic2jpg}</div><div class="cap">${esc(f.name)}</div>
          <div class="tools"><button class="btn icon-btn danger" type="button" aria-label="Rimuovi ${esc(f.name)}">${I.trash}</button></div></div>`);
        el.querySelector(".sheet svg").style.cssText = "width:40px;height:40px;color:var(--muted)";
        el.querySelector(".danger").onclick = () => { this.items = this.items.filter((x) => x !== item); el.remove(); this.update(ctx); };
        list.insertBefore(el, add);
        this.items.push(item);
      }
      this.update(ctx);
    },
    update(ctx) {
      ctx.setStatus(this.items.length ? plural(this.items.length, "foto", "foto") : "Aggiungi almeno una foto");
      ctx.setReady(this.items.length > 0);
    },
    async run(ctx) {
      const u = core();
      const q = +val(ctx.side, "q");
      const outputs = [];
      for (let k = 0; k < this.items.length; k++) {
        const f = this.items[k].file;
        ctx.progress(k / this.items.length, `Foto ${k + 1} di ${this.items.length}`);
        outputs.push({ blob: await heicToJpeg(f, q), name: `${u.baseName(f.name)}.jpg` });
      }
      return { outputs, zipName: "foto_jpg" };
    },
  };

  /* ---------- Text extraction (PDF → Word / testo) ---------- */
  /** Groups a page's text into paragraphs: [{text, size, heading}]. */
  async function pageParagraphs(view, n) {
    const page = await view.getPage(n);
    const tc = await page.getTextContent();
    const lines = [];
    for (const it of tc.items) {
      if (!it.str || !it.str.trim()) continue;
      const size = Math.hypot(it.transform[2], it.transform[3]) || it.height || 10;
      const x = it.transform[4], y = it.transform[5];
      let line = null;
      for (let i = lines.length - 1; i >= Math.max(0, lines.length - 6); i--) if (Math.abs(lines[i].y - y) < size * 0.5) { line = lines[i]; break; }
      if (!line) { line = { y, size, parts: [] }; lines.push(line); }
      line.parts.push({ x, w: it.width || 0, str: it.str, size });
      line.size = Math.max(line.size, size);
    }
    page.cleanup();
    lines.sort((a, b) => b.y - a.y);
    for (const l of lines) {
      l.parts.sort((a, b) => a.x - b.x);
      let text = "", end = null;
      for (const p of l.parts) {
        if (end !== null && p.x - end > p.size * 0.15 && !text.endsWith(" ") && !p.str.startsWith(" ")) text += " ";
        text += p.str;
        end = p.x + p.w;
      }
      l.text = text.replace(/\s+/g, " ").trim();
    }
    const sizes = lines.map((l) => l.size).sort((a, b) => a - b);
    const median = sizes[Math.floor(sizes.length / 2)] || 10;
    const paras = [];
    let cur = null, prev = null;
    for (const l of lines) {
      if (!l.text) continue;
      const heading = l.size >= median * 1.25 && l.text.length < 160;
      const gap = prev ? prev.y - l.y : 0;
      const sameBlock = cur && prev && gap < prev.size * 1.75 && Math.abs(l.size - prev.size) < 1.5 && cur.heading === heading;
      if (sameBlock) {
        if (/[a-zàèéìòù]-$/i.test(cur.text) && /^[a-zàèéìòù]/.test(l.text)) cur.text = cur.text.slice(0, -1) + l.text;
        else cur.text += " " + l.text;
      } else {
        cur = { text: l.text, size: l.size, heading };
        paras.push(cur);
      }
      prev = l;
    }
    return paras;
  }
  async function extractAll(ctx, bytes) {
    const u = core();
    const view = await u.openView(bytes);
    const pages = [];
    for (let i = 1; i <= view.numPages; i++) {
      ctx.progress((i - 1) / view.numPages, `Pagina ${i} di ${view.numPages}`);
      pages.push(await pageParagraphs(view, i));
    }
    view.destroy();
    if (!pages.some((p) => p.length)) {
      const e = new Error("Questo PDF non contiene testo da estrarre: probabilmente è una scansione. Usa «Testo da scansione (OCR)».");
      e.code = "notext";
      throw e;
    }
    return pages;
  }
  const xmlEsc = (t) => String(t).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  async function buildDocx(pages, breaks) {
    let body = "";
    pages.forEach((paras, pi) => {
      if (pi > 0 && breaks) body += '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
      for (const p of paras) {
        const sz = Math.round(Math.min(Math.max(p.size, 9), 36) * 2);
        body += p.heading
          ? `<w:p><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="120"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr><w:t xml:space="preserve">${xmlEsc(p.text)}</w:t></w:r></w:p>`
          : `<w:p><w:r><w:t xml:space="preserve">${xmlEsc(p.text)}</w:t></w:r></w:p>`;
      }
    });
    const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
    const z = new window.JSZip();
    z.file("[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`);
    z.file("_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`);
    z.file("word/_rels/document.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
    z.file("word/styles.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="it-IT"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults></w:styles>`);
    z.file("word/document.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W}><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`);
    return z.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
  }
  async function previewPages(ctx, view, max = 4) {
    const u = core();
    const prev = u.el('<div class="thumbs"></div>');
    ctx.main.append(prev);
    for (let i = 1; i <= Math.min(max, view.numPages); i++) {
      const t = u.el('<div class="thumb"><div class="sheet"></div></div>');
      prev.append(t);
      t.firstElementChild.append(await u.renderPage(view, i, { width: 150 }));
    }
  }

  T["pdf-in-word"] = {
    busyText: "Conversione in Word…",
    async onFiles(ctx, [file]) {
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine"));
      await previewPages(ctx, view);
      view.destroy();
      ctx.side.innerHTML = `<h3>Opzioni</h3><label class="check"><input type="checkbox" id="breaks" checked> Nuova pagina Word per ogni pagina del PDF</label>
        <p class="small muted">Vengono recuperati testo, titoli e paragrafi. Colonne, tabelle e immagini non vengono ricostruite.</p>`;
      ctx.setStatus("Pronto");
      ctx.setReady(true);
    },
    async run(ctx) {
      const u = core();
      const pages = await extractAll(ctx, this.bytes);
      ctx.progress(1, "Creo il documento Word…");
      const blob = await buildDocx(pages, ctx.side.querySelector("#breaks").checked);
      const words = pages.flat().reduce((n, p) => n + p.text.split(/\s+/).length, 0);
      return { title: "Documento Word pronto", html: `<p class="small muted">${words.toLocaleString("it-IT")} parole recuperate da ${plural(pages.length, "pagina", "pagine")}.</p>`, outputs: [{ blob, name: `${u.baseName(this.file.name)}.docx` }] };
    },
  };

  T["pdf-in-testo"] = {
    busyText: "Estrazione del testo…",
    async onFiles(ctx, [file]) {
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine"));
      await previewPages(ctx, view);
      view.destroy();
      ctx.side.innerHTML = `<h3>Opzioni</h3><label class="check"><input type="checkbox" id="marks" checked> Indica l'inizio di ogni pagina</label>`;
      ctx.setStatus("Pronto");
      ctx.setReady(true);
    },
    async run(ctx) {
      const u = core();
      const pages = await extractAll(ctx, this.bytes);
      const marks = ctx.side.querySelector("#marks").checked;
      const text = pages.map((paras, i) => (marks ? `--- ${tr("Pagina")} ${i + 1} ---\n\n` : "") + paras.map((p) => p.text).join("\n\n")).join("\n\n");
      const shown = text.slice(0, 1500);
      return {
        title: "Testo estratto",
        html: `<pre class="text-preview">${esc(shown)}${text.length > shown.length ? "\n…" : ""}</pre>`,
        outputs: [{ blob: new Blob([text], { type: "text/plain;charset=utf-8" }), name: `${u.baseName(this.file.name)}.txt` }],
      };
    },
  };

  /* ---------- OCR (tesseract.js, runs on the device) ---------- */
  let tessLoading = null;
  async function loadTesseract() {
    const u = core();
    if (!window.Tesseract) {
      tessLoading = tessLoading || u.loadScript(u.BASE + "vendor/tesseract/tesseract.min.js");
      await tessLoading;
    }
    return window.Tesseract;
  }
  const latin = (t) => t.replace(/[^\x20-\x7E -ÿ€]/g, "");
  T["ocr-pdf"] = {
    needsEngine: true,
    busyText: "Riconoscimento del testo…",
    sources: [],
    reset() { this.sources = []; },
    async onFiles(ctx, files, { append }) {
      const u = core();
      const pdf = files.find(u.isPdf);
      if (!append || pdf) this.sources = [];
      if (pdf) {
        const bytes = await u.bytes(pdf);
        const view = await u.openView(bytes);
        this.sources = [{ kind: "pdf", file: pdf, bytes, pages: view.numPages }];
        ctx.main.innerHTML = fileHeader(pdf, plural(view.numPages, "pagina", "pagine"));
        await previewPages(ctx, view);
        view.destroy();
      } else {
        if (!append) ctx.main.innerHTML = `<div class="panel-title"><strong>Immagini</strong></div><div class="thumbs" id="ocr-list"></div>`;
        const list = ctx.main.querySelector("#ocr-list");
        for (const f of files) {
          this.sources.push({ kind: "img", file: f });
          list.append(u.el(`<div class="thumb"><div class="sheet"><img alt="" src="${URL.createObjectURL(f)}"></div><div class="cap">${esc(f.name)}</div></div>`));
        }
      }
      ctx.side.innerHTML = `<h3>Riconoscimento</h3>
        <div class="field"><span class="label">Lingua del testo</span>${radios("lang", [["ita", "Italiano"], ["eng", "Inglese"], ["ita+eng", "Entrambe"]], isEn() ? "eng" : "ita")}</div>
        <div class="field"><span class="label">Risultato</span>${radios("out", [["pdf", "PDF ricercabile"], ["txt", "File di testo"]], "pdf", "cols")}</div>
        <p class="small muted">Il riconoscimento avviene sul tuo dispositivo: servono alcuni secondi per pagina. La prima volta vengono scaricati i dati della lingua (2–5 MB).</p>`;
      const n = this.sources.reduce((s, x) => s + (x.pages || 1), 0);
      ctx.setStatus(plural(n, "pagina da riconoscere", "pagine da riconoscere"));
      ctx.setReady(n > 0);
    },
    async run(ctx) {
      const u = core();
      const L = u.lib();
      const lang = val(ctx.side, "lang"), out = val(ctx.side, "out");
      ctx.progress(null, "Carico il motore di riconoscimento…");
      const Tesseract = await loadTesseract();
      const abs = (p) => new URL(u.BASE + p, location.href).href;
      let current = { i: 0, n: 1 };
      const worker = await Tesseract.createWorker(lang, 1, {
        workerPath: abs("vendor/tesseract/worker.min.js"),
        corePath: abs("vendor/tesseract/"),
        langPath: abs("vendor/tessdata"),
        logger: (m) => {
          if (m.status === "recognizing text") ctx.progress((current.i + m.progress) / current.n, `Pagina ${current.i + 1} di ${current.n}`);
          else if (/loading/.test(m.status)) ctx.progress(null, "Carico i dati della lingua…");
        },
      });
      // Collect page images.
      const jobs = [];
      for (const src of this.sources) {
        if (src.kind === "pdf") for (let i = 1; i <= src.pages; i++) jobs.push({ src, page: i });
        else jobs.push({ src });
      }
      current.n = jobs.length;
      const doc = out === "pdf" ? await L.PDFDocument.create() : null;
      const font = doc ? await doc.embedFont(L.StandardFonts.Helvetica) : null;
      const texts = [];
      let view = null;
      try {
        for (let k = 0; k < jobs.length; k++) {
          current.i = k;
          const job = jobs[k];
          let canvas, wPt, hPt;
          if (job.src.kind === "pdf") {
            view = view || (await u.openView(job.src.bytes));
            const page = await view.getPage(job.page);
            const vp = page.getViewport({ scale: 1 });
            wPt = vp.width; hPt = vp.height;
            canvas = await u.renderPage(view, job.page, { scale: 2.5 });
          } else {
            const bmp = await createImageBitmap(job.src.file);
            const s = Math.min(1, 3000 / Math.max(bmp.width, bmp.height));
            canvas = document.createElement("canvas");
            canvas.width = Math.round(bmp.width * s); canvas.height = Math.round(bmp.height * s);
            const c2 = canvas.getContext("2d");
            c2.fillStyle = "#fff"; c2.fillRect(0, 0, canvas.width, canvas.height);
            c2.drawImage(bmp, 0, 0, canvas.width, canvas.height);
            wPt = (canvas.width / s) * 0.75; hPt = wPt * canvas.height / canvas.width;
            const maxSide = 842; // keep image pages near A4 size
            const k2 = Math.min(1, maxSide / Math.max(wPt, hPt));
            wPt *= k2; hPt *= k2;
          }
          const { data } = await worker.recognize(canvas);
          texts.push(data.text.trim());
          if (doc) {
            const jpg = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.75));
            const img = await doc.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
            const pg = doc.addPage([wPt, hPt]);
            pg.drawImage(img, { x: 0, y: 0, width: wPt, height: hPt });
            const sx = wPt / canvas.width, sy = hPt / canvas.height;
            const words = data.words || (data.blocks || []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words)));
            for (const w of words) {
              const t = latin(w.text || "").trim();
              if (!t) continue;
              const { x0, y0, x1, y1 } = w.bbox;
              const h = (y1 - y0) * sy;
              const target = (x1 - x0) * sx;
              const unit = font.widthOfTextAtSize(t, 1);
              if (!unit || h <= 0) continue;
              const size = Math.max(1, Math.min(h * 1.2, target / unit));
              pg.drawText(t, { x: x0 * sx, y: hPt - y1 * sy + h * 0.15, size, font, opacity: 0 });
            }
          }
          canvas.width = canvas.height = 0;
        }
      } finally {
        if (view) view.destroy();
        await worker.terminate();
      }
      const base = u.baseName(this.sources[0].file.name);
      const words = texts.join(" ").split(/\s+/).filter(Boolean).length;
      const html = `<p class="small muted">${words.toLocaleString("it-IT")} parole riconosciute.</p>`;
      if (!words) throw new Error("Non ho riconosciuto nessun testo. Controlla che la scansione sia nitida e che la lingua scelta sia giusta.");
      if (doc) return { title: "PDF ricercabile pronto", html, outputs: [{ blob: await u.savePdf(doc), name: `${base}_ricercabile.pdf` }] };
      return { title: "Testo riconosciuto", html: html + `<pre class="text-preview">${esc(texts.join("\n\n").slice(0, 1500))}</pre>`, outputs: [{ blob: new Blob([texts.join("\n\n")], { type: "text/plain;charset=utf-8" }), name: `${base}.txt` }] };
    },
  };

  /* ---------- Da testo a PDF ---------- */
  T["testo-in-pdf"] = {
    noFileNeeded: true,
    async onFiles(ctx, files) {
      const u = core();
      if (!ctx.main.querySelector("#txt")) {
        ctx.main.innerHTML = `<div class="field"><label for="txt">Testo</label><textarea id="txt" rows="14" placeholder="Scrivi o incolla qui il testo…"></textarea>
          <span class="hint" id="txt-count"></span></div>
          <div class="row"><label class="btn" for="txt-file">Carica un file .txt</label><input type="file" id="txt-file" accept=".txt,text/plain" hidden></div>`;
        ctx.side.innerHTML = `<h3>Impaginazione</h3>
          <div class="field"><span class="label">Carattere</span>${radios("font", [["Helvetica", "Senza grazie"], ["TimesRoman", "Con grazie"], ["Courier", "Macchina da scrivere"]], "Helvetica")}</div>
          <div class="field"><span class="label">Dimensione</span>${radios("size", [["10", "10"], ["12", "12"], ["14", "14"]], "12", "cols")}</div>
          <div class="field"><span class="label">Margini</span>${radios("margin", [["42", "Stretti"], ["64", "Normali"], ["85", "Larghi"]], "64", "cols")}</div>`;
        const ta = ctx.main.querySelector("#txt");
        const sync = () => {
          const n = ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0;
          ctx.main.querySelector("#txt-count").textContent = n ? `${n.toLocaleString("it-IT")} parole` : "";
          ctx.setStatus(n ? "Pronto" : "Scrivi o incolla un testo");
          ctx.setReady(n > 0);
        };
        ta.addEventListener("input", sync);
        ctx.main.querySelector("#txt-file").addEventListener("change", async (e) => {
          const f = e.target.files[0];
          if (f) { ta.value = await f.text(); this.name = u.baseName(f.name); sync(); }
        });
        this.sync = sync;
        sync();
      }
      if (files && files[0]) {
        ctx.main.querySelector("#txt").value = await files[0].text();
        this.name = u.baseName(files[0].name);
        this.sync();
      }
    },
    reset() { this.name = null; },
    async run(ctx) {
      const u = core();
      const L = u.lib();
      const text = ctx.main.querySelector("#txt").value.replace(/\r\n?/g, "\n").replace(/\t/g, "    ");
      const size = +val(ctx.side, "size"), margin = +val(ctx.side, "margin");
      const doc = await L.PDFDocument.create();
      const font = await doc.embedFont(L.StandardFonts[val(ctx.side, "font")]);
      const ok = new Map();
      const clean = (s) => [...s].map((ch) => {
        if (!ok.has(ch)) { try { font.encodeText(ch); ok.set(ch, true); } catch (e) { ok.set(ch, false); } }
        return ok.get(ch) ? ch : "?";
      }).join("");
      const [W, H] = L.PageSizes.A4;
      const maxW = W - 2 * margin, lh = size * 1.4;
      const lines = [];
      for (const para of text.split("\n")) {
        const words = clean(para).split(/(\s+)/);
        let line = "";
        for (const w of words) {
          const tryLine = line + w;
          if (font.widthOfTextAtSize(tryLine, size) <= maxW) { line = tryLine; continue; }
          if (line.trim()) lines.push(line.trimEnd());
          let rest = w.trimStart();
          while (font.widthOfTextAtSize(rest, size) > maxW) {
            let cut = rest.length;
            while (cut > 1 && font.widthOfTextAtSize(rest.slice(0, cut), size) > maxW) cut--;
            lines.push(rest.slice(0, cut));
            rest = rest.slice(cut);
          }
          line = rest;
        }
        lines.push(line.trimEnd());
      }
      let page = null, y = 0;
      for (const ln of lines) {
        if (!page || y < margin) { page = doc.addPage([W, H]); y = H - margin - size; }
        if (ln) page.drawText(ln, { x: margin, y, size, font });
        y -= lh;
      }
      const name = this.name || (u.baseName(clean(text.trim().split("\n")[0]).slice(0, 40).trim()) || "testo");
      return [{ blob: await u.savePdf(doc), name: `${name}.pdf` }];
    },
  };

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

  /* ---------- Numeri di pagina ---------- */
  T["numeri-di-pagina"] = {
    async onFiles(ctx, [file]) {
      const u = core();
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + '<div class="page-stage" id="np-stage" style="max-width:360px"></div>';
      const c = await u.renderPage(view, Math.min(2, view.numPages), { width: 360 });
      ctx.main.querySelector("#np-stage").append(c);
      this.prevCanvas = c;
      view.destroy();
      ctx.side.innerHTML = `<h3>Numerazione</h3>
        <div class="field"><span class="label">Posizione</span><div class="seg grid9">
          ${["tl", "tc", "tr", "bl", "bc", "br"].map((p) => `<label><input type="radio" name="pos" value="${p}" ${p === "bc" ? "checked" : ""}><span aria-label="${{ tl: "In alto a sinistra", tc: "In alto al centro", tr: "In alto a destra", bl: "In basso a sinistra", bc: "In basso al centro", br: "In basso a destra" }[p]}">${p[0] === "t" ? "▔" : "▁"}</span></label>`).join("")}
        </div></div>
        <div class="field"><label for="fmt">Formato</label><select id="fmt">
          <option value="n">1</option><option value="pn">Pagina 1</option><option value="pnt">Pagina 1 di ${this.n}</option><option value="nt">1 / ${this.n}</option><option value="dash">- 1 -</option></select></div>
        <div class="field"><label for="start">Primo numero</label><input id="start" type="number" min="0" value="1"></div>
        <div class="field"><label for="fsize">Dimensione testo</label><input id="fsize" type="range" min="7" max="20" value="10"></div>
        <label class="check"><input type="checkbox" id="skip"> Salta la prima pagina (copertina)</label>`;
      const preview = () => {
        const st = ctx.main.querySelector("#np-stage");
        st.querySelector(".np")?.remove();
        const pos = val(ctx.side, "pos");
        const label = this.label(1, Math.max(1, this.n - (ctx.side.querySelector("#skip").checked ? 1 : 0)));
        const el = u.el(`<span class="np" style="position:absolute;${pos[0] === "t" ? "top:4%" : "bottom:4%"};${pos[1] === "l" ? "left:6%" : pos[1] === "r" ? "right:6%" : "left:50%;transform:translateX(-50%)"};font:${ctx.side.querySelector("#fsize").value * 1.1}px Helvetica,Arial,sans-serif;color:#000;background:var(--mark);padding:0 3px">${esc(label)}</span>`);
        st.append(el);
      };
      ctx.side.addEventListener("input", preview);
      ctx.side.addEventListener("change", preview);
      preview();
      ctx.setStatus(plural(this.n, "pagina", "pagine"));
      ctx.setReady(true);
    },
    label(i, total) {
      const start = parseInt(document.getElementById("start").value, 10) || 0;
      const n = start + i - 1, t = start + total - 1;
      switch (document.getElementById("fmt").value) {
        case "pn": return `${tr("Pagina")} ${n}`;
        case "pnt": return isEn() ? `Page ${n} of ${t}` : `Pagina ${n} di ${t}`;
        case "nt": return `${n} / ${t}`;
        case "dash": return `- ${n} -`;
        default: return `${n}`;
      }
    },
    async run(ctx) {
      const u = core();
      const { StandardFonts, rgb, degrees } = u.lib();
      const doc = await u.openEdit(this.bytes);
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const size = +ctx.side.querySelector("#fsize").value;
      const pos = val(ctx.side, "pos");
      const skip = ctx.side.querySelector("#skip").checked;
      const pages = doc.getPages();
      const total = pages.length - (skip ? 1 : 0);
      pages.forEach((page, i) => {
        if (skip && i === 0) return;
        const text = this.label(i + 1 - (skip ? 1 : 0), total);
        const g = u.geom(page);
        const tw = font.widthOfTextAtSize(text, size);
        const m = Math.max(18, Math.min(g.dw, g.dh) * 0.04);
        const x = pos[1] === "l" ? m : pos[1] === "r" ? g.dw - m - tw : (g.dw - tw) / 2;
        const y = pos[0] === "t" ? m + size : g.dh - m; // baseline, display coords
        const [px, py] = g.toPdf(x, y);
        page.drawText(text, { x: px, y: py, size, font, color: rgb(0, 0, 0), rotate: degrees(g.rot) });
      });
      return [{ blob: await u.savePdf(doc), name: `${u.baseName(this.file.name)}_numerato.pdf` }];
    },
  };

  /* ---------- Filigrana ---------- */
  T["filigrana-pdf"] = {
    async onFiles(ctx, [file]) {
      const u = core();
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + '<div class="page-stage" id="wm-stage" style="max-width:380px;overflow:hidden"></div>';
      ctx.main.querySelector("#wm-stage").append(await u.renderPage(view, 1, { width: 380 }));
      view.destroy();
      ctx.side.innerHTML = `<h3>Filigrana</h3>
        <div class="field"><label for="wmtext">Testo</label><input id="wmtext" type="text" value="${tr("COPIA")}" maxlength="80"><span class="hint">Es. «BOZZA», oppure «Copia per il Comune di Bari – solo per l'iscrizione»</span></div>
        <div class="field"><span class="label">Disposizione</span>${radios("layout", [["center", "Una al centro"], ["tile", "Ripetuta"]], "center", "cols")}</div>
        <div class="field"><span class="label">Inclinazione</span>${radios("angle", [["45", "Diagonale"], ["0", "Orizzontale"]], "45", "cols")}</div>
        <div class="field"><label for="wmsize">Dimensione</label><input id="wmsize" type="range" min="12" max="120" value="60"></div>
        <div class="field"><label for="wmop">Trasparenza</label><input id="wmop" type="range" min="8" max="70" value="22"></div>
        <div class="field"><label for="wmcolor">Colore</label><input id="wmcolor" type="color" value="#c0352b"></div>`;
      const preview = () => {
        const st = ctx.main.querySelector("#wm-stage");
        st.querySelectorAll(".wm").forEach((e) => e.remove());
        const o = this.opts(ctx);
        const scale = st.clientWidth / 595;
        const mk = (left, top) => u.el(`<span class="wm" style="position:absolute;left:${left}%;top:${top}%;transform:translate(-50%,-50%) rotate(${-o.angle}deg);white-space:nowrap;font:700 ${o.size * scale}px Helvetica,Arial,sans-serif;color:${o.color};opacity:${o.opacity};pointer-events:none">${esc(o.text)}</span>`);
        if (o.layout === "center") st.append(mk(50, 50));
        else for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) st.append(mk(25 + c * 50 + (r % 2) * 12, 12 + r * 25));
        ctx.setReady(!!o.text.trim());
        ctx.setStatus(o.text.trim() ? "Anteprima sulla prima pagina" : "Scrivi il testo della filigrana");
      };
      ctx.side.addEventListener("input", preview);
      ctx.side.addEventListener("change", preview);
      preview();
    },
    opts(ctx) {
      return {
        text: ctx.side.querySelector("#wmtext").value,
        layout: val(ctx.side, "layout"),
        angle: +val(ctx.side, "angle"),
        size: +ctx.side.querySelector("#wmsize").value,
        opacity: +ctx.side.querySelector("#wmop").value / 100,
        color: ctx.side.querySelector("#wmcolor").value,
      };
    },
    async run(ctx) {
      const u = core();
      const { StandardFonts, rgb, degrees } = u.lib();
      const o = this.opts(ctx);
      const doc = await u.openEdit(this.bytes);
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      try { font.encodeText(o.text); } catch (e) { throw new Error("Il testo contiene caratteri non supportati: usa lettere, numeri e punteggiatura comuni."); }
      const hex = o.color.replace("#", "");
      const color = rgb(parseInt(hex.slice(0, 2), 16) / 255, parseInt(hex.slice(2, 4), 16) / 255, parseInt(hex.slice(4, 6), 16) / 255);
      const a = (o.angle * Math.PI) / 180;
      for (const page of doc.getPages()) {
        const g = u.geom(page);
        const size = o.size * (Math.min(g.dw, g.dh) / 595);
        const tw = font.widthOfTextAtSize(o.text, size);
        const th = size * 0.7;
        const centers = [];
        if (o.layout === "center") centers.push([g.dw / 2, g.dh / 2]);
        else {
          const stepX = Math.max(tw * Math.cos(a) + 60, g.dw / 2.2), stepY = Math.max(size * 3.2, g.dh / 4);
          for (let row = 0, y = stepY / 2; y < g.dh + stepY; y += stepY, row++)
            for (let x = (row % 2 ? stepX / 2 : 0) + stepX / 4; x < g.dw + stepX; x += stepX) centers.push([x, y]);
        }
        for (const [cx, cy] of centers) {
          // Display coordinates with y pointing up, so the text's centre lands on (cx, cy).
          const X = cx - (Math.cos(a) * tw) / 2 + (Math.sin(a) * th) / 2;
          const Y = (g.dh - cy) - (Math.sin(a) * tw) / 2 - (Math.cos(a) * th) / 2;
          const [px, py] = g.toPdf(X, g.dh - Y);
          page.drawText(o.text, { x: px, y: py, size, font, color, opacity: o.opacity, rotate: degrees(g.rot + o.angle) });
        }
      }
      return [{ blob: await u.savePdf(doc), name: `${u.baseName(this.file.name)}_filigrana.pdf` }];
    },
  };

  /* ---------- Compila moduli ---------- */
  T["compila-moduli-pdf"] = {
    async onFiles(ctx, [file]) {
      const u = core();
      const L = u.lib();
      const bytes = await u.bytes(file);
      const doc = await u.openEdit(bytes);
      this.bytes = bytes; this.file = file;
      const form = doc.getForm();
      const fields = form.getFields();
      ctx.main.innerHTML = fileHeader(file, plural(fields.length, "campo", "campi"));
      ctx.side.innerHTML = `<h3>Salvataggio</h3><label class="check"><input type="checkbox" id="flatten"> Blocca i valori (non più modificabili)</label><p class="small muted">I campi vengono riempiti con un carattere standard: lettere accentate sì, emoji no.</p>`;
      if (!fields.length) {
        ctx.main.append(u.el('<p class="notice">Questo PDF non contiene campi compilabili. Se devi solo firmarlo, usa «Firma PDF».</p>'));
        ctx.setStatus("Nessun campo da compilare");
        ctx.setReady(false);
        return;
      }
      const box = u.el('<form class="fields" style="display:grid;gap:14px"></form>');
      box.addEventListener("submit", (e) => e.preventDefault()); // no inline handlers: the security policy forbids them
      fields.forEach((f, i) => {
        const name = f.getName();
        const label = esc(name.split(".").pop().replace(/[_]+/g, " "));
        const id = `ff-${i}`;
        let html = "";
        if (f instanceof L.PDFTextField) {
          const v = esc(f.getText() || "");
          html = f.isMultiline()
            ? `<div class="field"><label for="${id}">${label}</label><textarea id="${id}" data-i="${i}" rows="3">${v}</textarea></div>`
            : `<div class="field"><label for="${id}">${label}</label><input id="${id}" data-i="${i}" type="text" value="${v}"${f.getMaxLength() ? ` maxlength="${f.getMaxLength()}"` : ""}></div>`;
        } else if (f instanceof L.PDFCheckBox) {
          html = `<label class="check"><input id="${id}" data-i="${i}" type="checkbox" ${f.isChecked() ? "checked" : ""}> ${label}</label>`;
        } else if (f instanceof L.PDFDropdown || f instanceof L.PDFOptionList) {
          const sel = f.getSelected();
          html = `<div class="field"><label for="${id}">${label}</label><select id="${id}" data-i="${i}"><option value=""></option>${f.getOptions().map((o) => `<option ${sel.includes(o) ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></div>`;
        } else if (f instanceof L.PDFRadioGroup) {
          const sel = f.getSelected();
          html = `<div class="field"><span class="label">${label}</span><div class="seg">${f.getOptions().map((o) => `<label><input type="radio" name="${id}" data-i="${i}" value="${esc(o)}" ${sel === o ? "checked" : ""}><span>${esc(o)}</span></label>`).join("")}</div></div>`;
        } else {
          return; // buttons and signature fields are left alone
        }
        box.append(u.el(html));
      });
      ctx.main.append(box);
      ctx.setStatus(plural(fields.length, "campo", "campi"));
      ctx.setReady(true);
    },
    async run(ctx) {
      const u = core();
      const L = u.lib();
      const doc = await u.openEdit(this.bytes);
      const form = doc.getForm();
      const fields = form.getFields();
      ctx.main.querySelectorAll("[data-i]").forEach((el) => {
        const f = fields[+el.dataset.i];
        try {
          if (f instanceof L.PDFTextField) f.setText(el.value || undefined);
          else if (f instanceof L.PDFCheckBox) (el.checked ? f.check() : f.uncheck());
          else if (f instanceof L.PDFDropdown || f instanceof L.PDFOptionList) { if (el.value) f.select(el.value); else f.clear(); }
          else if (f instanceof L.PDFRadioGroup && el.checked) f.select(el.value);
        } catch (e) {
          throw new Error(`Il campo «${f.getName()}» contiene caratteri non supportati.`);
        }
      });
      if (ctx.side.querySelector("#flatten").checked) form.flatten();
      return [{ blob: await u.savePdf(doc), name: `${u.baseName(this.file.name)}_compilato.pdf` }];
    },
  };

  /* ---------- Proteggi PDF ---------- */
  T["proteggi-pdf"] = {
    needsQpdf: true,
    busyText: "Cifratura in corso…",
    async onFiles(ctx, [file]) {
      const u = core();
      this.bytes = await u.bytes(file); this.file = file;
      ctx.main.innerHTML = fileHeader(file) + `<p class="small muted">Il PDF sarà cifrato con AES a 256 bit. Per aprirlo servirà la password.</p>
        <div class="field"><label for="pw1">Password</label><input id="pw1" type="password" autocomplete="new-password" minlength="4"></div>
        <div class="field"><label for="pw2">Ripeti la password</label><input id="pw2" type="password" autocomplete="new-password"></div>
        <label class="check"><input type="checkbox" id="showpw"> Mostra password</label>`;
      ctx.side.innerHTML = `<h3>Cosa consentire a chi lo apre</h3>
        <label class="check"><input type="checkbox" id="allow-print" checked> Stampare</label>
        <label class="check"><input type="checkbox" id="allow-copy" checked> Copiare testo e immagini</label>
        <label class="check"><input type="checkbox" id="allow-modify" checked> Modificare</label>
        <p class="small muted">Questi limiti sono rispettati dai lettori PDF più diffusi, ma non sono una protezione assoluta. La password per aprire il file, invece, è una cifratura vera.</p>`;
      const check = () => {
        const a = ctx.main.querySelector("#pw1").value, b = ctx.main.querySelector("#pw2").value;
        const ok = a.length >= 4 && a === b;
        ctx.setStatus(a.length < 4 ? "Scegli una password di almeno 4 caratteri" : a !== b ? "Le due password non coincidono" : "Pronto");
        ctx.setReady(ok);
      };
      ctx.main.addEventListener("input", check);
      ctx.main.querySelector("#showpw").onchange = (e) => ctx.main.querySelectorAll("input[type=password],input[data-pw]").forEach((i) => { i.dataset.pw = 1; i.type = e.target.checked ? "text" : "password"; });
      check();
    },
    async run(ctx) {
      const u = core();
      const pw = ctx.main.querySelector("#pw1").value;
      const owner = Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => b.toString(16).padStart(2, "0")).join("");
      const r = [];
      if (!ctx.side.querySelector("#allow-print").checked) r.push("--print=none");
      if (!ctx.side.querySelector("#allow-copy").checked) r.push("--extract=n");
      if (!ctx.side.querySelector("#allow-modify").checked) r.push("--modify=none");
      ctx.progress(null, "Carico il motore di cifratura…");
      const res = await u.runQpdf(this.bytes, ["IN", "--encrypt", pw, owner, "256", ...r, "--", "OUT"]);
      if (!res.ok) {
        if ((await u.encryption(this.bytes)) !== "plain") throw new Error("Questo PDF è già protetto: sbloccalo prima di cambiare la password.");
        throw new Error("Non sono riuscito a proteggere questo PDF.");
      }
      return { title: "PDF protetto", html: '<p class="small muted">Conserva la password: senza di essa il file non si può aprire.</p>', outputs: [{ blob: u.pdfBlob(res.out), name: `${u.baseName(this.file.name)}_protetto.pdf` }] };
    },
  };

  /* ---------- Sblocca PDF ---------- */
  T["sblocca-pdf"] = {
    needsQpdf: true,
    side: false,
    busyText: "Sblocco in corso…",
    async onFiles(ctx, [file]) {
      const u = core();
      this.bytes = await u.bytes(file); this.file = file;
      ctx.main.innerHTML = fileHeader(file) + `<div class="field"><label for="pw">Password del PDF</label><input id="pw" type="password" autocomplete="off"><span class="hint">Lascia vuoto se il PDF si apre senza password ma ha limiti di stampa o copia.</span></div>`;
      ctx.setStatus("Scrivi la password, se ne serve una");
      ctx.setReady(true);
      ctx.main.querySelector("#pw").addEventListener("keydown", (e) => { if (e.key === "Enter") document.querySelector('[data-act="run"]').click(); });
    },
    async run(ctx) {
      const u = core();
      const pw = ctx.main.querySelector("#pw").value;
      ctx.progress(null, "Carico il motore di decifratura…");
      const res = await u.runQpdf(this.bytes, [`--password=${pw}`, "--decrypt", "IN", "OUT"]);
      if (!res.ok) {
        if ((await u.encryption(this.bytes)) === "needs-password") throw new Error(pw ? "Password errata. Controlla maiuscole e minuscole e riprova." : "Questo PDF richiede una password per essere aperto: scrivila nel campo.");
        throw new Error("Non sono riuscito a sbloccare questo PDF: il file potrebbe essere danneggiato.");
      }
      return { title: "PDF sbloccato", outputs: [{ blob: u.pdfBlob(res.out), name: `${u.baseName(this.file.name)}_sbloccato.pdf` }] };
    },
  };
})();
