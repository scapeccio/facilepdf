// Renders the PNG app icons from icons/icon.svg with the preinstalled Chromium.
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
(async () => {
  const dir = path.join(__dirname, "../public/icons");
  const svg = fs.readFileSync(path.join(dir, "icon.svg"), "utf8");
  const b = await chromium.launch();
  const p = await b.newPage();
  for (const [name, size, maskable] of [["icon-192.png", 192], ["icon-512.png", 512], ["icon-maskable-512.png", 512, true]]) {
    await p.setViewportSize({ width: size, height: size });
    const inner = maskable ? svg.replace('rx="112"', 'rx="0"').replace("<path", '<g transform="translate(51 51) scale(0.8)"><path').replace("</svg>", "</g></svg>") : svg;
    await p.setContent(`<style>html,body{margin:0;background:transparent}svg{width:${size}px;height:${size}px;display:block}</style>${inner}`);
    await p.screenshot({ path: path.join(dir, name), omitBackground: true });
  }
  await b.close();
})();
