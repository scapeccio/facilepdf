/* FacilePDF — opuscolo-pdf: booklet imposition. Two pages side by side on each side of a sheet, in the order that,
   printed double-sided (flip on the short edge) and folded in half, gives a booklet. Blank pages fill up to a multiple of 4. */
(function () {
  const { T, core, fileHeader, plural, loadSingle, select, PAPER, embedVisible, drawCentered } = window.PDFACILE_KIT;

  /** Pages (0-based, -1 = blank) on each side of each sheet: [[left, right], …], front then back. */
  function imposition(n, rtl) {
    const total = Math.ceil(n / 4) * 4;
    const at = (i) => (i < n ? i : -1);
    const sides = [];
    for (let s = 0; s < total / 4; s++) {
      const front = [at(total - 1 - 2 * s), at(2 * s)];
      const back = [at(2 * s + 1), at(total - 2 - 2 * s)];
      sides.push(rtl ? front.reverse() : front, rtl ? back.reverse() : back);
    }
    return { total, sides };
  }

  T["opuscolo-pdf"] = {
    async onFiles(ctx, [file]) {
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + '<div class="booklet-preview" id="bk"></div>';
      ctx.side.innerHTML = `<h3>Opuscolo</h3>
        ${select("paper", "Foglio di stampa", [["a4", "A4 (opuscolo A5)"], ["a3", "A3 (opuscolo A4)"], ["letter", "Letter"], ["same", "Doppio della pagina originale"]], "a4")}
        ${select("bind", "Rilegatura", [["l", "A sinistra (come un libro)"], ["r", "A destra (fumetti, arabo, ebraico)"]], "l")}
        <p class="hint small muted">Stampa fronte-retro con «capovolgi sul lato corto», piega i fogli a metà e infilali uno dentro l'altro.</p>`;
      const refresh = () => {
        const { total, sides } = imposition(this.n, document.getElementById("bind").value === "r");
        const label = (i) => (i < 0 ? "–" : String(i + 1));
        ctx.main.querySelector("#bk").innerHTML = sides.slice(0, 4).map((pair, k) => `<div class="bk-side"><span class="small muted">${k % 2 ? "Retro" : "Fronte"} ${Math.floor(k / 2) + 1}</span><div class="bk-sheet"><b>${label(pair[0])}</b><b>${label(pair[1])}</b></div></div>`).join("")
          + (sides.length > 4 ? `<p class="small muted">… e altri ${sides.length / 2 - 2} fogli.</p>` : "");
        const blanks = total - this.n;
        ctx.setStatus(`${plural(total / 4, "foglio", "fogli")}${blanks ? ` · ${plural(blanks, "pagina vuota aggiunta", "pagine vuote aggiunte")}` : ""}`);
        ctx.setReady(true);
      };
      ctx.side.addEventListener("change", refresh);
      refresh();
      view.destroy();
    },
    async run(ctx) {
      const u = core();
      const { PDFDocument } = u.lib();
      const src = await u.openEdit(this.bytes);
      const pages = src.getPages();
      const paper = document.getElementById("paper").value;
      const { sides } = imposition(this.n, document.getElementById("bind").value === "r");
      const d = await PDFDocument.create();
      const items = await embedVisible(d, pages);
      // Landscape sheet holding two pages; "same" = two first pages side by side, no scaling.
      let W, H;
      if (paper === "same") { W = items[0].w * 2; H = items[0].h; }
      else { const [a, b] = PAPER[paper]; W = Math.max(a, b); H = Math.min(a, b); }
      sides.forEach((pair, k) => {
        if (k % 8 === 0) ctx.progress(k / sides.length);
        const sheet = d.addPage([W, H]);
        pair.forEach((i, half) => {
          if (i < 0) return;
          const it = items[i];
          const s = Math.min(W / 2 / it.w, H / it.h);
          drawCentered(sheet, it, W / 4 + (half * W) / 2, H / 2, s);
        });
      });
      return [{ blob: await u.savePdf(d), name: `${u.baseName(this.file.name)}_opuscolo.pdf` }];
    },
  };
})();
