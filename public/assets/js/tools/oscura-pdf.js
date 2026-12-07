/* FacilePDF — oscura-pdf: real redaction. Every page with at least one black box is redrawn as an image with the
   boxes burned in, so nothing under them survives; the text outside the boxes goes back as an invisible layer, so the
   page stays searchable and copyable. Boxes are drawn by hand or found by searching (words, tax codes, IBANs,
   emails, phone numbers) and reviewed before applying. */
(function () {
  const { T, esc, core, isEn, fileHeader, plural, toWinAnsi, textWidth, boxEditor, prune, textFrac } = window.PDFACILE_KIT;

  /** IBAN check digits (ISO 7064 mod 97). */
  function ibanOk(s) {
    const v = s.replace(/\s+/g, "").toUpperCase();
    if (v.length < 15 || v.length > 34) return false;
    const r = (v.slice(4) + v.slice(0, 4)).replace(/[A-Z]/g, (c) => c.charCodeAt(0) - 55);
    let m = 0;
    for (let i = 0; i < r.length; i += 7) m = +(String(m) + r.slice(i, i + 7)) % 97;
    return m === 1;
  }
  /** Longest prefix of a candidate that is a valid IBAN (the match can run into the next word): its length, or 0. */
  function ibanTrim(s) {
    for (let end = s.length; end >= 15; end--) {
      if (s[end - 1] === " ") continue;
      if (ibanOk(s.slice(0, end))) return end;
    }
    return 0;
  }
  const OM = "[0-9LMNPQRSTUV]";
  const KINDS = {
    cf: { label: "Codici fiscali", re: new RegExp(`\\b[A-Z]{6}${OM}{2}[A-EHLMPR-T]${OM}{2}[A-Z]${OM}{3}[A-Z]\\b`, "gi") },
    iban: { label: "IBAN", re: /\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]){11,30}/g, trim: ibanTrim },
    email: { label: "Indirizzi email", re: /[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}/gi },
    phone: { label: "Numeri di telefono", re: /(?<![\w+/.,-])(?:(?:\+|00)\d{2,3}[ .]?)?(?:3\d{2}|0\d{1,3})(?:[ ./-]?\d){6,8}(?![\w/.,]*\d)/g },
  };

  /** Text of one page with, for each character, the pdf.js item it comes from and its index there. */
  async function pageText(page) {
    const tc = await page.getTextContent();
    let str = "";
    const map = [];
    let prev = null;
    for (const it of tc.items) {
      if (!it.str) { if (it.hasEOL && str && !/\s$/.test(str)) { str += " "; map.push(null); } continue; }
      if (prev) {
        const t = it.transform, p = prev.transform, size = Math.hypot(p[2], p[3]) || 1;
        const sameLine = Math.abs(t[5] - p[5]) < size * 0.3 && Math.abs(t[4] - (p[4] + prev.width)) < size * 0.25;
        if (!sameLine && !/\s$/.test(str)) { str += " "; map.push(null); }
      }
      for (let i = 0; i < it.str.length; i++) { str += it.str[i]; map.push([it, i]); }
      if (it.hasEOL && !/\s$/.test(str)) { str += " "; map.push(null); }
      prev = it;
    }
    return { str, map, items: tc.items, styles: tc.styles };
  }

  /** Rectangle in PDF user space (unrotated) covering characters a..b (exclusive) of one text item. */
  function itemRect(it, a, b, styles, grow = 0) {
    const t = it.transform, size = Math.hypot(t[2], t[3]) || 1;
    const dx = t[0], dy = t[1], dn = Math.hypot(dx, dy) || 1;
    const ux = t[2] / size, uy = t[3] / size, ex = dx / dn, ey = dy / dn;
    const w = it.width || textWidthGuess(it, size);
    const a0 = w * textFrac(it, styles, a) - grow * size, a1 = w * textFrac(it, styles, b) + grow * size, b0 = -0.25 * size, b1 = 0.95 * size;
    const xs = [], ys = [];
    for (const p of [a0, a1]) for (const q of [b0, b1]) { xs.push(t[4] + ex * p + ux * q); ys.push(t[5] + ey * p + uy * q); }
    return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
  }
  const textWidthGuess = (it, size) => it.str.length * size * 0.5;

  T["oscura-pdf"] = {
    busyText: "Oscuramento in corso…",
    async onFiles(ctx, [file]) {
      const u = core();
      this.file = file;
      this.bytes = await u.bytes(file);
      const view = (this.view = await u.openView(this.bytes));
      this.texts = [];
      this.vps = [];
      for (let i = 1; i <= view.numPages; i++) {
        ctx.setStatus(`Leggo il testo: pagina ${i} di ${view.numPages}`);
        const pg = await view.getPage(i);
        this.texts.push(await pageText(pg));
        this.vps.push(pg.getViewport({ scale: 1, rotation: pg.rotate }));
      }
      const noText = this.texts.filter((t) => !t.str.trim()).length;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + `
        <p class="small muted">Trascina sulla pagina per coprire una zona, oppure usa la ricerca nel pannello. Le zone si spostano trascinandole e si allargano dall'angolo in basso a destra.</p>
        ${noText ? `<div class="notice" style="margin:8px 0">${noText === view.numPages ? "Questo PDF è una scansione: non contiene testo da cercare." : `${plural(noText, "pagina è una scansione", "pagine sono scansioni")} senza testo da cercare.`} Puoi coprire le zone a mano, oppure usare prima «Testo da scansione (OCR)» e poi cercare nel PDF ricercabile.</div>` : ""}
        <div id="rd-ed"></div>`;
      ctx.side.innerHTML = `<h3>Cerca e oscura</h3>
        <div class="field"><label for="rd-words">Parole o frasi da oscurare</label><input id="rd-words" type="text" placeholder="DOC-Rossi, via Roma 1"><p class="hint small muted">Separale con una virgola. Maiuscole e minuscole non contano.</p></div>
        <div class="field"><span class="label">Dati personali</span>
          ${Object.entries(KINDS).map(([k, v]) => `<label class="check"><input type="checkbox" data-kind="${k}" checked> ${esc(v.label)}</label>`).join("")}</div>
        <button class="btn" type="button" id="rd-search">Cerca nel documento</button>
        <div id="rd-found" class="rd-found"></div>
        <p class="hint small muted">Le pagine con zone oscurate diventano immagini: quello che c'è sotto i riquadri viene cancellato davvero. Il resto del testo resta ricercabile.</p>`;
      this.ed = boxEditor(ctx, view, ctx.main.querySelector("#rd-ed"), {
        mode: () => "box",
        paint: (el, it) => { if (it.off) el.classList.add("off"); },
        made: (it) => ({ ...it, cls: "redact" }),
        change: () => this.sync(ctx),
      });
      ctx.side.querySelector("#rd-search").onclick = () => this.search(ctx);
      ctx.side.querySelector("#rd-words").addEventListener("keydown", (e) => { if (e.key === "Enter") this.search(ctx); });
      await this.ed.show(1);
      this.sync(ctx);
    },
    reset() { if (this.view) { this.view.destroy(); this.view = null; } },
    search(ctx) {
      const words = ctx.side.querySelector("#rd-words").value.split(",").map((w) => w.trim()).filter(Boolean);
      const kinds = [...ctx.side.querySelectorAll("[data-kind]:checked")].map((c) => c.dataset.kind);
      const rules = [...kinds.map((k) => ({ kind: k, re: KINDS[k].re, trim: KINDS[k].trim })),
        ...words.map((w) => ({ kind: "word", re: new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s*"), "gi") }))];
      // Replace earlier search results, keep boxes drawn by hand.
      this.ed.items = this.ed.items.filter((x) => !x.found);
      const found = [];
      this.texts.forEach((pt, pi) => {
        const vp = this.vps[pi];
        const claimed = []; // a phone number inside an IBAN already found is not listed twice
        for (const rule of rules) {
          rule.re.lastIndex = 0;
          let m;
          while ((m = rule.re.exec(pt.str))) {
            if (!m[0].length) { rule.re.lastIndex++; continue; }
            let len = m[0].length;
            if (rule.trim) { len = rule.trim(m[0]); if (!len) { rule.re.lastIndex = m.index + 1; continue; } rule.re.lastIndex = m.index + len; }
            if (claimed.some(([a, b]) => m.index >= a && m.index + len <= b)) continue;
            claimed.push([m.index, m.index + len]);
            // Group the matched characters by text item, one rectangle per piece.
            const parts = new Map();
            for (let i = m.index; i < m.index + len; i++) {
              const e = pt.map[i];
              if (!e) continue;
              const p = parts.get(e[0]) || { a: e[1], b: e[1] + 1 };
              p.a = Math.min(p.a, e[1]); p.b = Math.max(p.b, e[1] + 1);
              parts.set(e[0], p);
            }
            const boxes = [];
            for (const [it, p] of parts) {
              const r = itemRect(it, p.a, p.b, pt.styles, 0.12);
              const [ax, ay] = vp.convertToViewportPoint(r.x0, r.y0), [bx, by] = vp.convertToViewportPoint(r.x1, r.y1);
              const x = Math.min(ax, bx) / vp.width, y = Math.min(ay, by) / vp.height;
              boxes.push({ page: pi + 1, x, y, w: Math.abs(bx - ax) / vp.width, h: Math.abs(by - ay) / vp.height, found: true, cls: "redact found" });
            }
            if (boxes.length) found.push({ kind: rule.kind, text: m[0].slice(0, len), page: pi + 1, boxes });
          }
        }
      });
      for (const f of found) this.ed.items.push(...f.boxes);
      this.found = found;
      const box = ctx.side.querySelector("#rd-found");
      if (!found.length) {
        box.innerHTML = `<p class="small muted">Nessun risultato.${this.texts.every((t) => !t.str.trim()) ? " Il PDF non contiene testo: usa prima «Testo da scansione (OCR)»." : ""}</p>`;
      } else {
        const label = (k) => (k === "word" ? "Parola" : { cf: "Codice fiscale", iban: "IBAN", email: "Email", phone: "Telefono" }[k]);
        box.innerHTML = `<p class="small"><strong>${plural(found.length, "risultato", "risultati")}</strong>: controllali prima di applicare. Togli la spunta a quelli da lasciare visibili.</p>
          <ul class="rd-list">${found.map((f, i) => `<li><label class="check"><input type="checkbox" data-f="${i}" checked> <span><span class="small muted">${esc(label(f.kind))} · p. ${f.page}</span><br>${esc(f.text)}</span></label><button class="btn ghost small" type="button" data-go="${f.page}">Vedi</button></li>`).join("")}</ul>`;
        box.querySelectorAll("[data-f]").forEach((c) => (c.onchange = () => {
          for (const b of found[+c.dataset.f].boxes) b.off = !c.checked;
          this.ed.draw();
          this.sync(ctx);
        }));
        box.querySelectorAll("[data-go]").forEach((b) => (b.onclick = () => this.ed.show(+b.dataset.go)));
        if (!found.some((f) => f.page === this.ed.page)) this.ed.show(found[0].page);
      }
      this.ed.draw();
      this.sync(ctx);
    },
    active() { return this.ed.items.filter((b) => !b.off && b.w > 0 && b.h > 0); },
    sync(ctx) {
      const boxes = this.active();
      const pages = new Set(boxes.map((b) => b.page)).size;
      ctx.setStatus(boxes.length ? `${plural(boxes.length, "zona da oscurare", "zone da oscurare")} su ${plural(pages, "pagina", "pagine")}` : "Copri le zone da oscurare");
      ctx.setReady(boxes.length > 0);
    },
    async run(ctx) {
      const u = core();
      const L = u.lib();
      const pj = u.pdfjs();
      const boxes = this.active();
      const byPage = new Map();
      for (const b of boxes) { if (!byPage.has(b.page)) byPage.set(b.page, []); byPage.get(b.page).push(b); }
      const doc = await u.openEdit(this.bytes);
      const font = await doc.embedFont(L.StandardFonts.Helvetica);
      const C = doc.context;
      const pad = 1.2; // points around each box, so antialiased edges of letters go too
      const nums = [...byPage.keys()].sort((a, b) => a - b);
      let removedAnnots = 0;
      for (let k = 0; k < nums.length; k++) {
        const n = nums[k];
        ctx.progress(k / nums.length, `Oscuro la pagina ${n}`);
        const pjPage = await this.view.getPage(n);
        const [vx0, vy0, vx1, vy1] = pjPage.view;
        const vpR = this.vps[n - 1];
        // Boxes in PDF user space.
        const rects = byPage.get(n).map((b) => {
          const [ax, ay] = vpR.convertToPdfPoint(b.x * vpR.width, b.y * vpR.height);
          const [bx, by] = vpR.convertToPdfPoint((b.x + b.w) * vpR.width, (b.y + b.h) * vpR.height);
          return { x0: Math.min(ax, bx) - pad, y0: Math.min(ay, by) - pad, x1: Math.max(ax, bx) + pad, y1: Math.max(ay, by) + pad };
        });
        const hit = (r) => rects.some((q) => r.x0 < q.x1 && r.x1 > q.x0 && r.y0 < q.y1 && r.y1 > q.y0);
        // 1. The page as an image, unrotated, annotations left out (the ones kept stay live on the page).
        const s = 200 / 72;
        const vp = pjPage.getViewport({ scale: s, rotation: 0 });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(vp.width); canvas.height = Math.ceil(vp.height);
        const g = canvas.getContext("2d", { alpha: false });
        g.fillStyle = "#fff"; g.fillRect(0, 0, canvas.width, canvas.height);
        await pjPage.render({ canvasContext: g, viewport: vp, annotationMode: pj.AnnotationMode ? pj.AnnotationMode.DISABLE : 0 }).promise;
        g.fillStyle = "#000";
        for (const r of rects) {
          const [ax, ay] = vp.convertToViewportPoint(r.x0, r.y0), [bx, by] = vp.convertToViewportPoint(r.x1, r.y1);
          g.fillRect(Math.floor(Math.min(ax, bx)), Math.floor(Math.min(ay, by)), Math.ceil(Math.abs(bx - ax)) + 1, Math.ceil(Math.abs(by - ay)) + 1);
        }
        const jpg = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.9));
        canvas.width = canvas.height = 0;
        const img = await doc.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
        // 2. The words outside the boxes, as invisible text.
        const words = [];
        for (const it of this.texts[n - 1].items) {
          if (!it.str || !it.str.trim()) continue;
          const t = it.transform, size = Math.hypot(t[2], t[3]);
          if (!size) continue;
          const dn = Math.hypot(t[0], t[1]) || 1, ex = t[0] / dn, ey = t[1] / dn;
          const len = it.str.length, w = it.width || len * size * 0.5;
          const re = /\S+/g;
          let m;
          while ((m = re.exec(it.str))) {
            const st = this.texts[n - 1].styles;
            if (hit(itemRect(it, m.index, m.index + m[0].length, st))) continue;
            const str = toWinAnsi(m[0]);
            if (!str.trim()) continue;
            const f0 = textFrac(it, st, m.index), f1 = textFrac(it, st, m.index + m[0].length);
            const off = w * f0;
            words.push({ str, size, m: [t[0] / size, t[1] / size, t[2] / size, t[3] / size, t[4] + ex * off, t[5] + ey * off], width: w * (f1 - f0) });
          }
        }
        // 3. Replace the page: new resources (old fonts and images are no longer referenced), new content.
        const page = doc.getPage(n - 1);
        page.node.set(L.PDFName.of("Resources"), C.obj({}));
        page.node.delete(L.PDFName.of("Contents"));
        for (const key of ["Thumb", "PieceInfo", "StructParents", "Group"]) page.node.delete(L.PDFName.of(key));
        page.drawImage(img, { x: vx0, y: vy0, width: vx1 - vx0, height: vy1 - vy0 });
        if (words.length) {
          const key = page.node.newFontDictionary("FacileText", font.ref);
          const ops = [];
          for (const wd of words) {
            const natural = textWidth(font, wd.str, wd.size);
            const squeeze = natural > 0 && wd.width > 0 ? Math.max(1, Math.min(1000, (wd.width / natural) * 100)) : 100;
            ops.push(L.beginText(), L.setFontAndSize(key, wd.size), L.setTextRenderingMode(L.TextRenderingMode.Invisible), L.setCharacterSqueeze(squeeze), L.setTextMatrix(...wd.m), L.showText(font.encodeText(wd.str)), L.endText());
          }
          page.pushOperators(...ops);
        }
        // 4. Annotations over a box go (with their form field, value included); the others stay.
        const annots = page.node.Annots();
        if (annots) {
          const keep = [];
          for (const ref of annots.asArray()) {
            const a = C.lookup(ref);
            const rect = a instanceof L.PDFDict && a.lookup(L.PDFName.of("Rect"));
            const nums4 = rect instanceof L.PDFArray ? rect.asArray().map((x) => x.asNumber?.() ?? 0) : null;
            const r = nums4 && { x0: Math.min(nums4[0], nums4[2]), y0: Math.min(nums4[1], nums4[3]), x1: Math.max(nums4[0], nums4[2]), y1: Math.max(nums4[1], nums4[3]) };
            if (r && hit(r)) { removedAnnots++; if (ref instanceof L.PDFRef) dropField(doc, ref); } else keep.push(ref);
          }
          if (keep.length) page.node.set(L.PDFName.of("Annots"), C.obj(keep)); else page.node.delete(L.PDFName.of("Annots"));
        }
        pjPage.cleanup();
      }
      // The structure tree points into the old page contents and can hold their text (alternative descriptions).
      doc.catalog.delete(L.PDFName.of("StructTreeRoot"));
      doc.catalog.delete(L.PDFName.of("MarkInfo"));
      await doc.flush();
      prune(doc);
      const blob = new Blob([await doc.save({ useObjectStreams: true })], { type: "application/pdf" });
      const notes = [
        `${plural(boxes.length, "zona oscurata", "zone oscurate")} su ${plural(nums.length, "pagina", "pagine")}: il contenuto sotto i riquadri è stato cancellato.`,
        "Le pagine oscurate sono diventate immagini, con il testo rimasto ricercabile.",
        ...(removedAnnots ? [`${plural(removedAnnots, "annotazione o campo sotto le zone tolto", "annotazioni o campi sotto le zone tolti")}.`] : []),
        "Controlla anche titolo, autore e segnalibri del file: per toglierli usa «Ripulisci PDF».",
      ];
      return {
        title: "PDF oscurato",
        html: `<ul class="small muted" style="text-align:left;max-width:520px;margin:0 auto">${notes.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`,
        outputs: [{ blob, name: `${u.baseName(this.file.name)}_oscurato.pdf` }],
      };
    },
  };

  /** Removes a widget's field from the form (and parents left with no kids), so its value goes with it. */
  function dropField(doc, ref) {
    const L = core().lib();
    const form = doc.catalog.lookup(L.PDFName.of("AcroForm"));
    if (!(form instanceof L.PDFDict)) return;
    const key = ref.toString();
    const walk = (arr) => {
      if (!(arr instanceof L.PDFArray)) return false;
      for (let i = arr.size() - 1; i >= 0; i--) {
        const r = arr.get(i);
        if (r.toString() === key) { arr.remove(i); continue; }
        const f = doc.context.lookup(r);
        if (f instanceof L.PDFDict) {
          const kids = f.lookup(L.PDFName.of("Kids"));
          if (kids instanceof L.PDFArray && kids.size()) { walk(kids); if (!kids.size()) arr.remove(i); }
        }
      }
    };
    walk(form.lookup(L.PDFName.of("Fields")));
  }
})();
