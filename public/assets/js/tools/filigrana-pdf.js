/* FacilePDF — filigrana-pdf. Loaded only in this tool's work area, after tools/common.js. */
(function () {
  const { T, V, I, esc, core, tr, isEn, pageGrid, fileHeader, radios, val, plural, loadSingle, isHeic, heicToJpeg, pageParagraphs, extractAll, buildDocx, previewPages } = window.PDFACILE_KIT;

  /* ---------- Filigrana ---------- */
  T["filigrana-pdf"] = {
    async onFiles(ctx, [file]) {
      const u = core();
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + '<div class="page-stage" id="wm-stage" style="max-width:380px;overflow:hidden"></div>';
      ctx.main.querySelector("#wm-stage").append(await u.renderPage(view, 1, { width: 380 }));
      view.destroy();
      ctx.side.innerHTML = `<h3>Filigrana</h3>
        <div class="field"><label for="wmtext">Testo</label><input id="wmtext" type="text" value="${tr("COPIA")}" maxlength="80"><span class="hint">Es. «BOZZA», oppure «Copia per il Comune di Bari – solo per l'iscrizione»</span></div>
        <div class="field"><span class="label">Disposizione</span>${radios("layout", [["center", "Una al centro"], ["tile", "Ripetuta"]], "center", "cols")}</div>
        <div class="field"><span class="label">Inclinazione</span>${radios("angle", [["45", "Diagonale"], ["0", "Orizzontale"]], "45", "cols")}</div>
        <div class="field"><label for="wmsize">Dimensione</label><input id="wmsize" type="range" min="12" max="120" value="60"></div>
        <div class="field"><label for="wmop">Trasparenza</label><input id="wmop" type="range" min="8" max="70" value="22"></div>
        <div class="field"><label for="wmcolor">Colore</label><input id="wmcolor" type="color" value="#c0352b"></div>`;
      const preview = () => {
        const st = ctx.main.querySelector("#wm-stage");
        st.querySelectorAll(".wm").forEach((e) => e.remove());
        const o = this.opts(ctx);
        const scale = st.clientWidth / 595;
        const mk = (left, top) => u.el(`<span class="wm" style="position:absolute;left:${left}%;top:${top}%;transform:translate(-50%,-50%) rotate(${-o.angle}deg);white-space:nowrap;font:700 ${o.size * scale}px Helvetica,Arial,sans-serif;color:${o.color};opacity:${o.opacity};pointer-events:none">${esc(o.text)}</span>`);
        if (o.layout === "center") st.append(mk(50, 50));
        else for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) st.append(mk(25 + c * 50 + (r % 2) * 12, 12 + r * 25));
        ctx.setReady(!!o.text.trim());
        ctx.setStatus(o.text.trim() ? "Anteprima sulla prima pagina" : "Scrivi il testo della filigrana");
      };
      ctx.side.addEventListener("input", preview);
      ctx.side.addEventListener("change", preview);
      preview();
    },
    opts(ctx) {
      return {
        text: ctx.side.querySelector("#wmtext").value,
        layout: val(ctx.side, "layout"),
        angle: +val(ctx.side, "angle"),
        size: +ctx.side.querySelector("#wmsize").value,
        opacity: +ctx.side.querySelector("#wmop").value / 100,
        color: ctx.side.querySelector("#wmcolor").value,
      };
    },
    async run(ctx) {
      const u = core();
      const { StandardFonts, rgb, degrees } = u.lib();
      const o = this.opts(ctx);
      const doc = await u.openEdit(this.bytes);
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      try { font.encodeText(o.text); } catch (e) { throw new Error("Il testo contiene caratteri non supportati: usa lettere, numeri e punteggiatura comuni."); }
      const hex = o.color.replace("#", "");
      const color = rgb(parseInt(hex.slice(0, 2), 16) / 255, parseInt(hex.slice(2, 4), 16) / 255, parseInt(hex.slice(4, 6), 16) / 255);
      const a = (o.angle * Math.PI) / 180;
      for (const page of doc.getPages()) {
        const g = u.geom(page);
        const size = o.size * (Math.min(g.dw, g.dh) / 595);
        const tw = font.widthOfTextAtSize(o.text, size);
        const th = size * 0.7;
        const centers = [];
        if (o.layout === "center") centers.push([g.dw / 2, g.dh / 2]);
        else {
          const stepX = Math.max(tw * Math.cos(a) + 60, g.dw / 2.2), stepY = Math.max(size * 3.2, g.dh / 4);
          for (let row = 0, y = stepY / 2; y < g.dh + stepY; y += stepY, row++)
            for (let x = (row % 2 ? stepX / 2 : 0) + stepX / 4; x < g.dw + stepX; x += stepX) centers.push([x, y]);
        }
        for (const [cx, cy] of centers) {
          // Display coordinates with y pointing up, so the text's centre lands on (cx, cy).
          const X = cx - (Math.cos(a) * tw) / 2 + (Math.sin(a) * th) / 2;
          const Y = (g.dh - cy) - (Math.sin(a) * tw) / 2 - (Math.cos(a) * th) / 2;
          const [px, py] = g.toPdf(X, g.dh - Y);
          page.drawText(o.text, { x: px, y: py, size, font, color, opacity: o.opacity, rotate: degrees(g.rot + o.angle) });
        }
      }
      return [{ blob: await u.savePdf(doc), name: `${u.baseName(this.file.name)}_filigrana.pdf` }];
    },
  };
})();
