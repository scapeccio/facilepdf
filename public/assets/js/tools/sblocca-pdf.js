/* FacilePDF — sblocca-pdf. Loaded only in this tool's work area, after tools/common.js. */
(function () {
  const { T, V, I, esc, core, tr, isEn, pageGrid, fileHeader, radios, val, plural, loadSingle, isHeic, heicToJpeg, pageParagraphs, extractAll, buildDocx, previewPages } = window.PDFACILE_KIT;

  /* ---------- Sblocca PDF ---------- */
  T["sblocca-pdf"] = {
    needsQpdf: true,
    side: false,
    busyText: "Sblocco in corso…",
    async onFiles(ctx, [file]) {
      const u = core();
      this.bytes = await u.bytes(file); this.file = file;
      ctx.main.innerHTML = fileHeader(file) + `<div class="field"><label for="pw">Password del PDF</label><input id="pw" type="password" autocomplete="off"><span class="hint">Lascia vuoto se il PDF si apre senza password ma ha limiti di stampa o copia.</span></div>`;
      ctx.setStatus("Scrivi la password, se ne serve una");
      ctx.setReady(true);
      ctx.main.querySelector("#pw").addEventListener("keydown", (e) => { if (e.key === "Enter") document.querySelector('[data-act="run"]').click(); });
    },
    async run(ctx) {
      const u = core();
      const pw = ctx.main.querySelector("#pw").value;
      ctx.progress(null, "Carico il motore di decifratura…");
      const res = await u.runQpdf(this.bytes, [`--password=${pw}`, "--decrypt", "IN", "OUT"]);
      if (!res.ok) {
        if ((await u.encryption(this.bytes)) === "needs-password") throw new Error(pw ? "Password errata. Controlla maiuscole e minuscole e riprova." : "Questo PDF richiede una password per essere aperto: scrivila nel campo.");
        throw new Error("Non sono riuscito a sbloccare questo PDF: il file potrebbe essere danneggiato.");
      }
      return { title: "PDF sbloccato", outputs: [{ blob: u.pdfBlob(res.out), name: `${u.baseName(this.file.name)}_sbloccato.pdf` }] };
    },
  };
})();
