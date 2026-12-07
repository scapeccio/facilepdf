/* FacilePDF — confronta-pdf: two versions of a document side by side. The words are compared (Myers diff):
   removed words are marked on the original, added words on the new version; each pair of pages is also compared
   pixel by pixel and the changed areas are outlined. The result is a PDF report. */
(function () {
  const { T, esc, core, tr, fileHeader, plural, toWinAnsi, textFrac } = window.PDFACILE_KIT;

  const RENDER_W = 800; // pixels, for comparing and for the report
  const COL = { del: "rgba(229,38,43,.33)", ins: "rgba(18,130,90,.33)", area: "#f08c00" };

  /** Words of every page with their box in fractions of the page as displayed. */
  async function words(view, ctx, label) {
    const out = [];
    for (let i = 1; i <= view.numPages; i++) {
      ctx.setStatus(`Leggo ${label}: pagina ${i} di ${view.numPages}`);
      const page = await view.getPage(i);
      const vp = page.getViewport({ scale: 1, rotation: page.rotate });
      const tc = await page.getTextContent();
      for (const it of tc.items) {
        if (!it.str || !it.str.trim()) continue;
        const t = it.transform, size = Math.hypot(t[2], t[3]) || 1, len = it.str.length;
        const dn = Math.hypot(t[0], t[1]) || 1, ex = t[0] / dn, ey = t[1] / dn, ux = t[2] / size, uy = t[3] / size;
        const w = it.width || len * size * 0.5;
        const re = /\S+/g;
        let m;
        while ((m = re.exec(it.str))) {
          const a0 = w * textFrac(it, tc.styles, m.index), a1 = w * textFrac(it, tc.styles, m.index + m[0].length);
          const xs = [], ys = [];
          for (const p of [a0, a1]) for (const q of [-0.22 * size, 0.92 * size]) {
            const [vx, vy] = vp.convertToViewportPoint(t[4] + ex * p + ux * q, t[5] + ey * p + uy * q);
            xs.push(vx); ys.push(vy);
          }
          out.push({ s: m[0], page: i, x: Math.min(...xs) / vp.width, y: Math.min(...ys) / vp.height, w: (Math.max(...xs) - Math.min(...xs)) / vp.width, h: (Math.max(...ys) - Math.min(...ys)) / vp.height });
        }
      }
      page.cleanup();
    }
    return out;
  }

  /** Myers' O(ND) diff on two string arrays. Returns [["=" | "-" | "+", indexA, indexB]] or null past maxD edits. */
  function myers(a, b, maxD) {
    let s = 0;
    while (s < a.length && s < b.length && a[s] === b[s]) s++;
    let e = 0;
    while (e < a.length - s && e < b.length - s && a[a.length - 1 - e] === b[b.length - 1 - e]) e++;
    const A = a.slice(s, a.length - e), B = b.slice(s, b.length - e);
    const n = A.length, m = B.length, off = maxD + 1;
    const V = new Int32Array(2 * maxD + 3);
    const trace = [];
    let D = -1;
    outer: for (let d = 0; d <= maxD; d++) {
      trace.push(V.slice(off - d - 1, off + d + 2));
      for (let k = -d; k <= d; k += 2) {
        let x = k === -d || (k !== d && V[off + k - 1] < V[off + k + 1]) ? V[off + k + 1] : V[off + k - 1] + 1;
        let y = x - k;
        while (x < n && y < m && A[x] === B[y]) { x++; y++; }
        V[off + k] = x;
        if (x >= n && y >= m) { D = d; break outer; }
      }
    }
    if (D < 0) return null;
    const ops = [];
    let x = n, y = m;
    for (let d = D; d >= 0; d--) {
      const v = trace[d], k = x - y, at = (kk) => v[kk + d + 1];
      const pk = k === -d || (k !== d && at(k - 1) < at(k + 1)) ? k + 1 : k - 1;
      const px = at(pk), py = px - pk;
      while (x > px && y > py) { x--; y--; ops.push(["=", x + s, y + s]); }
      if (d > 0) { if (x === px) { y--; ops.push(["+", x + s, y + s]); } else { x--; ops.push(["-", x + s, y + s]); } }
    }
    ops.reverse();
    const head = [], tail = [];
    for (let i = 0; i < s; i++) head.push(["=", i, i]);
    for (let i = 0; i < e; i++) tail.push(["=", a.length - e + i, b.length - e + i]);
    return [...head, ...ops, ...tail];
  }

  /** Changed areas between two renderings, as boxes in fractions of the first one's size. */
  function visualDiff(ca, cb) {
    const W = Math.min(ca.width, cb.width), H = Math.min(ca.height, cb.height);
    const da = ca.getContext("2d").getImageData(0, 0, W, H).data, db = cb.getContext("2d").getImageData(0, 0, W, H).data;
    const S = 8, gw = Math.ceil(W / S), gh = Math.ceil(H / S);
    const grid = new Uint8Array(gw * gh);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const d = Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]);
      if (d > 120) grid[((y / S) | 0) * gw + ((x / S) | 0)] = 1;
    }
    // Areas only one page has (different heights) count as changed.
    const maxH = Math.max(ca.height, cb.height), ghAll = Math.ceil(maxH / S);
    const boxes = [];
    const seen = new Uint8Array(gw * gh);
    for (let i = 0; i < grid.length; i++) {
      if (!grid[i] || seen[i]) continue;
      let x0 = gw, y0 = gh, x1 = 0, y1 = 0;
      const stack = [i];
      seen[i] = 1;
      while (stack.length) {
        const c = stack.pop(), cx = c % gw, cy = (c / gw) | 0;
        if (cx < x0) x0 = cx; if (cx > x1) x1 = cx; if (cy < y0) y0 = cy; if (cy > y1) y1 = cy;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
          const j = ny * gw + nx;
          if (grid[j] && !seen[j]) { seen[j] = 1; stack.push(j); }
        }
      }
      boxes.push({ x: (x0 * S) / ca.width, y: (y0 * S) / ca.height, w: ((x1 - x0 + 1) * S) / ca.width, h: ((y1 - y0 + 1) * S) / ca.height });
    }
    if (ghAll > gh) boxes.push({ x: 0, y: H / ca.height, w: 1, h: (maxH - H) / ca.height, extra: true });
    return boxes;
  }

  function overlay(src, marks, areas) {
    const c = document.createElement("canvas");
    c.width = src.width; c.height = src.height;
    const g = c.getContext("2d");
    g.drawImage(src, 0, 0);
    for (const m of marks) { g.fillStyle = m.col; g.fillRect(m.x * c.width, m.y * c.height, m.w * c.width, m.h * c.height); }
    g.strokeStyle = COL.area; g.lineWidth = Math.max(2, c.width / 300);
    for (const a of areas) g.strokeRect(a.x * c.width - 3, a.y * c.height - 3, a.w * c.width + 6, a.h * c.height + 6);
    return c;
  }

  T["confronta-pdf"] = {
    busyText: "Preparo il confronto…",
    async onFiles(ctx, files) {
      this.reset();
      this.docs = [];
      for (const f of files.slice(0, 2)) this.docs.push(await this.load(f));
      await this.paint(ctx);
    },
    reset() { (this.docs || []).forEach((d) => d.view && d.view.destroy()); this.docs = []; this.renders = new Map(); },
    async load(file) {
      const u = core();
      const bytes = await u.bytes(file);
      return { file, bytes, view: await u.openView(bytes) };
    },
    async paint(ctx) {
      const [a, b] = this.docs;
      this.renders = new Map();
      if (!b) {
        ctx.main.innerHTML = fileHeader(a.file, plural(a.view.numPages, "pagina", "pagine")) + `<div class="field" style="margin-top:12px"><label for="cf-add">Scegli la seconda versione da confrontare</label><input id="cf-add" type="file" accept="application/pdf"></div>`;
        ctx.side.innerHTML = `<h3>Confronta</h3><p class="small muted">Scegli due versioni dello stesso documento: vedrai le parole aggiunte e tolte e le zone delle pagine che cambiano.</p>`;
        ctx.main.querySelector("#cf-add").onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { this.docs[1] = await this.load(f); await this.paint(ctx); } catch (err) { ctx.error(err); } };
        ctx.setStatus("Scegli il secondo PDF");
        ctx.setReady(false);
        return;
      }
      const wa = await words(a.view, ctx, "la prima versione"), wb = await words(b.view, ctx, "la seconda versione");
      ctx.setStatus("Confronto le parole…");
      const ops = wa.length + wb.length ? myers(wa.map((w) => w.s), wb.map((w) => w.s), 3000) : [];
      this.wa = wa; this.wb = wb;
      this.marks = { a: new Map(), b: new Map() };
      this.hunks = [];
      if (ops) {
        let h = null;
        for (const [t, i, j] of ops) {
          if (t === "=") { h = null; continue; }
          if (!h) { h = { del: [], ins: [], page: null }; this.hunks.push(h); }
          if (t === "-") { const w = wa[i]; h.del.push(w.s); h.pageA = h.pageA || w.page; push(this.marks.a, w.page, { ...w, col: COL.del }); }
          else { const w = wb[j]; h.ins.push(w.s); h.pageB = h.pageB || w.page; push(this.marks.b, w.page, { ...w, col: COL.ins }); }
        }
      }
      this.textOk = !!ops;
      this.pages = Math.max(a.view.numPages, b.view.numPages);
      this.cur = 1;
      this.areas = new Map();
      const del = this.hunks.reduce((n, h) => n + h.del.length, 0), ins = this.hunks.reduce((n, h) => n + h.ins.length, 0);
      const noText = !wa.length && !wb.length;
      ctx.main.innerHTML = `<div class="cf-head"><div><span class="small muted">Prima versione</span><br><strong>${esc(a.file.name)}</strong></div><button class="btn ghost" type="button" id="cf-swap">⇄ Scambia</button><div><span class="small muted">Seconda versione</span><br><strong>${esc(b.file.name)}</strong></div></div>
        <p class="cf-sum">${noText ? "I due PDF non contengono testo (scansioni): li confronto solo come immagini." : !ops ? "I due documenti sono troppo diversi per confrontare il testo parola per parola: restano le differenze visive." : del + ins ? `<span class="cf-del">${plural(del, "parola tolta", "parole tolte")}</span> · <span class="cf-ins">${plural(ins, "parola aggiunta", "parole aggiunte")}</span>` : "Il testo è identico."}${a.view.numPages !== b.view.numPages ? ` · Pagine: ${a.view.numPages} e ${b.view.numPages}` : ""}</p>
        <div class="cf-pair"><div class="page-stage" id="cf-a"></div><div class="page-stage" id="cf-b"></div></div>
        <div class="pager"><button class="btn icon-btn" type="button" id="cf-prev" aria-label="Pagina precedente">←</button><span id="cf-pno"></span><button class="btn icon-btn" type="button" id="cf-next" aria-label="Pagina successiva">→</button></div>`;
      ctx.side.innerHTML = `<h3>Modifiche</h3>
        <p class="small muted"><span class="cf-key" style="background:${COL.del}"></span> tolto · <span class="cf-key" style="background:${COL.ins}"></span> aggiunto · <span class="cf-key" style="border:2px solid ${COL.area}"></span> zona cambiata</p>
        ${this.hunks.length ? `<ol class="cf-list">${this.hunks.slice(0, 300).map((h, i) => `<li><button type="button" data-go="${h.pageB || h.pageA}"><span class="small muted">p. ${h.pageB || h.pageA}</span> ${h.del.length ? `<del>${esc(clip(h.del))}</del> ` : ""}${h.ins.length ? `<ins>${esc(clip(h.ins))}</ins>` : ""}</button></li>`).join("")}</ol>${this.hunks.length > 300 ? `<p class="small muted">… e altre ${this.hunks.length - 300} modifiche</p>` : ""}` : `<p class="small muted">${noText || !ops ? "Nessun confronto del testo." : "Nessuna parola diversa."}</p>`}`;
      ctx.side.querySelectorAll("[data-go]").forEach((btn) => (btn.onclick = () => this.show(ctx, +btn.dataset.go)));
      ctx.main.querySelector("#cf-swap").onclick = () => { this.docs.reverse(); this.paint(ctx).catch((e) => ctx.error(e)); };
      ctx.main.querySelector("#cf-prev").onclick = () => this.show(ctx, this.cur - 1);
      ctx.main.querySelector("#cf-next").onclick = () => this.show(ctx, this.cur + 1);
      await this.show(ctx, 1);
      ctx.setStatus(this.hunks.length ? plural(this.hunks.length, "modifica nel testo", "modifiche nel testo") : "Confronto pronto");
      ctx.setReady(true);
    },
    async render(which, n) {
      const key = which + n;
      if (this.renders.has(key)) return this.renders.get(key);
      const d = this.docs[which === "a" ? 0 : 1];
      if (n > d.view.numPages) return null;
      const page = await d.view.getPage(n);
      const base = page.getViewport({ scale: 1, rotation: page.rotate });
      const c = await core().renderPage(d.view, n, { scale: RENDER_W / base.width });
      this.renders.set(key, c);
      return c;
    },
    async pageData(n) {
      const ca = await this.render("a", n), cb = await this.render("b", n);
      if (!this.areas.has(n)) this.areas.set(n, ca && cb ? visualDiff(ca, cb) : []);
      return { ca, cb, areas: this.areas.get(n) };
    },
    async show(ctx, n) {
      if (n < 1 || n > this.pages) return;
      this.cur = n;
      const { ca, cb, areas } = await this.pageData(n);
      const width = Math.min(400, (ctx.main.clientWidth - 50) / 2);
      for (const [id, c, marks] of [["#cf-a", ca, this.marks.a.get(n) || []], ["#cf-b", cb, this.marks.b.get(n) || []]]) {
        const box = ctx.main.querySelector(id);
        if (!c) { box.innerHTML = `<p class="small muted cf-none">Pagina non presente</p>`; continue; }
        const o = overlay(c, marks, areas);
        o.style.width = width + "px";
        box.replaceChildren(o);
      }
      ctx.main.querySelector("#cf-pno").textContent = `Pagina ${n} di ${this.pages}`;
      ctx.main.querySelector("#cf-prev").disabled = n === 1;
      ctx.main.querySelector("#cf-next").disabled = n === this.pages;
    },
    async run(ctx) {
      const u = core();
      const L = u.lib();
      const doc = await L.PDFDocument.create();
      const font = await doc.embedFont(L.StandardFonts.Helvetica), bold = await doc.embedFont(L.StandardFonts.HelveticaBold);
      const [a, b] = this.docs;
      const W = 842, H = 595, M = 30;
      const tx = (s) => toWinAnsi(tr(s));
      // Summary pages: the list of changes.
      let page = doc.addPage([W, H]), y = H - M - 10;
      const line = (s, f = font, size = 10, color = L.rgb(0.1, 0.1, 0.1)) => {
        if (y < M + 12) { page = doc.addPage([W, H]); y = H - M - 10; }
        page.drawText(tx(s), { x: M, y, size, font: f, color, maxWidth: W - 2 * M });
        y -= size + 5;
      };
      line("Confronto tra due PDF", bold, 16);
      line(`1: ${a.file.name}`, font, 10); line(`2: ${b.file.name}`, font, 10);
      y -= 6;
      const del = this.hunks.reduce((n, h) => n + h.del.length, 0), ins = this.hunks.reduce((n, h) => n + h.ins.length, 0);
      line(this.textOk ? `${plural(del, "parola tolta", "parole tolte")}, ${plural(ins, "parola aggiunta", "parole aggiunte")}` : "Testo non confrontato.", bold, 11);
      y -= 4;
      const wrap = (s, max) => { const out = []; let cur = ""; for (const w of s.split(/\s+/)) { if (font.widthOfTextAtSize(tx(cur + " " + w), 9) > max && cur) { out.push(cur); cur = w; } else cur = cur ? cur + " " + w : w; } if (cur) out.push(cur); return out; };
      for (const h of this.hunks.slice(0, 2000)) {
        line(`p. ${h.pageB || h.pageA}`, bold, 9, L.rgb(0.4, 0.4, 0.45));
        if (h.del.length) for (const l of wrap("- " + h.del.join(" "), W - 2 * M)) line(l, font, 9, L.rgb(0.75, 0.1, 0.12));
        if (h.ins.length) for (const l of wrap("+ " + h.ins.join(" "), W - 2 * M)) line(l, font, 9, L.rgb(0.05, 0.45, 0.28));
      }
      // One page for each pair of pages with differences.
      let shown = 0;
      for (let n = 1; n <= this.pages; n++) {
        ctx.progress(n / this.pages, `Pagina ${n} di ${this.pages}`);
        const { ca, cb, areas } = await this.pageData(n);
        const ma = this.marks.a.get(n) || [], mb = this.marks.b.get(n) || [];
        if (ca && cb && !areas.length && !ma.length && !mb.length) continue;
        shown++;
        const pg = doc.addPage([W, H]);
        pg.drawText(tx(`Pagina ${n}`), { x: M, y: H - M - 4, size: 12, font: bold });
        const bw = (W - 3 * M) / 2, bh = H - 2 * M - 24;
        for (const [k, c, marks] of [[0, ca, ma], [1, cb, mb]]) {
          const x = M + k * (bw + M);
          pg.drawText(tx(k ? "Seconda versione" : "Prima versione"), { x, y: H - M - 20, size: 9, font, color: L.rgb(0.4, 0.4, 0.45) });
          if (!c) { pg.drawText(tx("Pagina non presente"), { x: x + 10, y: H / 2, size: 11, font }); continue; }
          const o = overlay(c, marks, areas);
          const jpg = await new Promise((r) => o.toBlob(r, "image/jpeg", 0.82));
          const img = await doc.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
          const s = Math.min(bw / img.width, bh / img.height);
          pg.drawImage(img, { x, y: H - M - 26 - img.height * s, width: img.width * s, height: img.height * s });
          pg.drawRectangle({ x, y: H - M - 26 - img.height * s, width: img.width * s, height: img.height * s, borderColor: L.rgb(0.8, 0.82, 0.86), borderWidth: 0.6 });
        }
      }
      if (!shown && !this.hunks.length) line("Nessuna differenza trovata.", bold, 12);
      return [{ blob: await u.savePdf(doc), name: `${u.baseName(a.file.name)}_confronto.pdf` }];
    },
  };

  const push = (map, k, v) => { if (!map.has(k)) map.set(k, []); map.get(k).push(v); };
  const clip = (arr) => { const s = arr.join(" "); return s.length > 120 ? s.slice(0, 117) + "…" : s; };
})();
