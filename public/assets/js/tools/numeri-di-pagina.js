/* FacilePDF — numeri-di-pagina. Loaded only in this tool's work area, after tools/common.js. */
(function () {
  const { T, V, I, esc, core, tr, isEn, pageGrid, fileHeader, radios, val, plural, loadSingle, isHeic, heicToJpeg, pageParagraphs, extractAll, buildDocx, previewPages, textWidth } = window.PDFACILE_KIT;

  /* ---------- Numeri di pagina ---------- */
  T["numeri-di-pagina"] = {
    async onFiles(ctx, [file]) {
      const u = core();
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + '<div class="page-stage" id="np-stage" style="max-width:360px"></div>';
      const c = await u.renderPage(view, Math.min(2, view.numPages), { width: 360 });
      ctx.main.querySelector("#np-stage").append(c);
      this.prevCanvas = c;
      view.destroy();
      ctx.side.innerHTML = `<h3>Numerazione</h3>
        <div class="field"><span class="label">Posizione</span><div class="seg grid9">
          ${["tl", "tc", "tr", "bl", "bc", "br"].map((p) => `<label><input type="radio" name="pos" value="${p}" ${p === "bc" ? "checked" : ""}><span aria-label="${{ tl: "In alto a sinistra", tc: "In alto al centro", tr: "In alto a destra", bl: "In basso a sinistra", bc: "In basso al centro", br: "In basso a destra" }[p]}">${p[0] === "t" ? "▔" : "▁"}</span></label>`).join("")}
        </div></div>
        <div class="field"><label for="fmt">Formato</label><select id="fmt">
          <option value="n">1</option><option value="pn">Pagina 1</option><option value="pnt">Pagina 1 di ${this.n}</option><option value="nt">1 / ${this.n}</option><option value="dash">- 1 -</option></select></div>
        <div class="field"><label for="start">Primo numero</label><input id="start" type="number" min="0" value="1"></div>
        <div class="field"><label for="fsize">Dimensione testo</label><input id="fsize" type="range" min="7" max="20" value="10"></div>
        <label class="check"><input type="checkbox" id="skip"> Salta la prima pagina (copertina)</label>`;
      const preview = () => {
        const st = ctx.main.querySelector("#np-stage");
        st.querySelector(".np")?.remove();
        const pos = val(ctx.side, "pos");
        const label = this.label(1, Math.max(1, this.n - (ctx.side.querySelector("#skip").checked ? 1 : 0)));
        const el = u.el(`<span class="np" style="position:absolute;${pos[0] === "t" ? "top:4%" : "bottom:4%"};${pos[1] === "l" ? "left:6%" : pos[1] === "r" ? "right:6%" : "left:50%;transform:translateX(-50%)"};font:${ctx.side.querySelector("#fsize").value * 1.1}px Helvetica,Arial,sans-serif;color:#000;background:var(--mark);padding:0 3px">${esc(label)}</span>`);
        st.append(el);
      };
      ctx.side.addEventListener("input", preview);
      ctx.side.addEventListener("change", preview);
      preview();
      ctx.setStatus(plural(this.n, "pagina", "pagine"));
      ctx.setReady(true);
    },
    label(i, total) {
      const start = parseInt(document.getElementById("start").value, 10) || 0;
      const n = start + i - 1, t = start + total - 1;
      switch (document.getElementById("fmt").value) {
        case "pn": return `${tr("Pagina")} ${n}`;
        case "pnt": return isEn() ? `Page ${n} of ${t}` : `Pagina ${n} di ${t}`;
        case "nt": return `${n} / ${t}`;
        case "dash": return `- ${n} -`;
        default: return `${n}`;
      }
    },
    async run(ctx) {
      const u = core();
      const { StandardFonts, rgb, degrees } = u.lib();
      const doc = await u.openEdit(this.bytes);
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const size = +ctx.side.querySelector("#fsize").value;
      const pos = val(ctx.side, "pos");
      const skip = ctx.side.querySelector("#skip").checked;
      const pages = doc.getPages();
      const total = pages.length - (skip ? 1 : 0);
      pages.forEach((page, i) => {
        if (skip && i === 0) return;
        const text = this.label(i + 1 - (skip ? 1 : 0), total);
        const g = u.geom(page);
        const tw = textWidth(font, text, size);
        const m = Math.max(18, Math.min(g.dw, g.dh) * 0.04);
        const x = pos[1] === "l" ? m : pos[1] === "r" ? g.dw - m - tw : (g.dw - tw) / 2;
        const y = pos[0] === "t" ? m + size : g.dh - m; // baseline, display coords
        const [px, py] = g.toPdf(x, y);
        page.drawText(text, { x: px, y: py, size, font, color: rgb(0, 0, 0), rotate: degrees(g.rot) });
      });
      return [{ blob: await u.savePdf(doc), name: `${u.baseName(this.file.name)}_numerato.pdf` }];
    },
  };
})();
