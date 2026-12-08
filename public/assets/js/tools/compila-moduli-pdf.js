/* FacilePDF — compila-moduli-pdf: fill in a PDF form. The form's own checks (numbers, ranges, dates, codice fiscale…)
   and calculations are read from its scripts with fixed patterns and applied here by FacilePDF's own code: the
   scripts inside the PDF, which could come from anyone, are never run. Empty signature fields can be signed by hand. */
(function () {
  const { T, esc, core, isEn, fileHeader, radios, val, plural, forms: FM } = window.PDFACILE_KIT;

  const KIND_LABEL = { email: "Email", phone: "Telefono", cap: "CAP", cf: "Codice fiscale", piva: "Partita IVA", iban: "IBAN" };
  const KIND_EN = { email: "Email", phone: "Phone", cap: "Postcode (CAP)", cf: "Italian tax code (codice fiscale)", piva: "Italian VAT number (partita IVA)", iban: "IBAN" };
  /** "dd/mm/yyyy" as people read it: gg/mm/aaaa in Italian. */
  const showDate = (f) => (isEn() ? f : f.replace(/d/g, "g").replace(/y/g, "a"));
  const fmtNum = (x) => (isEn() ? String(x) : String(x).replace(".", ","));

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
      this.info = fields.map((f) => ({ name: f.getName(), rules: f instanceof L.PDFTextField ? FM.fieldRules(f) : {}, req: f.isRequired() }));
      const box = u.el('<form class="fields" style="display:grid;gap:14px"></form>');
      box.addEventListener("submit", (e) => e.preventDefault()); // no inline handlers: the security policy forbids them
      let checks = 0, calcs = 0;
      fields.forEach((f, i) => {
        const { name, rules: r, req } = this.info[i];
        const label = esc(name.split(".").pop().replace(/[_]+/g, " ")) + (req ? ' <span class="ff-req" title="Obbligatorio">*</span>' : "");
        const id = `ff-${i}`;
        let html = "";
        if (f instanceof L.PDFTextField) {
          const v = esc(f.getText() || "");
          if (r.formula || r.calc) {
            calcs++;
            html = `<div class="field"><label for="${id}">${label}</label><input id="${id}" data-i="${i}" data-calc type="text" readonly tabindex="-1"><small class="muted">Calcolato automaticamente</small></div>`;
          } else {
            const hint = this.hint(r);
            if (hint) checks++;
            const attrs = `${f.getMaxLength() ? ` maxlength="${f.getMaxLength()}"` : ""}${r.number ? ' inputmode="decimal"' : ""}${r.check === "email" ? ' inputmode="email"' : ""}${r.check === "phone" ? ' inputmode="tel"' : ""}${r.date ? ` placeholder="${esc(showDate(r.date))}"` : ""}`;
            html = `<div class="field"><label for="${id}">${label}</label>${f.isMultiline()
              ? `<textarea id="${id}" data-i="${i}" rows="3"${attrs}>${v}</textarea>`
              : `<input id="${id}" data-i="${i}" type="text" value="${v}"${attrs} aria-describedby="${id}-e">`}
              ${hint ? `<small class="muted">${esc(hint)}</small>` : ""}<small class="ff-err" id="${id}-e" role="alert" hidden></small></div>`;
          }
        } else if (f instanceof L.PDFCheckBox) {
          html = `<label class="check"><input id="${id}" data-i="${i}" type="checkbox" ${f.isChecked() ? "checked" : ""}> ${label}</label>`;
        } else if (f instanceof L.PDFDropdown || f instanceof L.PDFOptionList) {
          const sel = f.getSelected();
          html = `<div class="field"><label for="${id}">${label}</label><select id="${id}" data-i="${i}"><option value=""></option>${f.getOptions().map((o) => `<option ${sel.includes(o) ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></div>`;
        } else if (f instanceof L.PDFRadioGroup) {
          const sel = f.getSelected();
          html = `<div class="field"><span class="label">${label}</span><div class="seg">${f.getOptions().map((o) => `<label><input type="radio" name="${id}" data-i="${i}" value="${esc(o)}" ${sel === o ? "checked" : ""}><span>${esc(o)}</span></label>`).join("")}</div></div>`;
        } else if (f instanceof L.PDFSignature) {
          if (f.acroField.dict.has(L.PDFName.of("V"))) {
            html = `<div class="field"><span class="label">${label}</span><p class="small muted">Firmato digitalmente.</p></div>`;
          } else {
            html = `<div class="field ff-sig" data-sig="${i}"><span class="label">${label}</span>
              ${radios(`sig-${i}`, [["empty", "Lascia vuoto (firma digitale)"], ["hand", "Firma a mano"]], "empty")}
              <div data-hand hidden>
                ${radios(`sm-${i}`, [["draw", "Disegna"], ["type", "Scrivi"]], "draw")}
                <div data-sm="draw"><canvas class="sig-pad" aria-label="Area per disegnare la firma"></canvas><button class="btn ghost" type="button" data-clear>Cancella</button></div>
                <div data-sm="type" hidden><input type="text" data-sigtext aria-label="Nome e cognome" autocomplete="name" placeholder="Nome e cognome"></div>
                <p class="small muted">La firma grafica è un'immagine: non ha il valore legale della firma digitale.</p>
              </div>
              <p class="small muted" data-empty>Resta lo spazio per la firma digitale, da apporre poi con Acrobat o con il programma della propria firma digitale.</p></div>`;
          }
        } else {
          return; // buttons are left alone
        }
        box.append(u.el(html));
      });
      ctx.main.append(box);
      if (checks || calcs) ctx.main.append(u.el(`<p class="small muted">Questo modulo ha ${checks ? "controlli sui dati" : ""}${checks && calcs ? " e " : ""}${calcs ? "calcoli automatici" : ""}: FacilePDF li applica senza eseguire gli script contenuti nel PDF.</p>`));
      box.querySelectorAll(".ff-sig").forEach((el) => this.setupSig(ctx, el));
      this.touched = new Set();
      box.addEventListener("input", (e) => this.refresh(ctx, e.target));
      box.addEventListener("change", (e) => { if (e.target.dataset.i !== undefined) this.touched.add(+e.target.dataset.i); this.refresh(ctx, e.target); });
      this.refresh(ctx, null);
    },
    /** One line telling what the field accepts (written in both languages here: it is put together from parts). */
    hint(r) {
      const en = isEn(), parts = [];
      if (r.check) parts.push(en ? KIND_EN[r.check] : KIND_LABEL[r.check]);
      if (r.number) parts.push(r.number.cur ? (en ? "Amount" : "Importo") : en ? "Number" : "Numero");
      if (r.min != null && r.max != null) parts.push(en ? `from ${fmtNum(r.min)} to ${fmtNum(r.max)}` : `da ${fmtNum(r.min)} a ${fmtNum(r.max)}`);
      else if (r.min != null) parts.push(en ? `at least ${fmtNum(r.min)}` : `almeno ${fmtNum(r.min)}`);
      else if (r.max != null) parts.push(en ? `at most ${fmtNum(r.max)}` : `al massimo ${fmtNum(r.max)}`);
      if (r.date) parts.push(en ? `Date in the format ${showDate(r.date)}` : `Data nel formato ${showDate(r.date)}`);
      return parts.join(", ");
    },
    /** The error for a typed value, or "" when it's fine (an empty field is checked only as required). */
    problem(r, value) {
      const v = String(value).trim(), en = isEn();
      if (!v) return "";
      if (r.number) {
        const n = FM.parseNumber(v, r.number.sep);
        if (n == null || Number.isNaN(n)) return en ? "Enter a number." : "Scrivi un numero.";
        const lo = r.min != null ? fmtNum(r.min) : "", hi = r.max != null ? fmtNum(r.max) : "";
        if (lo && hi && (n < r.min || n > r.max)) return en ? `The value must be between ${lo} and ${hi}.` : `Il valore deve essere fra ${lo} e ${hi}.`;
        if (lo && n < r.min) return en ? `The value must be at least ${lo}.` : `Il valore deve essere almeno ${lo}.`;
        if (hi && n > r.max) return en ? `The value must be at most ${hi}.` : `Il valore deve essere al massimo ${hi}.`;
      }
      if (r.date) { const ok = FM.dateCheck(r.date); if (ok && !ok(v)) return en ? `Enter a valid date in the format ${showDate(r.date)}.` : `Scrivi una data valida nel formato ${showDate(r.date)}.`; }
      if (r.check && !FM.CHECKS[r.check](v)) return FM.CHECK_MSG[r.check][en ? 1 : 0];
      return "";
    },
    /** Number value of a field for calculations, as a PDF reader would read it (empty or not a number → 0). */
    numberOf(i, computed) {
      if (computed.has(i)) return computed.get(i);
      const el = this.el(i);
      if (!el) return 0;
      const r = this.info[i].rules;
      let raw;
      if (el.type === "radio") { const c = this.ctx.main.querySelector(`[data-i="${i}"]:checked`); raw = c ? c.value : ""; }
      else if (el.type === "checkbox") raw = el.checked ? "1" : "";
      else raw = el.value;
      const n = FM.parseNumber(raw, r.number ? r.number.sep : isEn() ? 0 : 2);
      return n == null || Number.isNaN(n) ? 0 : n;
    },
    el(i) { return this.ctx.main.querySelector(`[data-i="${i}"]`); },
    /** Works out every calculated field; repeated passes settle totals of totals whatever the order. */
    compute() {
      const byName = new Map(this.info.map((x, i) => [x.name, i]));
      const calcIdx = this.info.map((x, i) => (x.rules.formula || x.rules.calc ? i : -1)).filter((i) => i >= 0);
      const computed = new Map();
      const get = (name) => (byName.has(name) ? this.numberOf(byName.get(name), computed) : 0);
      for (let pass = 0; pass <= calcIdx.length; pass++) {
        let changed = false;
        for (const i of calcIdx) {
          const r = this.info[i].rules;
          let v = null;
          try { v = r.formula ? FM.evalFormula(r.formula, get) : FM.simpleCalc(r.calc.op, r.calc.names.map(get)); } catch (e) { /* a malformed calculation in someone else's PDF: leave it empty */ }
          const x = Number.isFinite(v) ? Math.round(v * 1e10) / 1e10 : null;
          if (computed.get(i) !== x) { computed.set(i, x); changed = true; }
        }
        if (!changed) break;
      }
      return computed;
    },
    refresh(ctx, target) {
      this.ctx = ctx;
      const computed = this.compute();
      this.computed = computed;
      for (const [i, v] of computed) {
        const r = this.info[i].rules;
        this.el(i).value = v == null ? "" : r.number ? FM.formatNumber(v, r.number) : fmtNum(v);
      }
      let bad = 0, missing = 0;
      this.info.forEach((x, i) => {
        const el = this.el(i);
        if (!el || el.dataset.calc !== undefined) return;
        const err = ctx.main.querySelector(`#ff-${i}-e`);
        if (err) {
          const p = this.problem(x.rules, el.value);
          // An error shows once the person has left the field (or for a value already in the PDF), not while typing.
          if (p && (this.touched.has(i) || target === null)) { err.textContent = p; err.hidden = false; }
          else if (!p) err.hidden = true;
          el.setAttribute("aria-invalid", p && !err.hidden ? "true" : "false");
          if (p && !err.hidden) bad++;
        }
        if (x.req) {
          const empty = el.type === "radio" ? !ctx.main.querySelector(`[data-i="${i}"]:checked`) : el.type === "checkbox" ? false : !String(el.value).trim();
          if (empty) missing++;
        }
      });
      ctx.setStatus(bad ? "Correggi i campi segnati in rosso" : missing ? plural(missing, "campo obbligatorio ancora vuoto", "campi obbligatori ancora vuoti") : plural(this.info.length, "campo", "campi"));
      ctx.setReady(!bad);
    },
    setupSig(ctx, el) {
      const i = +el.dataset.sig;
      const st = (this.sigs = this.sigs || {})[i] = { inked: false };
      const pad = el.querySelector("canvas");
      const fit = () => {
        const r = pad.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        pad.width = Math.max(1, r.width * dpr);
        pad.height = Math.max(1, r.height * dpr);
        const c = pad.getContext("2d");
        c.scale(dpr, dpr);
        c.lineCap = c.lineJoin = "round";
        st.inked = false;
      };
      el.addEventListener("change", (e) => {
        if (e.target.name === `sig-${i}`) {
          el.querySelector("[data-hand]").hidden = e.target.value !== "hand";
          el.querySelector("[data-empty]").hidden = e.target.value === "hand";
          if (e.target.value === "hand") requestAnimationFrame(fit);
        }
        if (e.target.name === `sm-${i}`) el.querySelectorAll("[data-sm]").forEach((x) => (x.hidden = x.dataset.sm !== e.target.value));
      });
      let drawing = false, last = null;
      const pos = (e) => { const r = pad.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      pad.addEventListener("pointerdown", (e) => { if (pad.width < 2) fit(); drawing = true; last = pos(e); pad.setPointerCapture(e.pointerId); });
      pad.addEventListener("pointermove", (e) => {
        if (!drawing) return;
        const c = pad.getContext("2d"), p = pos(e);
        c.strokeStyle = "#111";
        c.lineWidth = 2.6;
        c.beginPath(); c.moveTo(...last); c.lineTo(...p); c.stroke();
        last = p; st.inked = true;
      });
      ["pointerup", "pointercancel"].forEach((ev) => pad.addEventListener(ev, () => (drawing = false)));
      el.querySelector("[data-clear]").onclick = fit;
    },
    /** The hand signature of a field as a trimmed PNG, or null if the field stays empty. */
    async handSig(i) {
      const el = this.ctx.main.querySelector(`[data-sig="${i}"]`);
      if (!el || val(el, `sig-${i}`) !== "hand") return null;
      const name = this.info[i].name;
      let canvas;
      if (val(el, `sm-${i}`) === "type") {
        const text = el.querySelector("[data-sigtext]").value.trim();
        if (!text) throw new Error(`Scrivi il nome per la firma «${name}», oppure scegli «Lascia vuoto».`);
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
        if (!this.sigs[i].inked) throw new Error(`Disegna la firma «${name}» nel riquadro, oppure scegli «Lascia vuoto».`);
        canvas = el.querySelector("canvas");
      }
      const t = trim(canvas);
      return { png: new Uint8Array(await (await new Promise((r) => t.toBlob(r, "image/png"))).arrayBuffer()), ratio: t.height / t.width };
    },
    async run(ctx) {
      const u = core();
      const L = u.lib();
      if (this.info.some((x, i) => this.el(i) && this.el(i).dataset.calc === undefined && this.problem(x.rules, this.el(i).value))) {
        this.info.forEach((x, i) => this.touched.add(i));
        this.refresh(ctx, false);
        throw new Error("Correggi i campi segnati in rosso.");
      }
      const doc = await u.openEdit(this.bytes);
      const form = doc.getForm();
      const fields = form.getFields();
      const font = await doc.embedFont(L.StandardFonts.Helvetica);
      const computed = this.compute();
      const shown = new Map(); // fields whose page shows a formatted number while the value stays a plain number
      ctx.main.querySelectorAll("[data-i]").forEach((el) => {
        const i = +el.dataset.i, f = fields[i], r = this.info[i].rules;
        try {
          if (f instanceof L.PDFTextField) {
            if (computed.has(i)) {
              const v = computed.get(i);
              f.setText(v == null ? undefined : String(v));
              if (v != null && r.number) shown.set(f, FM.formatNumber(v, r.number));
            } else if (r.number && el.value.trim()) {
              const n = FM.parseNumber(el.value, r.number.sep);
              f.setText(String(n));
              shown.set(f, FM.formatNumber(n, r.number));
            } else f.setText(el.value || undefined);
          } else if (f instanceof L.PDFCheckBox) (el.checked ? f.check() : f.uncheck());
          else if (f instanceof L.PDFDropdown || f instanceof L.PDFOptionList) { if (el.value) f.select(el.value); else f.clear(); }
          else if (f instanceof L.PDFRadioGroup && el.checked) f.select(el.value);
        } catch (e) {
          throw new Error(`Il campo «${f.getName()}» contiene caratteri non supportati.`);
        }
      });
      for (const [f, text] of shown) {
        try {
          f.updateAppearances(font, (field, widget, fnt) =>
            L.defaultTextFieldAppearanceProvider(new Proxy(field, { get: (t, k) => (k === "getText" ? () => text : Reflect.get(t, k)) }), widget, fnt));
        } catch (e) { /* a currency sign the standard font can't write: the page shows the plain number */ }
      }
      for (const [i, f] of fields.entries()) {
        if (!(f instanceof L.PDFSignature)) continue;
        const sig = await this.handSig(i);
        if (!sig) continue;
        const img = await doc.embedPng(sig.png);
        for (const w of f.acroField.getWidgets()) {
          const page = widgetPage(doc, w, f);
          if (!page) continue;
          drawInBox(page, img, sig.ratio, w.getRectangle(), u.geom(page).rot);
        }
        form.removeField(f); // corrected in tools/common.js
      }
      if (ctx.side.querySelector("#flatten").checked) form.flatten();
      return [{ blob: await u.savePdf(doc), name: `${u.baseName(this.file.name)}_compilato.pdf` }];
    },
  };

  function widgetPage(doc, widget, field) {
    const L = core().lib();
    const ref = doc.context.getObjectRef(widget.dict) || field.ref;
    const p = widget.P();
    return doc.getPages().find((pg) => (p && pg.ref === p) || (pg.node.Annots() && pg.node.Annots().asArray().some((a) => a === ref || (a instanceof L.PDFRef && a.toString() === String(ref)))));
  }
  /** Draws the image as large as fits in the box, centred and upright as the reader sees the page. */
  function drawInBox(page, img, ratio, rect, rot) {
    const L = core().lib();
    const side = rot % 180 ? [rect.height, rect.width] : [rect.width, rect.height];
    let w = side[0] * 0.94, h = w * ratio;
    if (h > side[1] * 0.94) { h = side[1] * 0.94; w = h / ratio; }
    const cx = rect.x + rect.width / 2, cy = rect.y + rect.height / 2;
    const at = { 0: [cx - w / 2, cy - h / 2], 90: [cx + h / 2, cy - w / 2], 180: [cx + w / 2, cy + h / 2], 270: [cx - h / 2, cy + w / 2] }[rot] || [cx - w / 2, cy - h / 2];
    page.drawImage(img, { x: at[0], y: at[1], width: w, height: h, rotate: L.degrees(rot) });
  }
  function trim(canvas) {
    const c = canvas.getContext("2d");
    const { width: w, height: h } = canvas;
    const d = c.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 < 0) throw new Error("La firma è vuota.");
    const out = document.createElement("canvas");
    out.width = x1 - x0 + 13; out.height = y1 - y0 + 13;
    out.getContext("2d").drawImage(canvas, x0, y0, x1 - x0 + 1, y1 - y0 + 1, 6, 6, x1 - x0 + 1, y1 - y0 + 1);
    return out;
  }
})();
