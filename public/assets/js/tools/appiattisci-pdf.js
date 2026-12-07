/* FacilePDF — appiattisci-pdf: every page becomes a picture of itself. Text can no longer be copied or edited,
   and form fields, layers, comments and anything hidden under the visible page disappear. */
(function () {
  const { T, core, fileHeader, plural, loadSingle, select, rasterize } = window.PDFACILE_KIT;

  T["appiattisci-pdf"] = {
    async onFiles(ctx, [file]) {
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      view.destroy();
      ctx.main.innerHTML = fileHeader(file, plural(this.n, "pagina", "pagine")) + `
        <div class="notice" style="margin-top:12px"><p><strong>Cosa cambia:</strong> ogni pagina diventa un'immagine. Il testo non si può più selezionare, copiare o cercare; spariscono campi dei moduli, commenti, livelli, link e contenuti nascosti sotto la pagina.</p>
        <p class="small muted">Il file di solito pesa di più. Conserva sempre l'originale.</p></div>`;
      ctx.side.innerHTML = `<h3>Qualità</h3>
        ${select("dpi", "Risoluzione", [["150", "150 dpi (schermo, file più leggero)"], ["300", "300 dpi (stampa)"]], "150")}
        <label class="check"><input type="checkbox" id="fgray"> In scala di grigi</label>`;
      ctx.setStatus(`${plural(this.n, "pagina", "pagine")} da appiattire`);
      ctx.setReady(true);
    },
    async run(ctx) {
      const u = core();
      const dpi = +document.getElementById("dpi").value;
      const blob = await rasterize(ctx, this.bytes, { dpi, quality: dpi > 200 ? 0.85 : 0.8, gray: document.getElementById("fgray").checked });
      return [{ blob, name: `${u.baseName(this.file.name)}_appiattito.pdf` }];
    },
  };
})();
