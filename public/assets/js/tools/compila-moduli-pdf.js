/* FacilePDF — compila-moduli-pdf. Loaded only in this tool's work area, after tools/common.js. */
(function () {
  const { T, V, I, esc, core, tr, isEn, pageGrid, fileHeader, radios, val, plural, loadSingle, isHeic, heicToJpeg, pageParagraphs, extractAll, buildDocx, previewPages } = window.PDFACILE_KIT;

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
})();
