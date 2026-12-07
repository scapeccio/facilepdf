/* FacilePDF — comprimi-pdf. Loaded only in this tool's work area, after tools/common.js. */
(function () {
  const { T, V, I, esc, core, tr, isEn, pageGrid, fileHeader, radios, val, plural, loadSingle, isHeic, heicToJpeg, pageParagraphs, extractAll, buildDocx, previewPages } = window.PDFACILE_KIT;

  /* ---------- Comprimi PDF ---------- */
  /** Lossless compression without qpdf: deflates uncompressed streams and packs objects into object streams. */
  async function lightCompressJs(bytes) {
    const u = core();
    const L = u.lib();
    const doc = await u.openEdit(bytes);
    if (window.CompressionStream) {
      for (const [ref, obj] of doc.context.enumerateIndirectObjects()) {
        if (!(obj instanceof L.PDFRawStream)) continue;
        const dict = obj.dict;
        const type = dict.get(L.PDFName.of("Type"));
        if (dict.get(L.PDFName.of("Filter")) || (type && /XRef|ObjStm/.test(type.toString()))) continue;
        const data = obj.contents;
        if (data.length < 256) continue;
        const z = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
        if (z.length >= data.length * 0.9) continue;
        dict.set(L.PDFName.of("Filter"), L.PDFName.of("FlateDecode"));
        dict.set(L.PDFName.of("Length"), L.PDFNumber.of(z.length));
        doc.context.assign(ref, L.PDFRawStream.of(dict, z));
      }
    }
    return doc.save({ useObjectStreams: true });
  }

  T["comprimi-pdf"] = {
    busyText: "Compressione in corso…",
    async onFiles(ctx, [file]) {
      const u = core();
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine"));
      const prev = u.el('<div class="thumbs"></div>');
      ctx.main.append(prev);
      for (let i = 1; i <= Math.min(4, view.numPages); i++) {
        const t = u.el('<div class="thumb"><div class="sheet"></div></div>');
        prev.append(t);
        t.firstElementChild.append(await u.renderPage(view, i, { width: 150 }));
      }
      view.destroy();
      ctx.side.innerHTML = `<h3>Livello di compressione</h3>
        <div class="seg" style="display:grid;gap:8px">
          ${[["light", "Leggera", "Aspetto identico, testo selezionabile. Ideale per documenti digitali."],
             ["medium", "Media", "Pagine trasformate in immagini a 130 dpi. Molto più leggero, ottimo per scansioni."],
             ["strong", "Forte", "Immagini a 96 dpi. Il file più leggero, qualità sufficiente per lo schermo."]]
            .map(([v, l, h]) => `<label><input type="radio" name="level" value="${v}" ${v === "light" ? "checked" : ""}><span style="display:grid;gap:2px;width:100%"><strong>${l}</strong><small class="muted" style="font-weight:400">${h}</small></span></label>`).join("")}
        </div>`;
      ctx.setStatus(`Peso attuale: ${u.fmtSize(file.size)}`);
      ctx.setReady(true);
    },
    async run(ctx) {
      const u = core();
      const level = val(ctx.side, "level");
      let out;
      if (level === "light") {
        ctx.progress(null, "Ottimizzo la struttura del file…");
        if (window.PDFACILE_PREVIEW) {
          out = await lightCompressJs(this.bytes);
        } else {
        const r = await u.runQpdf(this.bytes, ["IN", "--object-streams=generate", "--compress-streams=y", "--recompress-flate", "--compression-level=9", "--remove-unreferenced-resources=yes", "OUT"]);
        if (!r.ok) {
          if ((await u.encryption(this.bytes)) !== "plain") throw u.encryptedError();
          throw new Error("Non sono riuscito a comprimere questo PDF.");
        }
        out = r.out;
        }
      } else {
        const { PDFDocument } = u.lib();
        const dpi = level === "medium" ? 130 : 96;
        const quality = level === "medium" ? 0.68 : 0.5;
        const view = await u.openView(this.bytes);
        const doc = await PDFDocument.create();
        for (let i = 1; i <= view.numPages; i++) {
          ctx.progress((i - 1) / view.numPages, `Pagina ${i} di ${view.numPages}`);
          const page = await view.getPage(i);
          const vp1 = page.getViewport({ scale: 1 });
          const canvas = await u.renderPage(view, i, { scale: dpi / 72 });
          const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", quality));
          const img = await doc.embedJpg(new Uint8Array(await blob.arrayBuffer()));
          const pg = doc.addPage([vp1.width, vp1.height]);
          pg.drawImage(img, { x: 0, y: 0, width: vp1.width, height: vp1.height });
          canvas.width = canvas.height = 0;
        }
        view.destroy();
        out = await doc.save({ useObjectStreams: true });
      }
      const before = this.file.size;
      let after = out.length;
      let note = "";
      if (after >= before) {
        out = this.bytes;
        after = before;
        note = `<p class="small muted">Il file era già ottimizzato: ti restituisco l'originale.${level === "light" ? " Prova il livello «Media» per ridurlo di più." : ""}</p>`;
      }
      const saved = Math.round((1 - after / before) * 100);
      return {
        title: saved > 0 ? `Ridotto del ${saved}%` : "Nessuna riduzione possibile",
        html: `<p class="compare">${u.fmtSize(before)} → <b>${u.fmtSize(after)}</b></p>${note}`,
        outputs: [{ blob: u.pdfBlob(out), name: `${u.baseName(this.file.name)}_compresso.pdf` }],
      };
    },
  };
})();
