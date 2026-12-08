/* FacilePDF — pdf-in-pdfa: PDF/A-2b for long-term archiving (theses, public administration, records).
   Direct conversion when every font used is embedded and colours are RGB/gray: the file is cleaned up (no
   JavaScript, attachments, forbidden actions or annotations), gets an sRGB output intent, XMP metadata with the
   PDF/A identification and a file ID. Otherwise pages become images with an invisible text layer (the original
   text, or OCR on scanned pages), which is always conforming and stays searchable. */
(function () {
  const { T, esc, core, isEn, fileHeader, plural, radios, val, toWinAnsi, textWidth, streamBytes, filterNames, latin1, prune } = window.PDFACILE_KIT;

  /* ---------- sRGB ICC profile (version 2, display class), built here: about 600 bytes ---------- */
  function iccSRGB() {
    const enc = (s) => [...s].map((c) => c.charCodeAt(0));
    const u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
    const u16 = (n) => [(n >>> 8) & 255, n & 255];
    const s15 = (x) => u32(Math.round(x * 65536) >>> 0);
    const xyz = (x, y, z) => [...enc("XYZ "), 0, 0, 0, 0, ...s15(x), ...s15(y), ...s15(z)];
    const desc = (t) => [...enc("desc"), 0, 0, 0, 0, ...u32(t.length + 1), ...enc(t), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...new Array(67).fill(0)];
    const text = (t) => [...enc("text"), 0, 0, 0, 0, ...enc(t), 0];
    const curv = [...enc("curv"), 0, 0, 0, 0, ...u32(1), 2, 0x33]; // gamma 2.2
    const tags = [["desc", desc("sRGB IEC61966-2.1")], ["cprt", text("Public domain")], ["wtpt", xyz(0.9642, 1, 0.8249)],
      ["rXYZ", xyz(0.4361, 0.2225, 0.0139)], ["gXYZ", xyz(0.3851, 0.7169, 0.0971)], ["bXYZ", xyz(0.1431, 0.0606, 0.7141)],
      ["rTRC", curv], ["gTRC", curv], ["bTRC", curv]];
    const pad = (a) => { while (a.length % 4) a.push(0); return a; };
    let offset = 128 + 4 + tags.length * 12;
    const table = [...u32(tags.length)], data = [];
    for (const [sig, bytes] of tags) {
      table.push(...enc(sig), ...u32(offset), ...u32(bytes.length));
      const b = pad([...bytes]);
      data.push(...b); offset += b.length;
    }
    const header = [...u32(offset), 0, 0, 0, 0, 0x02, 0x10, 0, 0, ...enc("mntr"), ...enc("RGB "), ...enc("XYZ "),
      ...u16(2026), ...u16(1), ...u16(1), 0, 0, 0, 0, 0, 0, ...enc("acsp"), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...s15(0.9642), ...s15(1), ...s15(0.8249), 0, 0, 0, 0, ...new Array(44).fill(0)];
    return new Uint8Array([...header, ...table, ...data]);
  }

  const FORBIDDEN_ANNOTS = new Set(["Sound", "Movie", "Screen", "3D", "RichMedia", "FileAttachment"]);
  const ALLOWED_NAMED = new Set(["NextPage", "PrevPage", "FirstPage", "LastPage"]);
  const FORBIDDEN_ACTIONS = new Set(["Launch", "Sound", "Movie", "ResetForm", "ImportData", "JavaScript", "Hide", "SetOCGState", "Rendition", "Trans", "GoTo3DView", "GoToE", "RichMediaExecute"]);

  /** What a PDF needs: fonts not embedded (by name), CMYK colours, already PDF/A, JavaScript, attachments… */
  function analyze(doc) {
    const L = core().lib();
    const { PDFName, PDFDict, PDFArray, PDFStream, PDFRef } = L;
    const C = doc.context;
    const res = { missingFonts: new Set(), cmyk: false, js: false, files: 0, annotsNoAp: 0, forms: false, claims: null, pages: doc.getPageCount() };
    const seen = new Set();
    const N = (k) => PDFName.of(k);
    const look = (d, k) => (d instanceof PDFDict ? d.lookup(N(k)) : undefined);
    const fontEmbedded = (f) => {
      if (!(f instanceof PDFDict)) return true;
      const sub = String(look(f, "Subtype"));
      if (sub === "/Type3") return true;
      let fd = look(f, "FontDescriptor");
      if (sub === "/Type0") { const df = look(f, "DescendantFonts"); const d0 = df instanceof PDFArray ? df.lookup(0) : null; fd = look(d0, "FontDescriptor"); }
      return !!(fd && (look(fd, "FontFile") || look(fd, "FontFile2") || look(fd, "FontFile3")));
    };
    const csIsCmyk = (cs) => {
      if (!cs) return false;
      if (cs instanceof PDFName) return String(cs) === "/DeviceCMYK";
      if (cs instanceof PDFArray) {
        const kind = String(cs.lookup(0));
        if (kind === "/Indexed") return csIsCmyk(cs.lookup(1));
        if (kind === "/Separation" || kind === "/DeviceN") return csIsCmyk(cs.lookup(kind === "/Separation" ? 2 : 2));
      }
      return false;
    };
    // Walks a content stream with its resources: fonts used (Tf), XObjects drawn (Do), colours set.
    const walk = (content, resources) => {
      const fonts = look(resources, "Font"), xobj = look(resources, "XObject"), cs = look(resources, "ColorSpace");
      if (/(^|[\s\]])(k|K)(?=[\s\/\[]|$)/.test(content.replace(/\((?:\\.|[^\\)])*\)/g, "()")) || /\/DeviceCMYK\b|\/CS\s*\/(CMYK|DeviceCMYK)\b/.test(content)) res.cmyk = true;
      if (cs instanceof PDFDict) for (const [, v] of cs.entries()) if (csIsCmyk(C.lookup(v))) res.cmyk = true;
      for (const m of content.matchAll(/\/([^\s\/\[\]<>(){}%]+)\s+[-+\d.]+\s+Tf/g)) {
        const f = look(fonts, decodeName(m[1]));
        if (f && !fontEmbedded(f)) res.missingFonts.add(String(look(f, "BaseFont") || m[1]).replace(/^\//, "").replace(/^[A-Z]{6}\+/, ""));
      }
      for (const m of content.matchAll(/\/([^\s\/\[\]<>(){}%]+)\s+Do\b/g)) {
        const ref = xobj instanceof PDFDict ? xobj.get(N(decodeName(m[1]))) : null;
        visitXObject(ref, resources);
      }
    };
    const visitXObject = (ref, parentRes) => {
      const key = ref instanceof PDFRef ? ref.toString() : null;
      if (key && seen.has(key)) return;
      if (key) seen.add(key);
      const x = C.lookup(ref);
      if (!(x instanceof PDFStream)) return;
      const sub = String(x.dict.lookup(N("Subtype")));
      if (sub === "/Image") { if (csIsCmyk(x.dict.lookup(N("ColorSpace"))) && !x.dict.lookup(N("ImageMask"))) res.cmyk = true; return; }
      if (sub !== "/Form") return;
      let content = "";
      try { content = latin1(streamBytes(x)); } catch (e) { return; }
      walk(content, x.dict.lookup(N("Resources")) || parentRes);
    };
    for (const page of doc.getPages()) {
      const resources = page.node.Resources();
      const { pageContent } = window.PDFACILE_KIT;
      walk(pageContent(page), resources);
      const annots = page.node.Annots();
      if (annots) for (const a of annots.asArray().map((r) => C.lookup(r))) {
        if (!(a instanceof PDFDict)) continue;
        const sub = String(look(a, "Subtype")).slice(1);
        if (sub === "Widget") res.forms = true;
        if (FORBIDDEN_ANNOTS.has(sub)) { if (sub === "FileAttachment") res.files++; continue; }
        const ap = look(a, "AP"), n = look(ap, "N");
        if (!n && sub !== "Link" && sub !== "Popup") res.annotsNoAp++;
        const streams = n instanceof PDFStream ? [a.get(N("AP")) && ap.get(N("N"))] : n instanceof PDFDict ? n.values() : [];
        for (const s of streams) visitXObject(s, resources);
      }
    }
    const names = doc.catalog.lookup(N("Names"));
    if (look(names, "JavaScript") || doc.catalog.lookup(N("OpenAction")) instanceof PDFDict && String(doc.catalog.lookup(N("OpenAction")).lookup(N("S"))) === "/JavaScript") res.js = true;
    const ef = look(names, "EmbeddedFiles");
    if (ef) res.files += countNames(ef);
    for (const [, obj] of C.enumerateIndirectObjects()) {
      const d = obj instanceof PDFStream ? obj.dict : obj;
      if (d instanceof PDFDict && String(d.lookup(N("S"))) === "/JavaScript") res.js = true;
    }
    const meta = doc.catalog.lookup(N("Metadata"));
    if (meta instanceof PDFStream) {
      try {
        const x = new TextDecoder().decode(streamBytes(meta));
        const part = x.match(/pdfaid:part(?:>|=")\s*(\d)/), conf = x.match(/pdfaid:conformance(?:>|=")\s*([ABUabu])/);
        if (part) res.claims = `PDF/A-${part[1]}${conf ? conf[1].toLowerCase() : ""}`;
      } catch (e) { /* unreadable metadata */ }
    }
    return res;
  }
  const decodeName = (s) => s.replace(/#([0-9a-fA-F]{2})/g, (m, h) => String.fromCharCode(parseInt(h, 16)));
  function countNames(tree) {
    const { PDFName, PDFArray, PDFDict } = core().lib();
    let n = 0;
    const names = tree.lookup(PDFName.of("Names"));
    if (names instanceof PDFArray) n += names.size() / 2;
    const kids = tree.lookup(PDFName.of("Kids"));
    if (kids instanceof PDFArray) for (let i = 0; i < kids.size(); i++) { const k = kids.lookup(i); if (k instanceof PDFDict) n += countNames(k); }
    return n;
  }

  /** Cleans a document for PDF/A-2b and adds output intent, metadata and ID. Returns the list of changes. */
  function makePdfA(doc, info = {}) {
    const L = core().lib();
    const { PDFName, PDFDict, PDFArray, PDFStream, PDFRawStream, PDFString, PDFHexString, PDFNumber, PDFRef } = L;
    const C = doc.context, N = (k) => PDFName.of(k), cat = doc.catalog;
    const done = new Set();
    const del = (d, k, why) => { if (d.has(N(k))) { d.delete(N(k)); if (why) done.add(why); } };
    // Document level
    const names = cat.lookup(N("Names"));
    if (names instanceof PDFDict) { del(names, "JavaScript", "js"); del(names, "EmbeddedFiles", "files"); }
    for (const k of ["AA", "Requirements", "Perms", "NeedsRendering", "Version", "AF"]) del(cat, k, k === "AA" ? "js" : null);
    const oa = cat.lookup(N("OpenAction"));
    if (oa instanceof PDFDict && FORBIDDEN_ACTIONS.has(String(oa.lookup(N("S"))).slice(1))) del(cat, "OpenAction", "js");
    const form = cat.lookup(N("AcroForm"));
    if (form instanceof PDFDict) { del(form, "XFA", "xfa"); del(form, "NeedAppearances"); }
    const ocp = cat.lookup(N("OCProperties"));
    if (ocp instanceof PDFDict) {
      const configs = [ocp.lookup(N("D")), ...(ocp.lookup(N("Configs")) instanceof PDFArray ? ocp.lookup(N("Configs")).asArray().map((r) => C.lookup(r)) : [])];
      configs.forEach((c, i) => { if (c instanceof PDFDict) { if (!c.has(N("Name"))) c.set(N("Name"), PDFHexString.fromText(i ? `Config ${i}` : "Default")); c.delete(N("AS")); } });
    }
    // Every object: actions, images, fonts, graphics states, forbidden filters
    for (const [ref, obj] of C.enumerateIndirectObjects()) {
      const d = obj instanceof PDFStream ? obj.dict : obj instanceof PDFDict ? obj : null;
      if (!d) continue;
      if (d.has(N("AA"))) del(d, "AA", "js");
      for (const k of ["A", "OpenAction"]) {
        const a = d.lookup(N(k));
        if (a instanceof PDFDict) {
          const s = String(a.lookup(N("S"))).slice(1);
          if (FORBIDDEN_ACTIONS.has(s) || (s === "Named" && !ALLOWED_NAMED.has(String(a.lookup(N("N"))).slice(1)))) del(d, k, "js");
        }
      }
      const type = String(d.lookup(N("Type"))), sub = String(d.lookup(N("Subtype")));
      if (sub === "/Image") { if (d.lookup(N("Interpolate"))) { d.set(N("Interpolate"), L.PDFBool.False); done.add("interp"); } del(d, "Alternates"); del(d, "OPI"); }
      if (sub === "/Form") { del(d, "OPI"); del(d, "PS"); del(d, "Subtype2"); }
      if (type === "/FontDescriptor") { del(d, "CIDSet"); del(d, "CharSet"); }
      if (type === "/ExtGState") {
        del(d, "TR"); del(d, "HTP");
        const tr2 = d.lookup(N("TR2"));
        if (tr2 && String(tr2) !== "/Default") d.set(N("TR2"), N("Default"));
      }
      if (type === "/Filespec") { del(d, "EF", "files"); }
      // LZW is not allowed: decode and store compressed with Flate.
      if (obj instanceof PDFRawStream && filterNames(d).includes("LZWDecode")) {
        try {
          const bytes = L.decodePDFRawStream(obj).decode();
          const nd = d.clone(C);
          nd.delete(N("Filter")); nd.delete(N("DecodeParms"));
          const fresh = C.flateStream(bytes);
          for (const [k, v] of nd.entries()) if (String(k) !== "/Length") fresh.dict.set(k, v);
          C.assign(ref, fresh);
        } catch (e) { /* leave it */ }
      }
    }
    // Pages: annotations
    for (const page of doc.getPages()) {
      const annots = page.node.Annots();
      if (!annots) continue;
      const keep = [];
      for (const r of annots.asArray()) {
        const a = C.lookup(r);
        if (!(a instanceof PDFDict)) continue;
        const sub = String(a.lookup(N("Subtype"))).slice(1);
        if (FORBIDDEN_ANNOTS.has(sub)) { done.add(sub === "FileAttachment" ? "files" : "media"); continue; }
        const ap = a.lookup(N("AP"));
        const rect = a.lookup(N("Rect"));
        const empty = rect instanceof PDFArray && rect.size() === 4 && Math.abs(rect.lookup(2).asNumber() - rect.lookup(0).asNumber()) < 0.01;
        if (!(ap instanceof PDFDict && ap.lookup(N("N"))) && sub !== "Link" && sub !== "Popup" && !empty) { done.add(sub === "Widget" ? "fields" : "annots"); continue; }
        if (ap instanceof PDFDict) { del(ap, "D"); del(ap, "R"); }
        const f = a.lookup(N("F"));
        const flags = f instanceof PDFNumber ? f.asNumber() : 0;
        const fixed = (flags | 4) & ~(1 | 2 | 32 | 256);
        if (fixed !== flags) a.set(N("F"), PDFNumber.of(fixed));
        keep.push(r);
      }
      if (keep.length !== annots.size()) {
        if (keep.length) page.node.set(N("Annots"), C.obj(keep)); else page.node.delete(N("Annots"));
      }
      for (const k of ["PresSteps"]) page.node.delete(N(k));
    }
    // Form fields whose widgets went away
    if (form instanceof PDFDict && done.has("fields")) {
      const alive = new Set();
      for (const p of doc.getPages()) { const a = p.node.Annots(); if (a) a.asArray().forEach((r) => alive.add(r.toString())); }
      const fields = form.lookup(N("Fields"));
      if (fields instanceof PDFArray) {
        const keep = fields.asArray().filter((r) => {
          const f = C.lookup(r);
          const kids = f instanceof PDFDict ? f.lookup(N("Kids")) : null;
          return alive.has(r.toString()) || (kids instanceof PDFArray && kids.asArray().some((k) => alive.has(k.toString())));
        });
        if (keep.length) form.set(N("Fields"), C.obj(keep)); else cat.delete(N("AcroForm"));
      }
    }
    // Output intent with an sRGB profile
    const icc = C.flateStream(iccSRGB(), { N: 3 });
    const iccRef = C.register(icc);
    cat.set(N("OutputIntents"), C.obj([C.obj({ Type: "OutputIntent", S: "GTS_PDFA1", OutputConditionIdentifier: PDFString.of("sRGB IEC61966-2.1"), Info: PDFString.of("sRGB IEC61966-2.1"), RegistryName: PDFString.of("http://www.color.org"), DestOutputProfile: iccRef })]));
    // Document information and XMP metadata (they must say the same things)
    const now = new Date(); now.setMilliseconds(0);
    const created = info.created || now;
    const pdfDate = (d) => `D:${d.toISOString().replace(/[-:T]/g, "").slice(0, 14)}Z`;
    const xmpDate = (d) => d.toISOString().replace(/\.\d{3}Z$/, "Z");
    const fields = { Title: info.title, Author: info.author, Subject: info.subject, Keywords: info.keywords, Creator: info.creator };
    const infoDict = C.obj({});
    for (const [k, v] of Object.entries(fields)) if (v) infoDict.set(N(k), PDFHexString.fromText(v));
    infoDict.set(N("Producer"), PDFHexString.fromText("FacilePDF"));
    infoDict.set(N("CreationDate"), PDFString.of(pdfDate(created)));
    infoDict.set(N("ModDate"), PDFString.of(pdfDate(now)));
    C.trailerInfo.Info = C.register(infoDict);
    const x = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
    const xmp = `<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
<rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/"><pdfaid:part>2</pdfaid:part><pdfaid:conformance>B</pdfaid:conformance></rdf:Description>
<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:format>application/pdf</dc:format>${fields.Title ? `<dc:title><rdf:Alt><rdf:li xml:lang="x-default">${x(fields.Title)}</rdf:li></rdf:Alt></dc:title>` : ""}${fields.Author ? `<dc:creator><rdf:Seq><rdf:li>${x(fields.Author)}</rdf:li></rdf:Seq></dc:creator>` : ""}${fields.Subject ? `<dc:description><rdf:Alt><rdf:li xml:lang="x-default">${x(fields.Subject)}</rdf:li></rdf:Alt></dc:description>` : ""}</rdf:Description>
<rdf:Description rdf:about="" xmlns:xmp="http://ns.adobe.com/xap/1.0/"><xmp:CreateDate>${xmpDate(created)}</xmp:CreateDate><xmp:ModifyDate>${xmpDate(now)}</xmp:ModifyDate><xmp:MetadataDate>${xmpDate(now)}</xmp:MetadataDate>${fields.Creator ? `<xmp:CreatorTool>${x(fields.Creator)}</xmp:CreatorTool>` : ""}</rdf:Description>
<rdf:Description rdf:about="" xmlns:pdf="http://ns.adobe.com/pdf/1.3/"><pdf:Producer>FacilePDF</pdf:Producer>${fields.Keywords ? `<pdf:Keywords>${x(fields.Keywords)}</pdf:Keywords>` : ""}</rdf:Description>
</rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;
    const meta = C.stream(new TextEncoder().encode(xmp), { Type: "Metadata", Subtype: "XML" });
    cat.set(N("Metadata"), C.register(meta));
    // File identifier
    const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
    C.trailerInfo.ID = C.obj([PDFHexString.of(id), PDFHexString.of(id)]);
    delete C.trailerInfo.Encrypt;
    return done;
  }

  /** Reads the document information worth keeping. */
  function docInfo(doc) {
    const safe = (f) => { try { return f() || undefined; } catch (e) { return undefined; } };
    return { title: safe(() => doc.getTitle()), author: safe(() => doc.getAuthor()), subject: safe(() => doc.getSubject()), keywords: safe(() => doc.getKeywords()), creator: safe(() => doc.getCreator()), created: safe(() => doc.getCreationDate()) };
  }

  /* ---------- OCR for scanned pages in the image route ---------- */
  let tessLoading = null;
  async function ocrWorker(ctx) {
    const u = core();
    if (!window.Tesseract) { tessLoading = tessLoading || u.loadScript(u.BASE + "vendor/tesseract/tesseract.min.js"); await tessLoading; }
    const abs = (p) => new URL(u.BASE + p, location.href).href;
    return window.Tesseract.createWorker(isEn() ? "eng" : "ita", 1, {
      workerPath: abs("vendor/tesseract/worker.min.js"), corePath: abs("vendor/tesseract/"), langPath: abs("vendor/tessdata"),
      logger: (m) => { if (/loading/.test(m.status)) ctx.progress(null, "Carico i dati della lingua…"); },
    }, { user_words_suffix: "" }); // the Italian model asks for an "ita.special-words" list that tessdata doesn't ship
  }

  /** Image route: each page as a JPEG (same boxes and rotation) plus invisible text (render mode 3, no font embedding needed). */
  async function imageRoute(ctx, bytes, { dpi, ocr }) {
    const u = core();
    const L = u.lib();
    const view = await u.openView(bytes);
    const doc = await L.PDFDocument.create({ updateMetadata: false });
    const font = await doc.embedFont(L.StandardFonts.Helvetica);
    let worker = null, ocrPages = 0;
    try {
      for (let i = 1; i <= view.numPages; i++) {
        ctx.progress((i - 1) / view.numPages, `Pagina ${i} di ${view.numPages}`);
        const page = await view.getPage(i);
        const [x0, y0, x1, y1] = page.view;
        const w = x1 - x0, h = y1 - y0, s = dpi / 72;
        const vp = page.getViewport({ scale: s, rotation: 0 });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(vp.width); canvas.height = Math.ceil(vp.height);
        const g = canvas.getContext("2d", { alpha: false });
        g.fillStyle = "#fff"; g.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: g, viewport: vp }).promise;
        const jpg = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.85));
        const img = await doc.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
        const pg = doc.addPage([w, h]);
        pg.setMediaBox(x0, y0, w, h);
        pg.drawImage(img, { x: x0, y: y0, width: w, height: h });
        if (page.rotate) pg.setRotation(L.degrees(page.rotate));
        // Text layer
        const words = [];
        const tc = await page.getTextContent();
        for (const it of tc.items) {
          const str = toWinAnsi(it.str || "").trim();
          if (!str) continue;
          const t = it.transform, size = Math.hypot(t[2], t[3]);
          if (!size) continue;
          words.push({ str, size, m: [t[0] / size, t[1] / size, t[2] / size, t[3] / size, t[4], t[5]], width: it.width });
        }
        if (!words.length && ocr) {
          ctx.progress((i - 1) / view.numPages, `Riconosco il testo: pagina ${i} di ${view.numPages}`);
          worker = worker || (await ocrWorker(ctx));
          const { data } = await worker.recognize(canvas, {}, { text: true, blocks: true });
          const list = data.words || (data.blocks || []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words)));
          for (const wd of list) {
            const str = toWinAnsi(wd.text || "").trim();
            if (!str) continue;
            const { x0: a, y0: b, x1: c, y1: d } = wd.bbox;
            const size = Math.max(1, ((d - b) / s) * 0.9);
            words.push({ str, size, m: [1, 0, 0, 1, x0 + a / s, y1 - d / s + size * 0.15], width: (c - a) / s });
          }
          if (list.length) ocrPages++;
        }
        canvas.width = canvas.height = 0;
        if (words.length) {
          const key = pg.node.newFontDictionary("FacileText", font.ref);
          const ops = [];
          for (const wd of words) {
            const natural = textWidth(font, wd.str, wd.size);
            const squeeze = natural > 0 && wd.width > 0 ? Math.max(1, Math.min(1000, (wd.width / natural) * 100)) : 100;
            ops.push(L.beginText(), L.setFontAndSize(key, wd.size), L.setTextRenderingMode(L.TextRenderingMode.Invisible), L.setCharacterSqueeze(squeeze), L.setTextMatrix(...wd.m), L.showText(font.encodeText(wd.str)), L.endText());
          }
          pg.pushOperators(...ops);
        }
        page.cleanup();
      }
    } finally {
      view.destroy();
      if (worker) await worker.terminate();
    }
    return { doc, ocrPages };
  }

  T["pdf-in-pdfa"] = {
    busyText: "Conversione in PDF/A…",
    async onFiles(ctx, [file]) {
      const u = core();
      this.file = file;
      this.bytes = await u.bytes(file);
      const doc = await u.openEdit(this.bytes);
      if (doc.isEncrypted) throw u.encryptedError();
      const a = (this.analysis = analyze(doc));
      this.info = docInfo(doc);
      const direct = !a.missingFonts.size && !a.cmyk;
      const fonts = [...a.missingFonts];
      const row = (ok, text) => `<li class="${ok ? "ok" : "warn"}">${text}</li>`;
      ctx.main.innerHTML = fileHeader(file, plural(a.pages, "pagina", "pagine")) + `
        <ul class="checklist">
          ${a.claims ? row(true, esc(`Il file dichiara già di essere ${a.claims}: verrà comunque riscritto come PDF/A-2b.`)) : ""}
          ${row(!a.missingFonts.size, a.missingFonts.size ? esc(`Caratteri non incorporati: ${fonts.slice(0, 4).join(", ")}${fonts.length > 4 ? "…" : ""}`) : "Tutti i caratteri sono incorporati")}
          ${row(!a.cmyk, a.cmyk ? "Colori per la stampa tipografica (CMYK)" : "Colori adatti al PDF/A")}
          ${a.js ? row(false, "Contiene JavaScript: verrà rimosso") : ""}
          ${a.files ? row(false, esc(`${plural(a.files, "file allegato", "file allegati")}: verranno rimossi`)) : ""}
          ${a.annotsNoAp ? row(false, esc(`${plural(a.annotsNoAp, "commento o campo senza aspetto grafico", "commenti o campi senza aspetto grafico")}: verranno rimossi`)) : ""}
        </ul>
        <div class="notice" id="pa-route"></div>`;
      ctx.side.innerHTML = `<h3>PDF/A-2b</h3>
        ${radios("route", [["direct", "Conversione diretta"], ["image", "Pagine in immagini"]], direct ? "direct" : "image", "cols")}
        <div id="pa-image-opts">
          <div class="field"><span class="label">Qualità delle pagine</span>${radios("dpi", [["150", "150 dpi"], ["200", "200 dpi"], ["300", "300 dpi"]], "200", "cols")}</div>
          <label class="check"><input type="checkbox" id="pa-ocr" checked> Riconosci il testo delle pagine scansionate (OCR)</label>
        </div>
        <p class="hint small muted">PDF/A-2b è la versione richiesta di solito da università, concorsi e pubblica amministrazione.</p>`;
      const directInput = ctx.side.querySelector('input[name="route"][value="direct"]');
      if (!direct) { directInput.disabled = true; directInput.closest("label").title = "Non disponibile per questo file"; }
      const sync = () => {
        const route = val(ctx.side, "route");
        ctx.side.querySelector("#pa-image-opts").hidden = route !== "image";
        ctx.main.querySelector("#pa-route").innerHTML = route === "direct"
          ? "<strong>Conversione diretta:</strong> le pagine restano identiche, il testo resta selezionabile e il file pesa quasi uguale."
          : direct
            ? "<strong>Pagine in immagini:</strong> ogni pagina diventa un'immagine con sotto il suo testo, invisibile ma ricercabile e copiabile. Il file di solito pesa di più."
            : `<strong>Pagine in immagini:</strong> ${a.missingFonts.size ? "nel browser non si possono incorporare i caratteri che mancano" : "i colori CMYK non sono ammessi senza un profilo di stampa"}, quindi ogni pagina diventa un'immagine con sotto il suo testo, invisibile ma ricercabile e copiabile. L'aspetto resta lo stesso; il file di solito pesa di più.`;
        ctx.setStatus(route === "direct" ? "Pronto per la conversione diretta" : `${plural(a.pages, "pagina", "pagine")} da convertire in immagini`);
        ctx.setReady(true);
      };
      ctx.side.addEventListener("change", sync);
      sync();
    },
    async run(ctx) {
      const u = core();
      const route = val(ctx.side, "route");
      let doc, ocrPages = 0;
      if (route === "direct") {
        doc = await u.openEdit(this.bytes);
      } else {
        ({ doc, ocrPages } = await imageRoute(ctx, this.bytes, { dpi: +val(ctx.side, "dpi"), ocr: ctx.side.querySelector("#pa-ocr").checked }));
      }
      ctx.progress(null, "Aggiungo profilo colore e metadati…");
      const done = makePdfA(doc, this.info);
      await doc.flush();
      prune(doc);
      const blob = new Blob([await doc.save({ useObjectStreams: false })], { type: "application/pdf" });
      const MSG = { js: "JavaScript e azioni automatiche rimossi", files: "file allegati rimossi", fields: "campi del modulo senza aspetto grafico rimossi", annots: "commenti senza aspetto grafico rimossi", media: "contenuti multimediali rimossi", xfa: "modulo XFA rimosso (resta la versione normale)", interp: "immagini con smussatura disattivata" };
      const notes = [route === "direct" ? "Conversione diretta: pagine e testo invariati." : "Pagine convertite in immagini con il loro testo invisibile sotto.",
        ...(ocrPages ? [`Testo riconosciuto con l'OCR su ${plural(ocrPages, "pagina", "pagine")}.`] : []),
        ...[...done].filter((k) => MSG[k]).map((k) => MSG[k][0].toUpperCase() + MSG[k].slice(1) + "."),
        "Aggiunti profilo colore sRGB, metadati PDF/A e identificativo del file."];
      return {
        title: "PDF/A pronto",
        html: `<ul class="small muted" style="text-align:left;max-width:520px;margin:0 auto">${notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>`,
        outputs: [{ blob, name: `${u.baseName(this.file.name)}_pdfa.pdf` }],
      };
    },
  };
})();
