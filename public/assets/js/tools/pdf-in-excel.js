/* FacilePDF — pdf-in-excel (and pdf-in-csv): tables from a PDF with text. Text pieces are grouped into lines by
   their height on the page, into cells by the gaps between them, and cells into columns by where they overlap
   across lines. Numbers are converted (Italian or English format) so Excel can add them up. */
(function () {
  const { T, esc, core, isEn, fileHeader, plural, loadSingle, radios, val, select, buildXlsx, toCsv } = window.PDFACILE_KIT;

  /** Lines of one page: [{y, cells: [{x0, x1, text}]}], top to bottom. */
  async function pageLines(view, n) {
    const page = await view.getPage(n);
    const tc = await page.getTextContent();
    const vp = page.getViewport({ scale: 1 });
    const items = [];
    for (const it of tc.items) {
      if (!it.str || !it.str.trim()) continue;
      const t = it.transform;
      if (Math.abs(t[1]) > Math.abs(t[0]) * 0.2) continue; // vertical or rotated text
      const size = Math.hypot(t[2], t[3]) || it.height || 10;
      // Display coordinates (handles page rotation and offset boxes).
      const [x, y] = vp.convertToViewportPoint(t[4], t[5]);
      const [x2] = vp.convertToViewportPoint(t[4] + it.width * (t[0] / size || 1), t[5]);
      items.push({ x: Math.min(x, x2), x1: Math.max(x, x2), y, size, str: it.str });
    }
    page.cleanup();
    items.sort((a, b) => a.y - b.y || a.x - b.x);
    const lines = [];
    for (const it of items) {
      let line = lines.length && Math.abs(lines[lines.length - 1].y - it.y) < Math.min(it.size, lines[lines.length - 1].size) * 0.5 ? lines[lines.length - 1] : null;
      if (!line) { line = { y: it.y, size: it.size, items: [] }; lines.push(line); }
      line.items.push(it);
    }
    for (const l of lines) {
      l.items.sort((a, b) => a.x - b.x);
      l.cells = [];
      let cur = null;
      for (const it of l.items) {
        const gap = cur ? it.x - cur.x1 : Infinity;
        if (cur && gap < it.size * 0.9) {
          cur.text += (gap > it.size * 0.15 && !cur.text.endsWith(" ") && !it.str.startsWith(" ") ? " " : "") + it.str;
          cur.x1 = Math.max(cur.x1, it.x1);
        } else {
          cur = { x0: it.x, x1: it.x1, text: it.str };
          l.cells.push(cur);
        }
      }
      l.cells.forEach((c) => (c.text = c.text.replace(/\s+/g, " ").trim()));
    }
    return { lines, width: vp.width };
  }

  /** Lines → rows of a grid, columns found from cells of multi-cell lines. */
  function toGrid({ lines, width }, onlyTables) {
    const spans = [];
    for (const l of lines) if (l.cells.length > 1) for (const c of l.cells) if (c.x1 - c.x0 < width * 0.45) spans.push([c.x0, c.x1]);
    spans.sort((a, b) => a[0] - b[0]);
    const cols = [];
    for (const [a, b] of spans) {
      const last = cols[cols.length - 1];
      if (last && a <= last[1] + 1.5) last[1] = Math.max(last[1], b); else cols.push([a, b]);
    }
    if (!cols.length) cols.push([0, width]);
    const rows = [];
    for (const l of lines) {
      if (onlyTables && l.cells.length < 2) continue;
      const row = new Array(cols.length).fill("");
      for (const c of l.cells) {
        let best = 0, bestO = -Infinity;
        cols.forEach(([a, b], i) => {
          const o = Math.min(b, c.x1) - Math.max(a, c.x0);
          const score = o > 0 ? o : -Math.min(Math.abs(c.x0 - b), Math.abs(a - c.x1));
          if (score > bestO) { bestO = score; best = i; }
        });
        row[best] = row[best] ? `${row[best]} ${c.text}` : c.text;
      }
      rows.push(row);
    }
    // Drop columns that stayed empty.
    const keep = cols.map((_, i) => rows.some((r) => r[i]));
    return rows.map((r) => r.filter((_, i) => keep[i]));
  }

  /** "1.234,56" → 1234.56 (it), "1,234.56" → 1234.56 (en); other text unchanged. */
  function toNumber(s, fmt) {
    if (fmt === "text") return s;
    const t = s.replace(/[€$£\s ]/g, "");
    const it = /^[-+]?(\d{1,3}(\.\d{3})+|\d+)(,\d+)?$/, en = /^[-+]?(\d{1,3}(,\d{3})+|\d+)(\.\d+)?$/;
    if (fmt === "it" && it.test(t)) return +t.replace(/\./g, "").replace(",", ".");
    if (fmt === "en" && en.test(t)) return +t.replace(/,/g, "");
    return s;
  }

  const Tables = {
    format: "xlsx",
    async onFiles(ctx, [file]) {
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      this.pages = [];
      for (let i = 1; i <= this.n; i++) {
        ctx.setStatus(`Leggo le tabelle: pagina ${i} di ${this.n}`);
        this.pages.push(await pageLines(view, i));
      }
      view.destroy();
      if (!this.pages.some((p) => p.lines.length)) {
        const e = new Error("Questo PDF non contiene testo da estrarre: probabilmente è una scansione. Usa prima «Testo da scansione (OCR)» e salva il PDF ricercabile.");
        e.code = "notext";
        throw e;
      }
      this.cur = this.pages.findIndex((p) => p.lines.some((l) => l.cells.length > 1));
      if (this.cur < 0) this.cur = 0;
      ctx.main.innerHTML = fileHeader(file, plural(this.n, "pagina", "pagine")) + `
        <div class="crop-nav"><button class="btn icon-btn" type="button" id="tb-prev" aria-label="Pagina precedente">←</button><span class="small" id="tb-page"></span><button class="btn icon-btn" type="button" id="tb-next" aria-label="Pagina successiva">→</button></div>
        <div class="table-preview" id="tb-preview"></div>`;
      const en = isEn();
      ctx.side.innerHTML = `<h3>Tabelle</h3>
        <div class="field"><span class="label">Formato</span>${radios("tfmt", [["xlsx", "Excel"], ["csv", "CSV"], ["json", "JSON"], ["md", "Markdown"]], this.format, "cols")}</div>
        <div class="field"><span class="label">Pagine</span>${radios("sheets", [["each", "Un foglio per pagina"], ["one", "Tutto in un foglio"]], "each")}</div>
        <label class="check"><input type="checkbox" id="only-tables" checked> Solo le righe con più colonne</label>
        ${select("numfmt", "Numeri", [["it", "Formato italiano (1.234,56)"], ["en", "Formato inglese (1,234.56)"], ["text", "Lascia come testo"]], en ? "en" : "it")}
        <div id="csv-opts">${select("sep", "Separatore", [[";", "Punto e virgola (Excel in italiano)"], [",", "Virgola"]], en ? "," : ";")}</div>
        <p class="hint small muted">Funziona sui PDF con testo, come estratti conto, listini e report esportati. Le celle scritte su più righe diventano righe separate.</p>`;
      ctx.main.querySelector("#tb-prev").onclick = () => { this.cur = Math.max(0, this.cur - 1); this.update(ctx); };
      ctx.main.querySelector("#tb-next").onclick = () => { this.cur = Math.min(this.n - 1, this.cur + 1); this.update(ctx); };
      ctx.side.addEventListener("change", () => this.update(ctx));
      this.update(ctx);
    },
    opts(ctx) {
      return { fmt: val(ctx.side, "tfmt"), one: val(ctx.side, "sheets") === "one", only: ctx.side.querySelector("#only-tables").checked, num: ctx.side.querySelector("#numfmt").value, sep: ctx.side.querySelector("#sep").value };
    },
    grids(o) {
      return this.pages.map((p) => toGrid(p, o.only).map((r) => r.map((c) => toNumber(c, o.num))));
    },
    update(ctx) {
      const o = this.opts(ctx);
      ctx.side.querySelector("#csv-opts").hidden = o.fmt !== "csv";
      const grids = this.grids(o);
      const rows = grids[this.cur];
      ctx.main.querySelector("#tb-page").textContent = `Pagina ${this.cur + 1} di ${this.n}`;
      ctx.main.querySelector("#tb-prev").disabled = this.cur === 0;
      ctx.main.querySelector("#tb-next").disabled = this.cur === this.n - 1;
      const shown = rows.slice(0, 40);
      ctx.main.querySelector("#tb-preview").innerHTML = rows.length
        ? `<table><tbody>${shown.map((r) => `<tr>${r.map((c) => `<td${typeof c === "number" ? ' class="num"' : ""}>${esc(typeof c === "number" ? c.toLocaleString(o.num === "en" ? "en-US" : "it-IT", { maximumFractionDigits: 10 }) : c)}</td>`).join("")}</tr>`).join("")}</tbody></table>${rows.length > shown.length ? `<p class="small muted">… e altre ${rows.length - shown.length} righe</p>` : ""}`
        : `<p class="small muted">Nessuna tabella in questa pagina.</p>`;
      const total = grids.reduce((n, g) => n + g.length, 0);
      ctx.setStatus(total ? `${plural(total, "riga", "righe")} in ${plural(grids.filter((g) => g.length).length, "pagina", "pagine")}` : "Nessuna tabella trovata");
      ctx.setReady(total > 0);
    },
    async run(ctx) {
      const u = core();
      const o = this.opts(ctx);
      const base = u.baseName(this.file.name);
      const grids = this.grids(o);
      const pageName = (i) => (isEn() ? `Page ${i + 1}` : `Pagina ${i + 1}`);
      const sheets = o.one
        ? [{ name: isEn() ? "Tables" : "Tabelle", rows: grids.flatMap((g, i) => (g.length ? [...(i && grids.slice(0, i).some((x) => x.length) ? [[]] : []), ...g] : [])) }]
        : grids.map((g, i) => ({ name: pageName(i), rows: g })).filter((s) => s.rows.length);
      if (o.fmt === "xlsx") return [{ blob: await buildXlsx(sheets), name: `${base}_tabelle.xlsx` }];
      if (o.fmt === "json") {
        const en = isEn();
        const data = o.one ? sheets[0].rows : sheets.map((s) => ({ [en ? "page" : "pagina"]: +s.name.replace(/\D+/g, ""), [en ? "rows" : "righe"]: s.rows }));
        return [{ blob: new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), name: `${base}_tabelle.json` }];
      }
      if (o.fmt === "md") {
        const cell = (c) => String(typeof c === "number" ? c.toLocaleString(o.num === "en" ? "en-US" : "it-IT", { maximumFractionDigits: 10 }) : c).replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
        const table = (rows) => {
          const r = rows.filter((x) => x.length);
          if (!r.length) return "";
          const n = Math.max(...r.map((x) => x.length));
          const line = (x) => "| " + Array.from({ length: n }, (_, i) => cell(x[i] ?? "")).join(" | ") + " |";
          return [line(r[0]), "|" + " --- |".repeat(n), ...r.slice(1).map(line)].join("\n");
        };
        const md = (o.one ? [table(sheets[0].rows)] : sheets.map((s) => `## ${s.name}\n\n${table(s.rows)}`)).join("\n\n") + "\n";
        return [{ blob: new Blob([md], { type: "text/markdown;charset=utf-8" }), name: `${base}_tabelle.md` }];
      }
      const outputs = sheets.map((s, i) => ({ blob: new Blob([toCsv(s.rows, o.sep)], { type: "text/csv;charset=utf-8" }), name: sheets.length > 1 ? `${base}_${s.name.toLowerCase().replace(/\s+/g, "-")}.csv` : `${base}_tabelle.csv` }));
      return outputs.length > 1 ? { outputs, zipName: `${base}_tabelle` } : outputs;
    },
  };

  T["pdf-in-excel"] = Tables;
  T["pdf-in-csv"] = Object.assign(Object.create(Tables), { format: "csv" });
})();
