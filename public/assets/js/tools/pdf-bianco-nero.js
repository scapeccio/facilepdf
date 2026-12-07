/* FacilePDF — pdf-bianco-nero, inverti-colori-pdf, colore-sfondo-pdf: change the colours of every page.
   Default method: a full-page layer with a PDF blend mode on top of each page (Saturation = grayscale,
   Difference with white = inverted, Multiply with a tint = coloured paper). Pages are not redrawn, text stays text.
   Grayscale can also redraw the pages as gray images, for viewers or print shops that ignore blend modes. */
(function () {
  const { T, esc, core, fileHeader, plural, loadSingle, radios, val, rasterize } = window.PDFACILE_KIT;

  const PAPERS = [["#fff3c4", "Giallino"], ["#dcecff", "Azzurro"], ["#e2f5e1", "Verde chiaro"], ["#fde3ea", "Rosa"], ["#f6eedc", "Crema"], ["#e4e4e4", "Grigio chiaro"]];
  const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

  const Colors = {
    mode: "gray",
    async onFiles(ctx, [file]) {
      const u = core();
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + '<p class="small muted" style="margin:12px 0 6px">Anteprima sulla prima pagina</p><div class="page-stage color-stage" id="col-stage" style="max-width:360px"></div>';
      ctx.main.querySelector("#col-stage").append(await u.renderPage(view, 1, { width: 360 }));
      view.destroy();
      ctx.side.innerHTML = `<h3>Colori</h3>
        ${radios("cmode", [["gray", "Bianco e nero"], ["invert", "Inverti"], ["paper", "Carta colorata"]], this.mode, "cols")}
        <div id="col-gray">
          ${radios("method", [["layer", "Mantieni il testo"], ["raster", "Converti in immagini"]], "layer", "cols")}
          <p class="hint small muted" id="col-method-note"></p>
        </div>
        <div id="col-invert"><p class="hint small muted">Testo chiaro su fondo scuro: più riposante da leggere di sera. Anche le foto vengono invertite, come un negativo.</p></div>
        <div id="col-paper">
          <div class="field"><span class="label">Colore della carta</span><div class="swatches">
            ${PAPERS.map(([c, name], i) => `<label class="swatch" title="${name}"><input type="radio" name="paper" value="${c}"${i ? "" : " checked"}><span style="background:${c}" aria-label="${name}"></span></label>`).join("")}
            <label class="swatch" title="Altro colore"><input type="radio" name="paper" value="custom"><span class="custom"><input type="color" id="paper-custom" value="#ffe0b3" aria-label="Altro colore"></span></label>
          </div></div>
          <p class="hint small muted">Come stampare su carta colorata: il bianco prende il colore scelto, il nero resta nero e anche le immagini si tingono un po'.</p>
        </div>`;
      ctx.side.querySelector("#paper-custom").addEventListener("input", () => { ctx.side.querySelector('input[name="paper"][value="custom"]').checked = true; this.update(ctx); });
      ctx.side.addEventListener("change", () => this.update(ctx));
      this.update(ctx);
    },
    paper() {
      const v = val(document, "paper");
      return v === "custom" ? document.getElementById("paper-custom").value : v;
    },
    update(ctx) {
      const mode = val(ctx.side, "cmode"), method = val(ctx.side, "method");
      ctx.side.querySelector("#col-gray").hidden = mode !== "gray";
      ctx.side.querySelector("#col-invert").hidden = mode !== "invert";
      ctx.side.querySelector("#col-paper").hidden = mode !== "paper";
      ctx.side.querySelector("#col-method-note").textContent = method === "raster"
        ? "Le pagine diventano immagini in scala di grigi a 200 dpi: va bene ovunque, ma il testo non si può più selezionare e il file di solito pesa di più."
        : "Il testo resta selezionabile e il file pesa quasi uguale. Va bene per leggere e stampare con i programmi più diffusi.";
      const st = ctx.main.querySelector("#col-stage");
      st.style.setProperty("--tint", this.paper());
      st.dataset.mode = mode;
      ctx.setStatus(`${{ gray: "Bianco e nero", invert: "Colori invertiti", paper: "Carta colorata" }[mode]} · ${plural(this.n, "pagina", "pagine")}`);
      ctx.setReady(true);
    },
    async run(ctx) {
      const u = core();
      const mode = val(ctx.side, "cmode");
      const suffix = { gray: "_bianco-nero", invert: "_invertito", paper: "_sfondo" }[mode];
      const name = `${u.baseName(this.file.name)}${suffix}.pdf`;
      if (mode === "gray" && val(ctx.side, "method") === "raster") {
        return [{ blob: await rasterize(ctx, this.bytes, { dpi: 200, quality: 0.8, gray: true }), name }];
      }
      const { PDFName, PDFNumber, pushGraphicsState, popGraphicsState, setGraphicsState, setFillingRgbColor, rectangle, fill } = u.lib();
      const doc = await u.openEdit(this.bytes);
      const C = doc.context;
      const bm = { gray: "Saturation", invert: "Difference", paper: "Multiply" }[mode];
      const color = mode === "gray" ? [0.5, 0.5, 0.5] : mode === "invert" ? [1, 1, 1] : hexRgb(this.paper());
      const gs = C.register(C.obj({ Type: "ExtGState", BM: PDFName.of(bm), ca: PDFNumber.of(1), CA: PDFNumber.of(1) }));
      for (const page of doc.getPages()) {
        // Cover the whole media box: whatever part the reader shows gets the layer.
        const { x, y, width, height } = page.getMediaBox();
        // An explicit white sheet under the content: some viewers (Poppler, Preview) start from a transparent backdrop,
        // where Difference would leave white instead of black.
        const under = C.register(C.contentStream([pushGraphicsState(), setFillingRgbColor(1, 1, 1), rectangle(x, y, width, height), fill(), popGraphicsState()]));
        page.node.normalize();
        page.node.Contents().insert(0, under);
        const name = page.node.newExtGState("FacileColor", gs);
        page.pushOperators(pushGraphicsState(), setGraphicsState(name), setFillingRgbColor(...color), rectangle(x, y, width, height), fill(), popGraphicsState());
      }
      return [{ blob: await u.savePdf(doc), name }];
    },
  };

  T["pdf-bianco-nero"] = Colors;
  T["inverti-colori-pdf"] = Object.assign(Object.create(Colors), { mode: "invert" });
  T["colore-sfondo-pdf"] = Object.assign(Object.create(Colors), { mode: "paper" });
})();
