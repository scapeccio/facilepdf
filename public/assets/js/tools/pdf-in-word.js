/* FacilePDF — pdf-in-word. Loaded only in this tool's work area, after tools/common.js. */
(function () {
  const { T, V, I, esc, core, tr, isEn, pageGrid, fileHeader, radios, val, plural, loadSingle, isHeic, heicToJpeg, pageParagraphs, extractAll, buildDocx, previewPages } = window.PDFACILE_KIT;

  T["pdf-in-word"] = {
    busyText: "Conversione in Word…",
    async onFiles(ctx, [file]) {
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine"));
      await previewPages(ctx, view);
      view.destroy();
      ctx.side.innerHTML = `<h3>Opzioni</h3><label class="check"><input type="checkbox" id="breaks" checked> Nuova pagina Word per ogni pagina del PDF</label>
        <p class="small muted">Vengono recuperati testo, titoli e paragrafi. Colonne, tabelle e immagini non vengono ricostruite.</p>`;
      ctx.setStatus("Pronto");
      ctx.setReady(true);
    },
    async run(ctx) {
      const u = core();
      const pages = await extractAll(ctx, this.bytes);
      ctx.progress(1, "Creo il documento Word…");
      const blob = await buildDocx(pages, ctx.side.querySelector("#breaks").checked);
      const words = pages.flat().reduce((n, p) => n + p.text.split(/\s+/).length, 0);
      return { title: "Documento Word pronto", html: `<p class="small muted">${words.toLocaleString("it-IT")} parole recuperate da ${plural(pages.length, "pagina", "pagine")}.</p>`, outputs: [{ blob, name: `${u.baseName(this.file.name)}.docx` }] };
    },
  };
})();
