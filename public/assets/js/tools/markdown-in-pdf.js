/* FacilePDF — markdown-in-pdf and csv-in-pdf. A small layout engine on pdf-lib with the standard fonts:
   paragraphs with bold/italic/code/links, headings, lists, quotes, code blocks, rules and tables (also used to
   print a CSV file as a table, with the header row repeated on every page). */
(function () {
  const { T, esc, core, isEn, fileHeader, plural, radios, val, select, toWinAnsi, textWidth, parseCsv, pdfStr } = window.PDFACILE_KIT;
  const MM = 72 / 25.4;
  const GRAY = [0.42, 0.45, 0.5], LINE = [0.82, 0.84, 0.86], LINK = [0.1, 0.27, 0.82], CODEBG = [0.95, 0.96, 0.97];

  /* ---------- Markdown parsing ---------- */
  /** Inline text → runs [{text, b, i, code, s, link}]. */
  function inline(src, st = {}) {
    const out = [];
    let buf = "";
    const flush = () => { if (buf) { out.push({ ...st, text: buf }); buf = ""; } };
    for (let i = 0; i < src.length; ) {
      const rest = src.slice(i);
      let m;
      if (rest[0] === "\\" && /[\\`*_{}\[\]()#+\-.!~|>]/.test(rest[1] || "")) { buf += rest[1]; i += 2; continue; }
      if ((m = rest.match(/^`([^`]+)`/))) { flush(); out.push({ ...st, code: true, text: m[1] }); i += m[0].length; continue; }
      if ((m = rest.match(/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/))) { flush(); out.push({ ...st, i: true, text: m[1] ? `[${m[1]}]` : "[img]" }); i += m[0].length; continue; }
      if ((m = rest.match(/^\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/))) { flush(); out.push(...inline(m[1], { ...st, link: m[2] })); i += m[0].length; continue; }
      if ((m = rest.match(/^<(https?:\/\/[^>\s]+)>/))) { flush(); out.push({ ...st, link: m[1], text: m[1] }); i += m[0].length; continue; }
      if (!st.link && (m = rest.match(/^https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"]/)) && !/\w$/.test(buf)) { flush(); out.push({ ...st, link: m[0], text: m[0] }); i += m[0].length; continue; }
      if ((m = rest.match(/^(\*\*|__)(?=\S)([\s\S]*?\S)\1/))) { flush(); out.push(...inline(m[2], { ...st, b: true })); i += m[0].length; continue; }
      if ((m = rest.match(/^~~(?=\S)([\s\S]*?\S)~~/))) { flush(); out.push(...inline(m[1], { ...st, s: true })); i += m[0].length; continue; }
      if ((m = rest.match(/^\*(?=\S)([\s\S]*?\S)\*/)) || (!/\w$/.test(buf) && (m = rest.match(/^_(?=\S)([\s\S]*?\S)_(?!\w)/)))) { flush(); out.push(...inline(m[1], { ...st, i: true })); i += m[0].length; continue; }
      buf += rest[0]; i++;
    }
    flush();
    return out;
  }
  const tableSep = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;
  const splitRow = (l) => l.trim().replace(/^\|/, "").replace(/\|$/, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
  /** Markdown → blocks. */
  function blocks(md) {
    const lines = md.replace(/\r\n?/g, "\n").replace(/\t/g, "    ").split("\n");
    const out = [];
    let para = [];
    const endPara = () => { if (para.length) { out.push({ t: "p", text: para.join("\n") }); para = []; } };
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      let m;
      if ((m = l.match(/^\s*(```|~~~)/))) {
        endPara();
        const fence = m[1], code = [];
        while (++i < lines.length && !lines[i].trim().startsWith(fence)) code.push(lines[i]);
        out.push({ t: "code", text: code.join("\n") });
        continue;
      }
      if (!l.trim()) { endPara(); continue; }
      if ((m = l.match(/^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/))) { endPara(); out.push({ t: "h", level: m[1].length, text: m[2] }); continue; }
      if (/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(l)) { endPara(); out.push({ t: "hr" }); continue; }
      if (l.includes("|") && i + 1 < lines.length && tableSep.test(lines[i + 1])) {
        endPara();
        const rows = [splitRow(l)];
        i++;
        while (i + 1 < lines.length && lines[i + 1].includes("|") && lines[i + 1].trim()) rows.push(splitRow(lines[++i]));
        out.push({ t: "table", rows, header: true });
        continue;
      }
      if ((m = l.match(/^\s{0,3}>\s?(.*)$/))) {
        endPara();
        const q = [m[1]];
        while (i + 1 < lines.length && (m = lines[i + 1].match(/^\s{0,3}>\s?(.*)$/))) { q.push(m[1]); i++; }
        out.push({ t: "quote", children: blocks(q.join("\n")) });
        continue;
      }
      if ((m = l.match(/^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/))) {
        endPara();
        const level = Math.min(4, Math.floor(m[1].length / 2));
        let text = m[3];
        while (i + 1 < lines.length && lines[i + 1].trim() && !/^\s*([-*+]|\d{1,9}[.)])\s+/.test(lines[i + 1]) && /^\s{2,}/.test(lines[i + 1])) text += " " + lines[++i].trim();
        const task = text.match(/^\[( |x|X)\]\s+(.*)$/);
        out.push({ t: "li", level, marker: /\d/.test(m[2]) ? m[2].replace(")", ".") : "•", text: task ? `${task[1] === " " ? "[ ]" : "[x]"} ${task[2]}` : text });
        continue;
      }
      para.push(l);
    }
    endPara();
    return out;
  }

  /* ---------- Layout ---------- */
  async function makeWriter(doc, { family, size, margin, paper, landscape }) {
    const L = core().lib(), F = L.StandardFonts;
    const fam = {
      Helvetica: [F.Helvetica, F.HelveticaBold, F.HelveticaOblique, F.HelveticaBoldOblique],
      TimesRoman: [F.TimesRoman, F.TimesRomanBold, F.TimesRomanItalic, F.TimesRomanBoldItalic],
    }[family];
    const fonts = await Promise.all([...fam, F.Courier, F.CourierBold].map((f) => doc.embedFont(f)));
    let [W, H] = paper;
    if (landscape) [W, H] = [H, W];
    const w = {
      doc, size, margin, W, H, page: null, y: 0, links: [],
      font(r) { return r.code ? fonts[r.b ? 5 : 4] : fonts[(r.b ? 1 : 0) + (r.i ? 2 : 0)]; },
      newPage() { w.page = doc.addPage([W, H]); w.y = H - margin; },
      need(h) { if (!w.page || w.y - h < margin) w.newPage(); },
      get width() { return W - 2 * margin; },
    };
    return w;
  }
  /** Breaks runs into lines no wider than maxW: [[{text, run, w}]]. */
  function wrap(w, runs, size, maxW) {
    const lines = [[]];
    let x = 0;
    const push = (piece) => { lines[lines.length - 1].push(piece); x += piece.w; };
    for (const r of runs) {
      const font = w.font(r), sz = r.code ? size * 0.92 : size;
      const parts = toWinAnsi(r.text).split(/(\n| +)/);
      for (const part of parts) {
        if (!part) continue;
        if (part === "\n") { lines.push([]); x = 0; continue; }
        const pw = textWidth(font, part, sz);
        if (/^ +$/.test(part)) { if (x > 0) push({ text: " ", run: r, font, size: sz, w: textWidth(font, " ", sz) }); continue; }
        if (x + pw > maxW && x > 0) {
          const line = lines[lines.length - 1];
          while (line.length && line[line.length - 1].text === " ") line.pop();
          lines.push([]); x = 0;
        }
        if (pw > maxW) { // a very long word: split by characters
          let chunk = "";
          for (const ch of part) {
            if (textWidth(font, chunk + ch, sz) > maxW - x && chunk) { push({ text: chunk, run: r, font, size: sz, w: textWidth(font, chunk, sz) }); lines.push([]); x = 0; chunk = ""; }
            chunk += ch;
          }
          if (chunk) push({ text: chunk, run: r, font, size: sz, w: textWidth(font, chunk, sz) });
        } else push({ text: part, run: r, font, size: sz, w: pw });
      }
    }
    return lines;
  }
  /** Draws wrapped runs at x with the given line height; returns nothing, moves w.y. */
  function drawRuns(w, runs, { x, maxW, size, lead = 1.45, color = [0.08, 0.1, 0.13], align = "left" }) {
    const L = core().lib();
    const lines = wrap(w, runs, size, maxW);
    for (const line of lines) {
      const lh = size * lead;
      w.need(lh);
      const base = w.y - size;
      let cx = x;
      if (align === "right") cx = x + maxW - line.reduce((s, p) => s + p.w, 0);
      for (const p of line) {
        const r = p.run, c = r.link ? LINK : color;
        if (r.code && p.text.trim()) w.page.drawRectangle({ x: cx - 1, y: base - p.size * 0.25, width: p.w + 2, height: p.size * 1.15, color: L.rgb(...CODEBG) });
        w.page.drawText(p.text, { x: cx, y: base, size: p.size, font: p.font, color: L.rgb(...c) });
        if (r.s) w.page.drawLine({ start: { x: cx, y: base + p.size * 0.3 }, end: { x: cx + p.w, y: base + p.size * 0.3 }, thickness: 0.6, color: L.rgb(...c) });
        if (r.link) {
          w.page.drawLine({ start: { x: cx, y: base - 1.2 }, end: { x: cx + p.w, y: base - 1.2 }, thickness: 0.5, color: L.rgb(...LINK) });
          if (/^(https?:|mailto:)/i.test(r.link)) w.links.push({ page: w.page, rect: [cx, base - 2, cx + p.w, base + p.size], url: r.link });
        }
        cx += p.w;
      }
      w.y -= lh;
    }
  }
  /** A table with wrapped cells; the header row is repeated on each new page. */
  function drawTable(w, rows, { header = true, size = w.size * 0.9 } = {}) {
    const L = core().lib();
    if (!rows.length) return;
    const n = Math.max(...rows.map((r) => r.length));
    rows = rows.map((r) => Array.from({ length: n }, (_, i) => r[i] ?? ""));
    const pad = 4, maxW = w.width;
    const reg = w.font({}), bold = w.font({ b: true });
    const natural = Array.from({ length: n }, (_, c) => Math.max(...rows.map((r, ri) => textWidth(ri === 0 && header ? bold : reg, toWinAnsi(String(r[c])), size))) + pad * 2 + 1);
    const minW = Math.min(maxW / n, 40);
    let widths = natural.map((x) => Math.max(minW, Math.min(x, maxW * 0.6)));
    const total = widths.reduce((a, b) => a + b, 0);
    if (total > maxW) {
      // Shrink the wide columns first.
      const extra = total - maxW, room = widths.map((x) => Math.max(0, x - minW)), roomSum = room.reduce((a, b) => a + b, 0) || 1;
      widths = widths.map((x, i) => x - (extra * room[i]) / roomSum);
    }
    const cellLines = (r, ri) => r.map((v, c) => wrap(w, inline(String(v), ri === 0 && header ? { b: true } : {}), size, widths[c] - pad * 2));
    const lh = size * 1.3;
    const drawRow = (r, ri) => {
      const cl = cellLines(r, ri);
      const h = Math.max(1, ...cl.map((x) => x.length)) * lh + pad * 2;
      if (!w.page || w.y - h < w.margin) {
        w.newPage();
        if (header && ri > 0) drawRow(rows[0], 0);
      }
      const top = w.y;
      let x = w.margin;
      if (ri === 0 && header) w.page.drawRectangle({ x, y: top - h, width: widths.reduce((a, b) => a + b, 0), height: h, color: L.rgb(0.93, 0.94, 0.95) });
      cl.forEach((lines, c) => {
        const num = !(ri === 0 && header) && /^[-+]?[\d.,]+\s*[%€]?$/.test(String(r[c]).trim());
        lines.forEach((line, li) => {
          const lw = line.reduce((s, p) => s + p.w, 0);
          let cx = num ? x + widths[c] - pad - lw : x + pad;
          for (const p of line) { w.page.drawText(p.text, { x: cx, y: top - pad - size - li * lh + (lh - size) * 0.2, size: p.size, font: p.font, color: L.rgb(0.08, 0.1, 0.13) }); cx += p.w; }
        });
        w.page.drawRectangle({ x, y: top - h, width: widths[c], height: h, borderColor: L.rgb(...LINE), borderWidth: 0.6 });
        x += widths[c];
      });
      w.y = top - h;
    };
    rows.forEach(drawRow);
    w.y -= size * 0.8;
  }
  function addLinks(doc, links) {
    const L = core().lib(), C = doc.context;
    for (const l of links) {
      const a = C.register(C.obj({ Type: "Annot", Subtype: "Link", Rect: l.rect, Border: [0, 0, 0], A: { S: "URI", URI: pdfStr(l.url) } }));
      const annots = l.page.node.Annots();
      if (annots) annots.push(a); else l.page.node.set(L.PDFName.of("Annots"), C.obj([a]));
    }
  }
  function render(w, list, indent = 0) {
    const L = core().lib();
    const S = w.size;
    for (const b of list) {
      if (b.t === "p") { drawRuns(w, inline(b.text.replace(/( {2,}|\\)\n/g, "\u0000").replace(/\n/g, " ").replace(/\u0000/g, "\n")), { x: w.margin + indent, maxW: w.width - indent, size: S }); w.y -= S * 0.55; }
      else if (b.t === "h") {
        const k = [0, 1.9, 1.5, 1.25, 1.1, 1, 0.95][b.level], sz = S * k;
        w.y -= S * (b.level <= 2 ? 0.7 : 0.4);
        w.need(sz * 3);
        drawRuns(w, inline(b.text, { b: true }), { x: w.margin + indent, maxW: w.width - indent, size: sz, lead: 1.25 });
        if (b.level <= 2) { w.page.drawLine({ start: { x: w.margin + indent, y: w.y + sz * 0.05 }, end: { x: w.W - w.margin, y: w.y + sz * 0.05 }, thickness: 0.6, color: L.rgb(...LINE) }); w.y -= S * 0.3; }
        w.y -= S * 0.35;
      } else if (b.t === "li") {
        const ind = indent + b.level * S * 1.4, mw = S * 1.6;
        w.need(S * 1.45);
        const font = w.font({});
        const marker = b.marker;
        w.page.drawText(marker, { x: w.margin + ind + mw - textWidth(font, marker, S) - S * 0.4, y: w.y - S, size: S, font, color: L.rgb(0.08, 0.1, 0.13) });
        drawRuns(w, inline(b.text), { x: w.margin + ind + mw, maxW: w.width - ind - mw, size: S });
        w.y -= S * 0.15;
      } else if (b.t === "quote") {
        const top = w.y, page = w.page;
        render(w, b.children, indent + S * 1.2);
        if (w.page === page && page) page.drawRectangle({ x: w.margin + indent + S * 0.2, y: w.y + S * 0.4, width: 2.2, height: top - w.y - S * 0.4, color: L.rgb(...LINE) });
      } else if (b.t === "code") {
        const sz = S * 0.86, lh = sz * 1.35, font = w.font({ code: true });
        const lines = toWinAnsi(b.text).split("\n").flatMap((ln) => {
          const per = Math.max(10, Math.floor((w.width - indent - 12) / textWidth(font, "M", sz)));
          const parts = []; for (let i = 0; i < Math.max(1, ln.length); i += per) parts.push(ln.slice(i, i + per)); return parts;
        });
        w.y -= S * 0.2;
        for (const ln of lines) {
          w.need(lh);
          w.page.drawRectangle({ x: w.margin + indent, y: w.y - lh, width: w.width - indent, height: lh, color: L.rgb(...CODEBG) });
          w.page.drawText(ln, { x: w.margin + indent + 6, y: w.y - sz - (lh - sz) * 0.3, size: sz, font, color: L.rgb(0.1, 0.12, 0.16) });
          w.y -= lh;
        }
        w.y -= S * 0.7;
      } else if (b.t === "hr") {
        w.need(S * 1.4);
        w.y -= S * 0.6;
        w.page.drawLine({ start: { x: w.margin + indent, y: w.y }, end: { x: w.W - w.margin, y: w.y }, thickness: 0.8, color: L.rgb(...LINE) });
        w.y -= S * 0.8;
      } else if (b.t === "table") { w.y -= S * 0.2; drawTable(w, b.rows, { header: b.header }); }
    }
  }

  /** HTML preview of the blocks (escaped: never the user's own HTML). */
  function htmlInline(runs) {
    return runs.map((r) => {
      let h = esc(r.text);
      if (r.code) h = `<code>${h}</code>`;
      if (r.b) h = `<strong>${h}</strong>`;
      if (r.i) h = `<em>${h}</em>`;
      if (r.s) h = `<s>${h}</s>`;
      if (r.link) h = `<u class="md-link">${h}</u>`;
      return h;
    }).join("").replace(/\n/g, "<br>");
  }
  function htmlBlocks(list) {
    let h = "", inList = false;
    for (const b of list) {
      if (b.t === "li" && !inList) { h += "<ul>"; inList = true; }
      if (b.t !== "li" && inList) { h += "</ul>"; inList = false; }
      if (b.t === "p") h += `<p>${htmlInline(inline(b.text.replace(/( {2,}|\\)\n/g, "\u0000").replace(/\n/g, " ").replace(/\u0000/g, "\n")))}</p>`;
      else if (b.t === "h") h += `<h${b.level + 1 > 6 ? 6 : b.level + 1} class="md-h${b.level}">${htmlInline(inline(b.text))}</h${b.level + 1 > 6 ? 6 : b.level + 1}>`;
      else if (b.t === "li") h += `<li style="margin-left:${b.level * 1.4}em;list-style:${b.marker === "•" ? "disc" : "none"}">${b.marker === "•" ? "" : esc(b.marker) + " "}${htmlInline(inline(b.text))}</li>`;
      else if (b.t === "quote") h += `<blockquote>${htmlBlocks(b.children)}</blockquote>`;
      else if (b.t === "code") h += `<pre>${esc(b.text)}</pre>`;
      else if (b.t === "hr") h += "<hr>";
      else if (b.t === "table") h += `<table>${b.rows.map((r, i) => `<tr>${r.map((c) => (i === 0 ? `<th>${htmlInline(inline(c))}</th>` : `<td>${htmlInline(inline(c))}</td>`)).join("")}</tr>`).join("")}</table>`;
    }
    if (inList) h += "</ul>";
    return h;
  }

  const layoutSide = (extra = "") => `<h3>Impaginazione</h3>
    <div class="field"><span class="label">Carattere</span>${radios("font", [["Helvetica", "Senza grazie"], ["TimesRoman", "Con grazie"]], "Helvetica", "cols")}</div>
    <div class="field"><span class="label">Dimensione</span>${radios("size", [["9", "9"], ["10", "10"], ["11", "11"], ["12", "12"]], "11", "cols")}</div>
    ${select("paper", "Formato pagina", [["a4", "A4"], ["letter", "Lettera"], ["a3", "A3"]], isEn() ? "letter" : "a4")}
    <div class="field"><span class="label">Margini</span>${radios("margin", [["12", "Stretti"], ["20", "Normali"], ["28", "Larghi"]], "20", "cols")}</div>${extra}`;
  const layoutOpts = (ctx) => ({ family: val(ctx.side, "font"), size: +val(ctx.side, "size"), margin: +val(ctx.side, "margin") * MM, paper: { a4: [595.28, 841.89], letter: [612, 792], a3: [841.89, 1190.55] }[ctx.side.querySelector("#paper").value] });

  T["markdown-in-pdf"] = {
    noFileNeeded: true,
    async onFiles(ctx, files) {
      const u = core();
      if (!ctx.main.querySelector("#md")) {
        ctx.main.innerHTML = `<div class="field"><label for="md">Markdown</label><textarea id="md" rows="14" spellcheck="false" placeholder="# Titolo&#10;&#10;Scrivi qui il testo, con **grassetto**, *corsivo* e liste:&#10;&#10;- primo punto&#10;- secondo punto"></textarea></div>
          <div class="row"><label class="btn" for="md-file">Carica un file .md</label><input type="file" id="md-file" accept=".md,.markdown,.txt,text/markdown,text/plain" hidden></div>
          <p class="small muted" style="margin:14px 0 6px">Anteprima</p><div class="md-preview" id="md-preview"></div>`;
        ctx.side.innerHTML = layoutSide();
        const ta = ctx.main.querySelector("#md");
        let t = 0;
        const sync = () => {
          clearTimeout(t);
          t = setTimeout(() => { ctx.main.querySelector("#md-preview").innerHTML = htmlBlocks(blocks(ta.value)) || '<p class="muted">L\'anteprima comparirà qui.</p>'; }, 150);
          const ok = !!ta.value.trim();
          ctx.setStatus(ok ? "Pronto" : "Scrivi o incolla un testo Markdown");
          ctx.setReady(ok);
        };
        ta.addEventListener("input", sync);
        ctx.main.querySelector("#md-file").addEventListener("change", async (e) => {
          const f = e.target.files[0];
          if (f) { ta.value = await f.text(); this.name = u.baseName(f.name); sync(); }
        });
        this.sync = sync;
        sync();
      }
      if (files && files[0]) {
        ctx.main.querySelector("#md").value = await files[0].text();
        this.name = u.baseName(files[0].name);
        this.sync();
      }
    },
    reset() { this.name = null; },
    async run(ctx) {
      const u = core();
      const L = u.lib();
      const text = ctx.main.querySelector("#md").value;
      const doc = await L.PDFDocument.create();
      const w = await makeWriter(doc, layoutOpts(ctx));
      w.newPage();
      const list = blocks(text);
      render(w, list);
      addLinks(doc, w.links);
      const h = list.find((b) => b.t === "h");
      if (h) doc.setTitle(h.text.replace(/[*_`]/g, ""));
      const name = this.name || (h ? u.baseName(h.text.replace(/[*_`#]/g, "").trim().slice(0, 50)) : "documento");
      return [{ blob: await u.savePdf(doc), name: `${name}.pdf` }];
    },
  };

  T["csv-in-pdf"] = {
    async onFiles(ctx, [file]) {
      // Excel on Windows saves CSV in Windows-1252: if the file isn't valid UTF-8, read it that way.
      const raw = new Uint8Array(await file.arrayBuffer());
      let text;
      try { text = new TextDecoder("utf-8", { fatal: true }).decode(raw); } catch (e) { text = new TextDecoder("windows-1252").decode(raw); }
      const { rows, sep } = parseCsv(text);
      if (!rows.length) throw new Error("Il file CSV è vuoto.");
      this.rows = rows; this.file = file;
      const cols = Math.max(...rows.map((r) => r.length));
      ctx.main.innerHTML = fileHeader(file, `${plural(rows.length, "riga", "righe")} · ${plural(cols, "colonna", "colonne")}`) + `<p class="small muted" style="margin:12px 0 6px">Separatore trovato: «${esc(sep === "\t" ? "tab" : sep)}»</p><div class="table-preview">
        <table><tbody>${rows.slice(0, 25).map((r) => `<tr>${Array.from({ length: cols }, (_, i) => `<td>${esc(r[i] ?? "")}</td>`).join("")}</tr>`).join("")}</tbody></table>${rows.length > 25 ? `<p class="small muted">… e altre ${rows.length - 25} righe</p>` : ""}</div>`;
      ctx.side.innerHTML = layoutSide(`<div class="field"><span class="label">Orientamento</span>${radios("orient", [["auto", "Automatico"], ["portrait", "Verticale"], ["landscape", "Orizzontale"]], "auto")}</div>
        <label class="check"><input type="checkbox" id="csv-header" checked> La prima riga è l'intestazione</label>
        <div class="field"><label for="csv-title">Titolo (facoltativo)</label><input id="csv-title" type="text" maxlength="120"></div>`);
      ctx.side.querySelector('input[name="size"][value="9"]').checked = true;
      ctx.setStatus(`${plural(rows.length, "riga", "righe")} da impaginare`);
      ctx.setReady(true);
    },
    async run(ctx) {
      const u = core();
      const L = u.lib();
      const o = layoutOpts(ctx);
      const cols = Math.max(...this.rows.map((r) => r.length));
      const orient = val(ctx.side, "orient");
      o.landscape = orient === "landscape" || (orient === "auto" && cols > 6);
      const doc = await L.PDFDocument.create();
      const w = await makeWriter(doc, o);
      w.newPage();
      const title = ctx.side.querySelector("#csv-title").value.trim();
      if (title) { drawRuns(w, [{ text: title, b: true }], { x: w.margin, maxW: w.width, size: o.size * 1.6, lead: 1.3 }); w.y -= o.size * 0.6; doc.setTitle(title); }
      drawTable(w, this.rows, { header: ctx.side.querySelector("#csv-header").checked, size: o.size });
      // Page numbers
      const pages = doc.getPages(), font = w.font({});
      if (pages.length > 1) pages.forEach((p, i) => { const t = `${i + 1} / ${pages.length}`; p.drawText(t, { x: (w.W - textWidth(font, t, 8)) / 2, y: w.margin / 2 - 3, size: 8, font, color: L.rgb(...GRAY) }); });
      return [{ blob: await u.savePdf(doc), name: `${u.baseName(this.file.name)}.pdf` }];
    },
  };
})();
