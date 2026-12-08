/* FacilePDF — crea-modulo-pdf: turn a PDF into a fillable form. Text fields (with content checks), checkboxes, choices
   (radio buttons), drop-down menus, dates, calculated fields and signature fields are drawn on the page and saved as
   real form fields (AcroForm). Checks and calculations are small scripts written from fixed templates: nobody types code. */
(function () {
  const { T, esc, core, isEn, fileHeader, plural, radios, val, boxEditor, boxToPdf, forms: FM } = window.PDFACILE_KIT;

  const TYPES = [["text", "Testo"], ["check", "Casella"], ["radio", "Scelta"], ["select", "Menu"], ["date", "Data"], ["calc", "Calcolo"], ["sig", "Firma"]];
  const DEF = { text: [180, 22], check: [14, 14], radio: [14, 14], select: [150, 22], date: [100, 22], calc: [100, 22], sig: [180, 50] };
  const BASE = () => (isEn()
    ? { text: "Field", check: "Checkbox", radio: "Choice", select: "Menu", date: "Date", calc: "Calculation", sig: "Signature" }
    : { text: "Campo", check: "Casella", radio: "Scelta", select: "Menu", date: "Data", calc: "Calcolo", sig: "Firma" });
  const KINDS = [["free", "Testo libero"], ["number", "Numero"], ["eur", "Importo in €"], ["email", "Email"], ["phone", "Telefono"], ["cap", "CAP"], ["cf", "Codice fiscale"], ["piva", "Partita IVA"], ["iban", "IBAN"]];
  const KIND_EN = { free: "Free text", number: "Number", eur: "Amount in €", email: "Email", phone: "Phone", cap: "Postcode (CAP)", cf: "Italian tax code", piva: "Italian VAT number", iban: "IBAN" };
  const OPS = [["sum", "Somma"], ["avg", "Valore medio"], ["min", "Minimo"], ["max", "Massimo"], ["prd", "Prodotto"], ["formula", "Formula"]];
  const MAXLEN = { cap: 5, cf: 16 };
  const ROUND = new Set(["check", "radio"]);
  const options = (list, v) => list.map(([k, l]) => `<option value="${k}" ${k === v ? "selected" : ""}>${esc(l)}</option>`).join("");
  const decs = (n) => options([0, 1, 2, 3, 4].map((d) => [String(d), String(d)]), String(n));

  T["crea-modulo-pdf"] = {
    async onFiles(ctx, [file]) {
      const u = core();
      this.file = file;
      this.bytes = await u.bytes(file);
      const doc = await u.openEdit(this.bytes);
      if (doc.isEncrypted) throw u.encryptedError();
      this.existing = new Set(doc.getForm().getFields().map((f) => f.getName()));
      this.view = await u.openView(this.bytes);
      this.count = {};
      this.newGroup = false;
      ctx.main.innerHTML = fileHeader(file, plural(this.view.numPages, "pagina", "pagine")) + `
        ${this.existing.size ? `<div class="notice" style="margin:8px 0">Questo PDF ha già ${plural(this.existing.size, "campo", "campi")}: restano e i nuovi si aggiungono.</div>` : ""}
        <p class="small muted">Scegli il tipo di campo, poi trascina sulla pagina per disegnarlo (o tocca per un campo della misura normale).</p><div id="fm-ed"></div>`;
      ctx.side.innerHTML = `<h3>Tipo di campo</h3>
        ${radios("fmtype", TYPES, "text", "fm-types")}
        <div id="fm-props" hidden>
          <h3 style="margin-top:16px">Campo selezionato</h3>
          <div class="field"><label for="fm-name" id="fm-name-l">Nome del campo</label><input id="fm-name" type="text"></div>
          <div data-for="radio">
            <div class="field"><label for="fm-val">Valore di questa opzione</label><input id="fm-val" type="text"></div>
            <p class="small muted">Tocca la pagina per aggiungere altre opzioni a questo gruppo: chi compila ne potrà scegliere una sola.</p>
            <button class="btn" type="button" id="fm-newgroup">Inizia un nuovo gruppo</button>
          </div>
          <div class="field" data-for="select"><label for="fm-opts">Voci del menu, una per riga</label><textarea id="fm-opts" rows="4"></textarea></div>
          <div data-for="text">
            <div class="field"><label for="fm-kind">Tipo di contenuto</label><select id="fm-kind">${options(KINDS, "free")}</select></div>
            <div data-k="free">
              <div class="field"><label for="fm-maxlen">Lunghezza massima (facoltativa)</label><input id="fm-maxlen" type="number" min="1" max="999" inputmode="numeric"></div>
              <label class="check"><input type="checkbox" id="fm-comb"> Una casella per ogni carattere</label>
              <label class="check"><input type="checkbox" id="fm-multi"> Su più righe</label>
            </div>
            <div data-k="num">
              <div class="field" data-k="number"><label for="fm-dec">Decimali</label><select id="fm-dec">${decs(0)}</select></div>
              <div class="fm-pair">
                <div class="field"><label for="fm-min">Minimo (facoltativo)</label><input id="fm-min" type="text" inputmode="decimal"></div>
                <div class="field"><label for="fm-max">Massimo (facoltativo)</label><input id="fm-max" type="text" inputmode="decimal"></div>
              </div>
            </div>
          </div>
          <div data-for="calc">
            <div class="field"><label for="fm-op">Operazione</label><select id="fm-op">${options(OPS, "sum")}</select></div>
            <div data-op="list"><p class="label">Campi da calcolare</p><div id="fm-src" class="fm-src"></div></div>
            <div data-op="formula">
              <div class="field"><label for="fm-formula">Formula</label><input id="fm-formula" type="text" placeholder="[Quantità] × [Prezzo]" autocomplete="off" spellcheck="false"></div>
              <p class="small muted">Tocca un campo per inserirlo. Puoi usare numeri, + − × ÷ e parentesi.</p>
              <div id="fm-chips" class="fm-chips"></div>
            </div>
            <div class="fm-pair">
              <div class="field"><label for="fm-cfmt">Formato</label><select id="fm-cfmt">${options([["num", "Numero"], ["eur", "Importo in €"]], "num")}</select></div>
              <div class="field"><label for="fm-cdec">Decimali</label><select id="fm-cdec">${decs(2)}</select></div>
            </div>
          </div>
          <div data-for="sig">
            <label class="check"><input type="checkbox" id="fm-lock"> Dopo la firma blocca tutti i campi</label>
            <p class="small muted">È lo spazio per la firma digitale, da apporre con Acrobat o con il programma della propria firma digitale. Con «Compila moduli» si può anche firmare a mano, ma una firma grafica non ha il valore legale della firma digitale.</p>
          </div>
          <label class="check" data-for="req"><input type="checkbox" id="fm-req"> Obbligatorio</label>
        </div>
        <p class="notice small" id="fm-script" hidden>Questo modulo conterrà piccoli script, per date, calcoli o controlli. Alcuni filtri di posta e uffici pubblici bloccano i PDF con script: per un modulo da mandare alla pubblica amministrazione, preferisci campi senza calcoli e controlli.</p>
        <p class="hint small muted">Il PDF si compila con qualsiasi lettore PDF, anche dal telefono, oppure con «Compila moduli».</p>
        <p class="hint small muted" id="fm-where" hidden>Calcoli e controlli funzionano in Adobe Acrobat e Reader, Firefox e Foxit, in parte in Chrome; non in Anteprima di Mac e iPhone né in molte app Android. «Compila moduli» li applica sempre.</p>`;
      const self = this;
      this.ed = boxEditor(ctx, this.view, ctx.main.querySelector("#fm-ed"), {
        mode: () => val(ctx.side, "fmtype"),
        tap(x, y) {
          const type = val(ctx.side, "fmtype"), p = self.ed.sizes[self.ed.page];
          const w = DEF[type][0] / p.w, h = DEF[type][1] / p.h;
          return self.init({ type, x: Math.max(0, Math.min(1 - w, x - w / 2)), y: Math.max(0, Math.min(1 - h, y - h / 2)), w, h });
        },
        made: (it) => this.init(it),
        ratio: (it) => (ROUND.has(it.type) ? 1 : null),
        paint: (el, it) => {
          el.classList.add("fm-" + it.type);
          if (it.type === "radio") el.style.setProperty("--g", (this.groups().indexOf(it.name) * 67) % 360);
          const label = it.type === "check" ? "✓" : it.type === "radio" ? it.value : it.type === "calc" ? "= " + it.name : it.name;
          el.insertAdjacentHTML("afterbegin", `<span class="fm-label">${esc(label)}</span>`);
        },
        select: (it) => this.props(ctx, it),
        change: () => { this.props(ctx, this.ed.selected); this.sync(ctx); },
      });
      this.wire(ctx);
      await this.ed.show(1);
      this.sync(ctx);
    },
    reset() { if (this.view) { this.view.destroy(); this.view = null; } },
    /** Names of the choice groups, in the order they were made (each gets its own colour on the page). */
    groups() { return [...new Set(this.ed.items.filter((x) => x.type === "radio").map((x) => x.name))]; },
    init(it) {
      const prev = this.ed.selected;
      const base = BASE()[it.type];
      const extra = { value: "", options: [], multi: false, req: false, kind: "free", maxLen: "", comb: false, dec: 0, min: "", max: "", op: "sum", src: [], formula: "", cfmt: "num", cdec: 2, lock: false };
      if (ROUND.has(it.type)) { const p = this.ed.sizes[this.ed.page]; it.h = (it.w * p.w) / p.h; }
      const opt = (n) => (isEn() ? `Option ${n}` : `Opzione ${n}`);
      if (it.type === "radio" && prev && prev.type === "radio" && !this.newGroup && this.ed.items.includes(prev)) {
        // A new choice joins the group of the selected one, until «Inizia un nuovo gruppo».
        const same = this.ed.items.filter((x) => x.type === "radio" && x.name === prev.name);
        let n = same.length;
        do n++; while (same.some((x) => x.value === opt(n)));
        return { ...it, ...extra, name: prev.name, value: opt(n), req: prev.req };
      }
      this.newGroup = false;
      const used = new Set([...this.existing, ...this.ed.items.map((x) => x.name)]);
      let n = this.count[it.type] || 0, name;
      do name = `${base} ${++n}`; while (used.has(name));
      this.count[it.type] = n;
      if (it.type === "select") extra.options = [opt(1), opt(2)];
      if (it.type === "radio") extra.value = opt(1);
      return { ...it, ...extra, name };
    },
    /** Text and calculated fields that a calculation can use (not the field itself). */
    numeric(it) { return this.ed.items.filter((x) => x !== it && (x.type === "text" || x.type === "calc")); },
    wire(ctx) {
      const $ = (s) => ctx.side.querySelector(s);
      const sel = () => this.ed.selected;
      const set = (fn, redraw) => (e) => { const it = sel(); if (!it) return; fn(it, e.target); if (redraw) this.ed.draw(); this.props(ctx, it); this.sync(ctx); };
      let before = null;
      $("#fm-name").addEventListener("focus", () => { before = sel() && sel().name; });
      $("#fm-name").addEventListener("input", set((it, t) => {
        const old = it.name;
        // Renaming one choice renames its whole group.
        for (const x of it.type === "radio" ? this.ed.items.filter((y) => y.type === "radio" && y.name === old) : [it]) x.name = t.value;
      }, true));
      $("#fm-name").addEventListener("change", (e) => {
        // Formulas follow the rename once it is finished (not at every key, which could pass through another field's name).
        const now = e.target.value;
        if (before == null || before === now) return;
        for (const x of this.ed.items) if (x.type === "calc" && x.formula) x.formula = x.formula.split(`[${before}]`).join(`[${now}]`);
        before = now;
        this.props(ctx, sel());
        this.sync(ctx);
      });
      $("#fm-val").addEventListener("input", set((it, t) => (it.value = t.value), true));
      $("#fm-newgroup").onclick = () => { this.newGroup = true; ctx.side.querySelector('[name="fmtype"][value="radio"]').checked = true; this.ed.select(null); this.props(ctx, null); };
      $("#fm-opts").addEventListener("input", (e) => { if (sel()) sel().options = e.target.value.split("\n").map((s) => s.trim()).filter(Boolean); this.sync(ctx); });
      $("#fm-kind").onchange = set((it, t) => { it.kind = t.value; if (MAXLEN[it.kind]) it.maxLen = ""; if (it.kind !== "free") it.comb = it.multi = false; });
      $("#fm-maxlen").addEventListener("input", (e) => { if (sel()) sel().maxLen = e.target.value; this.sync(ctx); });
      $("#fm-comb").onchange = set((it, t) => { it.comb = t.checked; if (t.checked) it.multi = false; });
      $("#fm-multi").onchange = set((it, t) => { it.multi = t.checked; if (t.checked) it.comb = false; });
      $("#fm-dec").onchange = set((it, t) => (it.dec = +t.value));
      $("#fm-min").addEventListener("input", (e) => { if (sel()) sel().min = e.target.value; this.sync(ctx); });
      $("#fm-max").addEventListener("input", (e) => { if (sel()) sel().max = e.target.value; this.sync(ctx); });
      $("#fm-op").onchange = set((it, t) => (it.op = t.value));
      $("#fm-src").addEventListener("change", (e) => {
        const it = sel(), other = this.numeric(it)[+e.target.dataset.i];
        if (!it || !other) return;
        it.src = e.target.checked ? [...it.src, other] : it.src.filter((x) => x !== other);
        this.sync(ctx);
      });
      $("#fm-formula").addEventListener("input", (e) => { if (sel()) sel().formula = e.target.value; this.sync(ctx); });
      $("#fm-chips").addEventListener("click", (e) => {
        const b = e.target.closest("button");
        const it = sel();
        if (!b || !it) return;
        const inp = $("#fm-formula"), ins = `[${b.dataset.name}]`;
        const a = inp.selectionStart ?? inp.value.length, z = inp.selectionEnd ?? a;
        inp.value = inp.value.slice(0, a) + ins + inp.value.slice(z);
        it.formula = inp.value;
        inp.focus();
        inp.setSelectionRange(a + ins.length, a + ins.length);
        this.sync(ctx);
      });
      $("#fm-cfmt").onchange = set((it, t) => { it.cfmt = t.value; if (t.value === "eur") it.cdec = 2; });
      $("#fm-cdec").onchange = set((it, t) => (it.cdec = +t.value));
      $("#fm-lock").onchange = set((it, t) => (it.lock = t.checked));
      $("#fm-req").onchange = set((it, t) => {
        for (const x of it.type === "radio" ? this.ed.items.filter((y) => y.type === "radio" && y.name === it.name) : [it]) x.req = t.checked;
      });
    },
    props(ctx, it) {
      const $ = (s) => ctx.side.querySelector(s);
      const box = $("#fm-props");
      box.hidden = !it;
      if (!it) return;
      const keep = (el, v) => { if (document.activeElement !== el) el.value = v; };
      $("#fm-name-l").textContent = it.type === "radio" ? "Nome del gruppo" : "Nome del campo";
      keep($("#fm-name"), it.name);
      keep($("#fm-val"), it.value);
      keep($("#fm-opts"), it.options.join("\n"));
      $("#fm-kind").value = it.kind;
      keep($("#fm-maxlen"), it.maxLen);
      $("#fm-comb").checked = it.comb;
      $("#fm-multi").checked = it.multi;
      $("#fm-dec").value = String(it.dec);
      keep($("#fm-min"), it.min);
      keep($("#fm-max"), it.max);
      $("#fm-op").value = it.op;
      keep($("#fm-formula"), it.formula);
      $("#fm-cfmt").value = it.cfmt;
      $("#fm-cdec").value = String(it.cdec);
      $("#fm-cdec").disabled = it.cfmt === "eur";
      $("#fm-lock").checked = it.lock;
      $("#fm-req").checked = it.req;
      for (const el of box.querySelectorAll("[data-for]")) el.hidden = el.dataset.for === "req" ? it.type === "calc" : el.dataset.for !== it.type;
      const num = it.kind === "number" || it.kind === "eur";
      box.querySelector('[data-k="free"]').hidden = it.kind !== "free";
      box.querySelector('[data-k="num"]').hidden = !num;
      box.querySelector('[data-k="number"]').hidden = it.kind !== "number";
      box.querySelector('[data-op="list"]').hidden = it.op === "formula";
      box.querySelector('[data-op="formula"]').hidden = it.op !== "formula";
      if (it.type === "calc") {
        const list = this.numeric(it);
        // Rebuilt only when something changed: a rebuild between press and release would swallow a click on a chip.
        const fill = (el, html) => { if (el.innerHTML !== html) el.innerHTML = html; };
        fill($("#fm-src"), list.length
          ? list.map((x, i) => `<label class="check"><input type="checkbox" data-i="${i}"${it.src.includes(x) ? ' checked=""' : ""}> ${esc(x.name)}</label>`).join("")
          : `<p class="small muted">Disegna prima i campi di testo con i numeri da calcolare.</p>`);
        list.forEach((x, i) => { const c = $(`#fm-src [data-i="${i}"]`); if (c) c.checked = it.src.includes(x); });
        fill($("#fm-chips"), list.map((x) => `<button class="chip" type="button" data-name="${esc(x.name)}">${esc(x.name)}</button>`).join(""));
      }
    },
    /** Every reason the form can't be saved yet, the first one first. */
    problem() {
      const items = this.ed.items;
      if (items.some((x) => !x.name.trim())) return "Dai un nome a ogni campo.";
      const br = items.find((x) => /[[\]]/.test(x.name));
      if (br) return `Il nome «${br.name.trim()}» non può contenere parentesi quadre.`;
      const names = [...items.filter((x) => x.type !== "radio").map((x) => x.name.trim()), ...this.groups().map((g) => g.trim())];
      const dup = names.find((n, i) => names.indexOf(n) !== i || this.existing.has(n));
      if (dup) return `Il nome «${dup}» è usato due volte: ogni campo deve avere un nome diverso.`;
      for (const g of this.groups()) {
        const opts = items.filter((x) => x.type === "radio" && x.name === g).map((x) => x.value.trim());
        if (opts.length < 2) return `Il gruppo «${g.trim()}» ha una sola opzione: tocca la pagina per aggiungerne un'altra.`;
        if (opts.some((v) => !v)) return `Dai un valore a ogni opzione del gruppo «${g.trim()}».`;
        const d = opts.find((v, i) => opts.indexOf(v) !== i);
        if (d) return `Nel gruppo «${g.trim()}» il valore «${d}» è usato due volte.`;
      }
      if (items.some((x) => x.type === "select" && !x.options.length)) return "Scrivi almeno una voce per ogni menu.";
      for (const x of items.filter((y) => y.type === "text")) {
        const n = x.name.trim();
        if (x.kind === "free" && x.maxLen !== "" && !(+x.maxLen >= 1 && Number.isInteger(+x.maxLen))) return `La lunghezza massima di «${n}» deve essere un numero intero.`;
        if (x.kind === "free" && x.comb && !x.maxLen) return `Per avere una casella per ogni carattere, scrivi la lunghezza massima di «${n}».`;
        if (x.kind === "number" || x.kind === "eur") {
          const lo = FM.parseNumber(x.min, 2), hi = FM.parseNumber(x.max, 2);
          if (Number.isNaN(lo) || Number.isNaN(hi)) return `Il minimo e il massimo di «${n}» devono essere numeri.`;
          if (lo != null && hi != null && lo > hi) return `Il minimo di «${n}» è più grande del massimo.`;
        }
      }
      const calcs = items.filter((x) => x.type === "calc");
      const known = new Set([...this.existing, ...items.filter((x) => x.type === "text" || x.type === "calc").map((x) => x.name.trim())]);
      const deps = new Map();
      for (const c of calcs) {
        const n = c.name.trim();
        if (c.op === "formula") {
          let ast;
          try { ast = FM.parseFormula(c.formula); } catch (e) { return `Formula di «${n}»: ${e.message}`; }
          const used = [...FM.formulaFields(ast)];
          const miss = used.find((f) => !known.has(f));
          if (miss) return `La formula di «${n}» usa «${miss}», che non è un campo di testo o di calcolo.`;
          if (used.includes(n)) return `La formula di «${n}» usa il campo stesso.`;
          deps.set(c, used);
        } else {
          const src = c.src.filter((x) => items.includes(x));
          if (!src.length) return `Scegli i campi da calcolare per «${n}».`;
          deps.set(c, src.map((x) => x.name.trim()));
        }
      }
      // Calculations that depend on each other in a circle would never settle.
      const byName = new Map(calcs.map((c) => [c.name.trim(), c]));
      const state = new Map();
      const visit = (c) => {
        if (state.get(c) === 2) return null;
        if (state.get(c) === 1) return c;
        state.set(c, 1);
        for (const d of deps.get(c) || []) { const o = byName.get(d); const loop = o && visit(o); if (loop) return loop; }
        state.set(c, 2);
        return null;
      };
      for (const c of calcs) { const loop = visit(c); if (loop) return `I calcoli di «${loop.name.trim()}» girano in tondo: un campo dipende da un altro che dipende da lui.`; }
      return "";
    },
    sync(ctx) {
      const n = this.ed.items.length, p = n ? this.problem() : "";
      const radiosN = this.ed.items.filter((x) => x.type === "radio").length, groupsN = this.groups().length;
      const fields = n - radiosN + groupsN;
      ctx.setStatus(p || (n ? plural(fields, "campo", "campi") : "Disegna i campi sulla pagina"));
      ctx.setReady(n > 0 && !p);
      const scripts = this.ed.items.some((x) => x.type === "date" || x.type === "calc" || (x.type === "text" && x.kind !== "free"));
      ctx.side.querySelector("#fm-script").hidden = !scripts;
      ctx.side.querySelector("#fm-where").hidden = !this.ed.items.some((x) => x.type === "calc" || (x.type === "text" && x.kind !== "free"));
    },
    async run(ctx) {
      const u = core();
      const L = u.lib();
      const doc = await u.openEdit(this.bytes);
      const form = doc.getForm();
      const font = await doc.embedFont(L.StandardFonts.Helvetica);
      const en = isEn();
      const fmt = en ? "mm/dd/yyyy" : "dd/mm/yyyy";
      const sep = en ? 0 : 2;
      const N = (k) => L.PDFName.of(k);
      // Scripts go in as Unicode text strings: field names with accents or brackets can't break the PDF syntax,
      // and jsStr() keeps every name and message inside its JavaScript string.
      const js = (code) => doc.context.obj({ S: "JavaScript", JS: L.PDFHexString.fromText(code) });
      const setAA = (field, acts) => {
        const d = {};
        for (const [k, code] of Object.entries(acts)) if (code) d[k] = js(code);
        if (Object.keys(d).length) field.acroField.dict.set(N("AA"), doc.context.obj(d));
      };
      const tip = (field, text) => field.acroField.dict.set(N("TU"), L.PDFHexString.fromText(text));
      const numArgs = (kind, dec) => (kind === "eur" ? (en ? [2, 0, "€", true] : [2, 2, " €", false]) : [dec, sep, "", true]);
      const numJs = ([dec, s, cur, pre]) => ({
        K: `AFNumber_Keystroke(${dec}, ${s}, 0, 0, ${FM.jsStr(cur)}, ${pre});`,
        F: `AFNumber_Format(${dec}, ${s}, 0, 0, ${FM.jsStr(cur)}, ${pre});`,
      });
      const calcFields = new Map();
      const doneGroups = new Set();
      for (const it of this.ed.items) {
        const page = doc.getPage(it.page - 1);
        const g = u.geom(page);
        const r = boxToPdf(page, it);
        const opts = { ...r, rotate: L.degrees(g.rot), borderColor: L.rgb(0.45, 0.5, 0.6), borderWidth: 0.8, backgroundColor: L.rgb(0.93, 0.95, 1), font };
        const name = it.name.trim();
        let field;
        if (it.type === "check") {
          field = form.createCheckBox(name);
          field.addToPage(page, { ...opts, font: undefined });
        } else if (it.type === "radio") {
          if (doneGroups.has(name)) continue;
          doneGroups.add(name);
          field = form.createRadioGroup(name);
          const list = this.ed.items.filter((x) => x.type === "radio" && x.name.trim() === name);
          for (const o of list) {
            const pg = doc.getPage(o.page - 1);
            field.addOptionToPage(o.value.trim(), pg, { ...boxToPdf(pg, o), rotate: L.degrees(u.geom(pg).rot), borderColor: opts.borderColor, borderWidth: 0.8, backgroundColor: opts.backgroundColor });
          }
          if (list.some((x) => x.req)) field.enableRequired();
          continue;
        } else if (it.type === "select") {
          field = form.createDropdown(name);
          field.addOptions(it.options);
          field.addToPage(page, opts);
        } else if (it.type === "sig") {
          // pdf-lib has no signature fields: an empty text field gives the widget, then it becomes a signature field (/FT /Sig).
          field = form.createTextField(name);
          field.addToPage(page, opts);
          const d = field.acroField.dict;
          d.set(N("FT"), N("Sig"));
          d.delete(N("V"));
          tip(field, en ? "Signature" : "Firma");
          if (it.lock) d.set(N("Lock"), doc.context.obj({ Type: "SigFieldLock", Action: "All" }));
          if (it.req) d.set(N("Ff"), L.PDFNumber.of(2));
          continue;
        } else {
          field = form.createTextField(name);
          if (it.type === "text" && it.kind === "free" && it.multi) field.enableMultiline();
          if (it.type === "text" && it.kind === "free" && it.maxLen) { field.setMaxLength(+it.maxLen); if (it.comb) field.enableCombing(); }
          if (it.type === "text" && MAXLEN[it.kind]) field.setMaxLength(MAXLEN[it.kind]);
          field.addToPage(page, opts);
          if (it.type === "date") {
            setAA(field, { K: `AFDate_KeystrokeEx(${FM.jsStr(fmt)});`, F: `AFDate_FormatEx(${FM.jsStr(fmt)});` });
            tip(field, fmt);
          } else if (it.type === "calc") {
            field.enableReadOnly();
            const nf = numJs(numArgs(it.cfmt, it.cdec));
            let C;
            if (it.op === "formula") {
              const ast = FM.parseFormula(it.formula);
              C = `${FM.marker("formula", it.formula)}
var d = this;
function v(n) { var f = d.getField(n); var x = f ? AFMakeNumber(f.value) : null; return x === null || isNaN(x) ? 0 : x; }
var r = ${FM.formulaJs(ast)};
event.value = isFinite(r) ? r : "";`;
            } else {
              const names = it.src.filter((x) => this.ed.items.includes(x)).map((x) => FM.jsStr(x.name.trim()));
              C = `AFSimple_Calculate(${FM.jsStr(FM.CALC_OPS[it.op])}, new Array(${names.join(", ")}));`;
            }
            setAA(field, { ...nf, C });
            tip(field, en ? "Calculated automatically" : "Calcolato automaticamente");
            calcFields.set(name, { field, it });
          } else if (it.kind === "number" || it.kind === "eur") {
            const lo = FM.parseNumber(it.min, 2), hi = FM.parseNumber(it.max, 2);
            const V = lo != null || hi != null ? `AFRange_Validate(${lo != null}, ${lo ?? 0}, ${hi != null}, ${hi ?? 0});` : "";
            setAA(field, { ...numJs(numArgs(it.kind, it.dec)), V });
            tip(field, en ? KIND_EN[it.kind] : KINDS.find((k) => k[0] === it.kind)[1]);
          } else if (FM.CHECKS[it.kind]) {
            const msg = FM.CHECK_MSG[it.kind][en ? 1 : 0];
            setAA(field, { V: `${FM.marker("check", it.kind)}
var ok = ${FM.CHECKS[it.kind].toString()};
if (event.value !== "" && !ok(String(event.value))) { app.alert(${FM.jsStr(msg)}); event.rc = false; }` });
            tip(field, en ? KIND_EN[it.kind] : KINDS.find((k) => k[0] === it.kind)[1]);
          }
        }
        if (it.req) field.enableRequired();
      }
      if (calcFields.size) {
        // Calculation order (/CO): a total comes after the fields it adds up.
        const order = [], seen = new Set();
        const deps = (it) => (it.op === "formula" ? [...FM.formulaFields(FM.parseFormula(it.formula))] : it.src.map((x) => x.name.trim()));
        const visit = (name) => {
          if (seen.has(name) || !calcFields.has(name)) return;
          seen.add(name);
          deps(calcFields.get(name).it).forEach(visit);
          order.push(calcFields.get(name).field.ref);
        };
        [...calcFields.keys()].forEach(visit);
        const af = form.acroForm.dict;
        const co = af.lookup(N("CO"));
        if (co instanceof L.PDFArray) order.forEach((r) => co.push(r));
        else af.set(N("CO"), doc.context.obj(order));
      }
      form.updateFieldAppearances(font);
      return [{ blob: await u.savePdf(doc), name: `${u.baseName(this.file.name)}_modulo.pdf` }];
    },
  };
})();
