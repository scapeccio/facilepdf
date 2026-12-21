/* FacilePDF — pdf-in-word. Loaded only in this tool's work area, after tools/common.js.
   A PDF holds no paragraphs or tables: only text placed at coordinates, lines, fills and images.
   This converter reads all of them with pdf.js and rebuilds the Word structure from the geometry:
   formatted runs (font, size, bold, italic, colour, underline, links), paragraphs with their
   indents and alignment, bordered tables, images, and the header and footer repeated on every page. */
(function () {
  const { T, core, fileHeader, plural, loadSingle, extractAll, buildDocx, previewPages, xmlEsc } = window.PDFACILE_KIT;

  /* ---------- Geometry helpers (PDF matrices, row-vector convention) ---------- */
  const ID = [1, 0, 0, 1, 0, 0];
  const mul = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]];
  const ap = (m, x, y) => [x * m[0] + y * m[2] + m[4], x * m[1] + y * m[3] + m[5]];
  const arr6 = (m) => [m[0], m[1], m[2], m[3], m[4], m[5]];
  const near = (a, b, t) => Math.abs(a - b) <= t;
  const DESC = 0.212, LINE = 1.15; // share of the font size below the baseline; natural line height
  const EMPTY = () => ({ items: [], imgs: [], tables: [], rules: [], fills: [] });

  /* ---------- Fonts ---------- */
  const SYM = /symbol|wingding|webding|dingbat|zapf/i;
  const FAMILY = { helvetica: "Arial", arial: "Arial", arimo: "Arial", liberationsans: "Arial", times: "Times New Roman", "times-roman": "Times New Roman", tinos: "Times New Roman", liberationserif: "Times New Roman", courier: "Courier New", cousine: "Courier New", liberationmono: "Courier New", carlito: "Calibri", dejavuserif: "DejaVu Serif", dejavusans: "DejaVu Sans", dejavusansmono: "DejaVu Sans Mono", caladea: "Cambria", symbol: "Symbol", zapfdingbats: "Wingdings", wingdings: "Wingdings" };
  const WORD_SYM = /^(Symbol|Wingdings( [23])?|Webdings)$/;
  function fontInfo(raw) {
    const name = String(raw || "").replace(/^[A-Z]{6}\+/, "");
    const bold = /bold|black|heavy|semibold|demibold/i.test(name);
    const italic = /italic|oblique/i.test(name);
    let fam = name.split(/[-,]/)[0].replace(/(PSMT|PS|MT|Std|Pro|LT)$/, "").replace(/(PSMT|PS|MT)$/, "");
    const low = fam.toLowerCase();
    if (FAMILY[low]) fam = FAMILY[low];
    else if (/^times/i.test(fam)) fam = "Times New Roman";
    else if (/^couriernew/i.test(fam)) fam = "Courier New";
    else fam = fam.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2").trim();
    if (/^(g_|f\d|font\d|t\d|tt\d|c\d)/i.test(fam)) fam = "";
    return { fam, bold, italic, sym: SYM.test(name) };
  }

  /* ---------- Reading one page: text runs, lines, fills, images, links ---------- */
  async function readPage(doc, n, media) {
    const pg = await doc.getPage(n);
    const [vx0, , , vy1] = pg.view;
    const W = pg.view[2] - vx0, H = vy1 - pg.view[1];
    const top = (p) => [p[0] - vx0, vy1 - p[1]];
    const O = window.pdfjsLib.OPS;
    const ol = await pg.getOperatorList();
    const tc = await pg.getTextContent();
    let annots = [];
    try { annots = await pg.getAnnotations({ intent: "display" }); } catch (e) {}
    const fonts = {};
    const fontOf = (id) => {
      if (!(id in fonts)) {
        let f = null;
        try { f = pg.commonObjs.has(id) ? pg.commonObjs.get(id) : null; } catch (e) {}
        fonts[id] = { ...fontInfo(f && f.name), scale: f && f.fontMatrix ? f.fontMatrix[0] : 0.001 };
      }
      return fonts[id];
    };

    // Walk the drawing operators keeping the graphics and text state.
    const spans = new Map(), paths = [], imgs = [];
    let g = { ctm: ID, fill: "#000000", stroke: "#000000", lw: 1, font: null, fs: 0, tc: 0, tw: 0, th: 1, lead: 0, rise: 0, mode: 0 };
    const stack = [];
    let tm = ID, tlm = ID;
    const show = (glyphs) => {
      if (!g.font || !glyphs) return;
      const f = fontOf(g.font);
      const m = mul(tm, g.ctm);
      const p0 = top(ap(m, 0, g.rise));
      let x = 0;
      for (const gl of glyphs) {
        if (typeof gl === "number") x -= (gl / 1000) * g.fs * g.th;
        else if (gl) x += ((gl.width || 0) * f.scale * g.fs + g.tc + (gl.isSpace ? g.tw : 0)) * g.th;
      }
      const p1 = top(ap(m, x, g.rise));
      const k = Math.round(p0[1]);
      if (!spans.has(k)) spans.set(k, []);
      spans.get(k).push({ x0: Math.min(p0[0], p1[0]), x1: Math.max(p0[0], p1[0]), y: p0[1], color: g.fill, mode: g.mode });
      tm = mul([1, 0, 0, 1, x, 0], tm);
    };
    const moveText = (x, y) => { tlm = mul([1, 0, 0, 1, x, y], tlm); tm = tlm; };
    const STROKE = new Set([O.stroke, O.closeStroke, O.fillStroke, O.eoFillStroke, O.closeFillStroke, O.closeEOFillStroke]);
    const FILL = new Set([O.fill, O.eoFill, O.fillStroke, O.eoFillStroke, O.closeFillStroke, O.closeEOFillStroke]);
    const fa = ol.fnArray, aa = ol.argsArray;
    for (let i = 0; i < fa.length; i++) {
      const op = fa[i], a = aa[i];
      switch (op) {
        case O.save: stack.push(g); g = { ...g }; break;
        case O.restore: if (stack.length) g = stack.pop(); break;
        case O.transform: g.ctm = mul(arr6(a), g.ctm); break;
        case O.paintFormXObjectBegin: stack.push(g); g = { ...g }; if (a[0]) g.ctm = mul(arr6(a[0]), g.ctm); break;
        case O.paintFormXObjectEnd: if (stack.length) g = stack.pop(); break;
        case O.setFillRGBColor: if (typeof a[0] === "string") g.fill = a[0]; break;
        case O.setStrokeRGBColor: if (typeof a[0] === "string") g.stroke = a[0]; break;
        case O.setLineWidth: g.lw = a[0]; break;
        case O.setFont: g.font = a[0]; g.fs = Math.abs(a[1] || 0); break;
        case O.setCharSpacing: g.tc = a[0]; break;
        case O.setWordSpacing: g.tw = a[0]; break;
        case O.setHScale: g.th = a[0] / 100; break;
        case O.setLeading: g.lead = a[0]; break;
        case O.setTextRise: g.rise = a[0]; break;
        case O.setTextRenderingMode: g.mode = a[0]; break;
        case O.beginText: tm = tlm = ID; break;
        case O.setTextMatrix: tm = tlm = arr6(a.length === 1 ? a[0] : a); break;
        case O.moveText: moveText(a[0], a[1]); break;
        case O.setLeadingMoveText: g.lead = -a[1]; moveText(a[0], a[1]); break;
        case O.nextLine: moveText(0, -g.lead); break;
        case O.showText: case O.showSpacedText: show(a[0]); break;
        case O.nextLineShowText: moveText(0, -g.lead); show(a[0]); break;
        case O.nextLineSetSpacingShowText: g.tw = a[0]; g.tc = a[1]; moveText(0, -g.lead); show(a[2]); break;
        case O.constructPath: {
          const paint = a[0], data = a[1] && a[1][0];
          if (!data || paint === O.endPath) break;
          const subs = [];
          let cur = null;
          for (let k = 0; k < data.length;) {
            const c = data[k];
            if (c === 0) { cur = { pts: [top(ap(g.ctm, data[k + 1], data[k + 2]))] }; subs.push(cur); k += 3; }
            else if (c === 1) { if (cur) cur.pts.push(top(ap(g.ctm, data[k + 1], data[k + 2]))); k += 3; }
            else if (c === 2) { if (cur) { cur.curve = true; cur.pts.push(top(ap(g.ctm, data[k + 5], data[k + 6]))); } k += 7; }
            else if (c === 3) { if (cur) { cur.curve = true; cur.pts.push(top(ap(g.ctm, data[k + 3], data[k + 4]))); } k += 5; }
            else if (c === 4) { if (cur) cur.pts.push(cur.pts[0]); k += 1; }
            else break;
          }
          const scale = Math.sqrt(Math.abs(g.ctm[0] * g.ctm[3] - g.ctm[1] * g.ctm[2])) || 1;
          paths.push({ subs, stroke: STROKE.has(paint), fill: FILL.has(paint), lw: Math.max(g.lw * scale, 0.25), sc: g.stroke, fc: g.fill });
          break;
        }
        case O.paintImageXObject: case O.paintInlineImageXObject: case O.paintImageXObjectRepeat: {
          const c = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => top(ap(g.ctm, x, y)));
          const xs = c.map((p) => p[0]), ys = c.map((p) => p[1]);
          imgs.push({ ref: a[0], inline: op === O.paintInlineImageXObject, x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys), flipX: g.ctm[0] < 0, flipY: g.ctm[3] < 0, rotated: Math.abs(g.ctm[1]) > 1e-3 || Math.abs(g.ctm[2]) > 1e-3 });
          break;
        }
      }
    }

    // Lines and boxes from the vector paths.
    const segs = [], fills = [];
    for (const p of paths) for (const s of p.subs) {
      if (s.curve || s.pts.length < 2) continue;
      const xs = s.pts.map((q) => q[0]), ys = s.pts.map((q) => q[1]);
      const bx = Math.min(...xs), by = Math.min(...ys), bw = Math.max(...xs) - bx, bh = Math.max(...ys) - by;
      const rect = s.pts.length >= 4 && s.pts.every((q, k) => k === 0 || near(q[0], s.pts[k - 1][0], 0.5) || near(q[1], s.pts[k - 1][1], 0.5));
      if (p.fill && rect) {
        if (bh <= 2.5 && bw > 2) segs.push({ h: true, a: bx, b: bx + bw, c: by + bh / 2, w: Math.max(bh, 0.25), color: p.fc });
        else if (bw <= 2.5 && bh > 2) segs.push({ h: false, a: by, b: by + bh, c: bx + bw / 2, w: Math.max(bw, 0.25), color: p.fc });
        else if (bw > 2 && bh > 2) fills.push({ x: bx, y: by, w: bw, h: bh, color: p.fc });
      }
      if (p.stroke) for (let k = 1; k < s.pts.length; k++) {
        const [x0, y0] = s.pts[k - 1], [x1, y1] = s.pts[k];
        if (near(y0, y1, 0.6) && Math.abs(x1 - x0) > 1) segs.push({ h: true, a: Math.min(x0, x1), b: Math.max(x0, x1), c: (y0 + y1) / 2, w: p.lw, color: p.sc });
        else if (near(x0, x1, 0.6) && Math.abs(y1 - y0) > 1) segs.push({ h: false, a: Math.min(y0, y1), b: Math.max(y0, y1), c: (x0 + x1) / 2, w: p.lw, color: p.sc });
      }
    }

    // Text items, with the colour and render mode of the drawing operation that wrote them.
    const items = [];
    for (const it of tc.items) {
      if (!it.str || !it.str.trim()) continue;
      const t = it.transform;
      if (Math.abs(t[1]) > 0.2 * Math.abs(t[0]) || t[0] <= 0) continue; // rotated or mirrored text
      const [x, y] = top([t[4], t[5]]);
      const size = Math.hypot(t[2], t[3]) || it.height || 10;
      const f = fontOf(it.fontName);
      let sp = null, best = 1e9;
      for (let k = Math.round(y) - 3; k <= Math.round(y) + 3; k++) for (const s of spans.get(k) || []) {
        if (!near(s.y, y, size * 0.4)) continue;
        const d = x < s.x0 - 0.5 || x > s.x1 + 0.5 ? 1e6 : Math.abs(s.x0 - x);
        if (d < best) { best = d; sp = s; }
      }
      const mode = sp ? sp.mode : 0;
      items.push({ x, y, w: it.width || 0, size, str: it.str, fam: f.fam, bold: f.bold || mode === 2, italic: f.italic || t[2] > 0.12 * Math.abs(t[3]), sym: f.sym, color: sp ? sp.color : "#000000", invisible: mode === 3 || mode === 7 });
    }
    const links = annots.filter((a) => a.subtype === "Link" && a.url && a.rect).map((a) => { const p0 = top([a.rect[0], a.rect[1]]), p1 = top([a.rect[2], a.rect[3]]); return { x0: Math.min(p0[0], p1[0]), x1: Math.max(p0[0], p1[0]), y0: Math.min(p0[1], p1[1]), y1: Math.max(p0[1], p1[1]), url: a.url }; });
    for (const it of items) { const l = links.find((k) => it.x + 1 >= k.x0 && it.x + 1 <= k.x1 && it.y - it.size * 0.3 >= k.y0 - 2 && it.y - it.size * 0.3 <= k.y1 + 2); if (l) it.link = l.url; }

    // A page that is one big picture with invisible text on it is a scan with OCR: keep the text, drop the picture.
    const scan = imgs.some((im) => im.w * im.h > W * H * 0.7) && items.some((i) => i.invisible);
    const keep = [];
    for (const im of imgs) {
      if (im.w < 4 || im.h < 4) continue;
      if (im.w * im.h > W * H * 0.7 && items.length) continue;
      im.media = await imageMedia(pg, im, media);
      if (im.media) keep.push(im);
    }
    const visible = scan ? items : items.filter((i) => !i.invisible);
    pg.cleanup();
    return { W, H, items: visible, segs, fills, imgs: keep };
  }

  /* ---------- Images: pdf.js decoded data → PNG/JPEG for the Word file ---------- */
  async function imageMedia(pg, im, media) {
    const key = im.inline ? null : im.ref + (im.flipX ? "x" : "") + (im.flipY ? "y" : "");
    if (key && media.byKey.has(key)) return media.byKey.get(key);
    let obj = im.inline ? im.ref : null;
    if (!obj) {
      const store = String(im.ref).startsWith("g_") ? pg.commonObjs : pg.objs;
      obj = await new Promise((res) => { const t = setTimeout(() => res(null), 4000); try { store.get(im.ref, (o) => { clearTimeout(t); res(o); }); } catch (e) { clearTimeout(t); res(null); } });
    }
    if (!obj || !obj.width || !obj.height) return null;
    const w = obj.width, h = obj.height;
    const k = Math.min(1, Math.sqrt(12e6 / (w * h)));
    const cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k));
    const c = document.createElement("canvas");
    c.width = cw; c.height = ch;
    const x = c.getContext("2d");
    if (im.flipX || im.flipY) { x.translate(im.flipX ? cw : 0, im.flipY ? ch : 0); x.scale(im.flipX ? -1 : 1, im.flipY ? -1 : 1); }
    try {
      if (obj.bitmap) x.drawImage(obj.bitmap, 0, 0, cw, ch);
      else if (obj.data) {
        const id = new ImageData(w, h), d = id.data, s = obj.data;
        if (obj.kind === 3) d.set(s.subarray(0, w * h * 4));
        else if (obj.kind === 2) for (let p = 0, q = 0; p < w * h; p++, q += 3) { d[p * 4] = s[q]; d[p * 4 + 1] = s[q + 1]; d[p * 4 + 2] = s[q + 2]; d[p * 4 + 3] = 255; }
        else if (obj.kind === 1) { const row = (w + 7) >> 3; for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) { const v = s[yy * row + (xx >> 3)] & (128 >> (xx & 7)) ? 255 : 0; const o = (yy * w + xx) * 4; d[o] = d[o + 1] = d[o + 2] = v; d[o + 3] = 255; } }
        else return null;
        const tmp = document.createElement("canvas"); tmp.width = w; tmp.height = h; tmp.getContext("2d").putImageData(id, 0, 0);
        x.drawImage(tmp, 0, 0, cw, ch);
      } else return null;
    } catch (e) { return null; }
    const big = cw * ch > 400000;
    if (big) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = "destination-over"; x.fillStyle = "#fff"; x.fillRect(0, 0, cw, ch); }
    const blob = await new Promise((r) => c.toBlob(r, big ? "image/jpeg" : "image/png", 0.88));
    if (!blob) return null;
    // The same picture drawn on several pages goes into the Word file once.
    const buf = new Uint8Array(await blob.arrayBuffer());
    let hsh = 2166136261;
    for (let i = 0; i < buf.length; i++) hsh = Math.imul(hsh ^ buf[i], 16777619);
    const hk = buf.length + ":" + (hsh >>> 0);
    if (media.byHash.has(hk)) { if (key) media.byKey.set(key, media.byHash.get(hk)); return media.byHash.get(hk); }
    const m = { name: `image${media.list.length + 1}.${big ? "jpeg" : "png"}`, blob };
    media.list.push(m);
    media.byHash.set(hk, m);
    if (key) media.byKey.set(key, m);
    return m;
  }

  /* ---------- Segments: merge, tables, underlines, rules ---------- */
  function mergeSegs(segs) {
    const out = [];
    for (const h of [true, false]) {
      const list = segs.filter((s) => s.h === h).sort((p, q) => p.c - q.c || p.a - q.a);
      for (const s of list) {
        const m = out.find((o) => o.h === h && near(o.c, s.c, 1.2) && s.a <= o.b + 1.5 && s.b >= o.a - 1.5);
        if (m) { m.a = Math.min(m.a, s.a); m.b = Math.max(m.b, s.b); m.w = Math.max(m.w, s.w); }
        else out.push({ ...s });
      }
    }
    return out;
  }
  const touches = (h, v, t = 2.5) => v.c >= h.a - t && v.c <= h.b + t && h.c >= v.a - t && h.c <= v.b + t;
  function components(segs) {
    const par = segs.map((_, i) => i);
    const find = (i) => (par[i] === i ? i : (par[i] = find(par[i])));
    for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
      const a = segs[i], b = segs[j];
      if (a.h !== b.h && touches(a.h ? a : b, a.h ? b : a)) par[find(i)] = find(j);
    }
    const g = new Map();
    segs.forEach((s, i) => { const r = find(i); if (!g.has(r)) g.set(r, []); g.get(r).push(s); });
    return [...g.values()];
  }
  const cluster = (vals, t = 2) => { const s = [...vals].sort((a, b) => a - b), out = []; for (const v of s) { const l = out[out.length - 1]; if (l && v - l[l.length - 1] <= t) l.push(v); else out.push([v]); } return out.map((c) => c.reduce((a, b) => a + b, 0) / c.length); };
  // The segment drawing an edge, if segments on that line cover most of it.
  const cover = (list, c, a, b) => { let len = 0, seg = null; for (const s of list) if (near(s.c, c, 2.2)) { const o = Math.min(b, s.b) - Math.max(a, s.a); if (o > 0) { len += o; seg = seg || s; } } return len >= (b - a) * 0.7 ? seg : null; };

  function buildTable(comp, fills) {
    const H = comp.filter((s) => s.h), V = comp.filter((s) => !s.h);
    const xs = cluster(V.map((s) => s.c)), ys = cluster(H.map((s) => s.c));
    if (xs.length < 2 || ys.length < 2 || xs[xs.length - 1] - xs[0] < 8 || ys[ys.length - 1] - ys[0] < 6) return null;
    const R = ys.length - 1, C = xs.length - 1;
    const hEdge = (i, c) => cover(H, ys[i], xs[c], xs[c + 1]);
    const vEdge = (j, r) => cover(V, xs[j], ys[r], ys[r + 1]);
    const par = Array.from({ length: R * C }, (_, i) => i);
    const find = (i) => (par[i] === i ? i : (par[i] = find(par[i])));
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      if (c + 1 < C && !vEdge(c + 1, r)) par[find(r * C + c)] = find(r * C + c + 1);
      if (r + 1 < R && !hEdge(r + 1, c)) par[find(r * C + c)] = find((r + 1) * C + c);
    }
    const groups = new Map();
    for (let i = 0; i < R * C; i++) { const k = find(i); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(i); }
    const cells = [];
    for (const g of groups.values()) {
      const rs = g.map((i) => Math.floor(i / C)), cs = g.map((i) => i % C);
      const r0 = Math.min(...rs), r1 = Math.max(...rs), c0 = Math.min(...cs), c1 = Math.max(...cs);
      if (g.length === (r1 - r0 + 1) * (c1 - c0 + 1)) cells.push({ r0, r1, c0, c1 });
      else for (const i of g) cells.push({ r0: Math.floor(i / C), r1: Math.floor(i / C), c0: i % C, c1: i % C });
    }
    for (const cl of cells) {
      cl.x0 = xs[cl.c0]; cl.x1 = xs[cl.c1 + 1]; cl.y0 = ys[cl.r0]; cl.y1 = ys[cl.r1 + 1];
      cl.top = hEdge(cl.r0, cl.c0); cl.bottom = hEdge(cl.r1 + 1, cl.c0); cl.left = vEdge(cl.c0, cl.r0); cl.right = vEdge(cl.c1 + 1, cl.r0);
      const f = fills.find((f) => f.x <= cl.x0 + 2 && f.x + f.w >= cl.x1 - 2 && f.y <= cl.y0 + 2 && f.y + f.h >= cl.y1 - 2 && !/^#f{6}$/i.test(f.color));
      if (f) cl.shade = f.color;
      cl.items = []; cl.imgs = [];
    }
    return { xs, ys, cells, x0: xs[0], x1: xs[C], y0: ys[0], y1: ys[R] };
  }

  /* ---------- Text lines ---------- */
  const BULLET = /^[•·▪■□◦○●◆◇►▶➢➤✓✔–\-*\uf000-\uf0ff]$/;
  function toLines(items) {
    const lines = [];
    for (const it of [...items].sort((a, b) => a.y - b.y || a.x - b.x)) {
      let line = null;
      for (let i = lines.length - 1; i >= Math.max(0, lines.length - 8); i--) if (near(lines[i].y, it.y, Math.min(lines[i].size, it.size) * 0.45)) { line = lines[i]; break; }
      if (!line) { line = { y: it.y, size: it.size, parts: [] }; lines.push(line); }
      line.parts.push(it);
      if (it.size > line.size) { line.size = it.size; line.y = it.y; }
    }
    lines.sort((a, b) => a.y - b.y);
    for (const l of lines) {
      l.parts.sort((a, b) => a.x - b.x);
      // Split the line where a wide gap leaves a column (label and value, tab-aligned text).
      l.segs = [];
      let cur = null, end = null;
      for (const p of l.parts) {
        const gap = end === null ? 0 : p.x - end;
        if (!cur || gap > Math.max(1.6 * l.size, 14)) { cur = { x0: p.x, parts: [] }; l.segs.push(cur); }
        else if (gap > p.size * 0.12 && !/\s$/.test(cur.parts[cur.parts.length - 1].str) && !/^\s/.test(p.str)) cur.parts.push({ ...cur.parts[cur.parts.length - 1], str: " ", x: end, w: 0, space: true, field: null });
        cur.parts.push(p);
        end = Math.max(end === null ? -1e9 : end, p.x + p.w);
        cur.x1 = end;
      }
      // A bullet or a short label ("1.", "a)") followed by a gap opens a list item with a hanging indent.
      const f = l.segs[0], first = f.parts.map((p) => p.str).join("").trim();
      if (l.segs.length > 1 && (BULLET.test(first) || (/^(\(?[0-9a-zA-Z]{1,3}[.)]|[ivxIVX]{1,4}\.)$/.test(first) && l.segs[1].x0 - f.x1 < 40))) { l.label = f; l.segs = l.segs.slice(1); }
      else if (f.parts.length > 1 && BULLET.test(f.parts[0].str.trim()) && (f.parts.find((q, k) => k > 0 && !q.space) || f.parts[1]).x - (f.parts[0].x + f.parts[0].w) > l.size * 0.3) {
        l.label = { x0: f.parts[0].x, x1: f.parts[0].x + f.parts[0].w, parts: [f.parts[0]] };
        f.parts = f.parts.slice(1);
        if (f.parts[0].space) f.parts = f.parts.slice(1);
        f.x0 = f.parts[0].x;
      }
      l.x0 = (l.label || l.segs[0]).x0;
      l.tx = l.segs[0].x0;
      l.x1 = l.segs[l.segs.length - 1].x1;
      l.text = l.segs.map((s) => s.parts.map((p) => p.str).join("")).join(" ");
    }
    return lines;
  }

  /* Lines → paragraphs, within a region whose margins are L and R. */
  function toParas(lines, L, R) {
    const firstWord = (l) => { const p = l.segs[0].parts[0]; const word = p.str.trim().split(/\s/)[0] || ""; return p.str.length ? (p.w / p.str.length) * (word.length + 1) : l.size * 2; };
    // Right edge of the block each line belongs to: lines that start together, one under the other.
    const right = lines.map((l, i) => {
      let r = l.x1;
      for (const d of [-1, 1]) for (let j = i + d, prev = l; j >= 0 && j < lines.length; j += d) {
        const m = lines[j];
        if (Math.abs(m.y - prev.y) > 1.8 * Math.max(m.size, prev.size) || !near(m.tx, l.tx, 3) || m.segs.length > 1) break;
        r = Math.max(r, m.x1); prev = m;
      }
      return r;
    });
    const paras = [];
    let p = null;
    lines.forEach((l, i) => {
      const a = p && p.lines[p.lines.length - 1];
      const gap = a ? l.y - a.y : 0;
      const ok = a && a.segs.length === 1 && l.segs.length === 1 && !l.label && near(l.size, a.size, 1) &&
        gap >= 0.8 * a.size && gap <= 1.75 * a.size && (p.lines.length < 2 || near(gap, p.pitch, 0.25 * a.size)) &&
        (p.lines.length === 1 ? (l.x0 <= a.tx + 2 && l.x0 >= a.x0 - 2) || (a.label && near(l.x0, a.tx, 3)) || (l.x0 < a.x0 && a.x0 - l.x0 <= 40 && !a.label && l.x1 >= a.x1 - 2 && !near((l.x0 + l.x1) / 2, (a.x0 + a.x1) / 2, 3)) : near(l.x0, p.restX, 2.5)) &&
        a.x1 + firstWord(l) > Math.max(right[i - 1], right[i]) - 0.5;
      if (ok) { p.lines.push(l); p.pitch = p.pitch || gap; p.restX = p.restX ?? l.x0; p.right = Math.max(p.right, right[i]); }
      else { p = { lines: [l], right: right[i] }; paras.push(p); }
    });
    for (const q of paras) {
      const ls = q.lines, f = ls[0], n = ls.length;
      q.size = Math.max(...ls.map((l) => l.size));
      q.firstX = f.x0; q.restX = q.restX ?? (f.label ? f.tx : f.x0);
      q.lh = n > 1 ? q.pitch : LINE * q.size;
      q.top = f.y - (q.lh - DESC * q.size);
      // Room left after the widest line: less than the first word of a following line, or that word would have fitted.
      q.slack = n > 1 ? Math.max(0.3, Math.min(4, Math.min(...ls.slice(1).map(firstWord)) * 0.6)) : 0;
      q.bottom = ls[n - 1].y + DESC * q.size;
      const center = (L + R) / 2;
      // Justified: every line but the last ends at the same edge (with two lines, only if that edge is the margin).
      if (n > 1 && ls.slice(0, -1).every((l) => near(l.x1, q.right, 1.5)) && (n > 2 || near(q.right, R, 4))) q.align = "both";
      else if (ls.every((l) => near((l.x0 + l.x1) / 2, center, 4)) && f.x0 - L > 15) q.align = "center";
      else if (ls.every((l) => near(l.x1, R, 4)) && f.x0 - L > (R - L) * 0.3) q.align = "right";
      else q.align = "left";
    }
    return paras;
  }

  /* ---------- Word XML ---------- */
  const tw = (pt) => Math.round(pt * 20);
  const emu = (pt) => Math.round(pt * 12700);
  const hex = (c) => String(c || "#000000").replace("#", "").toUpperCase().slice(0, 6);
  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
  const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/";

  class Part {
    constructor(ctx) { this.ctx = ctx; this.rels = []; }
    rel(type, target, external) {
      const f = this.rels.find((r) => r.type === type && r.target === target);
      if (f) return f.id;
      const id = "rId" + (this.rels.length + 10);
      this.rels.push({ id, type, target, external });
      return id;
    }
    relsXml() { return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${this.rels.map((r) => `<Relationship Id="${r.id}" Type="${REL}${r.type}" Target="${xmlEsc(r.target)}"${r.external ? ' TargetMode="External"' : ""}/>`).join("")}</Relationships>`; }
  }

  function runXml(r, def) {
    let pr = "";
    if (r.fam && r.fam !== def.fam) pr += `<w:rFonts w:ascii="${xmlEsc(r.fam)}" w:hAnsi="${xmlEsc(r.fam)}" w:cs="${xmlEsc(r.fam)}" w:eastAsia="${xmlEsc(r.fam)}"/>`;
    if (r.bold) pr += "<w:b/><w:bCs/>";
    if (r.italic) pr += "<w:i/><w:iCs/>";
    if (hex(r.color) !== "000000") pr += `<w:color w:val="${hex(r.color)}"/>`;
    const sz = Math.round(r.size * 2);
    if (sz !== def.sz) pr += `<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/>`;
    if (r.underline) pr += '<w:u w:val="single"/>';
    pr = pr ? `<w:rPr>${pr}</w:rPr>` : "";
    if (r.field) return `<w:fldSimple w:instr=" ${r.field} "><w:r>${pr}<w:t>${xmlEsc(r.text)}</w:t></w:r></w:fldSimple>`;
    if (r.tab) return `<w:r>${pr}<w:tab/></w:r>`;
    // Symbol fonts write their glyphs in the private-use area: Word shows them with <w:sym>.
    let out = "", buf = "";
    const flush = () => { if (buf) out += `<w:r>${pr}<w:t xml:space="preserve">${xmlEsc(buf)}</w:t></w:r>`; buf = ""; };
    for (const ch of r.text) {
      const c = ch.codePointAt(0);
      if (c >= 0xf000 && c <= 0xf0ff) {
        flush();
        if (r.sym) out += `<w:r>${pr}<w:sym w:font="${WORD_SYM.test(r.fam) ? r.fam : "Symbol"}" w:char="${c.toString(16).toUpperCase()}"/></w:r>`;
        else buf += "•";
      } else buf += ch;
    }
    flush();
    return out;
  }

  /* Text parts of one line segment → runs, joining those with the same formatting. */
  const KEYS = ["fam", "bold", "italic", "color", "size", "underline", "link", "sym"];
  function runsOf(parts) {
    const runs = [];
    for (const p of parts) {
      const st = { fam: p.fam, bold: p.bold, italic: p.italic, color: p.color, size: Math.round(p.size * 2) / 2, underline: !!p.underline, sym: p.sym, link: p.link, field: p.field };
      const l = runs[runs.length - 1];
      if (l && !p.field && !l.field && !l.tab && (p.space || KEYS.every((k) => l[k] === st[k]))) l.text += p.str;
      else runs.push({ ...st, text: p.str });
    }
    return runs;
  }

  function runsXml(runs, part, def) {
    let out = "", i = 0;
    while (i < runs.length) {
      const link = runs[i].link;
      let j = i;
      while (j < runs.length && runs[j].link === link) j++;
      const inner = runs.slice(i, j).map((r) => runXml(r, def)).join("");
      out += link ? `<w:hyperlink r:id="${part.rel("hyperlink", link, true)}" w:history="1">${inner}</w:hyperlink>` : inner;
      i = j;
    }
    return out;
  }

  function drawingXml(im, part, anchor) {
    const id = ++part.ctx.docPr;
    const rid = part.rel("image", "media/" + im.media.name);
    const cx = emu(im.w), cy = emu(im.h);
    const graphic = `<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="${im.media.name}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic>`;
    if (!anchor) return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="Immagine ${id}"/><wp:cNvGraphicFramePr/>${graphic}</wp:inline></w:drawing></w:r>`;
    return `<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="${id}" behindDoc="${anchor.behind ? 1 : 0}" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>${emu(im.x)}</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>${emu(im.y)}</wp:posOffset></wp:positionV><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="${id}" name="Immagine ${id}"/><wp:cNvGraphicFramePr/>${graphic}</wp:anchor></w:drawing></w:r>`;
  }

  const pPr = (o) => {
    let s = "";
    if (o.keep) s += "<w:keepNext/>";
    if (o.pageBreak) s += "<w:pageBreakBefore/>";
    s += '<w:widowControl w:val="0"/>';
    if (o.border) s += `<w:pBdr><w:bottom w:val="single" w:sz="${Math.max(2, Math.min(96, Math.round(o.border.w * 8)))}" w:space="0" w:color="${hex(o.border.color)}"/></w:pBdr>`;
    if (o.shade) s += `<w:shd w:val="clear" w:color="auto" w:fill="${hex(o.shade)}"/>`;
    if (o.tabs && o.tabs.length) s += `<w:tabs>${o.tabs.map((t) => `<w:tab w:val="left" w:pos="${tw(t)}"/>`).join("")}</w:tabs>`;
    s += `<w:spacing w:before="${Math.max(0, tw(o.before || 0))}" w:after="0" w:line="${o.line ? Math.max(20, tw(o.line)) : 240}" w:lineRule="${o.line ? o.rule || "atLeast" : "auto"}"/>`;
    if (o.left || o.right || o.first) s += `<w:ind w:left="${tw(o.left || 0)}" w:right="${tw(o.right || 0)}"${o.first > 0.5 ? ` w:firstLine="${tw(o.first)}"` : o.first < -0.5 ? ` w:hanging="${tw(-o.first)}"` : ""}/>`;
    if (o.align && o.align !== "left") s += `<w:jc w:val="${o.align}"/>`;
    if (o.outline !== undefined) s += `<w:outlineLvl w:val="${o.outline}"/>`;
    if (o.tiny) s += '<w:rPr><w:sz w:val="2"/><w:szCs w:val="2"/></w:rPr>';
    return `<w:pPr>${s}</w:pPr>`;
  };
  const spacer = (h, o = {}) => `<w:p>${pPr({ ...o, line: Math.max(1, h), rule: "exact", tiny: true })}</w:p>`;
  const colBreak = () => `<w:p>${pPr({ line: 1, rule: "exact", tiny: true })}<w:r><w:br w:type="column"/></w:r></w:p>`;
  const sectBreak = (sect) => `<w:p><w:pPr><w:widowControl w:val="0"/><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/><w:rPr><w:sz w:val="2"/></w:rPr>${sect}</w:pPr></w:p>`;

  /* ---------- Columns: a vertical gap no text crosses, with full lines of text on both sides ---------- */
  function findGutter(items, L, R) {
    if (items.length < 16) return null;
    const a = Math.floor(L + (R - L) * 0.25), b = Math.ceil(L + (R - L) * 0.75);
    if (b <= a) return null;
    const cov = new Int32Array(b - a + 1);
    for (const it of items) for (let x = Math.max(a, Math.floor(it.x)); x <= Math.min(b, Math.ceil(it.x + it.w)); x++) cov[x - a]++;
    const lim = Math.max(1, Math.round(items.length * 0.03));
    let best = null;
    for (let i = 0; i <= b - a;) {
      if (cov[i] > lim) { i++; continue; }
      let j = i;
      while (j + 1 <= b - a && cov[j + 1] <= lim) j++;
      if (!best || j - i > best[1] - best[0]) best = [i, j];
      i = j + 1;
    }
    if (!best || best[1] - best[0] < 6) return null;
    const m0 = a + best[0], m1 = a + best[1];
    const ll = toLines(items.filter((it) => it.x + it.w <= m0 + 1)), rl = toLines(items.filter((it) => it.x >= m1 - 1));
    if (ll.length < 8 || rl.length < 8) return null;
    const g0 = Math.max(...ll.map((l) => l.x1)), g1 = Math.min(...rl.map((l) => l.x0));
    const l0 = Math.min(...ll.map((l) => l.x0)), r1 = Math.max(...rl.map((l) => l.x1));
    const med = (v) => [...v].sort((x, y) => x - y)[Math.floor(v.length / 2)];
    if (med(ll.map((l) => l.x1 - l.x0)) < 0.6 * (g0 - l0) || med(rl.map((l) => l.x1 - l.x0)) < 0.6 * (r1 - g1)) return null;
    const ov = Math.min(ll[ll.length - 1].y, rl[rl.length - 1].y) - Math.max(ll[0].y, rl[0].y);
    if (ov < 0.3 * Math.min(ll[ll.length - 1].y - ll[0].y, rl[rl.length - 1].y - rl[0].y)) return null;
    return { g0: g0 + 0.5, g1: g1 - 0.5 };
  }

  /* A page body: bands of full-width content and bands in two columns (Word sections with columns). */
  function bodyXml_(reg, part, opts) {
    const g = opts.sect && findGutter(reg.items, opts.L, opts.R);
    if (!g) return flowXml(reg, part, opts).xml;
    const side = (x0, x1) => (x1 <= g.g0 + 1 ? "L" : x0 >= g.g1 - 1 ? "R" : "S");
    const els = [];
    for (const l of toLines(reg.items)) {
      const top = l.y - l.size, bottom = l.y + DESC * l.size;
      if (l.parts.some((p) => side(p.x, p.x + p.w) === "S")) { els.push({ side: "S", top, bottom, items: l.parts }); continue; }
      for (const sd of ["L", "R"]) { const ps = l.parts.filter((p) => side(p.x, p.x + p.w) === sd); if (ps.length) els.push({ side: sd, top, bottom, items: ps }); }
    }
    for (const t of reg.tables || []) els.push({ side: side(t.x0, t.x1), top: t.y0, bottom: t.y1, tables: [t] });
    for (const im of reg.imgs || []) els.push({ side: side(im.x, im.x + im.w), top: im.y, bottom: im.y + im.h, imgs: [im] });
    for (const r of reg.rules || []) els.push({ side: side(r.a, r.b), top: r.c, bottom: r.c, rules: [r] });
    els.sort((x, y) => x.top - y.top);
    const bands = [];
    for (const e of els) {
      const kind = e.side === "S" ? "full" : "cols";
      let b = bands[bands.length - 1];
      if (!b || b.kind !== kind) { b = { kind, els: [] }; bands.push(b); }
      b.els.push(e);
    }
    const sub = (list) => { const z = EMPTY(); for (const e of list) { z.items.push(...(e.items || [])); z.tables.push(...(e.tables || [])); z.imgs.push(...(e.imgs || [])); z.rules.push(...(e.rules || [])); } z.fills = reg.fills; return z; };
    let xml = "", prev = opts.start, first = true, single = true;
    for (const b of bands) {
      const L2 = b.els.filter((e) => e.side === "L"), R2 = b.els.filter((e) => e.side === "R");
      const o = { ...opts, pageBreak: first && opts.pageBreak, pageStart: first ? opts.pageStart : false, start: prev };
      if (b.kind === "full" || !L2.length || !R2.length) {
        if (!single) { xml += sectBreak(opts.sect.next(g)); single = true; }
        const r = flowXml(sub(b.els), part, o);
        xml += r.xml; prev = r.bottom;
      } else {
        if (single && (xml || opts.sect.used)) xml += sectBreak(opts.sect.next(null));
        else if (!single) xml += sectBreak(opts.sect.next(g));
        single = false;
        const top = prev ?? Math.min(...b.els.map((e) => e.top)) - 12;
        const l = flowXml(sub(L2), part, { ...o, R: g.g0, start: top, pageStart: true });
        const r = flowXml(sub(R2), part, { ...opts, L: g.g1, start: top, pageStart: true, pageBreak: false });
        xml += l.xml + colBreak() + r.xml;
        prev = Math.max(l.bottom, r.bottom);
      }
      first = false;
    }
    if (!single) xml += sectBreak(opts.sect.next(g));
    return xml;
  }

  /* ---------- One region (page body, header, footer, table cell) → Word XML ---------- */
  function flowXml(reg, part, opts) {
    const { L, R, def } = opts;
    const blocks = [];
    for (const t of reg.tables || []) blocks.push({ kind: "table", top: t.y0, bottom: t.y1, t });
    for (const r of reg.rules || []) blocks.push({ kind: "rule", top: r.c - r.w / 2, bottom: r.c + r.w / 2, r });
    const lines = toLines(reg.items);
    const anchored = [];
    for (const im of reg.imgs || []) {
      const beside = lines.some((l) => l.y > im.y && l.y - l.size < im.y + im.h && (l.x1 < im.x || l.x0 > im.x + im.w)) || (reg.tables || []).some((t) => t.y0 < im.y + im.h && t.y1 > im.y);
      const over = lines.some((l) => l.y > im.y && l.y - l.size < im.y + im.h && l.x1 > im.x && l.x0 < im.x + im.w);
      if (opts.cell || (!beside && !over && !im.rotated)) blocks.push({ kind: "img", top: im.y, bottom: im.y + im.h, im });
      else anchored.push({ im, behind: over });
    }
    for (const p of toParas(lines, L, R)) blocks.push({ kind: "para", top: p.top, bottom: p.bottom, p });
    blocks.sort((a, b) => a.top - b.top);
    let xml = "", prev = opts.start ?? (blocks.length ? blocks[0].top - 12 : 0), first = true, anchorDone = false;
    const brk = () => { const b = first && opts.pageBreak; first = false; return b; };
    const anchors = () => { if (anchorDone || !anchored.length) return ""; anchorDone = true; return anchored.map((a) => drawingXml(a.im, part, a)).join(""); };
    for (const b of blocks) {
      let gap = b.top - prev;
      if (first && opts.pageStart && b.kind !== "table") { xml += spacer(Math.max(1, gap), { pageBreak: brk() }); gap = 0; }
      if (b.kind === "table") {
        if (!opts.cell) xml += spacer(Math.max(1, gap), { pageBreak: brk() });
        xml += tableXml(b.t, part, opts);
        prev = b.bottom;
        continue;
      }
      if (b.kind === "rule") {
        const r = b.r;
        xml += `<w:p>${pPr({ pageBreak: brk(), line: Math.max(1, b.bottom - prev), rule: "exact", tiny: true, left: r.a - L, right: R - r.b, border: r })}${anchors()}</w:p>`;
        prev = b.bottom;
        continue;
      }
      if (b.kind === "img") {
        const im = b.im;
        xml += `<w:p>${pPr({ pageBreak: brk(), before: gap, left: im.x - L, right: Math.min(0, R - (im.x + im.w)), tiny: true })}${anchors()}${drawingXml(im, part)}</w:p>`;
        prev = b.bottom;
        continue;
      }
      const p = b.p, ls = p.lines, f = ls[0];
      const one = ls.length === 1;
      const right = p.align === "center" || p.align === "right" ? 0 : one ? Math.min(0, R - f.x1 - 2) : R - p.right - (p.align === "both" ? 0 : p.slack);
      const tabs = [];
      const runs = [];
      if (f.label) runs.push(...runsOf(f.label.parts), { tab: true, size: p.size, text: "" });
      ls.forEach((l, k) => {
        l.segs.forEach((s, j) => {
          if (j > 0) { runs.push({ tab: true, size: p.size, text: "" }); tabs.push(s.x0 - L); }
          runs.push(...runsOf(s.parts));
        });
        if (k < ls.length - 1) {
          const last = runs[runs.length - 1], nx = ls[k + 1].segs[0].parts[0].str;
          if (/[a-zàèéìòù]-$/i.test(last.text) && /^[a-zàèéìòù]/.test(nx)) last.text = last.text.slice(0, -1);
          else if (!/\s$/.test(last.text)) last.text += " ";
        }
      });
      const heading = !opts.cell && p.size >= def.sz / 2 * 1.3 && one && f.text.length < 120 ? 0 : undefined;
      let left = p.restX - L, rgt = right, firstInd = f.label ? -(p.restX - f.x0) : p.firstX - p.restX;
      const cy = (p.top + p.bottom) / 2, fl = (reg.fills || []).find((q) => cy > q.y && cy < q.y + q.h && f.x0 >= q.x - 1 && f.x1 <= q.x + q.w + 1);
      if (fl && p.align === "left") { firstInd += left - (fl.x - L); left = fl.x - L; rgt = R - (fl.x + fl.w); }
      xml += `<w:p>${pPr({ pageBreak: brk(), before: gap, line: one ? 0 : p.lh, left, right: rgt, first: firstInd, align: p.align, tabs, outline: heading, keep: heading === 0, shade: fl && fl.color })}${anchors()}${runsXml(runs, part, def)}</w:p>`;
      prev = b.bottom;
    }
    if (anchored.length && !anchorDone) xml += `<w:p>${pPr({ pageBreak: brk(), line: 1, rule: "exact", tiny: true })}${anchors()}</w:p>`;
    if (!xml && opts.pageBreak) xml = spacer(1, { pageBreak: true });
    return { xml, bottom: prev };
  }

  function tableXml(t, part, opts) {
    const C = t.xs.length - 1, R = t.ys.length - 1;
    const PAD = 2;
    const bd = (side, s) => s ? `<w:${side} w:val="single" w:sz="${Math.max(2, Math.min(96, Math.round(s.w * 8)))}" w:space="0" w:color="${hex(s.color)}"/>` : `<w:${side} w:val="nil"/>`;
    let x = `<w:tbl><w:tblPr><w:tblW w:w="${tw(t.x1 - t.x0)}" w:type="dxa"/><w:tblInd w:w="${tw(t.x0 - opts.L)}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="${tw(PAD)}" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="${tw(PAD)}" w:type="dxa"/></w:tblCellMar><w:tblLook w:val="0000"/></w:tblPr><w:tblGrid>`;
    for (let c = 0; c < C; c++) x += `<w:gridCol w:w="${tw(t.xs[c + 1] - t.xs[c])}"/>`;
    x += "</w:tblGrid>";
    const at = (r, c) => t.cells.find((cl) => r >= cl.r0 && r <= cl.r1 && c >= cl.c0 && c <= cl.c1);
    for (let r = 0; r < R; r++) {
      x += `<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="${tw(t.ys[r + 1] - t.ys[r])}" w:hRule="atLeast"/></w:trPr>`;
      for (let c = 0; c < C;) {
        const cl = at(r, c) || { r0: r, r1: r, c0: c, c1: c, x0: t.xs[c], x1: t.xs[c + 1], items: [], imgs: [] };
        const span = cl.c1 - cl.c0 + 1;
        const vm = cl.r1 > cl.r0 ? (r === cl.r0 ? '<w:vMerge w:val="restart"/>' : "<w:vMerge/>") : "";
        let content = "", va = "top";
        if (r === cl.r0) {
          const paras = toParas(toLines(cl.items), cl.x0 + PAD, cl.x1 - PAD);
          if (paras.length || cl.imgs.length) {
            const tops = paras.map((p) => p.top).concat(cl.imgs.map((i) => i.y)), bots = paras.map((p) => p.bottom).concat(cl.imgs.map((i) => i.y + i.h));
            const tg = Math.min(...tops) - cl.y0, bg = cl.y1 - Math.max(...bots);
            va = near(tg, bg, 2.5) && tg > 1.5 ? "center" : bg < tg - 3 ? "bottom" : "top";
            content = flowXml({ items: cl.items, imgs: cl.imgs }, part, { ...opts, cell: true, L: cl.x0 + PAD, R: cl.x1 - PAD, start: va === "top" ? cl.y0 : Math.min(...tops), pageBreak: false }).xml;
          }
        }
        if (!content) content = spacer(1);
        const tcb = `<w:tcBorders>${bd("top", r === cl.r0 ? cl.top : null)}${bd("left", cl.left)}${bd("bottom", r === cl.r1 ? cl.bottom : null)}${bd("right", cl.right)}</w:tcBorders>`;
        x += `<w:tc><w:tcPr><w:tcW w:w="${tw(cl.x1 - cl.x0)}" w:type="dxa"/>${span > 1 ? `<w:gridSpan w:val="${span}"/>` : ""}${vm}${tcb}${cl.shade ? `<w:shd w:val="clear" w:color="auto" w:fill="${hex(cl.shade)}"/>` : ""}<w:vAlign w:val="${va}"/></w:tcPr>${content}</w:tc>`;
        c += span;
      }
      x += "</w:tr>";
    }
    return x + "</w:tbl>";
  }

  /* Splits a text item at page position x, measuring its letters in its own font. */
  let mctx = null;
  function splitAt(it, x) {
    mctx = mctx || document.createElement("canvas").getContext("2d");
    mctx.font = `${it.italic ? "italic " : ""}${it.bold ? "bold " : ""}100px "${it.fam || "Arial"}", Arial, sans-serif`;
    const total = mctx.measureText(it.str).width;
    if (!total) return null;
    const k = it.w / total;
    let best = 1e9, at = 0, wAt = 0;
    for (let n = 1; n < it.str.length; n++) { const w = mctx.measureText(it.str.slice(0, n)).width * k; const d = Math.abs(it.x + w - x); if (d < best) { best = d; at = n; wAt = w; } }
    if (!at) return null;
    return [{ ...it, str: it.str.slice(0, at), w: wAt }, { ...it, str: it.str.slice(at), x: it.x + wAt, w: it.w - wAt }];
  }

  /* ---------- Page analysis: tables, underlines, rules ---------- */
  function analyse(page) {
    const segs = mergeSegs(page.segs);
    const tables = [], free = [];
    for (const c of components(segs)) {
      const nh = c.filter((s) => s.h).length, nv = c.length - nh;
      const t = nh >= 2 && nv >= 2 ? buildTable(c, page.fills) : null;
      if (t) tables.push(t);
      else free.push(...c.filter((s) => s.h));
    }
    const cellAt = (cx, cy) => { for (const t of tables) if (cx > t.x0 && cx < t.x1 && cy > t.y0 && cy < t.y1) return t.cells.find((cl) => cx >= cl.x0 && cx <= cl.x1 && cy >= cl.y0 && cy <= cl.y1); return null; };
    // Items and images inside a table go to their cell.
    const rest = [];
    for (const it of page.items) { const cl = cellAt(it.x + it.w / 2, it.y - it.size * 0.3); if (cl) cl.items.push(it); else rest.push(it); }
    const imgs = [];
    for (const im of page.imgs) { const cl = cellAt(im.x + im.w / 2, im.y + im.h / 2); if (cl && im.w <= cl.x1 - cl.x0 + 2) cl.imgs.push(im); else imgs.push(im); }
    // Text beside a table, at the height of its rows (a label left of a box), becomes extra borderless columns.
    for (const t of tables) {
      if (tables.some((o) => o !== t && o.y0 < t.y1 && o.y1 > t.y0)) continue;
      for (const side of [-1, 1]) {
        const take = rest.filter((it) => { const cy = it.y - it.size * 0.3; return cy > t.y0 && cy < t.y1 && (side < 0 ? it.x + it.w <= t.x0 + 1 && t.x0 - (it.x + it.w) < 80 : it.x >= t.x1 - 1 && it.x - t.x1 < 80); });
        if (!take.length) continue;
        const edge = side < 0 ? Math.min(...take.map((i) => i.x)) - 2 : Math.max(...take.map((i) => i.x + i.w)) + 2;
        if (side < 0) { t.xs.unshift(edge); t.x0 = edge; for (const cl of t.cells) { cl.c0++; cl.c1++; } }
        else { t.xs.push(edge); t.x1 = edge; }
        const col = side < 0 ? 0 : t.xs.length - 2;
        for (let r = 0; r < t.ys.length - 1; r++) t.cells.push({ r0: r, r1: r, c0: col, c1: col, x0: t.xs[col], x1: t.xs[col + 1], y0: t.ys[r], y1: t.ys[r + 1], items: [], imgs: [] });
        for (const it of take) {
          const cy = it.y - it.size * 0.3;
          const cl = t.cells.find((cl) => cl.c0 === col && cy >= cl.y0 && cy <= cl.y1);
          if (cl) { cl.items.push(it); rest.splice(rest.indexOf(it), 1); }
        }
      }
    }
    // Lines just under text are underlines (splitting the text where they start and end); other long lines are rules.
    const rules = [];
    for (const s of free) {
      const under = rest.filter((it) => s.c >= it.y - 1 && s.c <= it.y + it.size * 0.4 && Math.min(s.b, it.x + it.w) - Math.max(s.a, it.x) > Math.min(2, it.w / 2));
      if (under.length && s.b - s.a <= Math.max(...under.map((i) => i.x + i.w)) - Math.min(...under.map((i) => i.x)) + 6) {
        for (const it of under) {
          let parts = [it];
          if (s.a > it.x + 1) { const sp = splitAt(it, s.a); if (sp) parts = sp; }
          const last = parts[parts.length - 1];
          if (s.b < last.x + last.w - 1) { const sp = splitAt(last, s.b); if (sp) parts.splice(parts.length - 1, 1, ...sp); }
          for (const q of parts) if (Math.min(s.b, q.x + q.w) - Math.max(s.a, q.x) > q.w * 0.5) q.underline = true;
          rest.splice(rest.indexOf(it), 1, ...parts);
        }
        continue;
      }
      if (s.b - s.a >= 30) rules.push(s);
    }
    // Coloured boxes behind text outside tables shade the paragraphs on them.
    const fills = page.fills.filter((f) => !/^#f{6}$/i.test(f.color) && f.w * f.h < page.W * page.H * 0.5 && !tables.some((t) => f.x >= t.x0 - 2 && f.x + f.w <= t.x1 + 2 && f.y >= t.y0 - 2 && f.y + f.h <= t.y1 + 2));
    return { W: page.W, H: page.H, items: rest, imgs, tables, rules, fills };
  }

  /* ---------- Header and footer: what repeats in the same place on most pages ---------- */
  const sigOf = (el) => el.kind + ":" + Math.round(el.top / 3) + ":" + Math.round(el.x / 3) + ":" + el.text;
  function elements(a) {
    const els = [];
    for (const l of toLines(a.items)) els.push({ kind: "t", top: l.y - l.size, bottom: l.y + DESC * l.size, x: l.x0, text: l.text.replace(/\d+/g, "#"), line: l });
    for (const im of a.imgs) els.push({ kind: "i", top: im.y, bottom: im.y + im.h, x: im.x, text: Math.round(im.w) + "x" + Math.round(im.h), im });
    for (const r of a.rules) els.push({ kind: "r", top: r.c - r.w, bottom: r.c + r.w, x: r.a, text: String(Math.round(r.b - r.a)), r });
    for (const t of a.tables) els.push({ kind: "b", top: t.y0, bottom: t.y1, x: t.x0, text: t.xs.length + "x" + t.ys.length, t });
    return els;
  }
  function zones(pages) {
    const n = pages.length;
    const els = pages.map(elements);
    const count = new Map();
    els.forEach((list) => new Set(list.map(sigOf)).forEach((s) => count.set(s, (count.get(s) || 0) + 1)));
    const need = Math.max(2, Math.ceil(n / 2));
    return pages.map((a, i) => {
      const rep = els[i].filter((e) => n >= 2 && count.get(sigOf(e)) >= need);
      const head = rep.filter((e) => e.bottom < a.H * 0.25), foot = rep.filter((e) => e.top > a.H * 0.78);
      const hb = head.length ? Math.max(...head.map((e) => e.bottom)) : -1;
      const ft = foot.length ? Math.min(...foot.map((e) => e.top)) : 1e9;
      const mid = (e) => (e.top + e.bottom) / 2;
      const pick = (f) => { const z = EMPTY(); for (const e of els[i]) if (f(e)) { if (e.kind === "t") z.items.push(...e.line.parts); else if (e.kind === "i") z.imgs.push(e.im); else if (e.kind === "r") z.rules.push(e.r); else z.tables.push(e.t); } z.fills = a.fills; return z; };
      const inHead = (e) => hb > 0 && mid(e) <= hb + 1, inFoot = (e) => ft < 1e9 && mid(e) >= ft - 1;
      return {
        W: a.W, H: a.H,
        head: hb > 0 ? pick(inHead) : null,
        foot: ft < 1e9 ? pick(inFoot) : null,
        body: pick((e) => !inHead(e) && !inFoot(e)),
        sig: { head: els[i].filter(inHead).map(sigOf).sort().join("|"), foot: els[i].filter(inFoot).map(sigOf).sort().join("|") },
      };
    });
  }
  const zoneBox = (z) => {
    if (!z) return null;
    const lines = toLines(z.items);
    const tops = [...lines.map((l) => l.y - (LINE - DESC) * l.size), ...z.imgs.map((i) => i.y), ...z.rules.map((r) => r.c - r.w), ...z.tables.map((t) => t.y0)];
    const bots = [...lines.map((l) => l.y + DESC * l.size), ...z.imgs.map((i) => i.y + i.h), ...z.rules.map((r) => r.c + r.w), ...z.tables.map((t) => t.y1)];
    const lefts = [...lines.map((l) => l.x0), ...z.tables.map((t) => t.x0)], rights = [...lines.map((l) => l.x1), ...z.tables.map((t) => t.x1)];
    return tops.length ? { top: Math.min(...tops), bottom: Math.max(...bots), left: lefts.length ? Math.min(...lefts) : null, right: rights.length ? Math.max(...rights) : null } : null;
  };

  /* Page numbers in the header or footer become PAGE fields. */
  function pageFields(zs, key) {
    const todo = [];
    zs.forEach((z, i) => {
      if (!z[key]) return;
      for (const it of z[key].items) {
        const re = (k) => new RegExp(`(^|\\D)${k}(\\D|$)`);
        if (!re(i + 1).test(it.str)) continue;
        const shape = it.str.replace(/\d+/g, "#");
        const other = zs.some((o, j) => j !== i && o[key] && o[key].items.some((q) => near(q.y, it.y, 2) && q.str.replace(/\d+/g, "#") === shape && re(j + 1).test(q.str)));
        if (other) { todo.push([z[key].items, it, i]); break; }
      }
    });
    for (const [items, it, i] of todo) {
      const num = String(i + 1), k = it.str.search(new RegExp(`(?<!\\d)${num}(?!\\d)`));
      const cw = it.str.length ? it.w / it.str.length : 0;
      const parts = [];
      if (k > 0) parts.push({ ...it, str: it.str.slice(0, k), w: cw * k });
      parts.push({ ...it, str: num, x: it.x + cw * k, w: cw * num.length, field: "PAGE" });
      if (k + num.length < it.str.length) parts.push({ ...it, str: it.str.slice(k + num.length), x: it.x + cw * (k + num.length), w: cw * (it.str.length - k - num.length) });
      items.splice(items.indexOf(it), 1, ...parts);
    }
  }

  /* ---------- The whole document ---------- */
  async function convert(ctx, bytes, breaks) {
    const u = core();
    const doc = await u.openView(bytes, { fontExtraProperties: true });
    const media = { list: [], byKey: new Map(), byHash: new Map() };
    const pages = [];
    try {
      for (let i = 1; i <= doc.numPages; i++) {
        ctx.progress(((i - 1) / doc.numPages) * 0.9, `Pagina ${i} di ${doc.numPages}`);
        pages.push(analyse(await readPage(doc, i, media)));
      }
    } finally { doc.destroy(); }
    const all = pages.flatMap((p) => p.items.concat(p.tables.flatMap((t) => t.cells.flatMap((c) => c.items))));
    if (!all.length) {
      const e = new Error("Questo PDF non contiene testo da estrarre: probabilmente è una scansione. Usa «Testo da scansione (OCR)».");
      e.code = "notext";
      throw e;
    }
    ctx.progress(0.95, "Creo il documento Word…");
    const zs = zones(pages);
    pageFields(zs, "foot"); pageFields(zs, "head");

    // The most used font and size become the document defaults.
    const tally = (f) => { const m = new Map(); for (const it of all) { const k = f(it); m.set(k, (m.get(k) || 0) + it.str.length); } return [...m].sort((a, b) => b[1] - a[1])[0][0]; };
    const def = { fam: tally((i) => i.fam) || "Calibri", sz: tally((i) => Math.round(i.size * 2)) || 22 };

    // Page size and margins, from the first page and the body text of all pages.
    const W = pages[0].W, H = pages[0].H;
    const boxes = zs.map((z) => zoneBox(z.body)).filter(Boolean);
    const lefts = boxes.map((b) => b.left).filter((v) => v !== null), rights = boxes.map((b) => b.right).filter((v) => v !== null);
    let L = lefts.length ? Math.max(18, Math.floor(Math.min(...lefts))) : 56, Rm = rights.length ? Math.min(W - 18, Math.ceil(Math.max(...rights)) + 2) : W - 56;
    if (Rm - L < W * 0.3) { L = 56; Rm = W - 56; }
    const heads = zs.map((z) => zoneBox(z.head)).filter(Boolean), foots = zs.map((z) => zoneBox(z.foot)).filter(Boolean);
    const bodyTop = boxes.length ? Math.min(...boxes.map((b) => b.top)) : 56;
    const bodyBottom = boxes.length ? Math.max(...boxes.map((b) => b.bottom)) : H - 56;
    const top = heads.length ? Math.max(...heads.map((b) => b.bottom)) + 1 : Math.max(14, Math.min(bodyTop, 72));
    const bottom = foots.length ? Math.max(H - Math.min(...foots.map((b) => b.top)) + 1, 14) : Math.max(14, Math.min(H - bodyBottom - 4, 56));
    const headerDist = heads.length ? Math.max(4, Math.min(...heads.map((b) => b.top))) : 35;
    const footerDist = foots.length ? Math.max(4, H - Math.max(...foots.map((b) => b.bottom))) : 35;

    const xctx = { docPr: 0 };
    const body = new Part(xctx);
    // Header and footer: the second page has the usual ones; the first page gets its own when it differs.
    const parts = [];
    const hfPart = (zone, key) => {
      const tag = key === "head" ? "header" : "footer", root = key === "head" ? "hdr" : "ftr";
      const p = new Part(xctx);
      const zb = zoneBox(zone);
      const res = flowXml(zone, p, { L, R: Rm, def, start: key === "head" ? headerDist : zb ? zb.top : 0, pageBreak: false });
      if (res.xml.endsWith("</w:tbl>")) res.xml += spacer(1);
      const name = `${tag}${parts.length + 1}.xml`;
      parts.push({ name, xml: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:${root} ${NS}>${res.xml || "<w:p/>"}</w:${root}>`, part: p, tag });
      return (type) => `<w:${tag}Reference w:type="${type}" r:id="${body.rel(tag, name)}"/>`;
    };
    const usual = { head: zs.find((z, i) => i > 0 && z.head) || zs.find((z) => z.head), foot: zs.find((z, i) => i > 0 && z.foot) || zs.find((z) => z.foot) };
    const differs = (key) => usual[key] && zs.length > 1 && zs[0] !== usual[key] && zs[0].sig[key] !== usual[key].sig[key];
    const titlePg = differs("head") || differs("foot");
    let refs = "";
    for (const key of ["head", "foot"]) {
      if (!usual[key]) continue;
      refs += hfPart(usual[key][key], key)("default");
      if (titlePg) refs += differs(key) ? hfPart(zs[0][key] || EMPTY(), key)("first") : hfPart(usual[key][key], key)("first");
    }
    // Section properties; pages with columns add continuous sections (only the first one has the first-page header).
    const sectXml = (k, g) => `<w:sectPr>${refs}${k > 0 ? '<w:type w:val="continuous"/>' : ""}<w:pgSz w:w="${tw(W)}" w:h="${tw(H)}"${W > H ? ' w:orient="landscape"' : ""}/><w:pgMar w:top="${tw(top)}" w:right="${tw(W - Rm)}" w:bottom="${tw(bottom)}" w:left="${tw(L)}" w:header="${tw(headerDist)}" w:footer="${tw(footerDist)}" w:gutter="0"/>${g ? `<w:cols w:num="2" w:space="${tw(g.g1 - g.g0)}" w:equalWidth="0"><w:col w:w="${tw(g.g0 - L)}" w:space="${tw(g.g1 - g.g0)}"/><w:col w:w="${tw(Rm - g.g1)}"/></w:cols>` : ""}${k === 0 && titlePg ? "<w:titlePg/>" : ""}</w:sectPr>`;
    const sections = { n: 0, next(g) { return sectXml(this.n++, g); } };
    const bodyXml = zs.map((z, i) => { const x = bodyXml_(z.body, body, { L, R: Rm, def, start: i === 0 || breaks ? top : null, pageBreak: breaks && i > 0, pageStart: i === 0 || breaks, sect: sections }); sections.used = sections.used || !!x; return x; }).join("");
    const sect = (bodyXml.endsWith("</w:tbl>") ? spacer(1) : "") + sectXml(sections.n, null);

    body.rel("styles", "styles.xml");
    body.rel("settings", "settings.xml");
    const z = new window.JSZip();
    const CT = "application/vnd.openxmlformats-officedocument.wordprocessingml.";
    z.file("[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="${CT}document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${CT}styles+xml"/><Override PartName="/word/settings.xml" ContentType="${CT}settings+xml"/>${parts.map((p) => `<Override PartName="/word/${p.name}" ContentType="${CT}${p.tag}+xml"/>`).join("")}</Types>`);
    z.file("_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}officeDocument" Target="word/document.xml"/></Relationships>`);
    const F = xmlEsc(def.fam);
    z.file("word/styles.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${F}" w:hAnsi="${F}" w:cs="${F}" w:eastAsia="${F}"/><w:sz w:val="${def.sz}"/><w:szCs w:val="${def.sz}"/><w:lang w:val="it-IT"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style><w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="40" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="40" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>`);
    z.file("word/settings.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:defaultTabStop w:val="708"/><w:characterSpacingControl w:val="doNotCompress"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`);
    z.file("word/document.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${bodyXml}${sect}</w:body></w:document>`);
    z.file("word/_rels/document.xml.rels", body.relsXml());
    for (const p of parts) {
      z.file("word/" + p.name, p.xml);
      if (p.part.rels.length) z.file(`word/_rels/${p.name}.rels`, p.part.relsXml());
    }
    for (const m of media.list) z.file("word/media/" + m.name, m.blob);
    const blob = await z.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
    const count = (list) => list.reduce((n, it) => n + it.str.split(/\s+/).filter(Boolean).length, 0);
    const words = count(all);
    return { blob, words, pages: pages.length, tables: pages.reduce((n, p) => n + p.tables.length, 0), images: media.list.length };
  }

  T["pdf-in-word"] = {
    busyText: "Conversione in Word…",
    async onFiles(ctx, [file]) {
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine"));
      await previewPages(ctx, view);
      view.destroy();
      ctx.side.innerHTML = `<h3>Opzioni</h3><label class="check"><input type="checkbox" id="layout" checked> Mantieni l'impaginazione</label>
        <p class="small muted">Ricostruisce tabelle, immagini, intestazione e piè di pagina, caratteri, grassetti e colori. Togli la spunta per avere solo il testo, in paragrafi da reimpaginare a modo tuo.</p>
        <label class="check"><input type="checkbox" id="breaks" checked> Nuova pagina Word per ogni pagina del PDF</label>`;
      ctx.setStatus("Pronto");
      ctx.setReady(true);
    },
    async run(ctx) {
      const u = core();
      const breaks = ctx.side.querySelector("#breaks").checked;
      const name = `${u.baseName(this.file.name)}.docx`;
      if (ctx.side.querySelector("#layout").checked) {
        const r = await convert(ctx, this.bytes, breaks);
        const extra = [r.tables ? plural(r.tables, "tabella", "tabelle") : "", r.images ? plural(r.images, "immagine", "immagini") : ""].filter(Boolean).join(" e ");
        return { title: "Documento Word pronto", html: `<p class="small muted">${r.words.toLocaleString("it-IT")} parole recuperate da ${plural(r.pages, "pagina", "pagine")}.${extra ? ` Ricostruite anche: ${extra}.` : ""}</p>`, outputs: [{ blob: r.blob, name }] };
      }
      const pages = await extractAll(ctx, this.bytes);
      ctx.progress(1, "Creo il documento Word…");
      const blob = await buildDocx(pages, breaks);
      const words = pages.flat().reduce((n, p) => n + p.text.split(/\s+/).length, 0);
      return { title: "Documento Word pronto", html: `<p class="small muted">${words.toLocaleString("it-IT")} parole recuperate da ${plural(pages.length, "pagina", "pagine")}.</p>`, outputs: [{ blob, name }] };
    },
  };
})();
