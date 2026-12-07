/* FacilePDF — fronte-retro-pdf: put a duplex scan back in order.
   One PDF: all fronts, then all backs (often in reverse order) → front 1, back 1, front 2, back 2…
   Two or more PDFs: their pages alternate (1st of each file, then 2nd of each file…). */
(function () {
  const { T, I, esc, core, plural } = window.PDFACILE_KIT;

  T["fronte-retro-pdf"] = {
    items: [],
    reset() { this.items = []; },
    async onFiles(ctx, files, { append }) {
      const u = core();
      if (!append) this.items = [];
      for (const f of files) {
        const item = { file: f, bytes: await u.bytes(f), pages: 0 };
        try {
          const v = await u.openView(item.bytes);
          item.pages = v.numPages;
          v.destroy();
        } catch (e) {
          if (!append && files.length === 1) throw e;
          item.error = e.code === "encrypted" ? "Protetto da password" : "File non valido";
        }
        this.items.push(item);
      }
      this.render(ctx);
    },
    render(ctx) {
      const u = core();
      const one = this.items.length === 1;
      ctx.main.innerHTML = `<div class="panel-title"><strong>${one ? "PDF scansionato" : "File da alternare"}</strong><span class="small muted">${one ? "Prima tutti i fronti, poi tutti i retri" : "Le pagine si alternano in quest'ordine"}</span></div><div class="file-list"></div>`;
      const list = ctx.main.querySelector(".file-list");
      this.items.forEach((it, i) => {
        const row = u.el(`<div class="file"><span>${this.items.length > 1 ? `<b>${i + 1}.</b> ` : ""}${esc(it.file.name)}</span><span class="row"><small${it.error ? ' style="color:var(--danger)"' : ""}>${it.error || plural(it.pages, "pagina", "pagine")}</small></span></div>`);
        if (this.items.length > 1) {
          const b = u.el(`<button class="btn icon-btn danger" type="button" aria-label="Rimuovi ${esc(it.file.name)}">${I.trash}</button>`);
          b.onclick = () => { this.items.splice(i, 1); this.render(ctx); };
          row.querySelector(".row").append(b);
        }
        list.append(row);
      });
      const add = u.el(`<button class="btn" type="button" style="margin-top:10px">${I.plus} Aggiungi PDF</button>`);
      add.onclick = () => ctx.pickMore();
      ctx.main.append(add);
      ctx.side.innerHTML = one
        ? `<h3>Come è stato scansionato</h3>
          <label class="check"><input type="checkbox" id="backs-rev" checked> I retri sono in ordine inverso</label>
          <p class="hint small muted">Succede quando giri il blocco di fogli e lo rimetti nello scanner: l'ultima pagina del PDF è il retro del primo foglio.</p>
          <p class="small muted" id="fr-info"></p>
          <p class="small muted">Hai fronti e retri in due PDF separati? Aggiungi il secondo file.</p>`
        : `<h3>Come alternare</h3>
          <label class="check"><input type="checkbox" id="last-rev"${this.items.length === 2 ? " checked" : ""}> Prendi le pagine dell'ultimo file dalla fine</label>
          <p class="hint small muted">Utile se l'ultimo file contiene i retri scansionati in ordine inverso.</p>
          <p class="small muted" id="fr-info"></p>`;
      const refresh = () => this.status(ctx);
      ctx.side.addEventListener("change", refresh);
      refresh();
    },
    status(ctx) {
      const info = ctx.side.querySelector("#fr-info");
      if (this.items.some((i) => i.error)) { ctx.setStatus("Rimuovi i file segnati in rosso per continuare"); ctx.setReady(false); return; }
      const total = this.items.reduce((s, i) => s + i.pages, 0);
      if (this.items.length === 1) {
        const n = this.items[0].pages;
        if (n < 2) { ctx.setStatus("Il PDF deve avere almeno 2 pagine"); ctx.setReady(false); return; }
        info.textContent = n % 2
          ? `Le pagine sono dispari (${n}): l'ultimo foglio avrà solo il fronte.`
          : `${n / 2} fogli: fronte 1, retro 1, fronte 2, retro 2…`;
      } else {
        const counts = this.items.map((i) => i.pages);
        info.textContent = new Set(counts).size > 1 ? "I file hanno un numero di pagine diverso: le pagine in più vanno in fondo." : "";
      }
      ctx.setStatus(`${plural(this.items.length, "file", "file")} · ${plural(total, "pagina", "pagine")}`);
      ctx.setReady(true);
    },
    async run(ctx) {
      const u = core();
      const { PDFDocument } = u.lib();
      const d = await PDFDocument.create();
      const base = u.baseName(this.items[0].file.name);
      if (this.items.length === 1) {
        const src = await u.openEdit(this.items[0].bytes);
        const n = src.getPageCount();
        const fronts = Math.ceil(n / 2);
        const backs = Array.from({ length: n - fronts }, (_, i) => fronts + i);
        if (ctx.side.querySelector("#backs-rev").checked) backs.reverse();
        const order = [];
        for (let i = 0; i < fronts; i++) { order.push(i); if (i < backs.length) order.push(backs[i]); }
        (await d.copyPages(src, order)).forEach((p) => d.addPage(p));
        return [{ blob: await u.savePdf(d), name: `${base}_fronte-retro.pdf` }];
      }
      const lastRev = ctx.side.querySelector("#last-rev").checked;
      const docs = [];
      for (const [k, it] of this.items.entries()) {
        ctx.progress(k / this.items.length, it.file.name);
        const src = await u.openEdit(it.bytes);
        let idx = src.getPageIndices();
        if (lastRev && k === this.items.length - 1) idx = idx.reverse();
        docs.push(await d.copyPages(src, idx));
      }
      const max = Math.max(...docs.map((x) => x.length));
      for (let i = 0; i < max; i++) for (const pages of docs) if (pages[i]) d.addPage(pages[i]);
      return [{ blob: await u.savePdf(d), name: `${base}_alternato.pdf` }];
    },
  };
})();
