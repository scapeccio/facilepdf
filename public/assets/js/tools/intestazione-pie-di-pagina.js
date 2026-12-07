/* FacilePDF — intestazione-pie-di-pagina: text in up to six places (left, centre, right; top and bottom) on every page,
   with fields filled in per page: {pagina}, {totale}, {data}, {file}. Pages are not redrawn. */
(function () {
  const { core, T, esc, isEn, fileHeader, plural, loadSingle, select, winAnsiOk, textWidth } = window.PDFACILE_KIT;

  const SLOTS = ["tl", "tc", "tr", "bl", "bc", "br"];
  const COLORS = { black: [0, 0, 0], gray: [0.35, 0.35, 0.35], blue: [0.05, 0.2, 0.7] };
  const CSS = { black: "#000", gray: "#595959", blue: "#0d33b3" };
  // Field names accepted in both languages; the buttons insert the ones of the page's language.
  const FIELDS = () => (isEn() ? ["{page}", "{total}", "{date}", "{file}"] : ["{pagina}", "{totale}", "{data}", "{file}"]);

  function fill(text, f) {
    return text
      .replace(/\{(pagina|page)\}/gi, f.page)
      .replace(/\{(totale|total)\}/gi, f.total)
      .replace(/\{(data|date)\}/gi, f.date)
      .replace(/\{file\}/gi, f.file);
  }

  T["intestazione-pie-di-pagina"] = {
    async onFiles(ctx, [file]) {
      const u = core();
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + '<p class="small muted" style="margin:12px 0 6px">Anteprima sulla prima pagina</p><div class="page-stage" id="hf-stage" style="max-width:360px"></div>';
      const c = await u.renderPage(view, 1, { width: 360 });
      ctx.main.querySelector("#hf-stage").append(c);
      view.destroy();
      const def = isEn() ? "Page {page} of {total}" : "Pagina {pagina} di {totale}";
      const row = (side, title) => `<div class="field"><span class="label">${title}</span><div class="hf-row">
          ${["l", "c", "r"].map((h) => `<input id="hf-${side}${h}" type="text" maxlength="120" autocomplete="off" aria-label="${title}: ${{ l: "a sinistra", c: "al centro", r: "a destra" }[h]}" placeholder="${{ l: "Sinistra", c: "Centro", r: "Destra" }[h]}"${side + h === "bc" ? ` value="${esc(def)}"` : ""}>`).join("")}
        </div></div>`;
      ctx.side.innerHTML = `<h3>Testi</h3>
        ${row("t", "Intestazione (in alto)")}
        ${row("b", "Piè di pagina (in basso)")}
        <div class="field"><span class="label">Inserisci un campo</span><div class="row hf-fields">${FIELDS().map((f) => `<button class="chip" type="button" data-f="${f}">${f}</button>`).join("")}</div>
          <span class="hint">Pagina, totale delle pagine, data di oggi, nome del file.</span></div>
        <div class="field"><label for="fsize">Dimensione testo</label><input id="fsize" type="range" min="7" max="16" value="9"></div>
        ${select("color", "Colore", [["black", "Nero"], ["gray", "Grigio"], ["blue", "Blu"]], "black")}
        <label class="check"><input type="checkbox" id="line"> Linea sottile di separazione</label>
        ${select("which", "Pagine", [["all", "Tutte le pagine"], ["skip", "Tutte tranne la prima"], ["range", "Solo alcune pagine"]], "all")}
        <div class="field" id="range-field" hidden><label for="range">Quali pagine</label><input id="range" type="text" inputmode="numeric" placeholder="es. 2-10"></div>
        <label class="check"><input type="checkbox" id="mirror"> Scambia sinistra e destra sulle pagine pari</label>
        <p class="hint small muted" style="margin-top:-4px">Per la stampa fronte-retro: i testi laterali restano sempre sul bordo esterno.</p>`;
      // Field buttons insert into the last text box used (the footer centre at first).
      this.last = ctx.side.querySelector("#hf-bc");
      ctx.side.querySelectorAll(".hf-row input").forEach((i) => i.addEventListener("focus", () => (this.last = i)));
      ctx.side.querySelectorAll("[data-f]").forEach((b) => (b.onclick = () => {
        const i = this.last, at = i.selectionStart ?? i.value.length, end = i.selectionEnd ?? at;
        i.value = i.value.slice(0, at) + b.dataset.f + i.value.slice(end);
        i.focus();
        i.setSelectionRange(at + b.dataset.f.length, at + b.dataset.f.length);
        this.update(ctx);
      }));
      const refresh = () => this.update(ctx);
      ctx.side.addEventListener("input", refresh);
      ctx.side.addEventListener("change", refresh);
      this.update(ctx);
    },
    texts() {
      const o = {};
      for (const s of SLOTS) o[s] = document.getElementById("hf-" + s).value;
      return o;
    },
    /** 0-based indices of the pages that get the texts. */
    pages() {
      const which = document.getElementById("which").value;
      const all = Array.from({ length: this.n }, (_, i) => i);
      if (which === "skip") return all.slice(1);
      if (which === "range") {
        const v = document.getElementById("range").value.trim();
        if (!v) return [];
        const set = new Set();
        for (const [a, b] of core().parseRanges(v, this.n)) for (let i = a; i <= b; i++) set.add(i - 1);
        return [...set].sort((x, y) => x - y);
      }
      return all;
    },
    fields(i) {
      const d = new Date();
      return { page: i + 1, total: this.n, date: d.toLocaleDateString(isEn() ? "en-GB" : "it-IT", { day: "2-digit", month: "2-digit", year: "numeric" }), file: core().baseName(this.file.name) };
    },
    update(ctx) {
      ctx.side.querySelector("#range-field").hidden = document.getElementById("which").value !== "range";
      const t = this.texts();
      const all = Object.values(t).join("");
      const st = ctx.main.querySelector("#hf-stage");
      st.querySelectorAll(".np, .hf-line").forEach((e) => e.remove());
      const size = +document.getElementById("fsize").value, color = CSS[document.getElementById("color").value];
      for (const s of SLOTS) {
        if (!t[s].trim()) continue;
        const text = fill(t[s], this.fields(0));
        const h = s[1] === "l" ? "left:5%" : s[1] === "r" ? "right:5%" : "left:50%;transform:translateX(-50%)";
        st.append(core().el(`<span class="np" style="position:absolute;${s[0] === "t" ? "top:3%" : "bottom:3%"};${h};font:${(size * 0.8).toFixed(1)}px Helvetica,Arial,sans-serif;color:${color};background:var(--mark);padding:0 3px;white-space:nowrap">${esc(text)}</span>`));
      }
      if (document.getElementById("line").checked) {
        for (const band of ["t", "b"]) if (SLOTS.some((s) => s[0] === band && t[s].trim())) st.append(core().el(`<span class="hf-line" style="position:absolute;left:5%;right:5%;${band === "t" ? "top:6.5%" : "bottom:6.5%"};border-top:1px solid ${color}"></span>`));
      }
      if (!all.trim()) { ctx.setStatus("Scrivi almeno un testo"); ctx.setReady(false); return; }
      if (!winAnsiOk(all)) { ctx.setStatus("Usa solo lettere, numeri e simboli comuni: alcuni caratteri non si possono scrivere con il carattere standard del PDF."); ctx.setReady(false); return; }
      let n;
      try { n = this.pages().length; } catch (e) { ctx.setStatus(e.message); ctx.setReady(false); return; }
      ctx.setStatus(n ? `Testi su ${plural(n, "pagina", "pagine")}` : "Scegli almeno una pagina");
      ctx.setReady(n > 0);
    },
    async run(ctx) {
      const u = core();
      const { StandardFonts, rgb, degrees } = u.lib();
      const doc = await u.openEdit(this.bytes);
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const t = this.texts();
      const size = +document.getElementById("fsize").value;
      const color = rgb(...COLORS[document.getElementById("color").value]);
      const line = document.getElementById("line").checked;
      const mirror = document.getElementById("mirror").checked;
      const pages = doc.getPages();
      for (const i of this.pages()) {
        const page = pages[i];
        const g = u.geom(page);
        const m = Math.max(18, Math.min(g.dw, g.dh) * 0.04);
        const f = this.fields(i);
        const even = (i + 1) % 2 === 0;
        for (const s of SLOTS) {
          if (!t[s].trim()) continue;
          const text = fill(t[s], f);
          let h = s[1];
          if (mirror && even && h !== "c") h = h === "l" ? "r" : "l";
          const tw = textWidth(font, text, size);
          const x = h === "l" ? m : h === "r" ? g.dw - m - tw : (g.dw - tw) / 2;
          const y = s[0] === "t" ? m + size : g.dh - m; // baseline, display coords (y down)
          const [px, py] = g.toPdf(x, y);
          page.drawText(text, { x: px, y: py, size, font, color, rotate: degrees(g.rot) });
        }
        if (line) {
          for (const band of ["t", "b"]) {
            if (!SLOTS.some((s) => s[0] === band && t[s].trim())) continue;
            const y = band === "t" ? m + size * 1.55 : g.dh - m - size * 1.25;
            const a = g.toPdf(m, y), b = g.toPdf(g.dw - m, y);
            page.drawLine({ start: { x: a[0], y: a[1] }, end: { x: b[0], y: b[1] }, thickness: 0.5, color });
          }
        }
      }
      return [{ blob: await u.savePdf(doc), name: `${u.baseName(this.file.name)}_intestazione.pdf` }];
    },
  };
})();
