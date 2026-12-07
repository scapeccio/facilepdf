/* FacilePDF — linearizza-pdf: "fast web view". qpdf rewrites the file so the first page and the index come first:
   a browser can show page 1 while the rest is still downloading. */
(function () {
  const { T, core, fileHeader, plural } = window.PDFACILE_KIT;

  /** A linearized file announces it in its first object: << /Linearized 1 ... >> near the top. */
  const isLinear = (bytes) => /\/Linearized\s+\d/.test(new TextDecoder("latin1").decode(bytes.subarray(0, 2048)));

  T["linearizza-pdf"] = {
    needsQpdf: true,
    busyText: "Ottimizzazione per il web…",
    async onFiles(ctx, [file]) {
      const u = core();
      this.file = file;
      this.bytes = await u.bytes(file);
      const view = await u.openView(this.bytes);
      const n = view.numPages;
      view.destroy();
      const already = isLinear(this.bytes);
      ctx.main.innerHTML = fileHeader(file, plural(n, "pagina", "pagine")) + `<div class="notice" style="margin-top:12px">${already
        ? "<strong>Questo PDF è già ottimizzato per il web.</strong> Puoi comunque ricrearlo, per esempio dopo averlo modificato con altri programmi."
        : "<strong>Questo PDF non è ottimizzato per il web.</strong> Chi lo apre da un sito deve scaricarlo tutto prima di vedere la prima pagina."}</div>
        <p class="small muted" style="margin-top:10px">Un PDF linearizzato ha la prima pagina e l'indice all'inizio del file: il browser mostra subito la prima pagina mentre scarica il resto. È utile per i PDF grandi pubblicati su un sito. Contenuto e qualità non cambiano.</p>`;
      ctx.side.innerHTML = `<h3>Linearizza</h3><p class="small muted">Nei programmi PDF questa opzione si chiama anche «visualizzazione web veloce».</p>`;
      ctx.setStatus("Pronto");
      ctx.setReady(true);
    },
    async run(ctx) {
      const u = core();
      const r = await u.runQpdf(this.bytes, ["IN", "--linearize", "--object-streams=generate", "OUT"]);
      if (!r.ok || !isLinear(r.out)) throw new Error("Non sono riuscito a linearizzare questo PDF. Se è danneggiato, prova prima «Ripara PDF».");
      return [{ blob: u.pdfBlob(r.out), name: `${u.baseName(this.file.name)}_web.pdf` }];
    },
  };
})();
