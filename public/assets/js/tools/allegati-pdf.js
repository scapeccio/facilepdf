/* FacilePDF — allegati-pdf (see, add, remove the files attached inside a PDF) and estrai-allegati-pdf (save them
   all). Attachments live in the document's EmbeddedFiles name tree, or in file-attachment annotations on pages. */
(function () {
  const { T, I, esc, core, fileHeader, plural, streamBytes, prune } = window.PDFACILE_KIT;

  /** All attachments: [{name, size, source: "doc"|"page", page?, key?, spec, annot?}] */
  function listAttachments(doc) {
    const L = core().lib();
    const C = doc.context, N = (k) => L.PDFName.of(k);
    const out = [];
    const specName = (spec) => {
      const v = spec.lookup(N("UF")) || spec.lookup(N("F"));
      return v && v.decodeText ? v.decodeText() : "allegato";
    };
    const fileStream = (spec) => { const ef = spec.lookup(N("EF")); return ef instanceof L.PDFDict ? ef.lookup(N("UF")) || ef.lookup(N("F")) : null; };
    const sizeOf = (s) => {
      const p = s && s.dict.lookup(N("Params"));
      const v = p instanceof L.PDFDict ? p.lookup(N("Size")) : null;
      return v ? v.asNumber() : null;
    };
    const walk = (node) => {
      if (!(node instanceof L.PDFDict)) return;
      const names = node.lookup(N("Names"));
      if (names instanceof L.PDFArray) for (let i = 0; i + 1 < names.size(); i += 2) {
        const spec = names.lookup(i + 1);
        if (!(spec instanceof L.PDFDict)) continue;
        const s = fileStream(spec);
        if (!s) continue;
        out.push({ name: specName(spec), size: sizeOf(s), source: "doc", key: names.get(i), spec, stream: s });
      }
      const kids = node.lookup(N("Kids"));
      if (kids instanceof L.PDFArray) for (let i = 0; i < kids.size(); i++) walk(kids.lookup(i));
    };
    const tree = doc.catalog.lookup(N("Names"));
    if (tree instanceof L.PDFDict) walk(tree.lookup(N("EmbeddedFiles")));
    doc.getPages().forEach((page, pi) => {
      const annots = page.node.Annots();
      if (!annots) return;
      for (const r of annots.asArray()) {
        const a = C.lookup(r);
        if (!(a instanceof L.PDFDict) || String(a.lookup(N("Subtype"))) !== "/FileAttachment") continue;
        const spec = a.lookup(N("FS"));
        if (!(spec instanceof L.PDFDict)) continue;
        const s = fileStream(spec);
        if (s) out.push({ name: specName(spec), size: sizeOf(s), source: "page", page: pi + 1, annotRef: r, spec, stream: s });
      }
    });
    return out;
  }
  const fileBytes = (a) => { try { return streamBytes(a.stream); } catch (e) { return a.stream.contents || new Uint8Array(); } };
  const safeName = (n) => String(n).replace(/[\\/:*?"<>|]+/g, "_").trim() || "allegato";

  const Attach = {
    extractOnly: false,
    reset() { this.added = []; },
    async onFiles(ctx, [file]) {
      const u = core();
      this.file = file;
      this.bytes = await u.bytes(file);
      const doc = await u.openEdit(this.bytes);
      this.items = listAttachments(doc).map((a) => ({ ...a, data: fileBytes(a), removed: false }));
      this.added = [];
      ctx.main.innerHTML = fileHeader(file, plural(doc.getPageCount(), "pagina", "pagine")) + `
        <div class="panel-title" style="margin-top:14px"><strong>Allegati</strong></div>
        <div class="file-list" id="at-list"></div>
        ${this.extractOnly ? "" : `<div class="row" style="margin-top:10px"><label class="btn" for="at-add">${I.plus} Aggiungi file da allegare</label><input type="file" id="at-add" multiple hidden></div>`}`;
      ctx.side.innerHTML = this.extractOnly
        ? `<h3>Estrai allegati</h3><p class="small muted">I file vengono salvati così come sono stati allegati, con il loro nome. Se sono più di uno li ricevi in uno ZIP.</p>`
        : `<h3>Allegati</h3>
          <label class="check"><input type="checkbox" id="at-panel"> Mostra il pannello degli allegati all'apertura</label>
          <p class="hint small muted">Puoi allegare qualsiasi file: fogli di calcolo, immagini, altri PDF. Restano dentro il PDF e si aprono dal pannello degli allegati del lettore.</p>`;
      ctx.main.querySelector("#at-add")?.addEventListener("change", async (e) => {
        for (const f of e.target.files) this.added.push({ name: f.name, size: f.size, data: await u.bytes(f), type: f.type, isNew: true });
        e.target.value = "";
        this.render(ctx);
      });
      this.render(ctx);
    },
    render(ctx) {
      const u = core();
      const list = ctx.main.querySelector("#at-list");
      list.innerHTML = "";
      const all = [...this.items, ...this.added];
      if (!all.length) list.innerHTML = '<p class="small muted">Questo PDF non contiene allegati.</p>';
      for (const a of all) {
        const where = a.isNew ? "nuovo" : a.source === "page" ? `nella pagina ${a.page}` : "";
        const row = u.el(`<div class="file${a.removed ? " dimmed" : ""}"><span>${esc(a.name)}</span><span class="row"><small>${a.size != null || a.data ? u.fmtSize(a.size ?? a.data.length) : ""}${where ? ` · ${where}` : ""}</small></span></div>`);
        if (!this.extractOnly) {
          const del = u.el(`<button class="btn icon-btn danger" type="button" aria-label="${a.removed ? "Rimetti" : "Rimuovi"} ${esc(a.name)}" title="${a.removed ? "Rimetti" : "Rimuovi"}">${a.removed ? "↺" : I.trash}</button>`);
          del.onclick = () => { if (a.isNew) this.added.splice(this.added.indexOf(a), 1); else a.removed = !a.removed; this.render(ctx); };
          row.querySelector(".row").append(del);
        }
        list.append(row);
      }
      if (this.extractOnly) {
        ctx.setStatus(all.length ? `${plural(all.length, "allegato", "allegati")} da salvare` : "Questo PDF non contiene allegati");
        ctx.setReady(all.length > 0);
      } else {
        const rem = this.items.filter((a) => a.removed).length, add = this.added.length;
        const parts = [];
        if (add) parts.push(`${plural(add, "file da aggiungere", "file da aggiungere")}`);
        if (rem) parts.push(`${plural(rem, "allegato da rimuovere", "allegati da rimuovere")}`);
        const panel = ctx.side.querySelector("#at-panel")?.checked;
        ctx.setStatus(parts.length ? parts.join(" · ") : "Aggiungi o rimuovi almeno un allegato");
        ctx.setReady(parts.length > 0 || !!panel);
        ctx.side.querySelector("#at-panel").onchange = () => this.render(ctx);
      }
    },
    async run(ctx) {
      const u = core();
      const base = u.baseName(this.file.name);
      if (this.extractOnly) {
        const outputs = this.items.map((a) => ({ blob: new Blob([a.data]), name: safeName(a.name) }));
        return outputs.length > 1 ? { outputs, zipName: `${base}_allegati` } : outputs;
      }
      const L = u.lib();
      const doc = await u.openEdit(this.bytes);
      const C = doc.context, N = (k) => L.PDFName.of(k);
      const fresh = listAttachments(doc);
      const removedKeys = new Set(this.items.filter((a) => a.removed).map((a) => `${a.source}|${a.name}|${a.page || 0}`));
      // Page annotations
      for (const a of fresh.filter((x) => x.source === "page" && removedKeys.has(`page|${x.name}|${x.page}`))) {
        const page = doc.getPage(a.page - 1);
        const annots = page.node.Annots();
        const idx = annots.indexOf(a.annotRef);
        if (idx >= 0) annots.remove(idx);
      }
      // Document attachments: rebuild a flat name tree.
      const keep = fresh.filter((x) => x.source === "doc" && !removedKeys.has(`doc|${x.name}|0`)).map((x) => [x.key, x.spec]);
      const now = new Date();
      for (const f of this.added) {
        const stream = C.flateStream(f.data, { Type: "EmbeddedFile", Params: { Size: f.data.length, ModDate: L.PDFString.fromDate(now) } });
        if (f.type) stream.dict.set(N("Subtype"), N(f.type.replace(/[^\w.+-]/g, (ch) => "#" + ch.charCodeAt(0).toString(16).padStart(2, "0"))));
        const ref = C.register(stream);
        const spec = C.obj({ Type: "Filespec", F: L.PDFString.of(f.name.replace(/[^\x20-\x7e]/g, "_")), UF: L.PDFHexString.fromText(f.name), EF: { F: ref, UF: ref } });
        keep.push([L.PDFHexString.fromText(f.name), C.register(spec)]);
      }
      const keyText = (k) => { const v = C.lookup(k); return v && v.decodeText ? v.decodeText() : String(v); };
      keep.sort((a, b) => (keyText(a[0]) < keyText(b[0]) ? -1 : 1));
      let names = doc.catalog.lookup(N("Names"));
      if (keep.length) {
        if (!(names instanceof L.PDFDict)) { names = C.obj({}); doc.catalog.set(N("Names"), names); }
        names.set(N("EmbeddedFiles"), C.obj({ Names: keep.flat() }));
      } else if (names instanceof L.PDFDict) names.delete(N("EmbeddedFiles"));
      if (ctx.side.querySelector("#at-panel").checked) doc.catalog.set(N("PageMode"), N("UseAttachments"));
      await doc.flush();
      prune(doc); // removed attachments must not stay inside the file
      return [{ blob: await u.savePdf(doc), name: `${base}_allegati.pdf` }];
    },
  };

  T["allegati-pdf"] = Attach;
  T["estrai-allegati-pdf"] = Object.assign(Object.create(Attach), { extractOnly: true });
})();
