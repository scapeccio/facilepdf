/* FacilePDF — rimuovi-annotazioni-pdf (comments, highlights, links, form fields, by kind) and sanitizza-pdf
   (also JavaScript and automatic actions, attachments, metadata, thumbnails and application data): what remains is
   the visible content of the pages. */
(function () {
  const { T, esc, core, fileHeader, plural, prune } = window.PDFACILE_KIT;

  const KINDS = [
    ["comments", "Commenti e note", ["Text", "FreeText", "Popup", "Sound"]],
    ["markup", "Evidenziazioni, disegni e timbri", ["Highlight", "Underline", "StrikeOut", "Squiggly", "Ink", "Line", "Square", "Circle", "Polygon", "PolyLine", "Stamp", "Caret", "Redact"]],
    ["links", "Link", ["Link"]],
    ["forms", "Campi dei moduli", ["Widget"]],
    ["files", "File allegati alle pagine", ["FileAttachment"]],
    ["other", "Altro (video, contenuti 3D…)", null],
  ];
  const kindOf = (sub) => (KINDS.find(([, , list]) => list && list.includes(sub)) || KINDS[KINDS.length - 1])[0];

  function census(doc) {
    const L = core().lib();
    const count = Object.fromEntries(KINDS.map(([k]) => [k, 0]));
    for (const page of doc.getPages()) {
      const annots = page.node.Annots();
      if (annots) for (const r of annots.asArray()) {
        const a = doc.context.lookup(r);
        if (!(a instanceof L.PDFDict)) continue;
        const sub = String(a.lookup(L.PDFName.of("Subtype"))).slice(1);
        if (sub === "Popup") continue; // counted with its comment
        count[kindOf(sub)]++;
      }
    }
    return count;
  }

  /** Removes annotations of the given kinds. Form fields are flattened (their content stays on the page) when possible. */
  function removeAnnots(doc, kinds) {
    const L = core().lib();
    const C = doc.context, N = (k) => L.PDFName.of(k);
    if (kinds.has("forms") && doc.catalog.lookup(N("AcroForm"))) {
      try { doc.getForm().flatten(); } catch (e) { /* removed below */ }
      doc.catalog.delete(N("AcroForm"));
    }
    let removed = 0;
    for (const page of doc.getPages()) {
      const annots = page.node.Annots();
      if (!annots) continue;
      const gone = new Set();
      const list = annots.asArray();
      for (const r of list) {
        const a = C.lookup(r);
        if (!(a instanceof L.PDFDict)) { gone.add(String(r)); continue; } // already deleted (flattened form fields)
        const sub = String(a.lookup(N("Subtype"))).slice(1);
        if (sub !== "Popup" && kinds.has(kindOf(sub))) { gone.add(r.toString()); removed++; }
      }
      // Popups go with the annotation they belong to (or with comments).
      for (const r of list) {
        const a = C.lookup(r);
        if (!(a instanceof L.PDFDict) || String(a.lookup(N("Subtype"))) !== "/Popup") continue;
        const parent = a.get(N("Parent"));
        if (kinds.has("comments") || (parent && gone.has(parent.toString()))) gone.add(r.toString());
      }
      const keep = list.filter((r) => !gone.has(r.toString()));
      if (keep.length) page.node.set(N("Annots"), C.obj(keep)); else page.node.delete(N("Annots"));
    }
    return removed;
  }

  const Clean = {
    sanitize: false,
    async onFiles(ctx, [file]) {
      const u = core();
      this.file = file;
      this.bytes = await u.bytes(file);
      const doc = await u.openEdit(this.bytes);
      const count = census(doc);
      const L = u.lib(), N = (k) => L.PDFName.of(k);
      const names = doc.catalog.lookup(N("Names"));
      let js = !!(names instanceof L.PDFDict && names.lookup(N("JavaScript"))) || !!doc.catalog.lookup(N("OpenAction")) || !!doc.catalog.lookup(N("AA"));
      for (const [, o] of doc.context.enumerateIndirectObjects()) { const d = o instanceof L.PDFStream ? o.dict : o; if (d instanceof L.PDFDict && (String(d.lookup(N("S"))) === "/JavaScript" || d.has(N("AA")))) { js = true; break; } }
      const files = !!(names instanceof L.PDFDict && names.lookup(N("EmbeddedFiles")));
      const total = Object.values(count).reduce((a, b) => a + b, 0);
      const box = (k, label, n, on) => `<label class="check"><input type="checkbox" data-k="${k}"${on ? " checked" : ""}${n === 0 ? " disabled" : ""}> ${esc(label)}${n != null ? ` <span class="muted">(${n})</span>` : ""}</label>`;
      ctx.main.innerHTML = fileHeader(file, plural(doc.getPageCount(), "pagina", "pagine")) + `<p class="small muted" style="margin-top:12px">${total ? `${plural(total, "annotazione trovata", "annotazioni trovate")} nelle pagine.` : "Nessuna annotazione nelle pagine."}${this.sanitize ? ` ${js ? "Contiene JavaScript o azioni automatiche." : "Nessun JavaScript."}` : ""}</p>`;
      ctx.side.innerHTML = this.sanitize
        ? `<h3>Cosa togliere</h3>
          ${box("js", "JavaScript e azioni automatiche", null, true)}
          ${box("embedded", "File allegati", null, true)}
          ${box("meta", "Metadati (autore, programma, date)", null, true)}
          ${box("thumbs", "Miniature e dati dei programmi", null, true)}
          ${box("extlinks", "Link a siti e file esterni", null, false)}
          ${box("comments", "Commenti e note", count.comments, false)}
          ${box("markup", "Evidenziazioni, disegni e timbri", count.markup, false)}
          ${box("forms", "Campi dei moduli (il contenuto resta)", count.forms, false)}
          <p class="hint small muted">Utile prima di inviare o pubblicare un documento: resta solo il contenuto visibile delle pagine.</p>`
        : `<h3>Cosa togliere</h3>${KINDS.map(([k, label]) => box(k, label, count[k], count[k] > 0 && k !== "links" && k !== "forms")).join("")}
          <p class="hint small muted">I campi dei moduli vengono appiattiti: quello che c'è scritto resta sulla pagina, ma non si può più modificare.</p>`;
      this.files = files; this.js = js;
      ctx.side.addEventListener("change", () => this.update(ctx));
      this.update(ctx);
    },
    chosen(ctx) { return new Set([...ctx.side.querySelectorAll("input[data-k]:checked")].map((i) => i.dataset.k)); },
    update(ctx) {
      const n = this.chosen(ctx).size;
      ctx.setStatus(n ? (this.sanitize ? "Pronto" : `${plural(n, "tipo", "tipi")} di annotazioni da togliere`) : "Scegli almeno una voce");
      ctx.setReady(n > 0);
    },
    async run(ctx) {
      const u = core();
      const L = u.lib();
      const doc = await u.openEdit(this.bytes);
      const C = doc.context, N = (k) => L.PDFName.of(k);
      const k = this.chosen(ctx);
      const done = [];
      if (this.sanitize) {
        if (k.has("js")) {
          const names = doc.catalog.lookup(N("Names"));
          if (names instanceof L.PDFDict) names.delete(N("JavaScript"));
          doc.catalog.delete(N("OpenAction")); doc.catalog.delete(N("AA"));
          for (const [, o] of C.enumerateIndirectObjects()) {
            const d = o instanceof L.PDFStream ? o.dict : o;
            if (!(d instanceof L.PDFDict)) continue;
            d.delete(N("AA"));
            const a = d.lookup(N("A"));
            if (a instanceof L.PDFDict && ["/JavaScript", "/Launch", "/ImportData", "/SubmitForm", "/ResetForm", "/Rendition"].includes(String(a.lookup(N("S"))))) d.delete(N("A"));
          }
          const form = doc.catalog.lookup(N("AcroForm"));
          if (form instanceof L.PDFDict) form.delete(N("XFA"));
          done.push("JavaScript e azioni automatiche");
        }
        if (k.has("embedded")) {
          const names = doc.catalog.lookup(N("Names"));
          if (names instanceof L.PDFDict) names.delete(N("EmbeddedFiles"));
          k.add("files");
          done.push("allegati");
        }
        if (k.has("meta")) {
          C.trailerInfo.Info = C.register(C.obj({}));
          doc.catalog.delete(N("Metadata"));
          for (const [, o] of C.enumerateIndirectObjects()) { const d = o instanceof L.PDFStream ? o.dict : o; if (d instanceof L.PDFDict && String(d.lookup(N("Type"))) !== "/Metadata") d.delete(N("Metadata")); }
          done.push("metadati");
        }
        if (k.has("thumbs")) {
          for (const p of doc.getPages()) { p.node.delete(N("Thumb")); p.node.delete(N("PieceInfo")); }
          doc.catalog.delete(N("PieceInfo"));
          done.push("miniature e dati dei programmi");
        }
        if (k.has("extlinks")) {
          for (const p of doc.getPages()) {
            const annots = p.node.Annots();
            if (!annots) continue;
            const keep = annots.asArray().filter((r) => {
              const a = C.lookup(r);
              const act = a instanceof L.PDFDict ? a.lookup(N("A")) : null;
              return !(act instanceof L.PDFDict && ["/URI", "/GoToR", "/Launch", "/SubmitForm"].includes(String(act.lookup(N("S")))));
            });
            if (keep.length) p.node.set(N("Annots"), C.obj(keep)); else p.node.delete(N("Annots"));
          }
          done.push("link esterni");
        }
      }
      const kinds = new Set([...k].filter((x) => KINDS.some(([id]) => id === x)));
      const removed = kinds.size ? removeAnnots(doc, kinds) : 0;
      if (removed && !this.sanitize) done.push(plural(removed, "annotazione", "annotazioni"));
      const base = u.baseName(this.file.name);
      await doc.flush();
      prune(doc);
      const blob = new Blob([await doc.save({ useObjectStreams: true })], { type: "application/pdf" });
      return { title: this.sanitize ? "PDF ripulito" : "Annotazioni rimosse", html: done.length ? `<p class="small muted">${esc((this.sanitize ? "Tolti: " : "Rimosse: ") + done.join(", "))}.</p>` : "", outputs: [{ blob, name: `${base}${this.sanitize ? "_sanitizzato" : "_senza-annotazioni"}.pdf` }] };
    },
  };

  T["rimuovi-annotazioni-pdf"] = Clean;
  T["sanitizza-pdf"] = Object.assign(Object.create(Clean), { sanitize: true });
})();
