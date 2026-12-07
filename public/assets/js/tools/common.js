/* FacilePDF — shared toolkit for the tools (one file per tool in this folder).
   Each tool registers PDFACILE_TOOLS[slug] = { onFiles(ctx, files, {append}), run(ctx) → outputs, reset?, side? }.
   Everything runs in the browser with pdf-lib, pdf.js, JSZip and qpdf (WebAssembly). */
(function () {
  const T = (window.PDFACILE_TOOLS = window.PDFACILE_TOOLS || {});
  const V = window.PDFACILE_VIEWS;
  const I = V.ICONS;
  const esc = V.esc;
  const core = () => window.PDFACILE_CORE.U;
  const tr = (x) => (window.PDFACILE_T ? window.PDFACILE_T(x) : x); // for text written into output files
  const isEn = () => window.PDFACILE_I18N && window.PDFACILE_I18N.lang() === "en";

  /* ---------- shared widgets ---------- */

  /** A grid of page thumbnails with optional selection, drag-to-sort and per-page buttons.
      opts: selectable, sortable, allSelected, onClick(p), onChange(), tools: ["rotl", "rotr", "delete", "dup", "blank"],
      deleteLabel (caption of a deleted page). Each page: { index (source page, -1 for an added blank page), rotation, selected, deleted }. */
  function pageGrid(container, view, opts = {}) {
    const u = core();
    const pages = [];
    const grid = u.el('<div class="thumbs"></div>');
    container.append(grid);
    const LABELS = { rotl: "Ruota a sinistra", rotr: "Ruota a destra", delete: "Elimina pagina", dup: "Duplica pagina", blank: "Aggiungi pagina vuota dopo" };
    const ICON = { rotl: I.rotl, rotr: I.rotr, delete: I.trash, dup: I.copy, blank: I.blankpage };
    const deleted = opts.deleteLabel || "eliminata";
    function make(p, at) {
      p.id = pages.length;
      const el = u.el(`<div class="thumb${opts.selectable ? " selectable" : ""}${opts.sortable ? " draggable" : ""}" data-i="${p.id}" tabindex="0" role="${opts.selectable ? "checkbox" : "group"}" aria-label="${p.blank ? "Pagina vuota" : `Pagina ${p.index + 1}`}">
          <div class="sheet"></div><div class="cap">${p.blank ? "Vuota" : p.index + 1}</div></div>`);
      if (opts.tools && opts.tools.length) {
        const bar = u.el('<div class="tools"></div>');
        for (const t of opts.tools) {
          const b = u.el(`<button class="btn icon-btn${t === "delete" ? " danger" : ""}" type="button" data-t="${t}" aria-label="${LABELS[t]}" title="${LABELS[t]}">${ICON[t]}</button>`);
          b.onclick = (e) => {
            e.stopPropagation();
            if (t === "rotl") p.rotation = (p.rotation + 270) % 360;
            if (t === "rotr") p.rotation = (p.rotation + 90) % 360;
            if (t === "delete") p.deleted = !p.deleted;
            if (t === "dup") add({ index: p.index, blank: p.blank, rotation: p.rotation, copy: true }, p, p.canvas);
            if (t === "blank") add({ index: -1, blank: true, rotation: 0 }, p, null, p.canvas);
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
      if (at) at.el.after(el); else grid.append(el);
      return el;
    }
    /** Adds a page after `after`: a copy (canvas = its thumbnail) or a blank page shaped like `shape`. */
    function add(p, after, canvas, shape) {
      p.selected = false; p.deleted = false; p.added = true;
      const el = make(p, after);
      const sheet = el.querySelector(".sheet");
      const c = document.createElement("canvas");
      const ref = canvas || shape;
      c.width = ref ? ref.width : 106; c.height = ref ? ref.height : 150;
      const g = c.getContext("2d");
      if (canvas) g.drawImage(canvas, 0, 0); else { g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); }
      sheet.append(c);
      p.canvas = c;
      paint(p);
    }
    const entries = [];
    for (let i = 0; i < view.numPages; i++) {
      const p = { index: i, rotation: 0, selected: !!opts.allSelected, deleted: false, canvas: null };
      const el = make(p);
      entries.push({ n: i + 1, sheet: el.querySelector(".sheet"), onDone: (c) => { p.canvas = c; u.rotateThumb(c, p.rotation); } });
    }
    function paint(p) {
      p.el.classList.toggle("selected", !!(opts.selectable && p.selected));
      p.el.classList.toggle("dimmed", p.deleted);
      p.el.classList.toggle("added", !!p.added);
      if (opts.selectable) p.el.setAttribute("aria-checked", String(!!p.selected));
      const del = p.el.querySelector(".danger");
      if (del) del.setAttribute("aria-label", p.deleted ? "Ripristina pagina" : "Elimina pagina");
      const en = isEn();
      const parts = [p.blank ? (en ? "Blank" : "Vuota") : String(p.index + 1)];
      if (p.copy) parts.push(en ? "copy" : "copia");
      if (p.deleted) parts.push(en ? { eliminata: "deleted", "da eliminare": "to delete", vuota: "blank" }[deleted] || deleted : deleted);
      if (p.rotation) parts.push(`${p.rotation}°`);
      p.el.querySelector(".cap").textContent = parts.join(" · ");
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
      /** Pages in the order shown (added copies and blank pages included). */
      ordered() {
        return [...grid.children].map((el) => pages[+el.dataset.i]);
      },
      paintAll() { pages.forEach(paint); },
      /** Shows the pages in reverse order. */
      reverse() {
        [...grid.children].reverse().forEach((el) => grid.append(el));
      },
      reset() {
        pages.filter((p) => p.added).forEach((p) => p.el.remove());
        pages.forEach((p) => { p.rotation = 0; p.deleted = false; p.selected = !!opts.allSelected; });
        pages.filter((p) => !p.added).sort((a, b) => a.index - b.index).forEach((p) => grid.append(p.el));
        pages.forEach(paint);
      },
    };
  }

  const normRot = (a) => (((a || 0) % 360) + 360) % 360;
  /** Embeds the visible part (crop box) of each page in `doc`: [{ emb, rot, w, h }], w/h as the reader sees the page. */
  async function embedVisible(doc, srcPages) {
    if (!srcPages.length) return [];
    const boxes = srcPages.map((p) => { const b = p.getCropBox(); return { left: b.x, bottom: b.y, right: b.x + b.width, top: b.y + b.height }; });
    const embs = await doc.embedPages(srcPages, boxes);
    return embs.map((emb, i) => {
      const rot = normRot(srcPages[i].getRotation().angle);
      return { emb, rot, w: rot % 180 ? emb.height : emb.width, h: rot % 180 ? emb.width : emb.height };
    });
  }
  /** Draws an embedded page (from embedVisible) centred on (cx, cy), scaled by s and turned clockwise by `cw` degrees. */
  function drawCentered(target, item, cx, cy, s, cw = 0) {
    const a = (-(item.rot + cw) * Math.PI) / 180; // PDF angles go anticlockwise
    const w = item.emb.width * s, h = item.emb.height * s;
    const x = cx - (Math.cos(a) * w) / 2 + (Math.sin(a) * h) / 2;
    const y = cy - (Math.sin(a) * w) / 2 - (Math.cos(a) * h) / 2;
    target.drawPage(item.emb, { x, y, xScale: s, yScale: s, rotate: core().lib().degrees((a * 180) / Math.PI) });
  }
  /** Paper sizes in PDF points (portrait). */
  const PAPER = { a4: [595.28, 841.89], a3: [841.89, 1190.55], a5: [419.53, 595.28], letter: [612, 792], legal: [612, 1008] };
  /** A side-panel select. items: [[value, label]] */
  function select(id, label, items, value) {
    return `<div class="field"><label for="${id}">${esc(label)}</label><select id="${id}">${items.map(([v, l]) => `<option value="${v}"${v === value ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></div>`;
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

  /* ---------- HEIC (iPhone photos) ---------- */
  const isHeic = (f) => /image\/hei[cf]/i.test(f.type || "") || /\.hei[cf]$/i.test(f.name || "");
  let heicLoading = null;
  /** HEIC → JPEG blob. Safari decodes HEIC natively; elsewhere heic-to (libheif, WebAssembly) does it.
      Its "csp" build runs without 'unsafe-eval', under the work area's strict security policy. */
  async function heicToJpeg(file, quality = 0.92) {
    try {
      const bmp = await createImageBitmap(file);
      const c = document.createElement("canvas");
      c.width = bmp.width; c.height = bmp.height;
      c.getContext("2d").drawImage(bmp, 0, 0);
      const b = await new Promise((r) => c.toBlob(r, "image/jpeg", quality));
      if (b) return b;
    } catch (e) { /* not supported natively */ }
    heicLoading = heicLoading || import(window.PDFACILE_HEIC || core().BASE + "vendor/heic-to.csp.min.mjs");
    const { heicTo } = await heicLoading;
    try {
      return await heicTo({ blob: file, type: "image/jpeg", quality });
    } catch (e) {
      throw new Error(`Non riesco a leggere «${file.name}»: non sembra una foto HEIC valida.`);
    }
  }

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

  /* Text the standard PDF fonts (Helvetica…, WinAnsi encoding) can write: ASCII, Latin-1 and a few typographic signs. */
  const WIN_EXTRA = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";
  const winAnsiChar = (ch) => { const c = ch.codePointAt(0); return (c >= 0x20 && c <= 0x7e) || (c >= 0xa0 && c <= 0xff) || WIN_EXTRA.includes(ch); };
  const winAnsiOk = (s) => [...s].every(winAnsiChar);
  const toWinAnsi = (s) => [...s].map((ch) => (winAnsiChar(ch) ? ch : ch === "\t" ? " " : "?")).join("");

  /** Width of text as pdf-lib's drawText writes it: no kerning, unlike font.widthOfTextAtSize. */
  const textWidth = (font, text, size) => [...text].reduce((w, ch) => w + font.widthOfTextAtSize(ch, size), 0);

  /**
   * Redraws every page as an image (as the reader sees it, rotation and crop included), optionally changing its
   * pixels first with process(canvas, pageIndex). Text is no longer selectable. Returns the new document's blob.
   */
  async function rasterize(ctx, bytes, { dpi = 150, quality = 0.85, gray = false, process = null } = {}) {
    const u = core();
    const { PDFDocument } = u.lib();
    const view = await u.openView(bytes);
    const doc = await PDFDocument.create();
    try {
      for (let i = 1; i <= view.numPages; i++) {
        ctx.progress((i - 1) / view.numPages, `Pagina ${i} di ${view.numPages}`);
        const page = await view.getPage(i);
        const vp1 = page.getViewport({ scale: 1 });
        const canvas = await u.renderPage(view, i, { scale: dpi / 72 });
        if (gray) toGray(canvas);
        if (process) await process(canvas, i - 1);
        const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", quality));
        const img = await doc.embedJpg(new Uint8Array(await blob.arrayBuffer()));
        const pg = doc.addPage([vp1.width, vp1.height]);
        pg.drawImage(img, { x: 0, y: 0, width: vp1.width, height: vp1.height });
        canvas.width = canvas.height = 0;
      }
    } finally {
      view.destroy();
    }
    return u.savePdf(doc);
  }
  /** Paper colour of a rendered page: per-channel median of a thin frame along the edges (scans are rarely pure white). */
  function paperColor(d, w, h) {
    const ch = [[], [], []], f = Math.max(1, Math.round(Math.min(w, h) * 0.02));
    const take = (x, y) => { const k = (y * w + x) * 4; if (d[k + 3] < 128) return; ch[0].push(d[k]); ch[1].push(d[k + 1]); ch[2].push(d[k + 2]); };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x < f || y < f || x >= w - f || y >= h - f) take(x, y);
    return ch.map((a) => { a.sort((p, q) => p - q); return a.length ? a[a.length >> 1] : 255; });
  }
  /** True when a pixel differs clearly from the paper colour (unpainted, transparent pixels never count). */
  const isInk = (d, k, paper, tol = 40) => d[k + 3] > 127 && (Math.abs(d[k] - paper[0]) > tol || Math.abs(d[k + 1] - paper[1]) > tol || Math.abs(d[k + 2] - paper[2]) > tol);

  /** Canvas pixels to grayscale (luma), in place. */
  function toGray(canvas) {
    const c = canvas.getContext("2d");
    const im = c.getImageData(0, 0, canvas.width, canvas.height), d = im.data;
    for (let k = 0; k < d.length; k += 4) { const y = 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2]; d[k] = d[k + 1] = d[k + 2] = y; }
    c.putImageData(im, 0, 0);
  }

  /* ---------- Low-level PDF helpers ---------- */
  /** Wraps a page's content: `before` operators run first (e.g. q + cm), then the original content, then Q. */
  function wrapPage(doc, page, before) {
    const { pushGraphicsState, popGraphicsState } = core().lib();
    const C = doc.context;
    page.node.normalize();
    const ref = C.register(C.contentStream([pushGraphicsState(), ...before]));
    page.node.Contents().insert(0, ref);
    const end = C.register(C.contentStream([popGraphicsState()]));
    page.node.Contents().push(end);
  }
  /** Decoded bytes of a stream object (raw or already decoded). PNG/TIFF predictors are undone. Throws on unsupported filters. */
  function streamBytes(stream) {
    const L = core().lib();
    if (stream instanceof L.PDFRawStream) {
      const filters = filterNames(stream.dict);
      let out = filters.length ? L.decodePDFRawStream(stream).decode() : stream.contents;
      const parms = stream.dict.lookup(L.PDFName.of("DecodeParms"));
      const p = parms instanceof L.PDFArray ? parms.lookup(parms.size() - 1) : parms;
      if (p instanceof L.PDFDict && filters.some((f) => f === "FlateDecode" || f === "LZWDecode")) {
        const num = (k, d) => { const v = p.lookup(L.PDFName.of(k)); return v ? v.asNumber() : d; };
        const pred = num("Predictor", 1);
        if (pred >= 10) out = unPng(out, num("Colors", 1), num("BitsPerComponent", 8), num("Columns", 1));
      }
      return out;
    }
    return stream.getContents ? stream.getContents() : stream.contents;
  }
  const filterNames = (dict) => {
    const L = core().lib();
    const f = dict.lookup(L.PDFName.of("Filter"));
    if (!f) return [];
    return (f instanceof L.PDFArray ? f.asArray().map((x) => dict.context.lookup(x)) : [f]).map((n) => String(n).slice(1));
  };
  function unPng(data, colors, bpc, columns) {
    const bpp = Math.max(1, Math.ceil((colors * bpc) / 8)), row = Math.ceil((colors * bpc * columns) / 8);
    const rows = Math.floor(data.length / (row + 1)), out = new Uint8Array(rows * row);
    for (let r = 0; r < rows; r++) {
      const type = data[r * (row + 1)], src = r * (row + 1) + 1, dst = r * row;
      for (let i = 0; i < row; i++) {
        const raw = data[src + i], a = i >= bpp ? out[dst + i - bpp] : 0, b = r ? out[dst - row + i] : 0, c = r && i >= bpp ? out[dst - row + i - bpp] : 0;
        let v = raw;
        if (type === 1) v = raw + a; else if (type === 2) v = raw + b; else if (type === 3) v = raw + ((a + b) >> 1);
        else if (type === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v = raw + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
        out[dst + i] = v & 255;
      }
    }
    return out;
  }
  /** Content of a page (all its content streams) as one latin1 string, for scanning operators. */
  function pageContent(page) {
    const L = core().lib();
    const c = page.node.Contents();
    if (!c) return "";
    const list = c instanceof L.PDFArray ? c.asArray().map((r) => page.doc.context.lookup(r)) : [c];
    return list.map((s) => { try { return latin1(streamBytes(s)); } catch (e) { return ""; } }).join("\n");
  }
  const latin1 = (bytes) => { let s = ""; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192)); return s; };


  /* ---------- Content streams ---------- */
  /** Splits a content stream (latin1 string) into tokens {k, v, s, e}: k is "op", "name", "num", "str", "hex",
     "[", "]", "<<", ">>", "inline" (a whole BI … EI image) or "other". s/e are offsets in the string. */
  function csTokens(src) {
    const out = [];
    const n = src.length;
    const WS = (c) => c === 32 || c === 10 || c === 13 || c === 9 || c === 12 || c === 0;
    const DELIM = (c) => WS(c) || c === 40 || c === 41 || c === 60 || c === 62 || c === 91 || c === 93 || c === 123 || c === 125 || c === 47 || c === 37;
    let i = 0;
    while (i < n) {
      const c = src.charCodeAt(i);
      if (WS(c)) { i++; continue; }
      const s = i;
      if (c === 37) { while (i < n && src.charCodeAt(i) !== 10 && src.charCodeAt(i) !== 13) i++; continue; }
      if (c === 40) {
        let depth = 0;
        for (; i < n; i++) {
          const d = src.charCodeAt(i);
          if (d === 92) { i++; continue; }
          if (d === 40) depth++;
          else if (d === 41 && --depth === 0) { i++; break; }
        }
        out.push({ k: "str", v: src.slice(s, i), s, e: i });
        continue;
      }
      if (c === 60 && src.charCodeAt(i + 1) === 60) { i += 2; out.push({ k: "<<", v: "<<", s, e: i }); continue; }
      if (c === 62 && src.charCodeAt(i + 1) === 62) { i += 2; out.push({ k: ">>", v: ">>", s, e: i }); continue; }
      if (c === 60) { const j = src.indexOf(">", i); i = j < 0 ? n : j + 1; out.push({ k: "hex", v: src.slice(s, i), s, e: i }); continue; }
      if (c === 91 || c === 93) { i++; out.push({ k: src[s], v: src[s], s, e: i }); continue; }
      if (c === 47) { i++; while (i < n && !DELIM(src.charCodeAt(i))) i++; out.push({ k: "name", v: src.slice(s, i), s, e: i }); continue; }
      if (DELIM(c)) { i++; out.push({ k: "other", v: src[s], s, e: i }); continue; }
      while (i < n && !DELIM(src.charCodeAt(i))) i++;
      const v = src.slice(s, i);
      if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(v)) { out.push({ k: "num", v, s, e: i }); continue; }
      if (v === "BI") {
        // Inline image: skip to "EI" preceded by whitespace and followed by whitespace or the end.
        let j = src.indexOf("ID", i);
        j = j < 0 ? n : j + 3;
        for (;;) {
          const k = src.indexOf("EI", j);
          if (k < 0) { j = n; break; }
          if (WS(src.charCodeAt(k - 1)) && (k + 2 >= n || WS(src.charCodeAt(k + 2)) || DELIM(src.charCodeAt(k + 2)))) { j = k + 2; break; }
          j = k + 2;
        }
        i = j;
        out.push({ k: "inline", v: src.slice(s, i), s, e: i });
        continue;
      }
      out.push({ k: "op", v, s, e: i });
    }
    return out;
  }
  const fromLatin1 = (str) => { const b = new Uint8Array(str.length); for (let i = 0; i < str.length; i++) b[i] = str.charCodeAt(i) & 255; return b; };
  /** Calls fn(src, resources, holder) for each page content and, once each, for every form XObject it uses
     (recursively). fn returns a new string to write back, or undefined to leave it as is. */
  function eachContent(doc, page, fn, seen = new Set()) {
    const L = core().lib();
    const C = doc.context;
    const walkRes = (res) => {
      const xo = res && res.lookup(L.PDFName.of("XObject"));
      if (!(xo instanceof L.PDFDict)) return;
      for (const [, ref] of xo.entries()) {
        if (!(ref instanceof L.PDFRef) || seen.has(ref.toString())) continue;
        seen.add(ref.toString());
        const st = C.lookup(ref);
        if (!(st instanceof L.PDFStream) || st.dict.get(L.PDFName.of("Subtype"))?.toString() !== "/Form") continue;
        let src;
        try { src = latin1(streamBytes(st)); } catch (e) { continue; }
        const r = st.dict.lookup(L.PDFName.of("Resources"));
        const out = fn(src, r, st);
        if (typeof out === "string" && out !== src) {
          const ns = C.flateStream(fromLatin1(out));
          for (const [k, v] of st.dict.entries()) if (!["/Filter", "/DecodeParms", "/Length"].includes(k.toString())) ns.dict.set(k, v);
          C.assign(ref, ns);
        }
        walkRes(r);
      }
    };
    const src = pageContent(page);
    const res = page.node.Resources();
    const out = fn(src, res, page);
    if (typeof out === "string" && out !== src) page.node.set(L.PDFName.of("Contents"), C.register(C.flateStream(fromLatin1(out))));
    walkRes(res);
  }


  /** Fraction of a pdf.js text item's width taken by its first `a` characters, measured with a similar font
     (pdf.js gives only the width of the whole item). */
  let fracCanvas;
  function textFrac(it, styles, a) {
    const len = it.str.length;
    if (a <= 0) return 0;
    if (a >= len) return 1;
    fracCanvas = fracCanvas || document.createElement("canvas").getContext("2d");
    const fam = (styles && styles[it.fontName] && styles[it.fontName].fontFamily) || "sans-serif";
    fracCanvas.font = `100px ${/serif|mono/i.test(fam) ? fam : "Helvetica, Arial, sans-serif"}`;
    const full = fracCanvas.measureText(it.str).width;
    return full > 0 ? fracCanvas.measureText(it.str.slice(0, a)).width / full : a / len;
  }

  /* ---------- Box editor: rectangles placed on a page preview (redaction, fields, annotations, stamps) ---------- */
  /** Shows one page at a time in `host` with a pager. Items are {page, x, y, w, h} in fractions of the page as the
     reader sees it. opts: mode() → type to draw by dragging (or null), tap(item-less point) for click-to-place,
     paint(el, item, scale) fills an item's element, change() after any edit, ratio(item) to keep proportions. */
  function boxEditor(ctx, view, host, opts = {}) {
    const u = core();
    host.innerHTML = `<div class="page-stage box-stage" id="stage"></div>
      <div class="pager"><button class="btn icon-btn" type="button" data-p="-1" aria-label="Pagina precedente">${I.back}</button><span class="pno"></span><button class="btn icon-btn" type="button" data-p="1" aria-label="Pagina successiva" style="transform:scaleX(-1)">${I.back}</button></div>`;
    const stage = host.querySelector("#stage");
    const ed = {
      items: [], page: 1, selected: null, sizes: {},
      async show(n) {
        if (n < 1 || n > view.numPages) return;
        ed.page = n;
        const width = Math.min(820, ctx.main.clientWidth - 34);
        const pg = await view.getPage(n);
        const vp = pg.getViewport({ scale: 1, rotation: pg.rotate });
        ed.sizes[n] = { w: vp.width, h: vp.height };
        const c = opts.render ? await opts.render(n, width) : await u.renderPage(view, n, { width });
        c.style.width = width + "px";
        stage.querySelector("canvas")?.remove();
        stage.prepend(c);
        host.querySelector(".pno").textContent = `Pagina ${n} di ${view.numPages}`;
        host.querySelector('[data-p="-1"]').disabled = n === 1;
        host.querySelector('[data-p="1"]').disabled = n === view.numPages;
        ed.draw();
        opts.shown && opts.shown(n);
      },
      /** Points per displayed pixel of the current page. */
      scale() { const r = stage.getBoundingClientRect(); return r.width / (ed.sizes[ed.page]?.w || 1); },
      add(item) { ed.items.push(item); ed.selected = item; ed.draw(); ed.changed(); return item; },
      remove(item) { ed.items = ed.items.filter((x) => x !== item); if (ed.selected === item) ed.selected = null; ed.draw(); ed.changed(); },
      select(item) { ed.selected = item; ed.draw(); opts.select && opts.select(item); },
      changed() { opts.change && opts.change(); },
      draw() {
        stage.querySelectorAll(".bx").forEach((e) => e.remove());
        const sc = ed.scale();
        for (const it of ed.items.filter((x) => x.page === ed.page)) {
          const el = document.createElement("div");
          el.className = "bx" + (it === ed.selected ? " sel" : "") + (it.cls ? " " + it.cls : "");
          el.style.cssText = `left:${it.x * 100}%;top:${it.y * 100}%;width:${it.w * 100}%;height:${it.h * 100}%`;
          if (opts.paint) opts.paint(el, it, sc);
          el.insertAdjacentHTML("beforeend", `<i class="rs" aria-hidden="true"></i><button class="x" type="button" aria-label="Rimuovi">×</button>`);
          el.querySelector(".x").onclick = (e) => { e.stopPropagation(); ed.remove(it); };
          el.addEventListener("pointerdown", (e) => {
            if (e.target.closest(".x")) return;
            e.preventDefault();
            e.stopPropagation();
            const resize = !!e.target.closest(".rs");
            if (ed.selected !== it) { ed.selected = it; stage.querySelectorAll(".bx.sel").forEach((b) => b.classList.remove("sel")); el.classList.add("sel"); opts.select && opts.select(it); }
            const r = stage.getBoundingClientRect();
            const sx = e.clientX, sy = e.clientY, o = { ...it };
            el.setPointerCapture(e.pointerId);
            const ratio = opts.ratio && opts.ratio(it);
            const move = (ev) => {
              const dx = (ev.clientX - sx) / r.width, dy = (ev.clientY - sy) / r.height;
              if (resize) {
                it.w = Math.max(0.01, Math.min(1 - it.x, o.w + dx));
                it.h = ratio ? (it.w * ratio * r.width) / r.height : Math.max(0.006, Math.min(1 - it.y, o.h + dy));
              } else {
                it.x = Math.max(0, Math.min(1 - it.w, o.x + dx));
                it.y = Math.max(0, Math.min(1 - it.h, o.y + dy));
              }
              el.style.left = it.x * 100 + "%"; el.style.top = it.y * 100 + "%"; el.style.width = it.w * 100 + "%"; el.style.height = it.h * 100 + "%";
              if (resize && opts.paint) { el.querySelectorAll(":scope > :not(.rs):not(.x)").forEach((x) => x.remove()); opts.paint(el, it, ed.scale()); el.append(el.querySelector(".rs"), el.querySelector(".x")); }
            };
            const up = () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); ed.draw(); ed.changed(); };
            el.addEventListener("pointermove", move);
            el.addEventListener("pointerup", up);
            el.addEventListener("pointercancel", up);
          });
          stage.append(el);
        }
      },
    };
    host.querySelector('[data-p="-1"]').onclick = () => ed.show(ed.page - 1);
    host.querySelector('[data-p="1"]').onclick = () => ed.show(ed.page + 1);
    stage.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".bx") || e.button > 0) return;
      const r = stage.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      const type = opts.mode && opts.mode();
      if (!type) {
        if (opts.tap) { const it = opts.tap(px, py, r); if (it) ed.add({ page: ed.page, ...it }); }
        return;
      }
      e.preventDefault();
      const it = { page: ed.page, type, x: px, y: py, w: 0, h: 0, fx: false, fy: false };
      const el = document.createElement("div");
      el.className = "bx drawing";
      stage.append(el);
      stage.setPointerCapture(e.pointerId);
      const move = (ev) => {
        const qx = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)), qy = Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height));
        it.x = Math.min(px, qx); it.y = Math.min(py, qy); it.w = Math.abs(qx - px); it.h = Math.abs(qy - py);
        it.fx = qx < px; it.fy = qy < py;
        el.style.cssText = `left:${it.x * 100}%;top:${it.y * 100}%;width:${it.w * 100}%;height:${it.h * 100}%`;
      };
      const up = () => {
        stage.removeEventListener("pointermove", move); stage.removeEventListener("pointerup", up); stage.removeEventListener("pointercancel", up);
        el.remove();
        const min = opts.minSize ?? 0.012;
        if (it.w * r.width < min * r.width * 1 && it.h * r.height < min * r.width) {
          if (opts.tap) { const t = opts.tap(px, py, r); if (t) ed.add({ page: ed.page, ...t }); }
          return;
        }
        const done = opts.made ? opts.made(it, r) : it;
        if (done) ed.add(done);
      };
      stage.addEventListener("pointermove", move);
      stage.addEventListener("pointerup", up);
      stage.addEventListener("pointercancel", up);
    });
    return ed;
  }
  /** Box (fractions of the displayed page) → PDF rectangle {x, y, width, height} on a pdf-lib page. */
  function boxToPdf(page, b) {
    const g = core().geom(page);
    const a = g.toPdf(b.x * g.dw, b.y * g.dh), c = g.toPdf((b.x + b.w) * g.dw, (b.y + b.h) * g.dh);
    return { x: Math.min(a[0], c[0]), y: Math.min(a[1], c[1]), width: Math.abs(c[0] - a[0]), height: Math.abs(c[1] - a[1]) };
  }

  /* ---------- Spreadsheets ---------- */
  /** sheets: [{name, rows: [[string|number]]}] → .xlsx Blob (inline strings, no shared table). */
  async function buildXlsx(sheets) {
    const col = (i) => { let s = ""; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
    const used = new Set();
    const names = sheets.map((sh, i) => {
      let n = String(sh.name || `Foglio ${i + 1}`).replace(/[\[\]:*?\/\\]/g, " ").slice(0, 31).trim() || `Foglio ${i + 1}`;
      let k = 2; const base = n.slice(0, 27);
      while (used.has(n.toLowerCase())) n = `${base} (${k++})`;
      used.add(n.toLowerCase());
      return n;
    });
    const z = new window.JSZip();
    const ct = sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("");
    z.file("[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${ct}</Types>`);
    z.file("_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
    z.file("xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${xmlEsc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`);
    z.file("xl/_rels/workbook.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
    z.file("xl/styles.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs></styleSheet>`);
    sheets.forEach((sh, i) => {
      const widths = [];
      const rows = sh.rows.map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => {
        if (v === "" || v == null) return "";
        widths[ci] = Math.max(widths[ci] || 0, String(v).length);
        const ref = col(ci) + (ri + 1);
        return typeof v === "number" && isFinite(v) ? `<c r="${ref}"><v>${v}</v></c>` : `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xmlEsc(v)}</t></is></c>`;
      }).join("")}</row>`).join("");
      const cols = widths.length ? `<cols>${widths.map((w, ci) => `<col min="${ci + 1}" max="${ci + 1}" width="${Math.min(60, Math.max(8, (w || 0) + 2))}" customWidth="1"/>`).join("")}</cols>` : "";
      z.file(`xl/worksheets/sheet${i + 1}.xml`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${cols}<sheetData>${rows}</sheetData></worksheet>`);
    });
    return z.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }
  /** Rows → CSV text (with BOM, so Excel reads accents), separator ";" or ",". */
  function toCsv(rows, sep) {
    const cell = (v) => { const s = typeof v === "number" ? (sep === ";" ? String(v).replace(".", ",") : String(v)) : String(v ?? ""); return /["\n\r]/.test(s) || s.includes(sep) ? `"${s.replace(/"/g, '""')}"` : s; };
    return "﻿" + rows.map((r) => r.map(cell).join(sep)).join("\r\n") + "\r\n";
  }
  /** CSV text → rows. Separator detected among ; , tab when not given. */
  function parseCsv(text, sep) {
    text = text.replace(/^﻿/, "");
    if (!sep) {
      const first = text.split(/\r?\n/).slice(0, 5).join("\n");
      const count = (c) => (first.match(new RegExp(c === "\t" ? "\t" : "\\" + c, "g")) || []).length;
      sep = [";", ",", "\t"].sort((a, b) => count(b) - count(a))[0];
    }
    const rows = []; let row = [], cur = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; continue; }
      if (ch === '"') q = true;
      else if (ch === sep) { row.push(cur); cur = ""; }
      else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cur); rows.push(row); row = []; cur = ""; }
      else cur += ch;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return { rows: rows.filter((r) => r.some((c) => c.trim())), sep };
  }


  /** Deletes objects nothing points to any more (pdf-lib writes every object it holds, even orphans): after removing
     JavaScript, attachments or metadata, their data must not stay hidden in the file. Call after doc.flush(). */
  function prune(doc) {
    const L = core().lib(), C = doc.context;
    const seen = new Set();
    const stack = [C.trailerInfo.Root, C.trailerInfo.Info, C.trailerInfo.Encrypt].filter(Boolean);
    while (stack.length) {
      let v = stack.pop();
      if (v instanceof L.PDFRef) { const k = v.toString(); if (seen.has(k)) continue; seen.add(k); v = C.lookup(v); }
      if (v instanceof L.PDFStream) v = v.dict;
      if (v instanceof L.PDFDict) stack.push(...v.values());
      else if (v instanceof L.PDFArray) stack.push(...v.asArray());
    }
    for (const [ref] of C.enumerateIndirectObjects()) if (!seen.has(ref.toString())) C.delete(ref);
  }
  window.PDFACILE_KIT = { T, V, I, esc, core, tr, isEn, pageGrid, normRot, embedVisible, drawCentered, PAPER, select, fileHeader, radios, val, plural, loadSingle, isHeic, heicToJpeg, pageParagraphs, extractAll, buildDocx, previewPages, winAnsiOk, toWinAnsi, textWidth, rasterize, toGray, paperColor, isInk, wrapPage, streamBytes, filterNames, pageContent, latin1, buildXlsx, toCsv, parseCsv, xmlEsc, prune, csTokens, fromLatin1, eachContent, boxEditor, boxToPdf, textFrac };
})();
