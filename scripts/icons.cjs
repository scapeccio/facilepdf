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
  // favicon.ico for programs that ask for it by name (browsers use icon.svg): 16, 32 and 48 px PNGs in one ICO file.
  const pngs = [];
  for (const size of [16, 32, 48]) {
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(`<style>html,body{margin:0;background:transparent}svg{width:${size}px;height:${size}px;display:block}</style>${svg}`);
    pngs.push([size, await p.screenshot({ omitBackground: true })]);
  }
  const head = Buffer.alloc(6 + 16 * pngs.length);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(pngs.length, 4);
  let offset = head.length;
  pngs.forEach(([size, data], i) => {
    const o = 6 + 16 * i;
    head.writeUInt8(size, o); head.writeUInt8(size, o + 1); head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6);
    head.writeUInt32LE(data.length, o + 8); head.writeUInt32LE(offset, o + 12);
    offset += data.length;
  });
  fs.writeFileSync(path.join(dir, "../favicon.ico"), Buffer.concat([head, ...pngs.map(([, d]) => d)]));
  await b.close();
})();
