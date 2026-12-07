/* FacilePDF — migliora-scansione: brightness, contrast, saturation and a whiter background for grey or faded scans.
   effetto-scansione (variant): the opposite, a digital document made to look scanned (gray, slight tilt, grain).
   Both redraw the pages as images; the preview applies the very same pixel function to the first page. */
(function () {
  const { T, core, fileHeader, plural, loadSingle, select, rasterize } = window.PDFACILE_KIT;

  /** Brightness, contrast, saturation (−100…100), whiten (0…100), gray (bool) on an ImageData, in place. */
  function adjust(d, o) {
    const b = o.brightness * 2.55;
    const c = o.contrast * 2.55, f = (259 * (c + 255)) / (255 * (259 - c));
    const s = 1 + o.saturation / 100;
    const white = 255 - o.whiten * 1.1; // pixels lighter than this become paper white
    const ramp = 30;
    for (let k = 0; k < d.length; k += 4) {
      let r = d[k], g = d[k + 1], bl = d[k + 2];
      const y0 = 0.299 * r + 0.587 * g + 0.114 * bl;
      if (o.gray) { r = g = bl = y0; } else if (s !== 1) { r = y0 + (r - y0) * s; g = y0 + (g - y0) * s; bl = y0 + (bl - y0) * s; }
      r = f * (r + b - 128) + 128; g = f * (g + b - 128) + 128; bl = f * (bl + b - 128) + 128;
      if (o.whiten) {
        const y = 0.299 * r + 0.587 * g + 0.114 * bl;
        const t = Math.min(1, Math.max(0, (y - (white - ramp)) / ramp));
        if (t) { r += (255 - r) * t; g += (255 - g) * t; bl += (255 - bl) * t; }
      }
      d[k] = r; d[k + 1] = g; d[k + 2] = bl; // Uint8ClampedArray clamps
    }
  }

  /** Small deterministic random generator, so preview and result match. */
  const rng = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

  /** "Scanned" look on a canvas: gray paper tone, grain, a tiny tilt and a soft edge. */
  function scanLook(canvas, i, o) {
    const w = canvas.width, h = canvas.height;
    const r = rng(97 + i * 131);
    const tmp = document.createElement("canvas");
    tmp.width = w; tmp.height = h;
    const t = tmp.getContext("2d");
    t.fillStyle = o.color ? "#f4f1ea" : "#efefef";
    t.fillRect(0, 0, w, h);
    if (o.tilt) {
      const a = ((r() - 0.5) * 1.2 * Math.PI) / 180; // up to ±0.6°
      t.translate(w / 2, h / 2); t.rotate(a); t.translate(-w / 2, -h / 2);
    }
    if ("filter" in t) t.filter = "blur(0.35px)";
    t.drawImage(canvas, 0, 0);
    t.setTransform(1, 0, 0, 1, 0, 0);
    t.filter = "none";
    const im = t.getImageData(0, 0, w, h), d = im.data;
    const grain = 6 + o.strength * 0.18;
    for (let k = 0; k < d.length; k += 4) {
      let rr = d[k], g = d[k + 1], b = d[k + 2];
      if (!o.color) { const y = 0.299 * rr + 0.587 * g + 0.114 * b; rr = g = b = y; }
      // Slightly darker darks and grayer whites, like a cheap scanner.
      const n = (r() - 0.5) * grain;
      d[k] = rr * 0.94 + n; d[k + 1] = g * 0.94 + n; d[k + 2] = b * 0.94 + n;
    }
    t.putImageData(im, 0, 0);
    canvas.getContext("2d").drawImage(tmp, 0, 0);
  }

  const Scan = {
    look: false,
    async onFiles(ctx, [file]) {
      const u = core();
      const { bytes, view } = await loadSingle(ctx, file);
      this.bytes = bytes; this.file = file; this.n = view.numPages;
      ctx.main.innerHTML = fileHeader(file, plural(view.numPages, "pagina", "pagine")) + `<p class="small muted" style="margin:12px 0 6px">Anteprima sulla prima pagina</p>
        <div class="page-stage" id="sc-stage" style="max-width:360px"></div>`;
      this.orig = await u.renderPage(view, 1, { width: 360 });
      this.prev = document.createElement("canvas");
      ctx.main.querySelector("#sc-stage").append(this.prev);
      view.destroy();
      const slider = (id, label, min, max, v) => `<div class="field"><label for="${id}">${label} <output class="small muted" id="${id}-v">${v}</output></label><input id="${id}" type="range" min="${min}" max="${max}" value="${v}"></div>`;
      ctx.side.innerHTML = this.look
        ? `<h3>Effetto scansione</h3>
          ${slider("strength", "Intensità", 0, 100, 40)}
          <label class="check"><input type="checkbox" id="tilt" checked> Leggera inclinazione</label>
          <label class="check"><input type="checkbox" id="lcolor"> Mantieni i colori</label>
          ${select("dpi", "Qualità", [["150", "Normale (150 dpi)"], ["200", "Alta (200 dpi)"]], "150")}
          <p class="hint small muted">Le pagine diventano immagini, come in una vera scansione: il testo non si può più selezionare.</p>`
        : `<h3>Regolazioni</h3>
          ${slider("brightness", "Luminosità", -100, 100, 0)}
          ${slider("contrast", "Contrasto", -100, 100, 20)}
          ${slider("saturation", "Saturazione", -100, 100, 0)}
          ${slider("whiten", "Sbianca lo sfondo", 0, 100, 40)}
          <label class="check"><input type="checkbox" id="gray"> Bianco e nero</label>
          ${select("dpi", "Qualità", [["150", "Normale (150 dpi)"], ["200", "Alta (200 dpi)"], ["300", "Massima (300 dpi)"]], "200")}
          <div class="row"><button class="btn ghost" type="button" id="sc-reset">Ripristina</button></div>
          <p class="hint small muted">Le pagine vengono ridisegnate come immagini: il testo non sarà selezionabile. Dopo puoi usare «Testo da scansione (OCR)» per renderlo di nuovo ricercabile.</p>`;
      ctx.side.querySelector("#sc-reset")?.addEventListener("click", () => {
        for (const [id, v] of [["brightness", 0], ["contrast", 20], ["saturation", 0], ["whiten", 40]]) document.getElementById(id).value = v;
        document.getElementById("gray").checked = false;
        this.update(ctx);
      });
      let raf = 0;
      const refresh = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => this.update(ctx)); };
      ctx.side.addEventListener("input", refresh);
      ctx.side.addEventListener("change", refresh);
      this.update(ctx);
    },
    opts() {
      const n = (id) => +document.getElementById(id).value;
      return this.look
        ? { strength: n("strength"), tilt: document.getElementById("tilt").checked, color: document.getElementById("lcolor").checked }
        : { brightness: n("brightness"), contrast: n("contrast"), saturation: n("saturation"), whiten: n("whiten"), gray: document.getElementById("gray").checked };
    },
    apply(canvas, i, o) {
      if (this.look) return scanLook(canvas, i, o);
      const c = canvas.getContext("2d");
      const im = c.getImageData(0, 0, canvas.width, canvas.height);
      adjust(im.data, o);
      c.putImageData(im, 0, 0);
    },
    update(ctx) {
      const o = this.opts();
      ctx.side.querySelectorAll("output").forEach((out) => (out.textContent = document.getElementById(out.id.slice(0, -2)).value));
      this.prev.width = this.orig.width; this.prev.height = this.orig.height;
      this.prev.style.cssText = this.orig.style.cssText;
      this.prev.getContext("2d").drawImage(this.orig, 0, 0);
      this.apply(this.prev, 0, o);
      ctx.setStatus(`${plural(this.n, "pagina", "pagine")} · qualità ${document.getElementById("dpi").value} dpi`);
      ctx.setReady(true);
    },
    async run(ctx) {
      const u = core();
      const o = this.opts();
      const dpi = +document.getElementById("dpi").value;
      const blob = await rasterize(ctx, this.bytes, { dpi, quality: this.look ? 0.78 : 0.85, process: (canvas, i) => this.apply(canvas, i, o) });
      return [{ blob, name: `${u.baseName(this.file.name)}${this.look ? "_effetto-scansione" : "_migliorato"}.pdf` }];
    },
  };

  T["migliora-scansione"] = Scan;
  T["effetto-scansione"] = Object.assign(Object.create(Scan), { look: true });
})();
