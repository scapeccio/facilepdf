/* FacilePDF — testo-in-pdf. Loaded only in this tool's work area, after tools/common.js. */
(function () {
  const { T, V, I, esc, core, tr, isEn, pageGrid, fileHeader, radios, val, plural, loadSingle, isHeic, heicToJpeg, pageParagraphs, extractAll, buildDocx, previewPages } = window.PDFACILE_KIT;

  /* ---------- Da testo a PDF ---------- */
  T["testo-in-pdf"] = {
    noFileNeeded: true,
    async onFiles(ctx, files) {
      const u = core();
      if (!ctx.main.querySelector("#txt")) {
        ctx.main.innerHTML = `<div class="field"><label for="txt">Testo</label><textarea id="txt" rows="14" placeholder="Scrivi o incolla qui il testo…"></textarea>
          <span class="hint" id="txt-count"></span></div>
          <div class="row"><label class="btn" for="txt-file">Carica un file .txt</label><input type="file" id="txt-file" accept=".txt,text/plain" hidden></div>`;
        ctx.side.innerHTML = `<h3>Impaginazione</h3>
          <div class="field"><span class="label">Carattere</span>${radios("font", [["Helvetica", "Senza grazie"], ["TimesRoman", "Con grazie"], ["Courier", "Macchina da scrivere"]], "Helvetica")}</div>
          <div class="field"><span class="label">Dimensione</span>${radios("size", [["10", "10"], ["12", "12"], ["14", "14"]], "12", "cols")}</div>
          <div class="field"><span class="label">Margini</span>${radios("margin", [["42", "Stretti"], ["64", "Normali"], ["85", "Larghi"]], "64", "cols")}</div>`;
        const ta = ctx.main.querySelector("#txt");
        const sync = () => {
          const n = ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0;
          ctx.main.querySelector("#txt-count").textContent = n ? `${n.toLocaleString("it-IT")} parole` : "";
          ctx.setStatus(n ? "Pronto" : "Scrivi o incolla un testo");
          ctx.setReady(n > 0);
        };
        ta.addEventListener("input", sync);
        ctx.main.querySelector("#txt-file").addEventListener("change", async (e) => {
          const f = e.target.files[0];
          if (f) { ta.value = await f.text(); this.name = u.baseName(f.name); sync(); }
        });
        this.sync = sync;
        sync();
      }
      if (files && files[0]) {
        ctx.main.querySelector("#txt").value = await files[0].text();
        this.name = u.baseName(files[0].name);
        this.sync();
      }
    },
    reset() { this.name = null; },
    async run(ctx) {
      const u = core();
      const L = u.lib();
      const text = ctx.main.querySelector("#txt").value.replace(/\r\n?/g, "\n").replace(/\t/g, "    ");
      const size = +val(ctx.side, "size"), margin = +val(ctx.side, "margin");
      const doc = await L.PDFDocument.create();
      const font = await doc.embedFont(L.StandardFonts[val(ctx.side, "font")]);
      const ok = new Map();
      const clean = (s) => [...s].map((ch) => {
        if (!ok.has(ch)) { try { font.encodeText(ch); ok.set(ch, true); } catch (e) { ok.set(ch, false); } }
        return ok.get(ch) ? ch : "?";
      }).join("");
      const [W, H] = L.PageSizes.A4;
      const maxW = W - 2 * margin, lh = size * 1.4;
      const lines = [];
      for (const para of text.split("\n")) {
        const words = clean(para).split(/(\s+)/);
        let line = "";
        for (const w of words) {
          const tryLine = line + w;
          if (font.widthOfTextAtSize(tryLine, size) <= maxW) { line = tryLine; continue; }
          if (line.trim()) lines.push(line.trimEnd());
          let rest = w.trimStart();
          while (font.widthOfTextAtSize(rest, size) > maxW) {
            let cut = rest.length;
            while (cut > 1 && font.widthOfTextAtSize(rest.slice(0, cut), size) > maxW) cut--;
            lines.push(rest.slice(0, cut));
            rest = rest.slice(cut);
          }
          line = rest;
        }
        lines.push(line.trimEnd());
      }
      let page = null, y = 0;
      for (const ln of lines) {
        if (!page || y < margin) { page = doc.addPage([W, H]); y = H - margin - size; }
        if (ln) page.drawText(ln, { x: margin, y, size, font });
        y -= lh;
      }
      const name = this.name || (u.baseName(clean(text.trim().split("\n")[0]).slice(0, 40).trim()) || "testo");
      return [{ blob: await u.savePdf(doc), name: `${name}.pdf` }];
    },
  };
})();
