/* FacilePDF — crea-modulo-pdf: turn a PDF into a fillable form. Text fields (one or more lines), checkboxes,
   drop-down menus and date fields are drawn on the page and saved as real form fields (AcroForm). */
(function () {
  const { T, esc, core, isEn, fileHeader, plural, radios, val, boxEditor, boxToPdf } = window.PDFACILE_KIT;

  const TYPES = [["text", "Testo"], ["check", "Casella"], ["select", "Menu"], ["date", "Data"]];
  const DEF = { text: [180, 22], check: [14, 14], select: [150, 22], date: [100, 22] };
  const BASE = () => (isEn() ? { text: "Field", check: "Checkbox", select: "Menu", date: "Date" } : { text: "Campo", check: "Casella", select: "Menu", date: "Data" });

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
      ctx.main.innerHTML = fileHeader(file, plural(this.view.numPages, "pagina", "pagine")) + `
        ${this.existing.size ? `<div class="notice" style="margin:8px 0">Questo PDF ha già ${plural(this.existing.size, "campo", "campi")}: restano e i nuovi si aggiungono.</div>` : ""}
        <p class="small muted">Scegli il tipo di campo, poi trascina sulla pagina per disegnarlo (o tocca per un campo della misura normale).</p><div id="fm-ed"></div>`;
      ctx.side.innerHTML = `<h3>Tipo di campo</h3>
        ${radios("fmtype", TYPES, "text", "cols")}
        <div id="fm-props" hidden>
          <h3 style="margin-top:16px">Campo selezionato</h3>
          <div class="field"><label for="fm-name">Nome del campo</label><input id="fm-name" type="text"></div>
          <div class="field" data-for="select"><label for="fm-opts">Voci del menu, una per riga</label><textarea id="fm-opts" rows="4"></textarea></div>
          <label class="check" data-for="text"><input type="checkbox" id="fm-multi"> Su più righe</label>
          <label class="check"><input type="checkbox" id="fm-req"> Obbligatorio</label>
        </div>
        <p class="hint small muted">Il PDF si compila con qualsiasi lettore PDF, anche dal telefono, oppure con «Compila moduli».</p>`;
      const self = this;
      this.ed = boxEditor(ctx, this.view, ctx.main.querySelector("#fm-ed"), {
        mode: () => val(ctx.side, "fmtype"),
        tap(x, y) {
          const type = val(ctx.side, "fmtype"), p = self.ed.sizes[self.ed.page];
          const w = DEF[type][0] / p.w, h = DEF[type][1] / p.h;
          return self.init({ type, x: Math.max(0, Math.min(1 - w, x - w / 2)), y: Math.max(0, Math.min(1 - h, y - h / 2)), w, h });
        },
        made: (it) => this.init(it),
        ratio: (it) => (it.type === "check" ? 1 : null),
        paint: (el, it) => { el.classList.add("fm-" + it.type); el.insertAdjacentHTML("afterbegin", `<span class="fm-label">${esc(it.type === "check" ? "✓" : it.name)}</span>`); },
        select: (it) => this.props(ctx, it),
        change: () => { this.props(ctx, this.ed.selected); this.sync(ctx); },
      });
      const sel = () => this.ed.selected;
      ctx.side.querySelector("#fm-name").addEventListener("input", (e) => { if (sel()) { sel().name = e.target.value; this.ed.draw(); this.sync(ctx); } });
      ctx.side.querySelector("#fm-opts").addEventListener("input", (e) => { if (sel()) sel().options = e.target.value.split("\n").map((s) => s.trim()).filter(Boolean); this.sync(ctx); });
      ctx.side.querySelector("#fm-multi").onchange = (e) => { if (sel()) sel().multi = e.target.checked; };
      ctx.side.querySelector("#fm-req").onchange = (e) => { if (sel()) sel().req = e.target.checked; };
      await this.ed.show(1);
      this.sync(ctx);
    },
    reset() { if (this.view) { this.view.destroy(); this.view = null; } },
    init(it) {
      const base = BASE()[it.type];
      const used = new Set([...this.existing, ...this.ed.items.map((x) => x.name)]);
      let n = this.count[it.type] || 0, name;
      do name = `${base} ${++n}`; while (used.has(name));
      this.count[it.type] = n;
      if (it.type === "check") { const p = this.ed.sizes[this.ed.page]; it.h = (it.w * p.w) / p.h; }
      return { ...it, name, options: it.type === "select" ? (isEn() ? ["Option 1", "Option 2"] : ["Opzione 1", "Opzione 2"]) : [], multi: false, req: false };
    },
    props(ctx, it) {
      const box = ctx.side.querySelector("#fm-props");
      box.hidden = !it;
      if (!it) return;
      ctx.side.querySelector("#fm-name").value = it.name;
      ctx.side.querySelector("#fm-opts").value = it.options.join("\n");
      ctx.side.querySelector("#fm-multi").checked = it.multi;
      ctx.side.querySelector("#fm-req").checked = it.req;
      box.querySelector('[data-for="select"]').hidden = it.type !== "select";
      box.querySelector('[data-for="text"]').hidden = it.type !== "text";
    },
    problem() {
      const names = this.ed.items.map((x) => x.name.trim());
      if (names.some((n) => !n)) return "Dai un nome a ogni campo.";
      const dup = names.find((n, i) => names.indexOf(n) !== i || this.existing.has(n));
      if (dup) return `Il nome «${dup}» è usato due volte: ogni campo deve avere un nome diverso.`;
      if (this.ed.items.some((x) => x.type === "select" && !x.options.length)) return "Scrivi almeno una voce per ogni menu.";
      return "";
    },
    sync(ctx) {
      const n = this.ed.items.length, p = n ? this.problem() : "";
      ctx.setStatus(p || (n ? plural(n, "campo", "campi") : "Disegna i campi sulla pagina"));
      ctx.setReady(n > 0 && !p);
    },
    async run(ctx) {
      const u = core();
      const L = u.lib();
      const doc = await u.openEdit(this.bytes);
      const form = doc.getForm();
      const font = await doc.embedFont(L.StandardFonts.Helvetica);
      const fmt = isEn() ? "mm/dd/yyyy" : "dd/mm/yyyy";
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
        } else if (it.type === "select") {
          field = form.createDropdown(name);
          field.addOptions(it.options);
          field.addToPage(page, opts);
        } else {
          field = form.createTextField(name);
          if (it.type === "text" && it.multi) field.enableMultiline();
          field.addToPage(page, opts);
          if (it.type === "date") {
            const js = (code) => doc.context.obj({ S: "JavaScript", JS: L.PDFString.of(code) });
            field.acroField.dict.set(L.PDFName.of("AA"), doc.context.obj({ K: js(`AFDate_KeystrokeEx("${fmt}");`), F: js(`AFDate_FormatEx("${fmt}");`) }));
            field.acroField.dict.set(L.PDFName.of("TU"), L.PDFHexString.fromText(fmt));
          }
        }
        if (it.req) field.enableRequired();
      }
      form.updateFieldAppearances(font);
      return [{ blob: await u.savePdf(doc), name: `${u.baseName(this.file.name)}_modulo.pdf` }];
    },
  };
})();
