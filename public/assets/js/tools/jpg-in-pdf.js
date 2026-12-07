/* FacilePDF — jpg-in-pdf. Loaded only in this tool's work area, after tools/common.js. */
(function () {
  const { T, V, I, esc, core, tr, isEn, pageGrid, fileHeader, radios, val, plural, loadSingle, isHeic, heicToJpeg, pageParagraphs, extractAll, buildDocx, previewPages } = window.PDFACILE_KIT;

  /** Loads an SVG as an image with a usable size (drawings without width/height get one from their viewBox). */
  async function svgImage(url, name) {
    const img = new Image();
    img.src = url;
    try { await img.decode(); } catch (e) { throw new Error(`Non riesco a leggere «${name}»: il disegno SVG non è valido.`); }
    let w = img.naturalWidth, h = img.naturalHeight;
    if (!w || !h) {
      const txt = await (await fetch(url)).text();
      const vb = txt.match(/viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
      [w, h] = vb ? [+vb[1], +vb[2]] : [800, 600];
    }
    return { width: w, height: h, img, draw: true, close() {}, __img: img };
  }

  /* ---------- Da JPG a PDF ---------- */
  const imagesToPdf = {
    items: [],
    reset() { this.items.forEach((i) => URL.revokeObjectURL(i.url)); this.items = []; },
    async onFiles(ctx, files, { append }) {
      const u = core();
      if (!append) {
        this.reset();
        ctx.main.innerHTML = `<div class="panel-title"><strong>Immagini</strong><span class="small muted">Trascina per cambiare l'ordine</span></div><div class="thumbs" id="img-list"></div>`;
        const list = ctx.main.querySelector("#img-list");
        const add = u.el(`<button class="add-tile" type="button">${I.plus}Aggiungi immagini</button>`);
        add.onclick = () => ctx.pickMore();
        list.append(add);
        if (window.Sortable) window.Sortable.create(list, { animation: 150, delay: 120, delayOnTouchOnly: true, filter: ".add-tile,.tools", preventOnFilter: false, onEnd: () => list.append(add) });
        ctx.side.innerHTML = `<h3>Impaginazione</h3>
          <div class="field"><span class="label">Formato pagina</span>${radios("size", [["fit", "Come l'immagine"], ["a4", "A4"], ["letter", "Lettera"]], "a4")}</div>
          <div class="field" data-o><span class="label">Orientamento</span>${radios("orient", [["auto", "Automatico"], ["portrait", "Verticale"], ["landscape", "Orizzontale"]], "auto")}</div>
          <div class="field" data-o><span class="label">Margini</span>${radios("margin", [["0", "Nessuno"], ["20", "Piccoli"], ["40", "Grandi"]], "0")}</div>`;
        ctx.side.addEventListener("change", () => ctx.side.querySelectorAll("[data-o]").forEach((el) => (el.hidden = val(ctx.side, "size") === "fit")));
      }
      const list = ctx.main.querySelector("#img-list");
      const add = list.querySelector(".add-tile");
      for (let f of files) {
        if (isHeic(f)) {
          ctx.setStatus(`Converto ${f.name}…`);
          f = new File([await heicToJpeg(f)], f.name.replace(/\.hei[cf]$/i, ".jpg"), { type: "image/jpeg" });
        }
        const item = { file: f, url: URL.createObjectURL(f), id: Math.random().toString(36).slice(2) };
        const el = u.el(`<div class="thumb draggable" data-id="${item.id}"><div class="sheet"><img alt="" src="${item.url}"></div><div class="cap">${esc(f.name)}</div>
          <div class="tools"><button class="btn icon-btn danger" type="button" aria-label="Rimuovi ${esc(f.name)}">${I.trash}</button></div></div>`);
        el.querySelector(".danger").onclick = () => {
          this.items = this.items.filter((x) => x !== item);
          URL.revokeObjectURL(item.url);
          el.remove();
          this.update(ctx);
        };
        list.insertBefore(el, add);
        this.items.push(item);
      }
      this.update(ctx);
    },
    update(ctx) {
      ctx.setStatus(this.items.length ? plural(this.items.length, "immagine", "immagini") : "Aggiungi almeno un'immagine");
      ctx.setReady(this.items.length > 0);
    },
    async run(ctx) {
      const u = core();
      const { PDFDocument, PageSizes } = u.lib();
      const order = [...ctx.main.querySelectorAll("#img-list [data-id]")].map((el) => this.items.find((i) => i.id === el.dataset.id));
      const size = val(ctx.side, "size"), orient = val(ctx.side, "orient"), margin = +val(ctx.side, "margin");
      const doc = await PDFDocument.create();
      for (let k = 0; k < order.length; k++) {
        ctx.progress(k / order.length, `Immagine ${k + 1} di ${order.length}`);
        const f = order[k].file;
        // Drawing through a canvas applies the photo's EXIF orientation and converts any format.
        const svg = /svg/i.test(f.type) || /\.svg$/i.test(f.name);
        const bmp = svg ? await svgImage(order[k].url, f.name) : await createImageBitmap(f).catch(async () => {
          const img = new Image();
          img.src = order[k].url;
          await img.decode();
          return img;
        });
        // SVG drawings are vector: draw them larger so they stay sharp (page size still follows the drawing).
        const k2 = svg ? Math.min(4, Math.max(1, 2400 / Math.max(bmp.width, bmp.height))) : 1;
        const w = bmp.width, h = bmp.height;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(w * k2); canvas.height = Math.round(h * k2);
        const c2 = canvas.getContext("2d");
        const png = /png|gif|svg/i.test(f.type) || svg;
        if (!png) { c2.fillStyle = "#fff"; c2.fillRect(0, 0, w, h); }
        c2.drawImage(bmp.__img || bmp, 0, 0, canvas.width, canvas.height);
        bmp.close && bmp.close();
        const blob = await new Promise((r) => canvas.toBlob(r, png ? "image/png" : "image/jpeg", 0.92));
        const data = new Uint8Array(await blob.arrayBuffer());
        const img = png ? await doc.embedPng(data) : await doc.embedJpg(data);
        canvas.width = canvas.height = 0;
        if (size === "fit") {
          const pw = w * 0.75, ph = h * 0.75;
          doc.addPage([pw, ph]).drawImage(img, { x: 0, y: 0, width: pw, height: ph });
          continue;
        }
        let [pw, ph] = size === "letter" ? PageSizes.Letter : PageSizes.A4;
        const land = orient === "landscape" || (orient === "auto" && w > h);
        if (land) [pw, ph] = [ph, pw];
        const s = Math.min((pw - 2 * margin) / w, (ph - 2 * margin) / h);
        const dw = w * s, dh = h * s;
        doc.addPage([pw, ph]).drawImage(img, { x: (pw - dw) / 2, y: (ph - dh) / 2, width: dw, height: dh });
      }
      return [{ blob: await u.savePdf(doc), name: `${u.baseName(order[0].file.name)}${order.length > 1 ? "_e_altre" : ""}.pdf` }];
    },
  };
  T["jpg-in-pdf"] = imagesToPdf;
  T["heic-in-pdf"] = imagesToPdf;
  T["png-in-pdf"] = imagesToPdf;
  T["webp-in-pdf"] = imagesToPdf;
  T["svg-in-pdf"] = imagesToPdf;
})();
