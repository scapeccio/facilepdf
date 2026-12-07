/* FacilePDF — unisci-pdf. Loaded only in this tool's work area, after tools/common.js. */
(function () {
  const { T, V, I, esc, core, tr, isEn, pageGrid, fileHeader, radios, val, plural, loadSingle, isHeic, heicToJpeg, pageParagraphs, extractAll, buildDocx, previewPages } = window.PDFACILE_KIT;

  /* ---------- Unisci PDF ---------- */
  T["unisci-pdf"] = {
    side: false,
    items: [],
    reset() { this.items = []; },
    async onFiles(ctx, files, { append }) {
      const u = core();
      if (!append) {
        this.items = [];
        ctx.main.innerHTML = `<div class="panel-title"><strong>File da unire</strong><span class="small muted">Trascina per cambiare l'ordine</span></div><div class="thumbs" id="merge-list"></div>`;
        const list = ctx.main.querySelector("#merge-list");
        const add = u.el(`<button class="add-tile" type="button">${I.plus}Aggiungi PDF</button>`);
        add.onclick = () => ctx.pickMore();
        list.append(add);
        if (window.Sortable) window.Sortable.create(list, { animation: 150, delay: 120, delayOnTouchOnly: true, filter: ".add-tile,.tools", preventOnFilter: false, onEnd: () => list.append(add) });
      }
      const list = ctx.main.querySelector("#merge-list");
      const add = list.querySelector(".add-tile");
      for (const f of files) {
        const item = { file: f, bytes: await u.bytes(f), pages: 0, id: Math.random().toString(36).slice(2) };
        const el = u.el(`<div class="thumb file-thumb draggable" data-id="${item.id}"><div class="sheet"></div><div class="cap"><strong>${esc(f.name)}</strong><span class="pc">…</span></div>
          <div class="tools"><button class="btn icon-btn danger" type="button" aria-label="Rimuovi ${esc(f.name)}">${I.trash}</button></div></div>`);
        el.querySelector(".danger").onclick = () => {
          this.items = this.items.filter((x) => x !== item);
          el.remove();
          this.update(ctx);
        };
        list.insertBefore(el, add);
        item.el = el;
        this.items.push(item);
        try {
          const view = await u.openView(item.bytes);
          item.pages = view.numPages;
          el.querySelector(".pc").textContent = plural(view.numPages, "pagina", "pagine");
          const c = await u.renderPage(view, 1, { width: 150 });
          el.querySelector(".sheet").append(c);
          view.destroy();
        } catch (e) {
          item.error = e;
          el.querySelector(".pc").textContent = e.code === "encrypted" ? "Protetto da password" : "File non valido";
          el.querySelector(".pc").style.color = "var(--danger)";
        }
      }
      this.update(ctx);
    },
    update(ctx) {
      const ok = this.items.filter((i) => !i.error);
      const pages = ok.reduce((s, i) => s + i.pages, 0);
      ctx.setStatus(`${plural(this.items.length, "file", "file")} · ${plural(pages, "pagina", "pagine")}`);
      ctx.setReady(ok.length >= 2 && ok.length === this.items.length);
      if (this.items.some((i) => i.error)) ctx.setStatus("Rimuovi i file segnati in rosso per continuare");
      else if (this.items.length < 2) ctx.setStatus("Aggiungi almeno un altro PDF");
    },
    async run(ctx) {
      const u = core();
      const { PDFDocument } = u.lib();
      const order = [...ctx.main.querySelectorAll("#merge-list [data-id]")].map((el) => this.items.find((i) => i.id === el.dataset.id));
      const out = await PDFDocument.create();
      let k = 0;
      for (const item of order) {
        ctx.progress(k++ / order.length, `Aggiungo ${item.file.name}`);
        const src = await u.openEdit(item.bytes);
        const copied = await out.copyPages(src, src.getPageIndices());
        copied.forEach((p) => out.addPage(p));
      }
      ctx.progress(1, "Salvataggio…");
      return [{ blob: await u.savePdf(out), name: `${u.baseName(order[0].file.name)}_unito.pdf` }];
    },
  };
})();
