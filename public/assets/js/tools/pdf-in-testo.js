/* FacilePDF — pdf-in-testo. Loaded only in this tool's work area, after tools/common.js. */
(function () {
  const { T, V, I, esc, core, tr, isEn, pageGrid, fileHeader, radios, val, plural, loadSingle, isHeic, heicToJpeg, pageParagraphs, extractAll, buildDocx, previewPages } = window.PDFACILE_KIT;

  T["pdf-in-testo"] = {
    busyText: "Estrazione del testo…",
    async onFiles(ctx, [file]) {
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine"));
      await previewPages(ctx, view);
      view.destroy();
      ctx.side.innerHTML = `<h3>Opzioni</h3><label class="check"><input type="checkbox" id="marks" checked> Indica l'inizio di ogni pagina</label>`;
      ctx.setStatus("Pronto");
      ctx.setReady(true);
    },
    async run(ctx) {
      const u = core();
      const pages = await extractAll(ctx, this.bytes);
      const marks = ctx.side.querySelector("#marks").checked;
      const text = pages.map((paras, i) => (marks ? `--- ${tr("Pagina")} ${i + 1} ---\n\n` : "") + paras.map((p) => p.text).join("\n\n")).join("\n\n");
      const shown = text.slice(0, 1500);
      return {
        title: "Testo estratto",
        html: `<pre class="text-preview">${esc(shown)}${text.length > shown.length ? "\n…" : ""}</pre>`,
        outputs: [{ blob: new Blob([text], { type: "text/plain;charset=utf-8" }), name: `${u.baseName(this.file.name)}.txt` }],
      };
    },
  };
})();
