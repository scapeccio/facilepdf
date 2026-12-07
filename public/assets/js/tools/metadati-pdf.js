/* FacilePDF — metadati-pdf: see, edit or remove the information stored inside a PDF (title, author, program, dates,
   XMP block). Also registers the variant rimuovi-metadati, which starts with «remove everything» chosen. */
(function () {
  const { T, esc, core, isEn, fileHeader, plural, radios, val } = window.PDFACILE_KIT;

  const FIELDS = [
    ["Title", "Titolo"], ["Author", "Autore"], ["Subject", "Oggetto"], ["Keywords", "Parole chiave"],
    ["Creator", "Creato con"], ["Producer", "Prodotto da"],
  ];

  const Meta = {
    mode: "edit",
    async onFiles(ctx, [file]) {
      const u = core();
      const { PDFName, PDFString, PDFHexString } = u.lib();
      this.bytes = await u.bytes(file); this.file = file;
      const doc = await u.openEdit(this.bytes);
      this.n = doc.getPageCount();
      const info = doc.getInfoDict();
      const read = (k) => {
        const v = info.lookup(PDFName.of(k));
        return v instanceof PDFString || v instanceof PDFHexString ? v.decodeText() : "";
      };
      const date = (get) => { try { return get() || null; } catch (e) { return null; } };
      this.values = Object.fromEntries(FIELDS.map(([k]) => [k, read(k)]));
      this.created = date(() => doc.getCreationDate()); this.modified = date(() => doc.getModificationDate());
      this.xmp = !!doc.catalog.get(PDFName.of("Metadata"));
      this.extra = info.keys().map((k) => k.decodeText()).filter((k) => !FIELDS.some(([f]) => f === k) && !["CreationDate", "ModDate"].includes(k));
      const fmt = (d) => (d ? d.toLocaleString(isEn() ? "en-GB" : "it-IT", { dateStyle: "medium", timeStyle: "short" }) : "—");
      const rows = FIELDS.map(([k, label]) => `<tr><th>${label}</th><td>${this.values[k] ? esc(this.values[k]) : "—"}</td></tr>`).join("")
        + `<tr><th>Creato il</th><td>${fmt(this.created)}</td></tr><tr><th>Modificato il</th><td>${fmt(this.modified)}</td></tr>`
        + `<tr><th>Blocco XMP</th><td>${this.xmp ? "Presente (contiene di solito le stesse informazioni, in un formato diverso)" : "Assente"}</td></tr>`
        + (this.extra.length ? `<tr><th>Altri campi</th><td>${this.extra.map(esc).join(", ")}</td></tr>` : "");
      const found = FIELDS.filter(([k]) => this.values[k]).length + (this.created ? 1 : 0) + (this.modified ? 1 : 0) + (this.xmp ? 1 : 0) + this.extra.length;
      ctx.main.innerHTML = fileHeader(file, plural(this.n, "pagina", "pagine")) + `
        <div class="panel-title" style="margin-top:12px"><strong>Cosa c'è nel file adesso</strong></div>
        <table class="meta-table">${rows}</table>
        <p class="small muted" style="margin-top:10px">${found ? "Queste informazioni non si vedono sulle pagine, ma chiunque riceva il file può leggerle nelle proprietà del documento." : "Il file non contiene metadati."}</p>`;
      ctx.side.innerHTML = `<h3>Cosa vuoi fare</h3>
        ${radios("mode", [["edit", "Modifica"], ["clear", "Rimuovi tutti"]], this.mode, "cols")}
        <div id="meta-edit">
          ${FIELDS.map(([k, label]) => `<div class="field"><label for="m-${k}">${label}</label><input id="m-${k}" type="text" maxlength="300" value="${esc(this.values[k])}"${k === "Keywords" ? ' placeholder="es. contratto, 2026"' : ""}></div>`).join("")}
          <label class="check"><input type="checkbox" id="m-now" checked> Data di modifica: adesso</label>
          ${this.xmp ? '<label class="check"><input type="checkbox" id="m-xmp" checked> Elimina il blocco XMP (altrimenti potrebbe mostrare ancora i vecchi valori)</label>' : ""}
        </div>
        <div id="meta-clear" hidden>
          <p class="small">Verranno cancellati titolo, autore, oggetto, parole chiave, programma, date e blocco XMP.</p>
          <p class="hint small muted">Non vengono toccati il contenuto delle pagine, i commenti e gli allegati: per quelli servono altri strumenti.</p>
        </div>`;
      const refresh = () => this.update(ctx);
      ctx.side.addEventListener("input", refresh);
      ctx.side.addEventListener("change", refresh);
      this.update(ctx);
    },
    update(ctx) {
      const clear = val(ctx.side, "mode") === "clear";
      ctx.side.querySelector("#meta-edit").hidden = clear;
      ctx.side.querySelector("#meta-clear").hidden = !clear;
      ctx.setStatus(clear ? "Tutti i metadati verranno rimossi" : "Modifica i campi e salva");
      ctx.setReady(true);
    },
    async run(ctx) {
      const u = core();
      const { PDFName } = u.lib();
      const doc = await u.openEdit(this.bytes);
      const C = doc.context;
      const clear = val(ctx.side, "mode") === "clear";
      const info = doc.getInfoDict();
      if (clear) {
        for (const k of info.keys()) info.delete(k);
        doc.catalog.delete(PDFName.of("Metadata"));
        // Per-page XMP and private application data (e.g. Illustrator's) can carry the same details.
        for (const p of doc.getPages()) { p.node.delete(PDFName.of("Metadata")); p.node.delete(PDFName.of("PieceInfo")); }
        doc.catalog.delete(PDFName.of("PieceInfo"));
        if (C.trailerInfo.ID) delete C.trailerInfo.ID;
      } else {
        for (const [k] of FIELDS) {
          const v = document.getElementById("m-" + k).value.trim();
          if (!v) { info.delete(PDFName.of(k)); continue; }
          if (k === "Title") doc.setTitle(v);
          else if (k === "Author") doc.setAuthor(v);
          else if (k === "Subject") doc.setSubject(v);
          else if (k === "Keywords") doc.setKeywords([v]);
          else if (k === "Creator") doc.setCreator(v);
          else if (k === "Producer") doc.setProducer(v);
        }
        if (document.getElementById("m-now").checked) doc.setModificationDate(new Date());
        if (document.getElementById("m-xmp")?.checked) doc.catalog.delete(PDFName.of("Metadata"));
      }
      return [{ blob: await u.savePdf(doc), name: `${u.baseName(this.file.name)}${clear ? "_senza-metadati" : "_metadati"}.pdf` }];
    },
  };

  T["metadati-pdf"] = Meta;
  T["rimuovi-metadati"] = Object.assign(Object.create(Meta), { mode: "clear" });
})();
