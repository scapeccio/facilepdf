// Renders the 1200×630 social preview images (public/og/*.png) with the preinstalled Chromium.
// Run after changing tool or guide names: node scripts/og.cjs && node scripts/build.mjs
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), vm = require("vm");
const PUB = path.join(__dirname, "../public");
const box = { window: { PDFACILE_MODE: "static" } };
vm.createContext(box);
for (const f of ["meta.js", "meta.en.js", "i18n.js", "ads-config.js", "guides.js", "guides.en.js", "views.js"]) vm.runInContext(fs.readFileSync(path.join(PUB, "assets/js", f), "utf8"), box);
const M = box.window.PDFACILE, V = box.window.PDFACILE_VIEWS, G = box.window.PDFACILE_GUIDES, GE = box.window.PDFACILE_GUIDES_EN;
const font = (f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(PUB, "assets/fonts", f)).toString("base64")})`;
const css = `
@font-face{font-family:B;font-weight:800;src:${font("bricolage-grotesque-latin-800-normal.woff2")}}
@font-face{font-family:I;font-weight:500;src:${font("inter-latin-500-normal.woff2")}}
html,body{margin:0}
.c{width:1200px;height:630px;box-sizing:border-box;padding:72px 80px;background:#f5f7f6;color:#142030;display:grid;grid-template-rows:auto 1fr auto;font-family:I,sans-serif;position:relative;overflow:hidden}
.logo{display:flex;align-items:center;gap:16px;font:800 44px B}.logo svg{width:60px;height:60px}
.mid{display:flex;align-items:center;gap:40px}
.ico{width:150px;height:150px;border-radius:36px;display:grid;place-items:center;flex:none}.ico svg{width:84px;height:84px}
h1{font:800 82px/1.02 B;letter-spacing:-.02em;margin:0;max-width:880px}
h1.long{font-size:60px}
.foot{display:flex;gap:16px;align-items:center;font-size:30px;color:#566273}
.mark{background:linear-gradient(transparent 12%,#ffe14d 12%,#ffe14d 88%,transparent 88%);color:#142030;padding:0 .15em}
.band{position:absolute;right:-120px;top:-120px;width:420px;height:420px;border-radius:50%;background:#1f45d1;opacity:.08}`;
const colors = { organizza: "#1f45d1", ottimizza: "#12825a", modifica: "#7b3fc9", sicurezza: "#c0532b" };
const logo = V.LOGO.replace(/var\(--accent\)/g, "#1f45d1").replace(/var\(--mark\)/g, "#ffe14d").replace(/var\(--accent-ink\)/g, "#ffffff");
function card({ title, icon, color, long, en }) {
  return `<style>${css}</style><div class="c"><div class="band"></div>
  <div class="logo">${logo}<span>${M.site.name}</span></div>
  <div class="mid">${icon ? `<div class="ico" style="color:${color};background:${color}22">${icon}</div>` : ""}<h1 class="${long ? "long" : ""}">${title}</h1></div>
  <div class="foot"><span class="mark">${en ? "Free" : "Gratis"}</span> · ${en ? "Your files never leave your device" : "I file non lasciano il tuo dispositivo"} · facilepdf.it</div></div>`;
}
(async () => {
  fs.mkdirSync(path.join(PUB, "og"), { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  const jobs = [["home", card({ title: "Strumenti PDF<br>che non caricano<br>i tuoi file" })]];
  for (const t of M.tools) jobs.push([t.slug, card({ title: V.esc(t.name), icon: V.ICONS[t.icon], color: colors[t.cat], long: t.name.length > 18 })]);
  for (const g of G) jobs.push([`guida-${g.slug}`, card({ title: V.esc(g.title), icon: V.ICONS.guide, color: "#1f45d1", long: true })]);
  box.window.PDFACILE_LANG = "en";
  jobs.push(["en-home", card({ title: "PDF tools<br>that never upload<br>your files", en: true })]);
  for (const t of M.tools) { const x = V.tool(t.slug); jobs.push([`en-${x.path}`, card({ title: V.esc(x.name), icon: V.ICONS[t.icon], color: colors[t.cat], en: true, long: x.name.length > 18 })]); }
  for (const g of GE) jobs.push([`en-guide-${g.slug}`, card({ title: V.esc(g.title), icon: V.ICONS.guide, color: "#1f45d1", long: true, en: true })]);
  box.window.PDFACILE_LANG = "it";
  for (const [key, html] of jobs) {
    await p.setContent(html);
    await p.screenshot({ path: path.join(PUB, "og", `${key}.png`) });
  }
  await b.close();
  console.log(`${jobs.length} immagini in public/og/`);
})();
