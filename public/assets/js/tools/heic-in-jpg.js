/* FacilePDF — heic-in-jpg. Loaded only in this tool's work area, after tools/common.js. */
(function () {
  const { T, V, I, esc, core, tr, isEn, pageGrid, fileHeader, radios, val, plural, loadSingle, isHeic, heicToJpeg, pageParagraphs, extractAll, buildDocx, previewPages } = window.PDFACILE_KIT;


  T["heic-in-jpg"] = {
    busyText: "Conversione in corso…",
    items: [],
    reset() { this.items = []; },
    async onFiles(ctx, files, { append }) {
      const u = core();
      if (!append) {
        this.items = [];
        ctx.main.innerHTML = `<div class="panel-title"><strong>Foto HEIC</strong></div><div class="thumbs" id="heic-list"></div>`;
        const add = u.el(`<button class="add-tile" type="button">${I.plus}Aggiungi foto</button>`);
        add.onclick = () => ctx.pickMore();
        ctx.main.querySelector("#heic-list").append(add);
        ctx.side.innerHTML = `<h3>Qualità</h3>${radios("q", [["0.92", "Alta"], ["0.8", "Media"]], "0.92", "cols")}<p class="small muted">«Media» crea file più leggeri, adatti a email e siti con limiti di dimensione.</p>`;
      }
      const list = ctx.main.querySelector("#heic-list");
      const add = list.querySelector(".add-tile");
      for (const f of files) {
        const item = { file: f };
        const el = u.el(`<div class="thumb"><div class="sheet">${I.heic2jpg}</div><div class="cap">${esc(f.name)}</div>
          <div class="tools"><button class="btn icon-btn danger" type="button" aria-label="Rimuovi ${esc(f.name)}">${I.trash}</button></div></div>`);
        el.querySelector(".sheet svg").style.cssText = "width:40px;height:40px;color:var(--muted)";
        el.querySelector(".danger").onclick = () => { this.items = this.items.filter((x) => x !== item); el.remove(); this.update(ctx); };
        list.insertBefore(el, add);
        this.items.push(item);
      }
      this.update(ctx);
    },
    update(ctx) {
      ctx.setStatus(this.items.length ? plural(this.items.length, "foto", "foto") : "Aggiungi almeno una foto");
      ctx.setReady(this.items.length > 0);
    },
    async run(ctx) {
      const u = core();
      const q = +val(ctx.side, "q");
      const outputs = [];
      for (let k = 0; k < this.items.length; k++) {
        const f = this.items[k].file;
        ctx.progress(k / this.items.length, `Foto ${k + 1} di ${this.items.length}`);
        outputs.push({ blob: await heicToJpeg(f, q), name: `${u.baseName(f.name)}.jpg` });
      }
      return { outputs, zipName: "foto_jpg" };
    },
  };
})();
