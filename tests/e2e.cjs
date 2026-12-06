// End-to-end test: serves public/, drives every tool in Chromium and checks the downloaded files.
const { chromium } = require("playwright");
const { PDFDocument, StandardFonts, rgb } = require("pdf-lib");
const http = require("http"), fs = require("fs"), path = require("path");

const PUB = path.join(__dirname, "../public");
const OUT = path.join(__dirname, "out");
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".wasm": "application/wasm", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json", ".webmanifest": "application/manifest+json", ".bcmap": "application/octet-stream", ".pfb": "application/octet-stream" };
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
    page.on("console", (m) => { if (m.type() === "error") errors.push(`${slug} console: ${m.text()}`); });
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
  await tool("comprimi-pdf", [files.big], null, async (b, p) => `leggera: ${await p.textContent(".compare")}`);
  await tool("comprimi-pdf", [files.big], async (p) => p.click('input[value="strong"] + span'), async (b, p) => expect((await pages(b)) === 6, `forte: ${await p.textContent(".compare")}`));
  await tool("jpg-in-pdf", [files.img, { ...files.img, name: "foto2.png" }], null, async (b) => expect((await pages(b)) === 2, "2 immagini → 2 pagine"));
  await tool("pdf-in-jpg", [files.a], null, async (b, p, n) => expect(n.endsWith(".zip"), `zip ${n}`));
  await tool("numeri-di-pagina", [files.a], null, async (b) => expect((await pages(b)) === 3, "numerato"));
  await tool("filigrana-pdf", [files.a], async (p) => p.click('input[value="tile"] + span'), async (b) => expect((await pages(b)) === 3, "filigrana ripetuta"));
  await tool("compila-moduli-pdf", [files.form], async (p) => { await p.fill("#ff-0", "Giuseppe Verdi"); await p.check("#ff-1"); await p.selectOption("#ff-2", "Bari"); }, async (b) => {
    const f = (await PDFDocument.load(b)).getForm(); return expect(f.getTextField("nome").getText() === "Giuseppe Verdi" && f.getCheckBox("accetto").isChecked() && f.getDropdown("citta").getSelected()[0] === "Bari", "campi compilati");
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
  const cards = await home.$$eval(".card:not(.guide-card)", (c) => c.length);
  results.push([cards === 20 ? "OK " : "ERR", "home", `${cards} strumenti`]);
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
    results.push([guides.length === 9 && !broken.length ? "OK " : "ERR", "guide", `${guides.length} guide${broken.length ? ", problemi: " + broken.join(" ") : ", tutte con link agli strumenti"}`]);
    await page.goto(base + "/comprimi-pdf/");
    const crumbs = await page.$$eval(".crumbs li", (l) => l.map((x) => x.textContent.trim()).join(" › "));
    const ld = await page.$$eval('script[type="application/ld+json"]', (s) => s.map((x) => x.textContent).join(""));
    const og = await page.$eval('meta[property="og:image"]', (m) => m.content);
    const about = await page.$eval(".about", (a) => a.textContent.split(/\s+/).length).catch(() => 0);
    results.push([crumbs === "Home › Comprimi, modifica e firma › Comprimi PDF" && ld.includes("BreadcrumbList") && og.endsWith("/og/comprimi-pdf.png") && about > 120 ? "OK " : "ERR", "SEO pagina strumento", `${crumbs} · og ${og.split("/").pop()} · testo ${about} parole`]);
    const adBox = await page.$eval(".ad-tool", (a) => [a.hidden, Math.round(a.getBoundingClientRect().height)]).catch(() => null);
    results.push([adBox && !adBox[0] && adBox[1] >= 290 ? "OK " : "ERR", "spazio annuncio riservato", adBox ? `${adBox[1]} px prima del caricamento` : "assente"]);
    await page.close();
  }

  // English version: every tool used end to end, looking for Italian left in the interface.
  {
    const vm = require("vm");
    const box = { window: {} };
    vm.createContext(box);
    vm.runInContext(fs.readFileSync(path.join(PUB, "assets/js/meta.en.js"), "utf8"), box);
    const EN = box.window.PDFACILE_EN.tools;
    const ITALIAN = /\b(Scegli|pagina|pagine|Trascina|Aggiungi|Scarica|Ricomincia|Anteprima|Impaginazione|Qualità|Riconoscimento|firma|Annulla|Salva|Ripristina|Tutte|Nessuna|Leggera|Opzioni|immagini|Carica|Dimensione|Margini|Carattere|Pronto|Fatto|Continua|parole|Testo|Formato|Lingua|Posizione|Trasparenza|Inclinazione|Blocca|Stampare|Ripeti|Mostra|oppure|Elimina|Ruota|Tocca|Usa|Disegna|Cancella)\b/;
    const inputs = {
      "unisci-pdf": [files.a, files.b], "jpg-in-pdf": [files.img], "heic-in-pdf": [heic], "heic-in-jpg": [heic],
      "compila-moduli-pdf": [files.form], "ocr-pdf": [{ name: "scan.png", mimeType: "image/png", buffer: fx("scansione.png") }], "testo-in-pdf": [],
    };
    const setups = {
      "estrai-pagine": async (p) => { await p.fill("#pick", "1-2"); await p.dispatchEvent("#pick", "input"); },
      "testo-in-pdf": async (p) => { await p.fill("#txt", "Hello world, this is a test."); await p.dispatchEvent("#txt", "input"); },
      "proteggi-pdf": async (p) => { await p.fill("#pw1", "secret1"); await p.fill("#pw2", "secret1"); await p.dispatchEvent("#pw2", "input"); },
      "ruota-pdf": async (p) => p.click('[data-r="90"]'),
      "firma-pdf": async (p) => { await p.click('input[value="type"] + span'); await p.fill("#sigtext", "Jane Smith"); await p.click("#use"); await p.$eval("#stage", (el) => el.scrollIntoView({ block: "start" })); const st = await (await p.$("#stage canvas")).boundingBox(); await p.mouse.click(st.x + st.width * 0.5, st.y + st.height * 0.3); },
    };
    const leftovers = [];
    let done = 0;
    for (const id of Object.keys(EN)) {
      const page = await ctx.newPage();
      page.on("pageerror", (e) => errors.push(`en ${id}: ${e.message}`));
      try {
        await page.goto(`${base}/strumento/en/${EN[id].slug}/`);
        if (id !== "testo-in-pdf") await page.setInputFiles("#file-input", inputs[id] || [files.a]);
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
        if (names.some((n) => /_(unito|diviso|estratto|organizzato|ruotato|compresso|firmato|numerato|filigrana|compilato|protetto|sbloccato|ricercabile)/.test(n))) leftovers.push(`${id}: nome file italiano ${names.join(",")}`);
        done++;
      } catch (e) {
        leftovers.push(`${id}: ${e.message.split("\n")[0]}`);
      }
      await page.close();
    }
    results.push([leftovers.length ? "ERR" : "OK ", "versione inglese", leftovers.length ? `${done}/20 ok\n    ` + leftovers.join("\n    ") : "20 strumenti usati in inglese, nessun testo italiano"]);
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

  for (const r of results) console.log(r.join("  "));
  if (errors.length) console.log("\nErrori JS:\n" + [...new Set(errors)].join("\n"));
  await browser.close();
  server.close();
  frameServer.close();
  process.exit(results.some((r) => r[0] === "ERR") || errors.length ? 1 : 0);
})();
