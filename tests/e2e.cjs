// End-to-end test: serves public/, drives every tool in Chromium and checks the downloaded files.
const { chromium } = require("playwright");
const { PDFDocument, StandardFonts, rgb } = require("pdf-lib");
const http = require("http"), fs = require("fs"), path = require("path");

const PUB = path.join(__dirname, "../public");
const OUT = path.join(__dirname, "out");
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".wasm": "application/wasm", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json", ".webmanifest": "application/manifest+json", ".bcmap": "application/octet-stream", ".pfb": "application/octet-stream" };
// The isolated work areas get the security policy written in _headers, as on Cloudflare.
// Rules are "path\n  Header: value" blocks; for /strumento/ pages the most specific matching rule gives the policy.
const RULES = fs.readFileSync(path.join(PUB, "_headers"), "utf8").split(/\n(?=\/)/).map((b) => [b.split("\n")[0].trim(), (b.match(/^\s+Content-Security-Policy: (.+)$/m) || [])[1]]).filter((r) => r[1] && r[0].startsWith("/strumento/"));
const frameCsp = (p) => RULES.filter(([pat]) => p.startsWith(pat.replace(/\*$/, ""))).sort((a, b) => b[0].length - a[0].length)[0][1];
const handler = (req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  const f = path.join(PUB, p);
  if (!f.startsWith(PUB) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  const headers = { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" };
  if (p.startsWith("/strumento/")) headers["Content-Security-Policy"] = frameCsp(p).replace("frame-ancestors", "frame-ancestors http://127.0.0.1:* http://localhost:*");
  res.writeHead(200, headers);
  fs.createReadStream(f).pipe(res);
};
// Two servers on two origins: the site, and the tools origin that serves the work areas.
const server = http.createServer(handler);
const frameServer = http.createServer(handler);

async function samplePdf(pages, opts = {}) {
  const d = await PDFDocument.create();
  const f = await d.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < pages; i++) {
    const p = d.addPage([595, 842]);
    p.drawText(`Pagina di prova ${i + 1} - àèìòù`, { x: 60, y: 760, size: 26, font: f });
    p.drawRectangle({ x: 60, y: 300, width: 470, height: 380, color: rgb(0.2 + i * 0.05, 0.4, 0.8) });
  }
  if (opts.form) {
    const form = d.getForm();
    const t = form.createTextField("nome"); t.addToPage(d.getPage(0), { x: 60, y: 200, width: 300, height: 24 });
    const c = form.createCheckBox("accetto"); c.addToPage(d.getPage(0), { x: 60, y: 160, width: 18, height: 18 });
    const dd = form.createDropdown("citta"); dd.addOptions(["Bari", "Roma", "Milano"]); dd.addToPage(d.getPage(0), { x: 60, y: 120, width: 200, height: 24 });
  }
  return Buffer.from(await d.save());
}
const pngBytes = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAIAAAA2iEnWAAAAFElEQVR4nGP8z8DAwMDAxMDAwAAAHQgCAUnRLqUAAAAASUVORK5CYII=", "base64");

(async () => {
  await new Promise((r) => server.listen(0, r));
  await new Promise((r) => frameServer.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}`;
  // A different origin (localhost vs 127.0.0.1), like strumenti.facilepdf.it vs facilepdf.it.
  const frameBase = `http://localhost:${frameServer.address().port}`;
  const files = {
    a: { name: "contratto.pdf", mimeType: "application/pdf", buffer: await samplePdf(3) },
    b: { name: "allegato.pdf", mimeType: "application/pdf", buffer: await samplePdf(2) },
    big: { name: "relazione.pdf", mimeType: "application/pdf", buffer: await samplePdf(6) },
    form: { name: "modulo.pdf", mimeType: "application/pdf", buffer: await samplePdf(1, { form: true }) },
    img: { name: "foto.png", mimeType: "image/png", buffer: pngBytes },
  };
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 900 } });
  // Google's ad scripts are not reachable from the test machine: answer them with an empty script.
  await ctx.route(/googlesyndication|googlefc|doubleclick|adtrafficquality/, (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: "" }));
  const results = [];
  let errors = [];

  async function tool(slug, upload, setup, check) {
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(`${slug}: ${e.message}`));
    // qpdf writes its warnings about damaged files straight to the console: not errors of the site.
    page.on("console", (m) => { if (m.type() === "error" && !/^this\.program: /.test(m.text())) errors.push(`${slug} console: ${m.text()}`); });
    try {
      await page.goto(`${base}/strumento/${slug}/`);
      await page.setInputFiles("#file-input", upload);
      await page.waitForSelector('[data-act="run"]:not([disabled])', { timeout: 15000 }).catch(() => {});
      if (setup) await setup(page);
      await page.click('[data-act="run"]');
      await page.waitForSelector(".result:not([hidden]), .notice.error:not([hidden])", { timeout: 30000 });
      const err = await page.$(".notice.error:not([hidden])");
      if (err) throw new Error("UI error: " + (await err.textContent()));
      const [dl] = await Promise.all([page.waitForEvent("download"), page.click(".result .main-actions .btn.primary")]);
      const file = path.join(OUT, dl.suggestedFilename());
      await dl.saveAs(file);
      const msg = await check(fs.readFileSync(file), page, dl.suggestedFilename());
      results.push(["OK ", slug, msg]);
    } catch (e) {
      results.push(["ERR", slug, e.message.split("\n")[0]]);
      await page.screenshot({ path: path.join(OUT, `${slug}-error.png`) });
    }
    await page.close();
  }
  const pages = async (buf, opt) => (await PDFDocument.load(buf, opt)).getPageCount();
  const expect = (cond, msg) => { if (!cond) throw new Error(msg); return msg; };

  await tool("unisci-pdf", [files.a, files.b], null, async (b) => expect((await pages(b)) === 5, "5 pagine unite"));
  await tool("dividi-pdf", [files.big], null, async (b, p, n) => expect(n.endsWith(".zip") && b.length > 1000, `zip ${n}`));
  await tool("estrai-pagine", [files.big], async (p) => { await p.fill("#pick", "2, 4-5"); await p.dispatchEvent("#pick", "input"); }, async (b) => expect((await pages(b)) === 3, "3 pagine estratte"));
  await tool("organizza-pdf", [files.a], async (p) => { await p.locator(".thumb").first().locator(".danger").click(); await p.locator(".thumb").nth(1).locator('[aria-label="Ruota a destra"]').click(); }, async (b) => {
    const d = await PDFDocument.load(b); expect(d.getPageCount() === 2, "2 pagine"); return expect(d.getPage(0).getRotation().angle === 90, "2 pagine, prima ruotata 90°");
  });
  await tool("ruota-pdf", [files.a], async (p) => p.click('[data-r="180"]'), async (b) => expect((await PDFDocument.load(b)).getPages().every((x) => x.getRotation().angle === 180), "tutte a 180°"));
  // Lotto 1: page tools.
  const sizes = async (b) => (await PDFDocument.load(b)).getPages().map((x) => { const { width, height } = x.getSize(); return [Math.round(width), Math.round(height)]; });
  await tool("ruota-pdf", [files.a], async (p) => { await p.fill("#free", "10"); await p.dispatchEvent("#free", "input"); }, async (b) => {
    const s = await sizes(b); return expect(s.length === 3 && s[0][0] === 595 && s[0][1] === 842, "angolo libero 10°, formato invariato");
  });
  await tool("organizza-pdf", [files.a], async (p) => {
    await p.locator(".thumb").first().locator('[data-t="dup"]').click();
    await p.locator(".thumb").nth(2).locator('[data-t="blank"]').click();
    await p.click("#reverse");
  }, async (b) => expect((await pages(b)) === 5, "duplica + vuota + inverti → 5 pagine"));
  await tool("elimina-pagine", [files.big], async (p) => { await p.locator(".thumb").nth(1).click(); await p.click('[data-a="odd"]'); }, async (b) => expect((await pages(b)) === 3, "pagine dispari eliminate → 3"));
  await tool("elimina-pagine", [files.big], async (p) => { await p.fill("#del", "2, 4-5"); await p.dispatchEvent("#del", "input"); }, async (b) => expect((await pages(b)) === 3, "2, 4-5 eliminate → 3"));
  await tool("aggiungi-pagine-vuote", [files.a], async (p) => { await p.click('input[value="every"] + span'); await p.fill("#count", "2"); await p.dispatchEvent("#count", "input"); }, async (b) => expect((await pages(b)) === 9, "2 vuote dopo ogni pagina → 9"));
  await tool("aggiungi-pagine-vuote", [files.a], async (p) => { await p.click('input[value="start"] + span'); await p.selectOption("#size", "letter"); }, async (b) => {
    const s = await sizes(b); return expect(s.length === 4 && s[0][0] === 612 && s[1][0] === 595, "vuota Letter all'inizio");
  });
  await tool("inverti-pagine", [files.big], null, async (b, p, n) => expect((await pages(b)) === 6 && /_invertito\.pdf$/.test(n), "6 pagine invertite"));
  await tool("inverti-pagine", [files.big], async (p) => { await p.click('input[value="range"] + span'); await p.fill("#range", "2-4"); await p.dispatchEvent("#range", "input"); }, async (b) => expect((await pages(b)) === 6, "intervallo 2-4 invertito"));
  await tool("fronte-retro-pdf", [files.big], null, async (b, p, n) => expect((await pages(b)) === 6 && /_fronte-retro\.pdf$/.test(n), "fronti e retri riordinati"));
  await tool("fronte-retro-pdf", [files.a, files.b], null, async (b, p, n) => expect((await pages(b)) === 5 && /_alternato\.pdf$/.test(n), "2 file alternati → 5 pagine"));
  await tool("dividi-pagine-a-meta", [files.a], async (p) => p.check("#skip-first"), async (b) => {
    const s = await sizes(b); return expect(s.length === 5 && s[0][0] === 595 && s[1][0] === 298, "5 pagine, metà larghe 297,5 pt");
  });
  await tool("dividi-pagine-a-meta", [files.a], async (p) => p.click('input[value="h"] + span'), async (b) => {
    const s = await sizes(b); return expect(s.length === 6 && s[0][1] === 421, "6 mezze pagine sopra/sotto");
  });
  await tool("piu-pagine-per-foglio", [files.big], async (p) => p.selectOption("#per", "4"), async (b, p, n) => {
    const s = await sizes(b); return expect(s.length === 2 && /_4-per-foglio\.pdf$/.test(n), `6 pagine → 2 fogli ${s[0].join("×")}`);
  });
  await tool("piu-pagine-per-foglio", [files.big], async (p) => { await p.selectOption("#per", "2"); await p.check("#border"); }, async (b) => {
    const s = await sizes(b); return expect(s.length === 3 && s[0][0] > s[0][1], "2 per foglio, orizzontale");
  });
  await tool("opuscolo-pdf", [files.big], null, async (b, p, n) => {
    const s = await sizes(b); return expect(s.length === 4 && s[0][0] === 842 && /_opuscolo\.pdf$/.test(n), "6 pagine → 2 fogli A4 (4 facciate)");
  });
  // Bates: one file (code read back from page 3), then two files with numbering that continues.
  await tool("numerazione-bates", [files.a], async (p) => { await p.fill("#prefix", "DOC-"); await p.dispatchEvent("#prefix", "input"); await p.check("#box"); }, async (b, p, n) => {
    const d = await PDFDocument.load(b);
    // The code is written as a hex string in the page's content streams: look for "DOC-000003" on page 3.
    const { PDFArray, PDFName } = require("pdf-lib");
    const c = d.getPage(2).node.get(PDFName.of("Contents"));
    const streams = (c instanceof PDFArray ? c.asArray() : [c]).map((r) => d.context.lookup(r));
    const text = streams.map((st) => { const raw = Buffer.from(st.contents); try { return require("zlib").inflateSync(raw).toString("latin1"); } catch { return raw.toString("latin1"); } }).join("\n");
    return expect(d.getPageCount() === 3 && /_bates\.pdf$/.test(n) && text.includes(Buffer.from("DOC-000003").toString("hex").toUpperCase()), `3 pagine numerate (${n})`);
  });
  {
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(`bates: ${e.message}`));
    try {
      await page.goto(`${base}/strumento/numerazione-bates/`);
      await page.setInputFiles("#file-input", [files.a, files.b]);
      await page.waitForSelector('[data-act="run"]:not([disabled])', { timeout: 15000 });
      await page.fill("#prefix", "ATTO-"); await page.fill("#start", "41"); await page.selectOption("#digits", "4"); await page.check("#name-range");
      await page.dispatchEvent("#start", "input");
      const status = await page.textContent(".status, [data-status]").catch(() => "");
      const ranges = await page.$$eval(".bates-range", (e) => e.map((x) => x.textContent));
      await page.click('[data-act="run"]');
      await page.waitForSelector(".result:not([hidden])", { timeout: 30000 });
      const names = await page.$$eval(".result .file span:first-child", (s) => s.map((x) => x.textContent));
      const ok = ranges[1]?.includes("ATTO-0044 → ATTO-0045") && names.includes("contratto_ATTO-0041-ATTO-0043.pdf") && names.includes("allegato_ATTO-0044-ATTO-0045.pdf");
      results.push([ok ? "OK " : "ERR", "numerazione-bates (2 file)", `${names.join(", ")} · ${status || ranges.join(" | ")}`]);
    } catch (e) {
      results.push(["ERR", "numerazione-bates (2 file)", e.message.split("\n")[0]]);
      await page.screenshot({ path: path.join(OUT, "bates-2-error.png") });
    }
    await page.close();
  }
  // Lotto 2: texts and structure.
  const pageText = (d, i) => {
    const { PDFArray, PDFName } = require("pdf-lib");
    const c = d.getPage(i).node.get(PDFName.of("Contents"));
    return (c instanceof PDFArray ? c.asArray() : [c]).map((r) => { const raw = Buffer.from(d.context.lookup(r).contents); try { return require("zlib").inflateSync(raw).toString("latin1"); } catch { return raw.toString("latin1"); } }).join("\n");
  };
  const hex = (t) => Buffer.from(t, "latin1").toString("hex").toUpperCase();
  const outlineCount = (d) => { const { PDFName } = require("pdf-lib"); const o = d.catalog.lookup(PDFName.of("Outlines")); return o ? o.lookup(PDFName.of("Count")).asNumber() : 0; };
  await tool("intestazione-pie-di-pagina", [files.a], async (p) => { await p.fill("#hf-tl", "Studio Prova"); await p.check("#line"); await p.selectOption("#which", "skip"); }, async (b, p, n) => {
    const d = await PDFDocument.load(b);
    const ok = pageText(d, 1).includes(hex("Studio Prova")) && pageText(d, 1).includes(hex("Pagina 2 di 3")) && !pageText(d, 0).includes(hex("Studio Prova"));
    return expect(ok && /_intestazione\.pdf$/.test(n), "intestazione e «Pagina 2 di 3», copertina esclusa");
  });
  await tool("segnalibri-pdf", [files.big], async (p) => { await p.locator(".thumb").nth(0).click(); await p.locator(".thumb").nth(3).click(); await p.locator(".bm-row").nth(1).locator('[data-a="in"]').click(); await p.locator(".bm-row input[type=text]").first().fill("Introduzione"); }, async (b, p, n) => {
    const d = await PDFDocument.load(b); return expect(outlineCount(d) === 2 && d.getPageCount() === 6 && /_segnalibri\.pdf$/.test(n), "2 segnalibri (uno sottocapitolo)");
  });
  await tool("crea-indice-pdf", [files.big], async (p) => { for (const i of [0, 2, 4]) await p.locator(".thumb").nth(i).click(); }, async (b, p, n) => {
    const d = await PDFDocument.load(b); const { PDFName, PDFArray } = require("pdf-lib");
    const links = d.getPage(0).node.lookup(PDFName.of("Annots"), PDFArray).size();
    return expect(d.getPageCount() === 7 && outlineCount(d) === 4 && links === 3 && pageText(d, 0).includes(hex("Indice")) && /_con-indice\.pdf$/.test(n), "pagina di indice con 3 link, 4 segnalibri");
  });
  await tool("metadati-pdf", [files.a], async (p) => { await p.fill("#m-Author", "Anna Bianchi"); await p.fill("#m-Title", "Contratto di prova"); await p.dispatchEvent("#m-Title", "input"); }, async (b) => {
    const d = await PDFDocument.load(b, { updateMetadata: false }); return expect(d.getAuthor() === "Anna Bianchi" && d.getTitle() === "Contratto di prova", "autore e titolo modificati");
  });
  await tool("rimuovi-metadati", [files.a], null, async (b, p, n) => {
    const d = await PDFDocument.load(b, { updateMetadata: false }); return expect(!d.getProducer() && !d.getCreator() && !d.getCreationDate() && /_senza-metadati\.pdf$/.test(n), "metadati rimossi");
  });
  await tool("etichette-pagina", [files.big], async (p) => p.click("#lb-book"), async (b) => {
    const d = await PDFDocument.load(b); const { PDFName } = require("pdf-lib");
    const nums = d.catalog.lookup(PDFName.of("PageLabels")).lookup(PDFName.of("Nums")).asArray();
    return expect(nums.length === 4 && nums[1].lookup(PDFName.of("S")).asString() === "/r" && nums[2].asNumber() === 4, "i, ii, iii, iv poi 1, 2");
  });
  // Lotto 3: colours, scans, crop, blank pages, flatten.
  const blendModes = (d, i) => { const { PDFName, PDFDict } = require("pdf-lib"); const gs = d.getPage(i).node.Resources().lookup(PDFName.of("ExtGState"), PDFDict); return gs ? gs.values().map((v) => String(d.context.lookup(v).get(PDFName.of("BM")))) : []; };
  const imageCount = (d, i) => { const { PDFName, PDFDict } = require("pdf-lib"); const xo = d.getPage(i).node.Resources().lookup(PDFName.of("XObject"), PDFDict); return xo ? xo.values().filter((v) => String(d.context.lookup(v).dict.get(PDFName.of("Subtype"))) === "/Image").length : 0; };
  for (const [slug, bm, suffix] of [["pdf-bianco-nero", "/Saturation", "bianco-nero"], ["inverti-colori-pdf", "/Difference", "invertito"], ["colore-sfondo-pdf", "/Multiply", "sfondo"]]) {
    await tool(slug, [files.a], null, async (b, p, n) => { const d = await PDFDocument.load(b); return expect(d.getPageCount() === 3 && blendModes(d, 2).includes(bm) && new RegExp(`_${suffix}\\.pdf$`).test(n), `livello ${bm}, testo intatto`); });
  }
  await tool("pdf-bianco-nero", [files.a], async (p) => p.click('input[value="raster"] + span'), async (b) => { const d = await PDFDocument.load(b); return expect(d.getPageCount() === 3 && imageCount(d, 0) === 1, "pagine in immagini grigie"); });
  await tool("migliora-scansione", [files.a], async (p) => { await p.fill("#contrast", "50"); await p.dispatchEvent("#contrast", "input"); }, async (b, p, n) => { const d = await PDFDocument.load(b); return expect(d.getPageCount() === 3 && imageCount(d, 1) === 1 && /_migliorato\.pdf$/.test(n), "3 pagine migliorate"); });
  await tool("effetto-scansione", [files.a], null, async (b, p, n) => { const d = await PDFDocument.load(b); return expect(d.getPageCount() === 3 && imageCount(d, 0) === 1 && /_effetto-scansione\.pdf$/.test(n), "effetto scansione"); });
  await tool("ritaglia-pdf", [files.a], null, async (b, p, n) => {
    const d = await PDFDocument.load(b); const c = d.getPage(1).getCropBox();
    return expect(Math.abs(c.width - 595 * 0.84) < 2 && Math.abs(c.height - 842 * 0.84) < 2 && /_ritagliato\.pdf$/.test(n), `ritaglio a mano ${Math.round(c.width)}×${Math.round(c.height)}`);
  });
  await tool("ritaglia-pdf", [files.a], async (p) => { await p.click('input[value="auto"] + span'); await p.waitForFunction(() => /da ritagliare/.test(document.querySelector("#app").innerText), null, { timeout: 15000 }); }, async (b) => {
    const d = await PDFDocument.load(b); const c = d.getPage(0).getCropBox();
    // Content spans x 60–530 and y 300–786 (+5 mm each side).
    return expect(Math.abs(c.width - (470 + 28.3)) < 8 && c.height < 520 && c.height > 470, `margini tolti ${Math.round(c.width)}×${Math.round(c.height)}`);
  });
  const withBlank = await (async () => { const d = await PDFDocument.load(files.a.buffer); d.insertPage(1, [595, 842]); d.addPage([595, 842]); return { name: "scansione.pdf", mimeType: "application/pdf", buffer: Buffer.from(await d.save()) }; })();
  await tool("rimuovi-pagine-vuote", [withBlank], null, async (b, p, n) => expect((await pages(b)) === 3 && /_senza-vuote\.pdf$/.test(n), "5 pagine → 3 (2 vuote tolte)"));
  await tool("appiattisci-pdf", [files.form], null, async (b, p, n) => {
    const d = await PDFDocument.load(b); return expect(d.getPageCount() === 1 && imageCount(d, 0) === 1 && !d.catalog.get(require("pdf-lib").PDFName.of("AcroForm")) && /_appiattito\.pdf$/.test(n), "modulo appiattito in immagine");
  });
  await tool("comprimi-pdf", [files.big], null, async (b, p) => `leggera: ${await p.textContent(".compare")}`);
  await tool("comprimi-pdf", [files.big], async (p) => p.click('input[value="strong"] + span'), async (b, p) => expect((await pages(b)) === 6, `forte: ${await p.textContent(".compare")}`));
  await tool("jpg-in-pdf", [files.img, { ...files.img, name: "foto2.png" }], null, async (b) => expect((await pages(b)) === 2, "2 immagini → 2 pagine"));
  await tool("pdf-in-jpg", [files.a], null, async (b, p, n) => expect(n.endsWith(".zip"), `zip ${n}`));
  await tool("numeri-di-pagina", [files.a], null, async (b) => expect((await pages(b)) === 3, "numerato"));
  await tool("filigrana-pdf", [files.a], async (p) => p.click('input[value="tile"] + span'), async (b) => expect((await pages(b)) === 3, "filigrana ripetuta"));
  await tool("compila-moduli-pdf", [files.form], async (p) => { await p.fill("#ff-0", "Giuseppe Verdi"); await p.check("#ff-1"); await p.selectOption("#ff-2", "Bari"); }, async (b) => {
    const f = (await PDFDocument.load(b)).getForm(); return expect(f.getTextField("nome").getText() === "Giuseppe Verdi" && f.getCheckBox("accetto").isChecked() && f.getDropdown("citta").getSelected()[0] === "Bari", "campi compilati");
  });
  // pdf-lib fixes in tools/common.js: flatten leaves no dangling refs, copied pages keep their form fields.
  const popplerClean = (b, name) => { const f = path.join(OUT, name); fs.writeFileSync(f, b); return !String(require("child_process").spawnSync("pdfinfo", [f]).stderr).trim(); };
  await tool("compila-moduli-pdf", [files.form], async (p) => { await p.fill("#ff-0", "Mario (Rossi) \\ srl"); await p.check("#flatten"); }, async (b) => {
    const d = await PDFDocument.load(b); return expect(d.getForm().getFields().length === 0 && popplerClean(b, "bloccato.pdf"), "«Blocca i valori»: nessun riferimento rotto");
  });
  await tool("unisci-pdf", [files.form, { ...files.form, name: "modulo2.pdf" }], null, async (b) => {
    const f = (await PDFDocument.load(b)).getForm(); const names = f.getFields().map((x) => x.getName()).sort().join(",");
    f.getTextField("nome (2)").setText("Bianchi");
    return expect(names === "accetto,accetto (2),citta,citta (2),nome,nome (2)" && popplerClean(b, "unito-moduli.pdf"), `campi ancora compilabili: ${names}`);
  });
  await tool("estrai-pagine", [{ name: "modulo-lungo.pdf", mimeType: "application/pdf", buffer: await (async () => { const d = await PDFDocument.load(files.form.buffer); const [p] = await d.copyPages(await PDFDocument.load(files.big.buffer), [0]); d.addPage(p); return Buffer.from(await d.save()); })() }], async (p) => { await p.fill("#pick", "2"); await p.dispatchEvent("#pick", "input"); }, async (b) => {
    const d = await PDFDocument.load(b); return expect(d.getPageCount() === 1 && d.getForm().getFields().length === 0 && popplerClean(b, "estratto-modulo.pdf"), "pagina senza campi: nessun campo residuo");
  });
  let protectedPdf;
  await tool("proteggi-pdf", [files.a], async (p) => { await p.fill("#pw1", "segreta1"); await p.fill("#pw2", "segreta1"); await p.uncheck("#allow-print"); }, async (b) => {
    protectedPdf = b;
    let threw = false; try { await PDFDocument.load(b); } catch (e) { threw = /encrypt/i.test(e.message); }
    return expect(threw && b.includes("/Encrypt"), "cifrato AES-256");
  });
  if (protectedPdf) {
    await tool("sblocca-pdf", [{ name: "contratto_protetto.pdf", mimeType: "application/pdf", buffer: protectedPdf }], async (p) => p.fill("#pw", "segreta1"), async (b) => expect((await pages(b)) === 3, "sbloccato, 3 pagine"));
    // wrong password must show a clear error
    const page = await ctx.newPage();
    await page.goto(`${base}/strumento/sblocca-pdf/`);
    await page.setInputFiles("#file-input", [{ name: "x.pdf", mimeType: "application/pdf", buffer: protectedPdf }]);
    await page.fill("#pw", "sbagliata");
    await page.click('[data-act="run"]');
    const t = await page.waitForSelector(".notice.error:not([hidden])", { timeout: 20000 }).then((e) => e.textContent()).catch(() => null);
    results.push([t && /errata/.test(t) ? "OK " : "ERR", "sblocca (password errata)", t || "nessun errore mostrato"]);
    // a protected file in another tool offers "Sblocca"
    await page.goto(`${base}/strumento/unisci-pdf/`);
    await page.setInputFiles("#file-input", [{ name: "x.pdf", mimeType: "application/pdf", buffer: protectedPdf }]);
    const pc = await page.waitForSelector(".pc", { timeout: 10000 }).then(() => page.waitForFunction(() => document.querySelector(".pc").textContent !== "…").then(() => page.textContent(".pc")));
    results.push([/password/i.test(pc) ? "OK " : "ERR", "file protetto in Unisci", pc]);
    await page.close();
  }
  // Comprimi «Leggera» without qpdf (as in the claude.ai preview): uncompressed streams get deflated.
  {
    const d = await PDFDocument.create(); d.addPage([595, 842]);
    d.context.register(d.context.stream("0 0 m 100 100 l S\n".repeat(4000)));
    const raw = Buffer.from(await d.save({ useObjectStreams: false }));
    const page = await ctx.newPage();
    await page.addInitScript(() => { window.PDFACILE_PREVIEW = true; });
    page.on("pageerror", (e) => errors.push(`comprimi js: ${e.message}`));
    await page.goto(`${base}/strumento/comprimi-pdf/`);
    await page.setInputFiles("#file-input", { name: "grezzo.pdf", mimeType: "application/pdf", buffer: raw });
    await page.waitForSelector('[data-act="run"]:not([disabled])');
    await page.click('[data-act="run"]');
    await page.waitForSelector(".result:not([hidden])");
    const [dl] = await Promise.all([page.waitForEvent("download"), page.click(".result .main-actions .btn.primary")]);
    const out = fs.readFileSync(await dl.path());
    const ok = out.length < raw.length / 5 && (await pages(out)) === 1;
    results.push([ok ? "OK " : "ERR", "comprimi leggera (senza qpdf)", `${raw.length} → ${out.length} byte`]);
    await page.close();
  }
  // Group A conversions
  const fx = (n) => fs.readFileSync(path.join(__dirname, "fixtures", n));
  const heic = { name: "IMG_0001.HEIC", mimeType: "image/heic", buffer: fx("foto.heic") };
  await tool("pdf-in-word", [files.big], null, async (b) => {

    return expect(b.slice(0, 2).toString() === "PK" && b.includes("word/document.xml"), "file .docx creato");
  });
  // Layout rebuild: a bordered table, an image, a header repeated on every page and a page number in the footer.
  {
    const d = await PDFDocument.create();
    const f = await d.embedFont(StandardFonts.Helvetica), fb = await d.embedFont(StandardFonts.HelveticaBold);
    const png = await d.embedPng(pngBytes);
    for (let i = 0; i < 2; i++) {
      const p = d.addPage([595, 842]);
      p.drawText("Comune di Prova - Ufficio Tributi", { x: 60, y: 800, size: 9, font: fb });
      p.drawText(`Pagina ${i + 1}`, { x: 280, y: 30, size: 9, font: f });
      p.drawImage(png, { x: 60, y: 600, width: 120, height: 80 });
      p.drawText("Tabella dei pagamenti", { x: 60, y: 560, size: 14, font: fb, color: rgb(0.8, 0, 0) });
      const xs = [60, 220, 380, 530], ys = [540, 515, 490, 465];
      for (const y of ys) p.drawLine({ start: { x: xs[0], y }, end: { x: xs[3], y }, thickness: 0.8 });
      for (const x of xs) p.drawLine({ start: { x, y: ys[0] }, end: { x, y: ys[3] }, thickness: 0.8 });
      [["Voce", "Importo", "Scadenza"], ["IMU", "120,00", "16/06"], ["TARI", "85,50", "31/07"]].forEach((row, r) => row.forEach((t, c) => p.drawText(t, { x: xs[c] + 5, y: ys[r] - 17, size: 10, font: r ? f : fb })));
      p.drawText("Testo del documento sotto la tabella.", { x: 60, y: 420, size: 11, font: f });
    }
    await tool("pdf-in-word", [{ name: "tributi.pdf", mimeType: "application/pdf", buffer: Buffer.from(await d.save()) }], null, async (b, page) => {
      const JSZip = require(path.join(PUB, "assets/vendor/jszip.min.js"));
      const z = await JSZip.loadAsync(b);
      const doc = await z.file("word/document.xml").async("string");
      const heads = Object.keys(z.files).filter((n) => /^word\/header\d+\.xml$/.test(n));
      const head = heads.length ? await z.file(heads[0]).async("string") : "";
      const feet = Object.keys(z.files).filter((n) => /^word\/footer\d+\.xml$/.test(n));
      const foot = feet.length ? await z.file(feet[0]).async("string") : "";
      const tables = (doc.match(/<w:tbl>/g) || []).length, imgs = Object.keys(z.files).filter((n) => /^word\/media\/.+\.(png|jpeg)$/.test(n)).length;
      const note = (await page.textContent(".result")).replace(/\s+/g, " ");
      return expect(tables === 2 && /TARI/.test(doc) && /<w:color w:val="CC0000"\/>/.test(doc) && imgs === 1 && /Comune di Prova/.test(head) && !/Comune di Prova/.test(doc) && /PAGE/.test(foot) && /2 tabelle e 1 immagine/.test(note),
        `${tables} tabelle, ${imgs} immagine, intestazione ${!!head}, numero di pagina ${/PAGE/.test(foot)}`);
    });
  }
  await tool("pdf-in-testo", [files.big], null, async (b) => { const t = b.toString("utf8"); return expect(t.includes("Pagina di prova 6") && t.includes("--- Pagina 6 ---"), "testo di 6 pagine estratto"); });
  await tool("testo-in-pdf", [], async (p) => { await p.fill("#txt", "Gentile cliente,\n\n" + "questa è una prova di impaginazione con lettere accentate àèìòù. ".repeat(120)); await p.dispatchEvent("#txt", "input"); }, async (b) => expect((await pages(b)) >= 2, `testo impaginato su ${await pages(b)} pagine`));
  await tool("heic-in-jpg", [heic], null, async (b, p, n) => expect(b[0] === 0xff && b[1] === 0xd8 && n === "IMG_0001.jpg", `${n} (JPEG valido)`));
  await tool("heic-in-pdf", [heic, { name: "foto2.png", mimeType: "image/png", buffer: pngBytes }], null, async (b) => expect((await pages(b)) === 2, "HEIC + PNG → 2 pagine"));
  await tool("ocr-pdf", [{ name: "scansione.png", mimeType: "image/png", buffer: fx("scansione.png") }], null, async (b) => {
    const d = await PDFDocument.load(b);
    const raw = b.toString("latin1");
    return expect(d.getPageCount() === 1 && b.length > 5000, "PDF ricercabile creato");
  });
  await tool("ocr-pdf", [{ name: "scansione.png", mimeType: "image/png", buffer: fx("scansione.png") }], async (p) => p.click('input[value="txt"] + span'), async (b) => {
    const t = b.toString("utf8");
    return expect(/riconoscimento/i.test(t) && /Bari/.test(t), `OCR: «${t.replace(/\s+/g, " ").slice(0, 70)}…»`);
  });

  const L4 = {};
  // Lotto 4: PDF/A, deskew, tables, letterhead, resize, images, attachments, repair, clean-up, poster, variants.
  {
    const { PDFName, PDFDict, PDFArray, PDFString } = require("pdf-lib");
    const { execFileSync } = require("child_process");
    const embedded = { name: "tesi.pdf", mimeType: "application/pdf", buffer: fx("font-incorporati.pdf") };
    const pdfaOk = (b) => {
      const s = b.toString("latin1");
      return s.includes("/OutputIntents") && s.includes("/GTS_PDFA1") && /pdfaid:part>2</.test(s) && /pdfaid:conformance>B</.test(s) && /\/ID\s*\[/.test(s) && !/\/JavaScript/.test(s);
    };
    await tool("pdf-in-pdfa", [embedded], null, async (b, p, n) => {
      const d = await PDFDocument.load(b);
      const xo = d.getPage(0).node.Resources().lookup(PDFName.of("XObject"));
      return expect(pdfaOk(b) && d.getPageCount() === 2 && !xo && /_pdfa\.pdf$/.test(n), "PDF/A-2b diretto: intento di output, XMP, ID, testo vettoriale");
    });
    await tool("pdf-in-pdfa", [files.a], null, async (b) => {
      const d = await PDFDocument.load(b);
      const txt = execFileSync("pdftotext", ["-", "-"], { input: b }).toString();
      return expect(pdfaOk(b) && d.getPageCount() === 3 && imageCount(d, 0) === 1 && /Pagina di prova 2/.test(txt), "font non incorporati → pagine in immagini con testo ricercabile");
    });
    // Deskew: a page rotated 3° clockwise; afterwards the text lines must be horizontal.
    const skewed = await (async () => { const d = await PDFDocument.create(); const img = await d.embedPng(fx("storta.png")); const pg = d.addPage([595, 842]); pg.drawImage(img, { x: 0, y: 0, width: 595, height: 842 }); return { name: "storta.pdf", mimeType: "application/pdf", buffer: Buffer.from(await d.save()) }; })();
    const residual = (pdf) => {
      const tmp = path.join(OUT, "skew-check");
      fs.writeFileSync(tmp + ".pdf", pdf);
      execFileSync("pdftocairo", ["-png", "-r", "60", "-singlefile", tmp + ".pdf", tmp]);
      const py = `from PIL import Image\nimport sys\nim=Image.open(sys.argv[1]).convert('L')\nbest=(0,0)\nfor k in range(-60,61):\n a=k/10\n r=im.rotate(a,resample=Image.BILINEAR,fillcolor=255)\n w,h=r.size;px=r.load()\n rows=[sum(1 for x in range(0,w,2) if px[x,y]<128) for y in range(h)]\n m=sum(rows)/len(rows);v=sum((x-m)**2 for x in rows)\n best=max(best,(v,a))\nprint(best[1])`;
      return +execFileSync("python3", ["-c", py, tmp + ".png"]).toString().trim();
    };
    const before = residual(skewed.buffer);
    await tool("raddrizza-pdf", [skewed], async (p) => p.waitForFunction(() => /da raddrizzare/.test(document.querySelector("#app").innerText), null, { timeout: 15000 }), async (b, p, n) => {
      const after = residual(b);
      const cap = await p.$eval("#sk-found", (e) => e.textContent).catch(() => "");
      return expect(Math.abs(before) > 2 && Math.abs(after) < 0.6 && /_raddrizzato\.pdf$/.test(n), `inclinazione ${before}° → ${after}°`);
    });
    // Tables
    const table = await (async () => {
      const d = await PDFDocument.create(); const f = await d.embedFont(StandardFonts.Helvetica); const pg = d.addPage([595, 842]);
      pg.drawText("Estratto conto di prova", { x: 60, y: 780, size: 16, font: f });
      const rows = [["Data", "Descrizione", "Importo"], ["01/12/2026", "Bonifico ricevuto", "1.234,56"], ["03/12/2026", "Pagamento POS", "-45,20"], ["05/12/2026", "Canone", "-3,00"]];
      rows.forEach((r, i) => { const y = 720 - i * 22; pg.drawText(r[0], { x: 60, y, size: 11, font: f }); pg.drawText(r[1], { x: 180, y, size: 11, font: f }); pg.drawText(r[2], { x: 460 + (8 - r[2].length) * 6, y, size: 11, font: f }); });
      return { name: "estratto.pdf", mimeType: "application/pdf", buffer: Buffer.from(await d.save()) };
    })();
    await tool("pdf-in-excel", [table], null, async (b, p, n) => {
      const JSZip = require(path.join(PUB, "assets/vendor/jszip.min.js"));
      const z = await JSZip.loadAsync(b); const sheet = await z.file("xl/worksheets/sheet1.xml").async("string");
      return expect(n.endsWith("_tabelle.xlsx") && /<v>1234\.56<\/v>/.test(sheet) && /<v>-45\.2<\/v>/.test(sheet) && sheet.includes("Bonifico ricevuto"), "xlsx con numeri veri (1234,56)");
    });
    await tool("pdf-in-csv", [table], null, async (b, p, n) => {
      const t = b.toString("utf8");
      return expect(n.endsWith("_tabelle.csv") && /Bonifico ricevuto;1234,56/.test(t), `csv: ${t.split(/\r?\n/)[2]}`);
    });
    await tool("markdown-in-pdf", [], async (p) => { await p.fill("#md", "# Titolo\n\nTesto **grassetto** e [un link](https://facilepdf.it).\n\n- uno\n- due\n\n| A | B |\n|---|---|\n| 1 | 2 |\n"); await p.dispatchEvent("#md", "input"); }, async (b) => {
      const d = await PDFDocument.load(b); const an = d.getPage(0).node.Annots();
      const uri = an && an.asArray().some((r) => { const a = d.context.lookup(r); const act = a.lookup(PDFName.of("A")); return act && String(act.lookup(PDFName.of("URI")).decodeText ? act.lookup(PDFName.of("URI")).decodeText() : "").includes("facilepdf.it"); });
      return expect(d.getPageCount() === 1 && uri, "markdown impaginato con link");
    });
    await tool("csv-in-pdf", [{ name: "elenco.csv", mimeType: "text/csv", buffer: Buffer.from("Nome;Città;Importo\n" + Array.from({ length: 80 }, (_, i) => `Persona ${i + 1};Bari;${i},50`).join("\n"), "latin1") }], null, async (b) => {
      const txt = execFileSync("pdftotext", ["-", "-"], { input: b }).toString();
      return expect((await pages(b)) >= 2 && /Città/.test(txt) && /Persona 80/.test(txt), `tabella CSV su ${await pages(b)} pagine (Windows-1252)`);
    });
    await tool("carta-intestata-pdf", [files.a], async (p) => { await p.setInputFiles("#lh-file", files.b); await p.waitForTimeout(800); await p.click('input[value="firstdiff"] + span').catch(() => {}); }, async (b, p, n) => {
      const d = await PDFDocument.load(b);
      const xo = (i) => { const r = d.getPage(i).node.Resources().lookup(PDFName.of("XObject"), PDFDict); return r ? r.keys().length : 0; };
      return expect(d.getPageCount() === 3 && xo(0) >= 1 && xo(2) >= 1 && /_carta-intestata\.pdf$/.test(n), "carta intestata applicata (prima pagina diversa)");
    });
    const letter = await (async () => { const d = await PDFDocument.create(); const f = await d.embedFont(StandardFonts.Helvetica); for (const s of [[612, 792], [842, 595]]) { const pg = d.addPage(s); pg.drawText("Pagina", { x: 50, y: 50, size: 20, font: f }); } return { name: "lettera.pdf", mimeType: "application/pdf", buffer: Buffer.from(await d.save()) }; })();
    await tool("ridimensiona-pagine-pdf", [letter], async (p) => p.selectOption("#rs-size", "a4"), async (b, p, n) => {
      const s = await sizes(b); return expect(s[0][0] === 595 && s[0][1] === 842 && s[1][0] === 842 && s[1][1] === 595 && /_a4\.pdf$/.test(n), `formati ${s.map((x) => x.join("×")).join(", ")}`);
    });
    const withImages = await (async () => { const d = await PDFDocument.create(); const img = await d.embedPng(fx("storta.png")); const pg = d.addPage([595, 842]); pg.drawImage(img, { x: 50, y: 300, width: 300, height: 424 }); return { name: "catalogo.pdf", mimeType: "application/pdf", buffer: Buffer.from(await d.save()) }; })();
    await tool("estrai-immagini-pdf", [withImages], null, async (b, p, n) => expect(b.slice(1, 4).toString() === "PNG" && /_immagine-0?1_p1\.png$/.test(n), `immagine estratta ${n}`));
    let attached;
    await tool("allegati-pdf", [files.a], async (p) => { await p.setInputFiles("#at-add", { name: "dati.csv", mimeType: "text/csv", buffer: Buffer.from("a;b\n1;2\n") }); }, async (b, p, n) => {
      attached = b;
      const d = await PDFDocument.load(b); const names = d.catalog.lookup(PDFName.of("Names"), PDFDict);
      return expect(names && names.lookup(PDFName.of("EmbeddedFiles")) && /_allegati\.pdf$/.test(n), "file allegato al PDF");
    });
    await tool("allegati-pdf", [files.a], async (p) => { await p.setInputFiles("#at-add", { name: "conti (2024) \\ v2.csv", mimeType: "text/csv", buffer: Buffer.from("a\n") }); }, async (b) => expect(popplerClean(b, "allegato-parentesi.pdf"), "nome con parentesi e barra: PDF valido"));
    if (attached) await tool("estrai-allegati-pdf", [{ name: "con-allegato.pdf", mimeType: "application/pdf", buffer: attached }], null, async (b, p, n) => expect(n === "dati.csv" && b.toString() === "a;b\n1;2\n", `allegato estratto: ${n}`));
    const damaged = { name: "rotto.pdf", mimeType: "application/pdf", buffer: Buffer.from(files.a.buffer.toString("latin1").replace(/startxref[\s\S]*$/, "").replace(/xref\s+0 \d+[\s\S]*?trailer/, "trailer"), "latin1") };
    await tool("ripara-pdf", [damaged], null, async (b, p, n) => expect((await pages(b)) === 3 && /_riparato\.pdf$/.test(n), "PDF senza tabella xref riparato, 3 pagine"));
    await tool("rimuovi-annotazioni-pdf", [files.form], async (p) => p.check('input[data-k="forms"]'), async (b, p, n) => {
      const d = await PDFDocument.load(b); return expect(!d.catalog.get(PDFName.of("AcroForm")) && !d.getPage(0).node.Annots() && /_senza-annotazioni\.pdf$/.test(n), "campi del modulo tolti");
    });
    const withJs = await (async () => { const d = await PDFDocument.load(files.a.buffer); const js = d.context.obj({ S: "JavaScript", JS: PDFString.of("app.alert('ciao')") }); d.catalog.set(PDFName.of("OpenAction"), d.context.register(js)); d.setAuthor("Ufficio interno"); return { name: "con-js.pdf", mimeType: "application/pdf", buffer: Buffer.from(await d.save({ useObjectStreams: false })) }; })();
    await tool("sanitizza-pdf", [withJs], null, async (b, p, n) => {
      const d = await PDFDocument.load(b, { updateMetadata: false }); const s = Buffer.from(await d.save({ useObjectStreams: false })).toString("latin1");
      return expect(!/JavaScript/.test(s) && !/Ufficio interno/.test(s) && d.getPageCount() === 3 && /_sanitizzato\.pdf$/.test(n), "JavaScript e metadati tolti");
    });
    await tool("permessi-pdf", [files.a], async (p) => p.uncheck("#pm-copy"), async (b, p, n) => {
      const info = execFileSync("pdfinfo", ["-"], { input: b }).toString();
      return expect(/Encrypted:\s+yes/.test(info) && /copy:no/.test(info) && /print:yes/.test(info) && /_permessi\.pdf$/.test(n), info.match(/Encrypted:.*$/m)[0].replace(/\s+/g, " "));
    });
    await tool("poster-pdf", [files.a], null, async (b, p, n) => { const s = await sizes(b); return expect(s.length === 4 && s[0][0] === 595 && /_poster\.pdf$/.test(n), "poster 2 × 2 fogli A4"); });
    await tool("unisci-in-una-pagina", [files.a], null, async (b, p, n) => { const s = await sizes(b); return expect(s.length === 1 && s[0][0] === 595 && s[0][1] === 842 * 3 && /_una-pagina\.pdf$/.test(n), `una pagina ${s[0].join("×")}`); });
    const webp = { name: "foto.webp", mimeType: "image/webp", buffer: Buffer.from("UklGRkwAAABXRUJQVlA4IEAAAABwAwCdASooAB4APm02l0ikIyIhJWgAgA2JZwB2APwAAFfwW8AA/us2///ziWOp3d2f//zYEDND558fQsmQAAAA", "base64") };
    const svg = { name: "logo.svg", mimeType: "image/svg+xml", buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100"><rect width="200" height="100" fill="#1f45d1"/><circle cx="100" cy="50" r="30" fill="#fff"/></svg>') };
    await tool("png-in-pdf", [files.img], null, async (b) => expect((await pages(b)) === 1, "PNG → PDF"));
    await tool("webp-in-pdf", [webp], null, async (b) => expect((await pages(b)) === 1, "WebP → PDF"));
    await tool("svg-in-pdf", [svg], null, async (b) => { const d = await PDFDocument.load(b); return expect(d.getPageCount() === 1 && imageCount(d, 0) === 1, "SVG → PDF"); });
    for (const [slug, ext] of [["pdf-in-png", "png"], ["pdf-in-webp", "webp"]]) {
      await tool(slug, [files.a], null, async (b, p, n) => {
        const JSZip = require(path.join(PUB, "assets/vendor/jszip.min.js"));
        const z = await JSZip.loadAsync(b); const names = Object.keys(z.files);
        return expect(names.length === 3 && names.every((x) => x.endsWith("." + ext)), `${names.length} immagini .${ext}`);
      });
    }
    Object.assign(L4, { skewed, table, withImages, webp, svg, attached: attached && { name: "con-allegato.pdf", mimeType: "application/pdf", buffer: attached } });
  }

  const L6 = {};
  // Lotto 6: redact, annotate, compare, form builder, stamps, overlay, text colour, layers, linearize, JSON/Markdown tables.
  {
    const { PDFName, PDFDict, PDFArray, PDFString } = require("pdf-lib");
    const { execFileSync } = require("child_process");
    const txt = (b) => execFileSync("pdftotext", ["-", "-"], { input: b }).toString();
    const onStage = async (p, fx, fy) => { await p.waitForSelector("#stage canvas"); await p.$eval("#stage", (el) => el.scrollIntoView({ block: "start" })); const st = await (await p.$("#stage canvas")).boundingBox(); return [st.x + st.width * fx, st.y + st.height * fy, st]; };
    const drag = async (p, a, b) => { const [x1, y1] = await onStage(p, ...a); const [x2, y2] = await onStage(p, ...b); await p.mouse.move(x1, y1); await p.mouse.down(); await p.mouse.move(x2, y2, { steps: 6 }); await p.mouse.up(); };
    const mk = async (name, draw) => { const d = await PDFDocument.create(); const f = await d.embedFont(StandardFonts.Helvetica); await draw(d, f); return { name, mimeType: "application/pdf", buffer: Buffer.from(await d.save()) }; };
    const pii = await mk("delibera.pdf", (d, f) => {
      const pg = d.addPage([595, 842]);
      const lines = ["Delibera di prova DOC-2026", "Beneficiario: DOC-Rossi Mario", "Codice fiscale RSSMRA85T10A562S", "IBAN IT60 X054 2811 1010 0000 0123 456", "Email doc-prova@example.com", "Telefono 333 1234567", "Testo pubblico che resta visibile"];
      lines.forEach((l, i) => pg.drawText(l, { x: 60, y: 760 - i * 30, size: 14, font: f }));
    });
    await tool("oscura-pdf", [pii], async (p) => {
      await p.fill("#rd-words", "DOC-Rossi"); await p.click("#rd-search");
      await p.waitForSelector(".rd-list li");
    }, async (b, p, n) => {
      const t = txt(b);
      const found = await p.$$eval(".rd-list li", (l) => l.length).catch(() => 0);
      const gone = !/RSSMRA85T10A562S|IT60|0123 456|example\.com|1234567|DOC-Rossi/.test(t);
      const d = await PDFDocument.load(b);
      return expect(gone && /Testo pubblico che resta visibile/.test(t) && /Beneficiario/.test(t) && imageCount(d, 0) === 1 && /_oscurato\.pdf$/.test(n), `dati tolti, testo rimasto ricercabile`);
    });
    await tool("annota-pdf", [files.a], async (p) => {
      const [x, y] = await onStage(p, 0.3, 0.15); await p.mouse.click(x, y);
      await p.fill("#an-text", "Nota a margine"); await p.dispatchEvent("#an-text", "input");
      await p.click('input[value="highlight"] + span'); await drag(p, [0.1, 0.06], [0.6, 0.1]);
      await p.click('input[value="arrow"] + span'); await drag(p, [0.5, 0.5], [0.8, 0.7]);
      await p.click('input[value="ellipse"] + span'); await drag(p, [0.2, 0.4], [0.4, 0.5]);
    }, async (b, p, n) => expect(/Nota a margine/.test(txt(b)) && (await pages(b)) === 3 && /_annotato\.pdf$/.test(n), "testo, evidenziatore, freccia e cerchio aggiunti"));
    const cmpA = await mk("contratto-v1.pdf", (d, f) => { const pg = d.addPage([595, 842]); pg.drawText("Il canone mensile è di 500 euro.", { x: 60, y: 760, size: 14, font: f }); pg.drawText("Il contratto dura quattro anni.", { x: 60, y: 730, size: 14, font: f }); });
    const cmpB = await mk("contratto-v2.pdf", (d, f) => { const pg = d.addPage([595, 842]); pg.drawText("Il canone mensile è di 650 euro pagabili entro il 5.", { x: 60, y: 760, size: 14, font: f }); pg.drawText("Il contratto dura quattro anni.", { x: 60, y: 730, size: 14, font: f }); });
    await tool("confronta-pdf", [cmpA, cmpB], null, async (b, p, n) => {
      const t = txt(b);
      const sum = await p.$eval(".cf-sum", (e) => e.textContent).catch(() => "");
      return expect(/- 500/.test(t) && /\+ 650 euro pagabili entro il 5\./.test(t) && /_confronto\.pdf$/.test(n), `resoconto: ${sum.trim()}`);
    });
    await tool("crea-modulo-pdf", [files.a], async (p) => {
      await drag(p, [0.1, 0.05], [0.5, 0.09]);
      await p.click('input[value="check"] + span'); const [x, y] = await onStage(p, 0.1, 0.13); await p.mouse.click(x, y);
      await p.click('input[value="select"] + span'); await drag(p, [0.5, 0.12], [0.8, 0.15]);
      await p.fill("#fm-opts", "Bari\nRoma"); await p.dispatchEvent("#fm-opts", "input");
    }, async (b, p, n) => {
      const f = (await PDFDocument.load(b)).getForm();
      const names = f.getFields().map((x) => x.getName()).sort().join(",");
      return expect(names === "Campo 1,Casella 1,Menu 1" && f.getDropdown("Menu 1").getOptions().join() === "Bari,Roma" && /_modulo\.pdf$/.test(n), `campi ${names}`);
    });
    // Crea modulo, advanced fields: number with range, codice fiscale, formula and sum, choices, signature field.
    let formPdf;
    const tapAt = async (p, fx, fy) => { const [x, y] = await onStage(p, fx, fy); await p.mouse.click(x, y); };
    const fmType = (p, t) => p.click(`input[name="fmtype"][value="${t}"] + span`);
    await tool("crea-modulo-pdf", [files.a], async (p) => {
      await tapAt(p, 0.3, 0.1); await p.fill("#fm-name", "Quantità"); await p.dispatchEvent("#fm-name", "change"); await p.selectOption("#fm-kind", "number"); await p.fill("#fm-min", "1"); await p.fill("#fm-max", "99"); await p.dispatchEvent("#fm-max", "input");
      await tapAt(p, 0.3, 0.15); await p.fill("#fm-name", "Prezzo"); await p.dispatchEvent("#fm-name", "change"); await p.selectOption("#fm-kind", "eur");
      await tapAt(p, 0.3, 0.2); await p.fill("#fm-name", "CF"); await p.dispatchEvent("#fm-name", "change"); await p.selectOption("#fm-kind", "cf");
      await fmType(p, "calc"); await tapAt(p, 0.3, 0.25); await p.fill("#fm-name", "Totale"); await p.dispatchEvent("#fm-name", "change"); await p.selectOption("#fm-op", "formula");
      await p.click('#fm-chips button[data-name="Quantità"]'); await p.fill("#fm-formula", (await p.inputValue("#fm-formula")) + " × "); await p.click('#fm-chips button[data-name="Prezzo"]'); await p.selectOption("#fm-cfmt", "eur");
      await tapAt(p, 0.3, 0.3); await p.fill("#fm-name", "Con IVA"); await p.dispatchEvent("#fm-name", "change"); await p.locator("#fm-src label", { hasText: "Totale" }).locator("input").check(); await p.locator("#fm-src label", { hasText: "Prezzo" }).locator("input").check();
      await fmType(p, "radio"); await tapAt(p, 0.1, 0.4); await tapAt(p, 0.3, 0.4); await p.fill("#fm-val", "Sì"); await p.dispatchEvent("#fm-val", "input"); await p.check("#fm-req");
      await fmType(p, "sig"); await tapAt(p, 0.5, 0.6); await p.check("#fm-lock");
      // A formula that refers to itself in a circle is refused.
      await fmType(p, "calc"); await tapAt(p, 0.7, 0.1); await p.fill("#fm-name", "A"); await p.dispatchEvent("#fm-name", "change"); await p.selectOption("#fm-op", "formula"); await p.fill("#fm-formula", "[B] + 1");
      await tapAt(p, 0.7, 0.15); await p.fill("#fm-name", "B"); await p.dispatchEvent("#fm-name", "change"); await p.selectOption("#fm-op", "formula"); await p.fill("#fm-formula", "[A] + 1");
      const st = await p.textContent(".actionbar .status"), off = await p.isDisabled('[data-act="run"]');
      if (!/girano in tondo/.test(st) || !off) throw new Error("ciclo non segnalato: " + st);
      for (let k = 0; k < 2; k++) await p.locator(".bx.fm-calc").last().locator(".x").evaluate((b) => b.click());
    }, async (b, p, n) => {
      formPdf = b;
      const d = await PDFDocument.load(b), f = d.getForm();
      const js = (name, k) => f.getField(name).acroField.dict.lookup(PDFName.of("AA")).lookup(PDFName.of(k)).lookup(PDFName.of("JS")).decodeText();
      const co = f.acroForm.dict.lookup(PDFName.of("CO"), PDFArray).asArray().map((r) => d.context.lookup(r).get(PDFName.of("T")).decodeText());
      const radio = f.getRadioGroup("Scelta 1"), sig = f.getFields().find((x) => x.constructor.name === "PDFSignature");
      // The PDF's own scripts, run in a sandbox with stand-ins for Acrobat's functions.
      const vm = require("vm");
      const vals = { "Quantità": "3", Prezzo: "10.5" };
      const sb = { AFMakeNumber: (s) => { const x = parseFloat(String(s).replace(",", ".")); return isNaN(x) ? null : x; }, app: { alert: (m) => (sb.said = m) }, doc: { getField: (k) => (k in vals ? { value: vals[k] } : null) } };
      const runJs = (code, event) => { sb.event = event; vm.runInNewContext(`(function(){${code}}).call(doc)`, sb); return event; };
      const tot = runJs(js("Totale", "C"), { value: "" }).value, bad = runJs(js("CF", "V"), { value: "RSSMRA85T10A562X", rc: true }), good = runJs(js("CF", "V"), { value: "RSSMRA85T10A562S", rc: true });
      return expect(tot === 31.5 && !bad.rc && /codice fiscale/.test(sb.said) && good.rc && co.join() === "Totale,Con IVA" && /AFRange_Validate\(true, 1, true, 99\)/.test(js("Quantità", "V")) && /AFSimple_Calculate\("SUM", new Array\("Totale", "Prezzo"\)\)/.test(js("Con IVA", "C"))
        && radio.getOptions().join() === "Opzione 1,Sì" && radio.isRequired() && sig && sig.acroField.dict.has(PDFName.of("Lock")) && f.getTextField("Totale").isReadOnly() && !f.getFields().some((x) => /^[AB]$/.test(x.getName())),
        `formula ${tot}, codice fiscale controllato, ordine di calcolo ${co.join(" → ")}, scelta con 2 opzioni, campo firma con blocco`);
    });
    if (formPdf) {
      await tool("compila-moduli-pdf", [{ name: "ordine.pdf", mimeType: "application/pdf", buffer: formPdf }], async (p) => {
        const id = (name) => p.$eval(".fields", (f, n) => [...f.querySelectorAll("label")].find((x) => x.textContent.replace("*", "").trim() === n).getAttribute("for"), name);
        const q = await id("Quantità"), pr = await id("Prezzo"), cf = await id("CF"), tot = await id("Totale"), iva = await id("Con IVA");
        await p.fill("#" + q, "150"); await p.dispatchEvent("#" + q, "change");
        const e1 = await p.textContent(`#${q}-e`), off = await p.isDisabled('[data-act="run"]');
        await p.fill("#" + q, "3"); await p.dispatchEvent("#" + q, "change");
        await p.fill("#" + pr, "1.234,5"); await p.dispatchEvent("#" + pr, "change");
        await p.fill("#" + cf, "RSSMRA85T10A562X"); await p.dispatchEvent("#" + cf, "change");
        const e2 = await p.textContent(`#${cf}-e`);
        await p.fill("#" + cf, "RSSMRA85T10A562S"); await p.dispatchEvent("#" + cf, "change");
        const shown = [await p.inputValue("#" + tot), await p.inputValue("#" + iva)];
        if (!/fra 1 e 99/.test(e1) || !off || !/codice fiscale/.test(e2) || shown.join("|") !== "3.703,50 €|4.938,00") throw new Error(`controlli/calcoli: ${e1} ${off} ${e2} ${shown}`);
        await p.click('.seg input[value="Sì"] + span');
        await p.click('.ff-sig input[value="hand"] + span'); await p.click('.ff-sig input[value="type"] + span'); await p.fill(".ff-sig [data-sigtext]", "Anna Bianchi");
      }, async (b, p, n) => {
        const d = await PDFDocument.load(b), f = d.getForm();
        const t = (k) => f.getTextField(k).getText();
        const annots = d.getPage(0).node.Annots().asArray().map((r) => d.context.lookup(r));
        const { execFileSync } = require("child_process");
        const poppler = execFileSync("pdftocairo", ["-png", "-r", "20", "-singlefile", "-", "-"], { input: b, stdio: ["pipe", "pipe", "pipe"] }) && "ok";
        return expect(t("Quantità") === "3" && t("Prezzo") === "1234.5" && t("Totale") === "3703.5" && t("Con IVA") === "4938" && t("CF") === "RSSMRA85T10A562S" && f.getRadioGroup("Scelta 1").getSelected() === "Sì"
          && !f.getFields().some((x) => x.constructor.name === "PDFSignature") && annots.every(Boolean) && imageCount(d, 0) === 1 && poppler,
          "valori controllati, totali 3703.5 e 4938, scelta «Sì», firma a mano sulla pagina");
      });
    }
    // The new form panels and messages in English.
    {
      const IT = /\b(Campo|Casella|Obbligatorio|Tocca|Scelta|Calcolo|Firma|firma|Valore|gruppo|Operazione|Somma|Formato|Decimali|Minimo|Massimo|facoltativ[ao]|Testo|calcoli|controlli|Numero|Importo|Calcolato|Lascia|Disegna|Scrivi|Correggi|campi)\b/;
      const bad = [];
      const page = await ctx.newPage();
      await page.goto(`${base}/strumento/en/create-pdf-form/`);
      await page.setInputFiles("#file-input", files.a);
      await page.waitForSelector("#stage canvas"); await page.$eval("#stage", (el) => el.scrollIntoView({ block: "start" }));
      const side = () => page.$eval(".side", (e) => e.innerText);
      await tapAt(page, 0.3, 0.1); await page.selectOption("#fm-kind", "number"); bad.push(await side());
      await fmType(page, "calc"); await tapAt(page, 0.3, 0.2); bad.push(await side()); await page.selectOption("#fm-op", "formula"); await page.fill("#fm-formula", "[Field 1] *"); bad.push(await side(), await page.textContent(".actionbar .status"));
      await page.fill("#fm-formula", "[Field 1] * 2");
      await fmType(page, "radio"); await tapAt(page, 0.1, 0.4); bad.push(await side(), await page.textContent(".actionbar .status")); await tapAt(page, 0.3, 0.4);
      await fmType(page, "sig"); await tapAt(page, 0.5, 0.6); bad.push(await side());
      await page.click('[data-act="run"]');
      await page.waitForSelector(".result:not([hidden])");
      const [dl] = await Promise.all([page.waitForEvent("download"), page.click(".result .main-actions .btn.primary")]);
      const enForm = fs.readFileSync(await dl.path());
      await page.goto(`${base}/strumento/en/fill-pdf-forms/`);
      await page.setInputFiles("#file-input", { name: "form.pdf", mimeType: "application/pdf", buffer: enForm });
      await page.waitForSelector(".fields");
      const fid = await page.$eval(".fields", (f) => [...f.querySelectorAll("label")].find((x) => x.textContent.trim() === "Field 1").getAttribute("for"));
      await page.fill("#" + fid, "abc"); await page.dispatchEvent("#" + fid, "change");
      await page.click('.ff-sig input[value="hand"] + span');
      bad.push(await page.$eval("#app", (a) => a.innerText));
      await page.close();
      const left = bad.join("\n").split("\n").filter((l) => IT.test(l));
      results.push([left.length ? "ERR" : "OK ", "moduli in inglese", left.length ? left.slice(0, 4).join(" | ") : "pannelli di Crea modulo e controlli di Compila moduli tradotti"]);
    }
    // A digitally signed PDF: the tools that change it warn that the signature won't be valid any more.
    {
      const d = await PDFDocument.create(); d.addPage([595, 842]);
      d.context.register(d.context.obj({ Type: "Sig", Filter: "Adobe.PPKLite", ByteRange: [0, 10, 20, 30], Contents: PDFString.of("00") }));
      const signedPdf = { name: "firmato.pdf", mimeType: "application/pdf", buffer: Buffer.from(await d.save({ useObjectStreams: false })) };
      const seen = [];
      for (const slug of ["ruota-pdf", "compila-moduli-pdf", "pdf-in-jpg"]) {
        const page = await ctx.newPage();
        await page.goto(`${base}/strumento/${slug}/`);
        await page.setInputFiles("#file-input", signedPdf);
        await page.waitForTimeout(1500);
        seen.push(await page.isVisible(".notice.warn"));
        await page.close();
      }
      const page = await ctx.newPage();
      await page.goto(`${base}/strumento/ruota-pdf/`);
      await page.setInputFiles("#file-input", files.a);
      await page.waitForTimeout(1200);
      const plain = await page.isVisible(".notice.warn");
      await page.close();
      results.push([seen.join() === "true,true,false" && !plain ? "OK " : "ERR", "avviso PDF firmato", `ruota/compila/pdf-in-jpg ${seen.join("/")}, PDF non firmato ${plain}`]);
    }
    await tool("timbri-pdf", [files.a], async (p) => { await p.click('input[value="recv"] + span'); await p.waitForTimeout(300); const [x, y] = await onStage(p, 0.7, 0.2); await p.mouse.click(x, y); await p.check("#st-all"); }, async (b, p, n) => {
      const d = await PDFDocument.load(b); return expect([0, 1, 2].every((i) => imageCount(d, i) === 1) && /_timbrato\.pdf$/.test(n), "timbro «Ricevuto» con data su tutte le pagine");
    });
    await tool("sovrapponi-pdf", [files.a, files.b], async (p) => p.click('input[value="under"] + span'), async (b, p, n) => {
      const d = await PDFDocument.load(b);
      const xo = (i) => { const r = d.getPage(i).node.Resources().lookup(PDFName.of("XObject"), PDFDict); return r ? r.keys().length : 0; };
      return expect(d.getPageCount() === 3 && [0, 1, 2].every((i) => xo(i) >= 1) && /_sovrapposto\.pdf$/.test(n), "prima pagina sotto tutte le pagine");
    });
    const red = await mk("rosso.pdf", (d, f) => { const pg = d.addPage([595, 842]); pg.drawText("TESTO ROSSO DA STAMPARE", { x: 60, y: 700, size: 40, font: f, color: rgb(1, 0, 0) }); pg.drawRectangle({ x: 60, y: 300, width: 300, height: 200, color: rgb(1, 0, 0) }); pg.drawText("SCRITTA DOPO", { x: 60, y: 200, size: 30, font: f, color: rgb(1, 0, 0) }); pg.drawRectangle({ x: 400, y: 300, width: 100, height: 100, color: rgb(1, 0, 0) }); });
    const redPixels = (pdf) => {
      const tmp = path.join(OUT, "red-check");
      fs.writeFileSync(tmp + ".pdf", pdf);
      execFileSync("pdftocairo", ["-png", "-r", "40", "-singlefile", tmp + ".pdf", tmp]);
      const py = `from PIL import Image\nimport sys\nim=Image.open(sys.argv[1]).convert('RGB')\nw,h=im.size;px=im.load()\ndef red(y0,y1):\n return sum(1 for y in range(y0,y1) for x in range(w) if px[x,y][0]>200 and px[x,y][1]<90)\nprint(red(0,int(h*0.25)), red(int(h*0.35),int(h*0.7)), red(int(h*0.72),int(h*0.8)))`;
      return execFileSync("python3", ["-c", py, tmp + ".png"]).toString().trim().split(" ").map(Number);
    };
    await tool("colore-testo-pdf", [red], null, async (b, p, n) => {
      const [t1, shapes, t2] = redPixels(b), [b1] = redPixels(red.buffer);
      return expect(b1 > 50 && t1 === 0 && t2 === 0 && shapes > 500 && /_testo-nero\.pdf$/.test(n), `testo nero, riquadri ancora rossi (${shapes} px)`);
    });
    const layered = await (async () => {
      const d = await PDFDocument.create(); const f = await d.embedFont(StandardFonts.Helvetica); const pg = d.addPage([595, 842]);
      const C = d.context;
      const g1 = C.register(C.obj({ Type: "OCG", Name: PDFString.of("Quote") })), g2 = C.register(C.obj({ Type: "OCG", Name: PDFString.of("Arredi") }));
      d.catalog.set(PDFName.of("OCProperties"), C.obj({ OCGs: [g1, g2], D: { Order: [g1, g2], ON: [g1, g2], OFF: [] } }));
      pg.node.Resources().set(PDFName.of("Properties"), C.obj({ oc1: g1, oc2: g2 }));
      pg.node.Resources().set(PDFName.of("Font"), C.obj({ F1: f.ref }));
      const s = `/OC /oc1 BDC BT /F1 24 Tf 60 700 Td (Quote visibili) Tj ET EMC /OC /oc2 BDC BT /F1 24 Tf 60 600 Td (Arredi nascosti) Tj ET EMC BT /F1 18 Tf 60 500 Td (Sempre presente) Tj ET`;
      pg.node.set(PDFName.of("Contents"), C.register(C.stream(s)));
      return { name: "planimetria.pdf", mimeType: "application/pdf", buffer: Buffer.from(await d.save()) };
    })();
    await tool("livelli-pdf", [layered], async (p) => { await p.waitForSelector("[data-d]"); await p.check('[data-d="1"]'); }, async (b, p, n) => {
      const t = txt(b); const d = await PDFDocument.load(b);
      const ocgs = d.catalog.lookup(PDFName.of("OCProperties")).lookup(PDFName.of("OCGs"));
      return expect(/Quote visibili/.test(t) && /Sempre presente/.test(t) && !/Arredi/.test(t) && ocgs.size() === 1 && /_livelli\.pdf$/.test(n), "livello «Arredi» eliminato con il suo testo");
    });
    await tool("linearizza-pdf", [files.big], null, async (b, p, n) => {
      const info = execFileSync("pdfinfo", ["-"], { input: b }).toString();
      return expect(/Optimized:\s+yes/.test(info) && (await pages(b)) === 6 && /_web\.pdf$/.test(n), "PDF linearizzato (Optimized: yes)");
    });
    await tool("pdf-in-excel", [L4.table], async (p) => p.click('input[value="json"] + span'), async (b, p, n) => {
      const j = JSON.parse(b.toString("utf8"));
      return expect(n.endsWith("_tabelle.json") && JSON.stringify(j).includes("1234.56") && j[0].pagina === 1, "tabelle in JSON");
    });
    await tool("pdf-in-excel", [L4.table], async (p) => p.click('input[value="md"] + span'), async (b, p, n) => {
      const t = b.toString("utf8");
      return expect(n.endsWith("_tabelle.md") && /\| 01\/12\/2026 \| Bonifico ricevuto \| 1\.?234,56 \|/.test(t) && /\| --- \|/.test(t), "tabelle in Markdown");
    });
    Object.assign(L6, { pii, cmpA, cmpB, layered, red });
  }

  // Firma: draw on the pad, use it, place on the page.
  await tool("firma-pdf", [files.a], async (p) => {
    const pad = await p.$("#pad"); const bb = await pad.boundingBox();
    await p.mouse.move(bb.x + 20, bb.y + 100); await p.mouse.down();
    for (let i = 0; i < 12; i++) await p.mouse.move(bb.x + 30 + i * 18, bb.y + 60 + (i % 2) * 60, { steps: 3 });
    await p.mouse.up();
    await p.click("#use");
    await p.$eval("#stage", (el) => el.scrollIntoView({ block: "start" }));
    const st = await (await p.$("#stage canvas")).boundingBox();
    await p.mouse.click(st.x + st.width * 0.6, st.y + st.height * 0.3);
    // drag it a little, then make it bigger
    await p.mouse.move(st.x + st.width * 0.6, st.y + st.height * 0.3); await p.mouse.down(); await p.mouse.move(st.x + st.width * 0.5, st.y + st.height * 0.35, { steps: 5 }); await p.mouse.up();
    await p.fill("#sigsize", "40"); await p.dispatchEvent("#sigsize", "input");
  }, async (b) => expect((await pages(b)) === 3 && b.length > files.a.buffer.length, "firma applicata"));

  // Home renders and links
  const home = await ctx.newPage();
  home.on("pageerror", (e) => errors.push(`home: ${e.message}`));
  await home.goto(base + "/");
  const cards = await home.$$eval(".acc .card", (c) => c.length);
  const listed = await home.evaluate(() => window.PDFACILE.tools.filter((t) => t.home !== false).length);
  const popular = await home.$$eval(".popular .card", (c) => c.length);
  results.push([cards === listed && popular === 11 ? "OK " : "ERR", "home", `${cards} strumenti nelle categorie, ${popular} più usati`]);
  // Search: accents ignored, keywords and variants found, the catalogue hidden while searching.
  await home.fill("#tool-search", "unire");
  const hits = await home.$$eval("#search-results .card h3", (h) => h.map((x) => x.textContent));
  const hidden = await home.$eval("#catalog", (c) => c.hidden);
  await home.fill("#tool-search", "qualcosachenonce");
  const none = await home.$eval("#search-results", (r) => r.textContent.includes("Nessuno strumento"));
  await home.fill("#tool-search", "");
  const back = await home.$eval("#catalog", (c) => !c.hidden);
  results.push([hits[0] === "Unisci PDF" && hidden && none && back ? "OK " : "ERR", "ricerca in home", `«unire» → ${hits.join(", ")}; nessun risultato gestito ${none}; catalogo ripristinato ${back}`]);
  // Phone: categories closed, one opens on tap; «Mostra tutti» reveals the rest.
  {
    const m = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await m.route(/googlesyndication|googlefc|doubleclick|adtrafficquality/, (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: "" }));
    const ph = await m.newPage();
    ph.on("pageerror", (e) => errors.push(`home telefono: ${e.message}`));
    await ph.goto(base + "/");
    const closed = await ph.$$eval(".acc", (a) => a.filter((x) => x.classList.contains("closed")).length);
    const total = await ph.$$eval(".acc", (a) => a.length);
    await ph.click("#organizza .acc-btn");
    const open = await ph.$eval("#organizza", (s) => !s.classList.contains("closed") && s.querySelector(".card").offsetHeight > 0);
    await ph.goto(base + "/#ottimizza");
    const fromHash = await ph.$eval("#ottimizza", (s) => !s.classList.contains("closed"));
    results.push([closed === total && open && fromHash ? "OK " : "ERR", "home sul telefono", `${closed}/${total} categorie chiuse, apertura al tocco ${open}, aperta dall'indirizzo ${fromHash}`]);
    await m.close();
  }
  await home.screenshot({ path: path.join(OUT, "home.png"), fullPage: true });
  await home.close();

  // Advertising: nothing shown or loaded until configured; with a client id the slots fill in, never in the work area.
  {
    const page = await ctx.newPage();
    const google = [];
    await page.route(/googlesyndication|googlefc|doubleclick/, (r) => { google.push(r.request().url()); r.fulfill({ status: 200, contentType: "text/javascript", body: "" }); });
    // Real configuration: the ad units in ads-config.js are used.
    await page.goto(base + "/unisci-pdf/");
    const real = await page.evaluate(() => [...document.querySelectorAll("ins.adsbygoogle")].map((e) => e.dataset.adClient + ":" + e.dataset.adSlot));
    const cfg = await page.evaluate(() => window.PDFACILE_ADS);
    results.push([real.length === 1 && real[0] === `${cfg.client}:${cfg.slots.tool}` ? "OK " : (cfg.client ? "ERR" : "OK "), "pubblicità configurata", real.join(", ") || "nessuna configurazione"]);
    google.length = 0;
    // Empty configuration: nothing shown, nothing loaded.
    const empty = await ctx.newPage();
    await empty.addInitScript(() => { window.PDFACILE_ADS = { client: "", slots: {} }; });
    await empty.route(/googlesyndication|googlefc|doubleclick/, (r) => { google.push(r.request().url()); r.fulfill({ status: 200, contentType: "text/javascript", body: "" }); });
    await empty.goto(base + "/unisci-pdf/");
    const visible = await empty.$$eval("ins.adsbygoogle", (els) => els.length);
    await empty.close();
    results.push([visible === 0 && google.length === 0 ? "OK " : "ERR", "pubblicità spenta", `${visible} annunci inseriti, ${google.length} richieste a Google`]);
    await page.addInitScript(() => { window.PDFACILE_ADS = { client: "ca-pub-1234567890123456", slots: { home: "111", tool: "222", side: "444" } }; });
    await page.goto(base + "/");
    const homeAds = await page.$$eval("ins.adsbygoogle", (e) => e.length);
    const cookie = await page.$eval("#cookie-settings", (e) => !e.hidden);
    results.push([homeAds === 1 && google.length > 0 && cookie ? "OK " : "ERR", "pubblicità attiva", `home ${homeAds}, script Google ${google.length ? "caricato" : "no"}, link cookie ${cookie}`]);
    await page.close();
  }

  // Isolated work area: on a tool page the tool runs in a frame from another origin, out of reach of the page's scripts.
  {
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(`riquadro: ${e.message}`));
    await page.addInitScript((o) => { window.PDFACILE_FRAME_ORIGIN = o; window.PDFACILE_ADS = { client: "ca-pub-1234567890123456", slots: { home: "111", tool: "222", side: "444" } }; }, frameBase);
    const fromFrame = [];
    page.on("request", (r) => { if (r.frame() !== page.mainFrame() && !r.url().startsWith(frameBase)) fromFrame.push(r.url()); });
    await page.setViewportSize({ width: 1280, height: 560 });
    await page.goto(base + "/organizza-pdf/");
    const frameEl = await page.waitForSelector("#tool-frame");
    const frame = await frameEl.contentFrame();
    await frame.waitForSelector("#file-input", { state: "attached" });
    const src = await frameEl.getAttribute("src");
    // The page's scripts (ads included) cannot see into the frame.
    const reach = await page.evaluate(() => { try { const d = document.getElementById("tool-frame").contentDocument; return d ? "documento accessibile" : "nessun accesso"; } catch (e) { return "nessun accesso"; } });
    await frame.setInputFiles("#file-input", files.big);
    await frame.waitForSelector('[data-act="run"]:not([disabled])', { timeout: 15000 });
    await page.waitForTimeout(500);
    const h = Math.round((await frameEl.boundingBox()).height);
    // The action bar stays on screen although the frame is taller than the window.
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    const bar = await (await frame.$(".actionbar")).boundingBox();
    const frameBottom = (await frameEl.boundingBox()).y + h;
    const barVisible = frameBottom > 560 && bar && bar.y + bar.height <= 560 + 1 && bar.y > 0;
    const pageAds = await page.$$eval("ins.adsbygoogle", (e) => e.map((x) => x.dataset.adSlot).join(","));
    const frameAds = await frame.$$eval("ins.adsbygoogle, script[src*='google']", (e) => e.length);
    results.push([src.startsWith(frameBase) && reach === "nessun accesso" && h > 300 && barVisible && pageAds === "222" && frameAds === 0 ? "OK " : "ERR", "riquadro isolato",
      `origine ${new URL(src).host}, pagina→riquadro: ${reach}, altezza ${h}px, barra azioni ${barVisible ? "visibile" : "fuori schermo"}, annunci pagina ${pageAds || "nessuno"}, nel riquadro ${frameAds}`]);
    // Run, download from inside the frame, then "Continue with" another tool.
    await frame.click('[data-act="run"]');
    await frame.waitForSelector(".result:not([hidden])", { timeout: 30000 });
    const [dl] = await Promise.all([page.waitForEvent("download"), frame.click(".result .main-actions .btn.primary")]);
    const dlOk = (await pages(fs.readFileSync(await dl.path()))) === 6;
    await Promise.all([page.waitForURL(/\/comprimi-pdf\/$/), frame.click('.chip:has-text("Comprimi PDF")')]);
    const next = await (await page.waitForSelector("#tool-frame")).contentFrame();
    const handed = await next.waitForSelector(".work:not([hidden])", { timeout: 15000 }).then(() => true).catch(() => false);
    // A file shared from another app lands on the site's own storage: the page hands it to the frame and deletes it.
    await page.goto(base + "/");
    await page.evaluate(async () => { await window.PDFACILE_CORE.Handoff.put([new File(["%PDF-1.4"], "condiviso.pdf", { type: "application/pdf" })]); });
    await page.goto(base + "/firma-pdf/");
    const shared = await (await page.waitForSelector("#tool-frame")).contentFrame();
    const got = await shared.waitForSelector(".work:not([hidden]), .notice.error:not([hidden])", { timeout: 15000 }).then(() => true).catch(() => false);
    const left = await page.evaluate(() => window.PDFACILE_CORE.Handoff.peek().then((l) => (l ? l.length : 0)));
    results.push([dlOk && handed && got && left === 0 && !fromFrame.length ? "OK " : "ERR", "riquadro: scarica, continua, condividi",
      `download ${dlOk ? "ok" : "no"}, «Continua con» ${handed ? "ok" : "no"}, file condiviso ${got ? "passato al riquadro" : "perso"}, rimasto nel sito ${left}, richieste esterne dal riquadro ${fromFrame.length}`]);
    // Browsers that ignore downloads from the frame (Firefox: no navigator.userAgentData) save through a tab of the tools site.
    const ff = await ctx.newPage();
    await ff.addInitScript((o) => { window.PDFACILE_FRAME_ORIGIN = o; Object.defineProperty(Navigator.prototype, "userAgentData", { get: () => undefined }); }, frameBase);
    await ff.goto(base + "/ruota-pdf/");
    const ffFrame = await (await ff.waitForSelector("#tool-frame")).contentFrame();
    await ffFrame.setInputFiles("#file-input", files.a);
    await ffFrame.click('[data-r="90"]');
    await ffFrame.click('[data-act="run"]');
    await ffFrame.waitForSelector(".result:not([hidden])", { timeout: 30000 });
    const tabDl = new Promise((r) => ctx.once("page", (p) => p.once("download", (d) => r([p, d]))));
    const [popup] = await Promise.all([ff.waitForEvent("popup"), ffFrame.click(".result .main-actions .btn.primary")]);
    const [tab, tdl] = await Promise.race([tabDl, new Promise((r) => setTimeout(() => r([null, null]), 15000))]);
    const tabOk = tab && tdl && (await pages(fs.readFileSync(await tdl.path()))) === 3 && popup.url().startsWith(frameBase + "/strumento/scarica/");
    const tabText = tab ? await tab.$eval("#title", (e) => e.textContent) : "";
    results.push([tabOk && tabText === "Download avviato" ? "OK " : "ERR", "download in una scheda (Firefox)", `scheda ${popup.url().replace(frameBase, "")}, file ${tdl ? tdl.suggestedFilename() : "nessuno"}, «${tabText}»`]);
    await ff.close();
    // The work area's security policy forbids any connection to another site.
    await page.goto(frameBase + "/strumento/comprimi-pdf/");
    const blocked = await page.evaluate((u) => fetch(u + "/robots.txt").then(() => "inviata", () => "bloccata"), base);
    results.push([blocked === "bloccata" ? "OK " : "ERR", "riquadro: nessuna connessione esterna", `richiesta verso un altro sito ${blocked}`]);
    await page.close();
  }

  // SEO pages: guides, breadcrumbs, social image, reserved ad space (no layout shift).
  {
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(`seo: ${e.message}`));
    await page.route(/googlesyndication|googlefc|doubleclick/, (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: "" }));
    await page.goto(base + "/guide/");
    const guides = await page.$$eval(".guide-card", (e) => e.map((a) => a.getAttribute("href")));
    let broken = [];
    for (const g of guides) {
      await page.goto(base + g);
      const ok = await page.$eval("article.guide h1", (h) => h.textContent.length > 10).catch(() => false);
      const toolLinks = await page.$$eval("article.guide a[href^='/']", (a) => a.length);
      if (!ok || !toolLinks) broken.push(g);
    }
    results.push([guides.length === (require("vm").runInNewContext(fs.readFileSync(path.join(PUB, "assets/js/guides.js"), "utf8") + ";window.PDFACILE_GUIDES.length", { window: {} })) && !broken.length ? "OK " : "ERR", "guide", `${guides.length} guide${broken.length ? ", problemi: " + broken.join(" ") : ", tutte con link agli strumenti"}`]);
    await page.goto(base + "/comprimi-pdf/");
    const crumbs = await page.$$eval(".crumbs li", (l) => l.map((x) => x.textContent.trim()).join(" › "));
    const ld = await page.$$eval('script[type="application/ld+json"]', (s) => s.map((x) => x.textContent).join(""));
    const og = await page.$eval('meta[property="og:image"]', (m) => m.content);
    const about = await page.$eval(".about", (a) => a.textContent.split(/\s+/).length).catch(() => 0);
    results.push([crumbs === "Home › Ottimizza e ripara › Comprimi PDF" && ld.includes("BreadcrumbList") && og.endsWith("/og/comprimi-pdf.png") && about > 120 ? "OK " : "ERR", "SEO pagina strumento", `${crumbs} · og ${og.split("/").pop()} · testo ${about} parole`]);
    // Until Google delivers an ad the slot stays folded (no empty labelled box) but keeps its width, after the page text.
    const adBox = await page.$eval(".ad-tool", (a) => [a.hidden, Math.round(a.getBoundingClientRect().height), Math.round(a.getBoundingClientRect().width), !!(a.previousElementSibling && a.previousElementSibling.matches("section.content"))]).catch(() => null);
    results.push([adBox && !adBox[0] && adBox[1] === 0 && adBox[2] > 200 && adBox[3] ? "OK " : "ERR", "spazio annuncio chiuso finché vuoto", adBox ? `${adBox[1]} px di altezza, ${adBox[2]} px di larghezza, ${adBox[3] ? "dopo il testo" : "NON dopo il testo"}` : "assente"]);
    await page.close();
  }

  // English version: every tool used end to end, looking for Italian left in the interface.
  {
    const vm = require("vm");
    const box = { window: {} };
    vm.createContext(box);
    vm.runInContext(fs.readFileSync(path.join(PUB, "assets/js/meta.en.js"), "utf8"), box);
    const EN = box.window.PDFACILE_EN.tools;
    const ITALIAN = /\b(Scegli|pagina|pagine|Trascina|Aggiungi|Scarica|Ricomincia|Anteprima|Impaginazione|Qualità|Riconoscimento|firma|Annulla|Salva|Ripristina|Tutte|Nessuna|Leggera|Opzioni|immagini|Carica|Dimensione|Margini|Carattere|Pronto|Fatto|Continua|parole|Testo|Formato|Lingua|Posizione|Trasparenza|Inclinazione|Blocca|Stampare|Ripeti|Mostra|oppure|Elimina|Ruota|Tocca|Usa|Disegna|Cancella|Fronte|Retro|fogli|foglio|vuote|vuota|Inverti|Dividi|Opuscolo|Rilegatura|Orientamento|Margine|Bordo|Riconosci|Separatore|righe|colonne|Allegati|allegati|allegato|Tabelle|intestata|Sotto|Sopra|Nessun|Sovrapposizione|Raddrizza|inclinate|Estrai|Ripara|Permessi|Stampa|Copiare|Modificare|Compilare|Numeri|Virgola|immagine|Conversione|caratteri|Commenti|Campi|Metadati|Miniature|Togli|Direzione|Linea|Spazio|Impaginazione|Anteprima|Ingrandisci|Ignora|facoltativ[ao]|Oscura|oscurare|Cerca|Timbro|Livell[oi]|Sovrapponi|Evidenzia|Freccia|Campo|Casella|Obbligatorio|Modifiche|versione|Scambia|Colore)\b/;
    const inputs = {
      "unisci-pdf": [files.a, files.b], "jpg-in-pdf": [files.img], "heic-in-pdf": [heic], "heic-in-jpg": [heic],
      "compila-moduli-pdf": [files.form], "ocr-pdf": [{ name: "scan.png", mimeType: "image/png", buffer: fx("scansione.png") }], "testo-in-pdf": [],
      "fronte-retro-pdf": [files.big], "elimina-pagine": [files.big], "inverti-pagine": [files.big], "piu-pagine-per-foglio": [files.big], "opuscolo-pdf": [files.big], "numerazione-bates": [files.a, files.b], "segnalibri-pdf": [files.big], "crea-indice-pdf": [files.big], "etichette-pagina": [files.big], "rimuovi-pagine-vuote": [withBlank],
      "raddrizza-pdf": [L4.skewed], "pdf-in-excel": [L4.table], "pdf-in-csv": [L4.table], "estrai-immagini-pdf": [L4.withImages], "estrai-allegati-pdf": [L4.attached || files.a],
      "rimuovi-annotazioni-pdf": [files.form], "markdown-in-pdf": [], "csv-in-pdf": [{ name: "list.csv", mimeType: "text/csv", buffer: Buffer.from("Name,City,Amount\nAnna,Leeds,12.50\nBen,York,3.20\n") }],
      "png-in-pdf": [files.img], "webp-in-pdf": [L4.webp], "svg-in-pdf": [L4.svg],
      "oscura-pdf": [L6.pii], "confronta-pdf": [L6.cmpA, L6.cmpB], "sovrapponi-pdf": [files.a, files.b], "livelli-pdf": [L6.layered], "colore-testo-pdf": [L6.red],
    };
    const setups = {
      "estrai-pagine": async (p) => { await p.fill("#pick", "1-2"); await p.dispatchEvent("#pick", "input"); },
      "testo-in-pdf": async (p) => { await p.fill("#txt", "Hello world, this is a test."); await p.dispatchEvent("#txt", "input"); },
      "proteggi-pdf": async (p) => { await p.fill("#pw1", "secret1"); await p.fill("#pw2", "secret1"); await p.dispatchEvent("#pw2", "input"); },
      "ruota-pdf": async (p) => p.click('[data-r="90"]'),
      "elimina-pagine": async (p) => p.locator(".thumb").nth(1).click(),
      "segnalibri-pdf": async (p) => p.locator(".thumb").nth(1).click(),
      "crea-indice-pdf": async (p) => { await p.locator(".thumb").nth(0).click(); await p.locator(".thumb").nth(2).click(); },
      "markdown-in-pdf": async (p) => { await p.fill("#md", "# Hello\n\nSome **bold** text."); await p.dispatchEvent("#md", "input"); },
      "rimuovi-annotazioni-pdf": async (p) => p.check('input[data-k="forms"]'),
      "carta-intestata-pdf": async (p) => { await p.setInputFiles("#lh-file", files.b); },
      "permessi-pdf": async (p) => p.uncheck("#pm-copy"),
      "allegati-pdf": async (p) => p.setInputFiles("#at-add", { name: "data.csv", mimeType: "text/csv", buffer: Buffer.from("a,b\n") }),
      "oscura-pdf": async (p) => { await p.click("#rd-search"); await p.waitForSelector(".rd-list li"); },
      "annota-pdf": async (p) => { await p.waitForSelector("#stage canvas"); await p.$eval("#stage", (el) => el.scrollIntoView({ block: "start" })); const st = await (await p.$("#stage canvas")).boundingBox(); await p.mouse.click(st.x + st.width * 0.4, st.y + st.height * 0.2); },
      "crea-modulo-pdf": async (p) => { await p.waitForSelector("#stage canvas"); await p.$eval("#stage", (el) => el.scrollIntoView({ block: "start" })); const st = await (await p.$("#stage canvas")).boundingBox(); await p.mouse.click(st.x + st.width * 0.4, st.y + st.height * 0.2); },
      "timbri-pdf": async (p) => { await p.waitForSelector("#stage canvas"); await p.$eval("#stage", (el) => el.scrollIntoView({ block: "start" })); const st = await (await p.$("#stage canvas")).boundingBox(); await p.mouse.click(st.x + st.width * 0.6, st.y + st.height * 0.2); },
      "livelli-pdf": async (p) => p.check('[data-d="1"]'),
      "firma-pdf": async (p) => { await p.click('input[value="type"] + span'); await p.fill("#sigtext", "Jane Smith"); await p.click("#use"); await p.waitForSelector("#sigprev:not([hidden])"); await p.$eval("#stage", (el) => el.scrollIntoView({ block: "start" })); const st = await (await p.$("#stage canvas")).boundingBox(); await p.mouse.click(st.x + st.width * 0.5, st.y + st.height * 0.3); },
    };
    const leftovers = [];
    let done = 0;
    for (const id of Object.keys(EN)) {
      const page = await ctx.newPage();
      page.on("pageerror", (e) => errors.push(`en ${id}: ${e.message}`));
      try {
        await page.goto(`${base}/strumento/en/${EN[id].slug}/`);
        if (id !== "testo-in-pdf" && id !== "markdown-in-pdf") await page.setInputFiles("#file-input", inputs[id] || [files.a]);
        if (id === "sblocca-pdf") await page.waitForSelector("#pw");
        if (setups[id]) { await page.waitForTimeout(400); await setups[id](page); }
        await page.waitForSelector('[data-act="run"]:not([disabled])', { timeout: 20000 });
        await page.waitForTimeout(500);
        const during = await page.$eval("#app", (a) => a.innerText);
        await page.click('[data-act="run"]');
        await page.waitForSelector(".result:not([hidden]), .notice.error:not([hidden])", { timeout: 60000 });
        const after = await page.$eval("#app", (a) => [...a.querySelectorAll(":scope > :not(.work)")].map((e) => e.innerText).join("\n"));
        const err = await page.$(".notice.error:not([hidden])");
        if (err) leftovers.push(`${id}: errore «${await err.innerText()}»`);
        for (const [when, text] of [["lavoro", during], ["risultato", after]]) {
          const bad = text.split("\n").filter((l) => ITALIAN.test(l) && !/\.(pdf|txt|docx|jpg|zip)\b/i.test(l));
          if (bad.length) leftovers.push(`${id} (${when}): ${bad.slice(0, 3).join(" | ")}`);
        }
        const names = await page.$$eval(".result .file span:first-child", (s) => s.map((x) => x.textContent));
        if (names.some((n) => /_(unito|diviso|estratto|organizzato|ruotato|compresso|firmato|numerato|filigrana|compilato|protetto|sbloccato|ricercabile|ridotto|con-vuote|invertito|fronte-retro|alternato|mezze-pagine|per-foglio|opuscolo|intestazione|segnalibri|con-indice|metadati|etichette|bianco-nero|sfondo|migliorato|effetto-scansione|ritagliato|senza-vuote|appiattito|raddrizzato|tabelle|carta-intestata|ridimensionato|lettera|immagine-|allegati|riparato|senza-annotazioni|sanitizzato|una-pagina|permessi|oscurato|annotato|confronto|modulo|timbrato|sovrapposto|testo-nero|livelli)/.test(n))) leftovers.push(`${id}: nome file italiano ${names.join(",")}`);
        done++;
      } catch (e) {
        leftovers.push(`${id}: ${e.message.split("\n")[0]}`);
      }
      await page.close();
    }
    results.push([leftovers.length ? "ERR" : "OK ", "versione inglese", leftovers.length ? `${done}/${Object.keys(EN).length} ok\n    ` + leftovers.join("\n    ") : `${done} strumenti usati in inglese, nessun testo italiano`]);
    // Language switch and hreflang
    const page = await ctx.newPage();
    await page.goto(`${base}/unisci-pdf/`);
    const sw = await page.$eval(".lang-switch", (a) => a.getAttribute("href"));
    await page.goto(base + sw);
    const h1 = await page.$eval("h1", (h) => h.textContent);
    const htmlLang = await page.$eval("html", (h) => h.lang);
    results.push([sw === "/en/merge-pdf/" && h1 === "Merge PDF" && htmlLang === "en" ? "OK " : "ERR", "selettore lingua", `${sw} → «${h1}» (lang=${htmlLang})`]);
    await page.close();
  }

  // Dedication (footer, logo note, signature example) in both languages
  {
    const page = await ctx.newPage();
    const out = [];
    for (const [url, foot, note] of [["/", "Dedicato a Cristiana", "per Cristiana"], ["/en/", "Dedicated to Cristiana", "for Cristiana"]]) {
      await page.goto(base + url);
      const f = await page.$eval(".dedication", (e) => e.textContent.trim());
      await page.hover(".logo");
      await page.waitForTimeout(400);
      const n = await page.$eval(".logo .dedica", (e) => [e.textContent.trim(), getComputedStyle(e).opacity]);
      out.push(f.startsWith(foot) && n[0].startsWith(note) && n[1] === "1");
    }
    await page.goto(base + "/strumento/en/sign-pdf/");
    await page.setInputFiles("#file-input", files.a);
    const ph = await page.waitForSelector("#sigtext", { state: "attached" }).then(() => page.$eval("#sigtext", (i) => i.placeholder));
    results.push([out.every(Boolean) && ph === "Cristiana" ? "OK " : "ERR", "dedica", `piè di pagina e logo IT/EN ${out.join("/")}, esempio firma «${ph}»`]);
    await page.close();
  }

  // Information pages linked from the footer, privacy opt-out, and the 404 page
  {
    const page = await ctx.newPage();
    const got = [];
    for (const start of ["/", "/en/"]) {
      await page.goto(base + start);
      const hrefs = await page.$$eval(".footer-links a[href^='/']", (a) => a.map((x) => x.getAttribute("href")));
      for (const h of hrefs) {
        const r = await page.goto(base + h);
        const h1 = await page.$eval("h1", (e) => e.textContent).catch(() => "");
        got.push(`${h}${r.status() === 200 && h1 ? "" : " ✗"}`);
      }
    }
    await page.goto(base + "/privacy/");
    const optout = await page.$$eval('a[href^="https://adssettings.google.com"]', (a) => a.length);
    await page.goto(base + "/contatti/");
    const mail = await page.$eval(".contact-mail a", (a) => a.getAttribute("href"));
    const nf = fs.readFileSync(path.join(PUB, "404.html"), "utf8");
    const ok = got.length === 12 && !got.some((x) => x.includes("✗")) && optout === 1 && mail === "mailto:info@facilepdf.it" && /noindex/.test(nf) && /Pagina non trovata/.test(nf);
    results.push([ok ? "OK " : "ERR", "pagine informative", `${got.length} link del piè di pagina funzionanti, opt-out pubblicità ${optout ? "sì" : "no"}, email ${mail}, 404 ${/noindex/.test(nf) ? "sì" : "no"}${got.some((x) => x.includes("✗")) ? " · " + got.join(" ") : ""}`]);
    await page.close();
  }

  // A normal page opened on the tools' address: no advertising code, and it goes back to facilepdf.it.
  {
    const c = await browser.newContext();
    const ads = [];
    await c.route("**/*", (route) => {
      const u = new URL(route.request().url());
      if (/googlesyndication|doubleclick|fundingchoices|google\.com/.test(u.hostname)) { if ((route.request().headers().referer || "").includes("strumenti.facilepdf.it")) ads.push(u.hostname); return route.abort(); }
      if (u.hostname !== "facilepdf.it" && u.hostname !== "strumenti.facilepdf.it") return route.abort();
      let p = decodeURIComponent(u.pathname);
      if (p.endsWith("/")) p += "index.html";
      const f = path.join(PUB, p);
      if (!f.startsWith(PUB) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: "" });
      route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || "application/octet-stream", body: fs.readFileSync(f) });
    });
    const page = await c.newPage();
    await page.goto("https://strumenti.facilepdf.it/unisci-pdf/?x=1");
    await page.waitForURL("https://facilepdf.it/**", { timeout: 10000 }).catch(() => {});
    const landed = page.url();
    await c.close();
    results.push([landed === "https://facilepdf.it/unisci-pdf/?x=1" && !ads.length ? "OK " : "ERR", "pagina sul dominio strumenti", `→ ${landed}, codice pubblicitario ${ads.length ? "caricato (" + ads.join(" ") + ")" : "non caricato"}`]);
  }

  for (const r of results) console.log(r.join("  "));
  if (errors.length) console.log("\nErrori JS:\n" + [...new Set(errors)].join("\n"));
  await browser.close();
  server.close();
  frameServer.close();
  process.exit(results.some((r) => r[0] === "ERR") || errors.length ? 1 : 0);
})();
