// Robustness test: feeds malformed or hostile files to the tools that parse them (pdf.js, pdf-lib, qpdf, libheif,
// SVG) and checks that each case ends in a handled error or a result, without hangs, crashes or runaway memory.
// Run with: node tests/fuzz.cjs   (after npm run build; uses the same security headers as the published site)
const { chromium } = require("playwright");
const { PDFDocument, StandardFonts } = require("pdf-lib");
const http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib"), crypto = require("crypto");

const PUB = path.join(__dirname, "../public");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".wasm": "application/wasm", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json", ".bcmap": "application/octet-stream", ".pfb": "application/octet-stream" };
const RULES = fs.readFileSync(path.join(PUB, "_headers"), "utf8").split(/\n(?=\/)/).map((b) => [b.split("\n")[0].trim(), (b.match(/^\s+Content-Security-Policy: (.+)$/m) || [])[1]]).filter((r) => r[1] && r[0].startsWith("/strumento/"));
const frameCsp = (p) => RULES.filter(([pat]) => p.startsWith(pat.replace(/\*$/, ""))).sort((a, b) => b[0].length - a[0].length)[0][1];
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  const f = path.join(PUB, p);
  if (!f.startsWith(PUB) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  const headers = { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" };
  if (p.startsWith("/strumento/")) headers["Content-Security-Policy"] = frameCsp(p).replace("frame-ancestors", "frame-ancestors http://127.0.0.1:* http://localhost:*");
  res.writeHead(200, headers);
  fs.createReadStream(f).pipe(res);
});

const TIMEOUT = 60000; // a case that takes longer than this counts as a hang
const HEAP_LIMIT = 1024 * 1024 * 1024; // 1 GiB of JS heap in the work area counts as runaway memory

// Hand-written PDF with one object per entry; offsets computed so the xref table is valid.
function rawPdf(objects, { trailerExtra = "" } = {}) {
  let out = "%PDF-1.7\n%\xe2\xe3\xcf\xd3\n";
  const offs = [];
  objects.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n` + offs.map((o) => String(o).padStart(10, "0") + " 00000 n \n").join("");
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R ${trailerExtra}>>\nstartxref\n${x}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}

async function cases() {
  const d = await PDFDocument.create();
  const f = await d.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < 3; i++) d.addPage([595, 842]).drawText(`Pagina ${i + 1}`, { x: 60, y: 760, size: 24, font: f });
  const good = Buffer.from(await d.save({ useObjectStreams: false }));
  const bomb = zlib.deflateSync(Buffer.alloc(256 * 1024 * 1024, 0x20), { level: 9 }); // 256 MiB of spaces in ~250 KB
  const content = (stream) => `<< /Length ${stream.length} /Filter /FlateDecode >>\nstream\n${stream.toString("latin1")}\nendstream`;
  const heic = fs.readFileSync(path.join(__dirname, "fixtures/foto.heic"));
  return {
    good,
    pdf: [
      ["vuoto (0 byte)", Buffer.alloc(0)],
      ["intestazione PDF + dati casuali", Buffer.concat([Buffer.from("%PDF-1.7\n"), crypto.randomBytes(64 * 1024)])],
      ["troncato a metà", good.subarray(0, Math.floor(good.length / 2))],
      ["startxref errato", Buffer.from(good.toString("latin1").replace(/startxref\s+\d+/, "startxref 999999999"), "latin1")],
      ["albero pagine circolare", rawPdf(["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [2 0 R 3 0 R] /Count 2 >>", "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] >>"])],
      ["array annidati 50.000 livelli", rawPdf(["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>", `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /X ${"[".repeat(50000)}${"]".repeat(50000)} >>`])],
      ["bomba di compressione (256 MiB)", rawPdf(["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>", "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R >>", content(bomb)])],
      ["Count pagine enorme", rawPdf(["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 2147483647 >>", "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 1e30 1e30] >>"])],
    ],
    heic: [
      ["HEIC con dati casuali", Buffer.concat([Buffer.from("000000186674797068656963000000006d69663168656963", "hex"), crypto.randomBytes(32 * 1024)])],
      ["HEIC troncato", heic.subarray(0, Math.floor(heic.length / 3))],
      ["HEIC con byte alterati", (() => { const b = Buffer.from(heic); for (let i = 2000; i < b.length; i += 997) b[i] ^= 0xff; return b; })()],
    ],
    svg: [
      ["SVG con script e onload", Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" onload="document.title=\'XSS\'"><script>document.title="XSS";parent.postMessage({pdfacile:1,type:"go",slug:"xss"},"*")</script><rect width="100" height="100"/></svg>')],
      ["SVG non valido", Buffer.from("<svg><rect></svg")],
      ["SVG «billion laughs»", Buffer.from(`<?xml version="1.0"?><!DOCTYPE s [<!ENTITY a "aaaaaaaaaa">${Array.from({ length: 9 }, (_, i) => `<!ENTITY ${String.fromCharCode(98 + i)} "${`&${String.fromCharCode(97 + i)};`.repeat(10)}">`).join("")}]><svg xmlns="http://www.w3.org/2000/svg"><text>&j;</text></svg>`)],
    ],
  };
}

// Tools to try, with the input kind and any setting needed before running.
const TOOLS = [
  ["unisci-pdf", "pdf2"], ["ruota-pdf", "pdf", async (p) => p.click('[data-r="180"]', { timeout: 3000 })], ["pdf-in-testo", "pdf"], ["pdf-in-word", "pdf"], ["pdf-in-jpg", "pdf"],
  ["comprimi-pdf", "pdf", async (p) => p.click('input[value="strong"] + span')],
  ["proteggi-pdf", "pdf", async (p) => { await p.fill("#pw1", "prova123"); await p.fill("#pw2", "prova123"); }],
  ["sblocca-pdf", "pdf", async (p) => p.fill("#pw", "prova123").catch(() => {})],
  ["ripara-pdf", "pdf"], ["linearizza-pdf", "pdf"], ["sanitizza-pdf", "pdf"],
  ["heic-in-jpg", "heic"], ["heic-in-pdf", "heic"], ["svg-in-pdf", "svg"],
];

(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const inputs = await cases();
  let browser = await chromium.launch();
  const rows = [];
  for (const [slug, kind, setup] of TOOLS) {
    for (const [label, buffer] of inputs[kind === "pdf2" ? "pdf" : kind]) {
      const ext = { pdf: "pdf", pdf2: "pdf", heic: "heic", svg: "svg" }[kind];
      const mime = { pdf: "application/pdf", pdf2: "application/pdf", heic: "image/heic", svg: "image/svg+xml" }[kind];
      // A case that takes the whole browser down must not stop the others.
      if (!browser.isConnected()) browser = await chromium.launch();
      const ctx = await browser.newContext({ acceptDownloads: true });
      const page = await ctx.newPage();
      let crashed = false, xss = false;
      const errors = [];
      page.on("crash", () => { crashed = true; });
      page.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
      page.on("request", (r) => { if (/[?&/]xss\b/.test(r.url())) xss = true; });
      const t0 = Date.now();
      let outcome;
      try {
        await page.goto(`${base}/strumento/${slug}/`);
        const title = await page.title();
        // Merge needs two files: the hostile one next to a valid one.
        await page.setInputFiles("#file-input", kind === "pdf2" ? [{ name: "buono.pdf", mimeType: mime, buffer: inputs.good }, { name: `prova.${ext}`, mimeType: mime, buffer }] : { name: `prova.${ext}`, mimeType: mime, buffer });
        await page.waitForSelector('[data-act="run"]:not([disabled]), .notice.error:not([hidden]), .thumb, canvas', { timeout: 15000 }).catch(() => null);
        if (setup && !(await page.$(".notice.error:not([hidden])"))) await setup(page).catch(() => {});
        const ready = await page.waitForSelector('[data-act="run"]:not([disabled]), .notice.error:not([hidden])', { timeout: 15000 }).catch(() => null);
        if (ready && (await ready.getAttribute("data-act")) === "run") {
          await page.click('[data-act="run"]', { timeout: 5000 });
          await page.waitForSelector(".result:not([hidden]), .notice.error:not([hidden])", { timeout: TIMEOUT });
        }
        const err = await page.$(".notice.error:not([hidden])");
        const msg = err ? (await err.textContent()).trim().slice(0, 90) : null;
        const res = await page.$(".result:not([hidden])");
        if (await page.title() !== title) xss = true;
        if (res) outcome = ["OK ", "risultato prodotto"];
        else if (msg) outcome = ["OK ", `errore gestito: «${msg}»`];
        else {
          // No run button and no notice: the file list marks the file as unreadable.
          const body = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
          const flagged = /non valido|non riesco|danneggiat|protetto|non sembra/i.test(body);
          // Still working? The tab must at least stay responsive.
          const alive = await Promise.race([page.evaluate(() => 1).then(() => true), new Promise((r) => setTimeout(() => r(false), 5000))]);
          outcome = flagged ? ["OK ", "file segnato come non valido"] : ["ERR", alive ? "nessuna risposta visibile (scheda reattiva)" : "scheda bloccata"];
          if (!flagged) await page.screenshot({ path: path.join(__dirname, "out", `fuzz-${slug}-${rows.length}.png`) }).catch(() => {});
        }
      } catch (e) {
        outcome = ["ERR", crashed ? "scheda andata in crash" : `blocco o timeout: ${e.message.split("\n")[0].slice(0, 90)}`];
      }
      if (!crashed && outcome[0] === "OK ") {
        const heap = await page.evaluate(() => (performance.memory ? performance.memory.usedJSHeapSize : 0)).catch(() => 0);
        if (heap > HEAP_LIMIT) outcome = ["ERR", `memoria JS ${Math.round(heap / 1048576)} MiB`];
      }
      if (xss) outcome = ["ERR", "lo script dell'SVG è stato eseguito"];
      rows.push([outcome[0], `${slug} · ${label}`, `${outcome[1]} (${((Date.now() - t0) / 1000).toFixed(1)} s)${errors.length ? " · errori JS: " + errors.slice(0, 2).join(" | ") : ""}`]);
      console.log(rows[rows.length - 1].join("  "));
      await ctx.close().catch(() => {});
    }
  }
  await browser.close().catch(() => {});
  server.close();
  const bad = rows.filter((r) => r[0] === "ERR").length;
  console.log(`\n${rows.length - bad}/${rows.length} casi gestiti`);
  process.exit(bad ? 1 : 0);
})();
