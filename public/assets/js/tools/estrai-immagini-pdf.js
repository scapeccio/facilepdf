/* FacilePDF — estrai-immagini-pdf: the pictures stored in a PDF, at their original resolution. JPEG images are
   saved byte for byte (no quality loss); the others are decoded here (Flate, LZW, RunLength…, gray/RGB/CMYK/
   indexed colours, soft masks as transparency) and saved as PNG. Formats the browser cannot decode (JPEG 2000,
   JBIG2, fax) are counted and skipped. */
(function () {
  const { T, esc, core, fileHeader, plural, streamBytes, filterNames } = window.PDFACILE_KIT;

  /** Colour space → {n: components, toRgb(values) } (null if unsupported). */
  function colorSpace(doc, cs) {
    const L = core().lib();
    cs = doc.context.lookup(cs);
    const name = cs instanceof L.PDFName ? String(cs) : cs instanceof L.PDFArray ? String(cs.lookup(0)) : "/DeviceGray";
    if (name === "/DeviceGray" || name === "/CalGray" || name === "/G") return { n: 1 };
    if (name === "/DeviceRGB" || name === "/CalRGB" || name === "/RGB") return { n: 3 };
    if (name === "/DeviceCMYK" || name === "/CMYK") return { n: 4, cmyk: true };
    if (name === "/ICCBased") {
      const s = cs.lookup(1);
      const n = s && s.dict.lookup(L.PDFName.of("N")) ? s.dict.lookup(L.PDFName.of("N")).asNumber() : 3;
      return { n, cmyk: n === 4 };
    }
    if (name === "/Indexed" || name === "/I") {
      const base = colorSpace(doc, cs.lookup(1));
      if (!base) return null;
      const hival = cs.lookup(2).asNumber();
      const look = cs.lookup(3);
      let table;
      table = look instanceof L.PDFString || look instanceof L.PDFHexString ? Uint8Array.from(look.asBytes()) : streamBytes(look);
      return { n: 1, indexed: { base, hival, table } };
    }
    if (name === "/Separation") return { n: 1, invert: true };
    return null;
  }

  /** Decoded samples → RGBA ImageData-like array. */
  function toRgba(data, w, h, bpc, cs, decodeInvert) {
    const out = new Uint8ClampedArray(w * h * 4);
    const n = cs.n, rowBits = w * n * bpc, rowBytes = Math.ceil(rowBits / 8), max = (1 << bpc) - 1;
    const sample = (row, i) => {
      if (bpc === 8) return data[row * rowBytes + i];
      if (bpc === 16) return data[row * rowBytes + i * 2];
      const bit = i * bpc, byte = data[row * rowBytes + (bit >> 3)], shift = 8 - bpc - (bit & 7);
      return (((byte >> shift) & max) * 255) / max;
    };
    const raw = (row, i) => (bpc === 8 || bpc === 16 ? data[row * rowBytes + i * (bpc === 16 ? 2 : 1)] : (((data[row * rowBytes + ((i * bpc) >> 3)] >> (8 - bpc - ((i * bpc) & 7))) & max)));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = (y * w + x) * 4;
      let r, g, b;
      if (cs.indexed) {
        const { base, hival, table } = cs.indexed;
        const idx = Math.min(hival, raw(y, x));
        const o = idx * base.n;
        if (base.n === 1) r = g = b = table[o];
        else if (base.n === 3) { r = table[o]; g = table[o + 1]; b = table[o + 2]; }
        else { const c = table[o], m = table[o + 1], ye = table[o + 2], kk = table[o + 3]; r = 255 - Math.min(255, c + kk); g = 255 - Math.min(255, m + kk); b = 255 - Math.min(255, ye + kk); }
      } else {
        const v = (c) => { let s = sample(y, x * n + c); if (decodeInvert) s = 255 - s; return s; };
        if (n === 1) { r = g = b = cs.invert ? 255 - v(0) : v(0); }
        else if (n === 3) { r = v(0); g = v(1); b = v(2); }
        else if (n === 4) { const c = v(0), m = v(1), ye = v(2), kk = v(3); r = 255 - Math.min(255, c + kk); g = 255 - Math.min(255, m + kk); b = 255 - Math.min(255, ye + kk); }
        else r = g = b = v(0);
      }
      out[k] = r; out[k + 1] = g; out[k + 2] = b; out[k + 3] = 255;
    }
    return out;
  }

  /** All image XObjects reachable from the pages (forms included), each once: [{ref, stream, page}]. */
  function findImages(doc) {
    const L = core().lib();
    const C = doc.context, N = (k) => L.PDFName.of(k);
    const found = [], seen = new Set();
    const visit = (resources, page, depth) => {
      if (!(resources instanceof L.PDFDict) || depth > 8) return;
      const xo = resources.lookup(N("XObject"));
      if (!(xo instanceof L.PDFDict)) return;
      for (const [, ref] of xo.entries()) {
        const key = ref.toString();
        if (seen.has(key)) continue;
        seen.add(key);
        const s = C.lookup(ref);
        if (!(s instanceof L.PDFStream)) continue;
        const sub = String(s.dict.lookup(N("Subtype")));
        if (sub === "/Image") found.push({ ref, stream: s, page });
        else if (sub === "/Form") visit(s.dict.lookup(N("Resources")), page, depth + 1);
      }
    };
    doc.getPages().forEach((p, i) => visit(p.node.Resources(), i + 1, 0));
    return found;
  }

  async function extract(doc, item) {
    const L = core().lib();
    const d = item.stream.dict, N = (k) => L.PDFName.of(k);
    const num = (k) => { const v = d.lookup(N(k)); return v ? v.asNumber() : 0; };
    const w = num("Width"), h = num("Height");
    if (d.lookup(N("ImageMask"))) return { skip: "mask" };
    const filters = filterNames(d);
    const last = filters[filters.length - 1];
    if (["JPXDecode", "JBIG2Decode", "CCITTFaxDecode"].includes(last)) return { skip: "format", w, h };
    if (last === "DCTDecode") {
      const pre = filters.slice(0, -1);
      let bytes = item.stream.contents;
      if (pre.length) { const copy = d.clone(d.context); copy.set(N("Filter"), d.context.obj(pre.map((f) => N(f)))); bytes = streamBytes(L.PDFRawStream.of(copy, bytes)); }
      const cs = colorSpace(doc, d.get(N("ColorSpace")));
      if (cs && cs.cmyk) {
        // CMYK JPEG: browsers show them oddly, so convert to an RGB PNG through the browser's decoder.
        try {
          const bmp = await createImageBitmap(new Blob([bytes], { type: "image/jpeg" }));
          const c = document.createElement("canvas"); c.width = bmp.width; c.height = bmp.height;
          c.getContext("2d").drawImage(bmp, 0, 0);
          return { blob: await new Promise((r) => c.toBlob(r, "image/jpeg", 0.95)), ext: "jpg", w, h };
        } catch (e) { /* keep original bytes */ }
      }
      return { blob: new Blob([bytes], { type: "image/jpeg" }), ext: "jpg", w, h };
    }
    const cs = colorSpace(doc, d.get(N("ColorSpace")));
    if (!cs || !w || !h) return { skip: "format", w, h };
    let data;
    try { data = streamBytes(item.stream); } catch (e) { return { skip: "format", w, h }; }
    const bpc = num("BitsPerComponent") || 8;
    const dec = d.lookup(N("Decode"));
    const decodeInvert = dec instanceof L.PDFArray && dec.size() >= 2 && dec.lookup(0).asNumber() === 1 && dec.lookup(1).asNumber() === 0;
    const rgba = toRgba(data, w, h, bpc, cs, decodeInvert);
    // Soft mask → alpha
    const sm = d.lookup(N("SMask"));
    if (sm instanceof L.PDFStream) {
      try {
        const md = sm.dict, mw = md.lookup(N("Width")).asNumber(), mh = md.lookup(N("Height")).asNumber();
        const mask = toRgba(streamBytes(sm), mw, mh, (md.lookup(N("BitsPerComponent")) || L.PDFNumber.of(8)).asNumber(), { n: 1 }, false);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const mx = Math.min(mw - 1, Math.floor((x * mw) / w)), my = Math.min(mh - 1, Math.floor((y * mh) / h));
          rgba[(y * w + x) * 4 + 3] = mask[(my * mw + mx) * 4];
        }
      } catch (e) { /* ignore the mask */ }
    }
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    c.getContext("2d").putImageData(new ImageData(rgba, w, h), 0, 0);
    const blob = await new Promise((r) => c.toBlob(r, "image/png"));
    c.width = c.height = 0;
    return { blob, ext: "png", w, h };
  }

  T["estrai-immagini-pdf"] = {
    busyText: "Estrazione delle immagini…",
    reset() { (this.items || []).forEach((i) => i.url && URL.revokeObjectURL(i.url)); this.items = []; },
    async onFiles(ctx, [file]) {
      const u = core();
      this.reset();
      this.file = file;
      const doc = await u.openEdit(await u.bytes(file));
      const found = findImages(doc);
      ctx.main.innerHTML = fileHeader(file, plural(doc.getPageCount(), "pagina", "pagine")) + '<p class="small muted">Tocca un\'immagine per escluderla.</p><div class="thumbs img-grid" id="ei-grid"></div><p class="small muted" id="ei-skipped"></p>';
      ctx.side.innerHTML = `<h3>Immagini</h3>
        <label class="check"><input type="checkbox" id="ei-small" checked> Ignora le immagini piccole (icone, linee)</label>
        <p class="hint small muted">Le foto JPEG vengono salvate così come sono nel PDF, senza perdere qualità; le altre in PNG.</p>`;
      const grid = ctx.main.querySelector("#ei-grid");
      let skipped = 0;
      for (let i = 0; i < found.length; i++) {
        ctx.setStatus(`Leggo le immagini: ${i + 1} di ${found.length}`);
        const r = await extract(doc, found[i]).catch(() => ({ skip: "format" }));
        if (r.skip) { if (r.skip === "format") skipped++; continue; }
        const item = { ...r, page: found[i].page, url: URL.createObjectURL(r.blob), selected: true };
        item.small = r.w < 50 || r.h < 50 || r.w * r.h < 4000;
        item.el = u.el(`<div class="thumb selectable selected" tabindex="0" role="checkbox" aria-checked="true"><div class="sheet img-sheet"><img alt="" src="${item.url}"></div><div class="cap">${r.w} × ${r.h} · p. ${item.page}</div></div>`);
        const toggle = () => { item.selected = !item.selected; this.paint(ctx); };
        item.el.addEventListener("click", toggle);
        item.el.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); toggle(); } });
        grid.append(item.el);
        this.items.push(item);
      }
      ctx.main.querySelector("#ei-skipped").textContent = skipped ? `${plural(skipped, "immagine", "immagini")} in un formato particolare (JPEG 2000, JBIG2 o fax) non ${skipped === 1 ? "estratta" : "estratte"}.` : "";
      ctx.side.querySelector("#ei-small").addEventListener("change", () => this.paint(ctx));
      this.paint(ctx);
    },
    visible(ctx) {
      const hideSmall = ctx.side.querySelector("#ei-small").checked;
      return this.items.filter((i) => !(hideSmall && i.small));
    },
    paint(ctx) {
      const vis = new Set(this.visible(ctx));
      for (const i of this.items) {
        i.el.hidden = !vis.has(i);
        i.el.classList.toggle("selected", i.selected);
        i.el.setAttribute("aria-checked", String(i.selected));
      }
      const n = [...vis].filter((i) => i.selected).length;
      ctx.setStatus(this.items.length ? (n ? `${plural(n, "immagine", "immagini")} da salvare` : "Seleziona almeno un'immagine") : "Questo PDF non contiene immagini da estrarre");
      ctx.setReady(n > 0);
    },
    async run(ctx) {
      const u = core();
      const base = u.baseName(this.file.name);
      const list = this.visible(ctx).filter((i) => i.selected);
      const outputs = list.map((i, k) => ({ blob: i.blob, name: `${base}_immagine-${String(k + 1).padStart(String(list.length).length, "0")}_p${i.page}.${i.ext}` }));
      return outputs.length > 1 ? { outputs, zipName: `${base}_immagini` } : outputs;
    },
  };
})();
