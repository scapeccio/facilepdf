/* FacilePDF — pure HTML templates (no DOM access), shared by the browser
   and by scripts/build.mjs, which renders them into static pages. */
(function () {
  const M = window.PDFACILE;
  const p = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const page = '<path d="M6 2.8h8l4 4V20a1.2 1.2 0 0 1-1.2 1.2H6A1.2 1.2 0 0 1 4.8 20V4A1.2 1.2 0 0 1 6 2.8z"/><path d="M14 2.8V7h4"/>';
  const ICONS = {
    redact: p(page + '<rect x="7.5" y="10" width="9" height="2.6" rx=".4" fill="currentColor"/><rect x="7.5" y="15" width="6" height="2.6" rx=".4" fill="currentColor"/>'),
    annotate: p(page + '<path d="M7.5 18.5l1-3.4 6.3-6.3 2.4 2.4-6.3 6.3z"/><path d="M13.6 10l2.4 2.4"/>'),
    compare: p('<rect x="2.8" y="4" width="8" height="14" rx="1.2"/><rect x="13.2" y="6" width="8" height="14" rx="1.2"/><path d="M5 8.5h3.6M5 11.5h3.6M15.4 10.5h3.6M15.4 13.5h3.6"/><path d="M15.4 16.5h2" stroke-width="2.4" opacity=".55"/>'),
    formcreate: p(page + '<rect x="7.5" y="9.5" width="9" height="3" rx=".6"/><rect x="7.5" y="15" width="3" height="3" rx=".6"/><path d="M12.5 16.5h4"/>'),
    stamp: p('<path d="M9.5 12.5V9.8a2.5 2.5 0 1 1 5 0v2.7"/><path d="M5 13.5h14v3.5H5z"/><path d="M6 20.5h12"/>'),
    overlay: p('<rect x="3" y="3" width="12" height="14" rx="1.2"/><rect x="9" y="7" width="12" height="14" rx="1.2" fill="currentColor" fill-opacity=".14"/>'),
    textcolor: p('<path d="M6.5 16l5.5-12 5.5 12M8.6 11.5h6.8"/><rect x="4" y="18.5" width="16" height="2.6" rx=".6" fill="currentColor"/>'),
    layers: p('<path d="M12 3.5l9 4.8-9 4.8-9-4.8z"/><path d="M3 12.3l9 4.8 9-4.8"/><path d="M3 16.2l9 4.8 9-4.8"/>'),
    linearize: p(page + '<path d="M8 12h8M13.5 9.5L16 12l-2.5 2.5"/><path d="M8 16.5h5"/>'),
    pdfa: p(page + '<path d="M7.8 18l1.9-5.2 1.9 5.2M8.4 16.4h2.6"/><path d="M13.5 15.5l1.5 1.5 3-3.2"/>'),
    deskew: p('<rect x="5" y="4" width="11" height="14" rx="1.2" transform="rotate(-8 10.5 11)"/><path d="M9 21h11M17.5 8.5a6 6 0 0 1 2 4.5"/><path d="M19.5 13l-1.8-.6M19.5 13l.6-1.8"/>'),
    letterhead: p(page + '<rect x="7.5" y="6" width="4" height="3" rx=".5" fill="currentColor" fill-opacity=".25"/><path d="M13 7.5h2.5M8 12.5h8M8 15.5h8M8 18.5h5" opacity=".55"/>'),
    resize: p('<rect x="3" y="7" width="11" height="14" rx="1.2"/><path d="M13.5 3H21v7.5M21 3l-6.5 6.5"/>'),
    attach: p('<path d="M20 11.5l-7.8 7.8a5 5 0 0 1-7.1-7.1l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4l7.8-7.8"/>'),
    imgextract: p('<rect x="3" y="3" width="12" height="11" rx="1.2"/><path d="M3 11.5l3.5-3.5 3 3 2-2 3.5 3.5"/><path d="M18 12v8.5M14.5 17l3.5 3.5 3.5-3.5"/>'),
    pdf2xls: p(page + '<rect x="7.5" y="10.5" width="9" height="8" rx=".6"/><path d="M7.5 13.2h9M7.5 15.9h9M10.5 10.5v8"/>'),
    pdf2csv: p(page + '<path d="M8 12h8M8 15h8M8 18h8"/><path d="M11 11v8M14 11v8" stroke-dasharray="1 1.6"/>'),
    repair: p('<path d="M14.5 6.5a4 4 0 0 0 5 5l-8.5 8.5a2.1 2.1 0 0 1-3-3z"/><path d="M14.5 6.5l2.5-2.5 3 3-2.5 2.5"/>'),
    annotclean: p('<path d="M4 4h16v11H9l-5 4z"/><path d="M9.5 7.5l5 4.5M14.5 7.5l-5 4.5"/>'),
    sanitize: p('<path d="M12 2.8 4.5 5.6v6c0 4.7 3.2 8.3 7.5 9.6 4.3-1.3 7.5-4.9 7.5-9.6v-6z"/><path d="M12 8.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z"/>'),
    permissions: p(page + '<rect x="8" y="13" width="8" height="6" rx="1"/><path d="M10 13v-1.5a2 2 0 0 1 4 0V13"/>'),
    poster: p('<rect x="3" y="3" width="18" height="18" rx="1.2"/><path d="M12 3v18M3 12h18" stroke-dasharray="2 2"/><path d="M6.5 16.5l3-3.5 2.5 2.5 2-2 3.5 3"/>'),
    onepage: p('<rect x="7" y="2" width="10" height="20" rx="1.2"/><path d="M7 8.7h10M7 15.3h10" stroke-dasharray="1.8 1.8"/>'),
    md2pdf: p('<rect x="2.5" y="6" width="13" height="10" rx="1.2"/><path d="M5 13.5v-5l2 2.5 2-2.5v5M12.5 8.5v5M11 12l1.5 1.5L14 12"/><path d="M17.5 11h3M19 9.5l1.5 1.5-1.5 1.5"/><path d="M17.5 19h4"/>'),
    csv2pdf: p('<rect x="2.5" y="4" width="13" height="12" rx="1"/><path d="M2.5 8h13M2.5 12h13M7 4v12M11 4v12"/><path d="M17.5 11h3M19 9.5l1.5 1.5-1.5 1.5"/><path d="M17.5 19h4"/>'),
    merge: p('<rect x="3" y="3" width="8" height="11" rx="1.2"/><rect x="13" y="3" width="8" height="11" rx="1.2"/><path d="M7 17v2.5h10V17M12 19.5V22"/>'),
    split: p('<rect x="7" y="2" width="10" height="9" rx="1.2"/><path d="M12 11v3M7 17l-3 3M17 17l3 3"/><rect x="2.5" y="16" width="6" height="6" rx="1" transform="rotate(0)"/><rect x="15.5" y="16" width="6" height="6" rx="1"/>'),
    extract: p(page + '<path d="M9 13h6M12 10v6"/>'),
    organize: p('<rect x="3" y="3" width="7" height="8" rx="1"/><rect x="14" y="3" width="7" height="8" rx="1"/><rect x="3" y="13" width="7" height="8" rx="1"/><rect x="14" y="13" width="7" height="8" rx="1"/>'),
    rotate: p('<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 3.5V8h-4.5"/>'),
    compress: p(page + '<path d="M12 9.5v7M9.5 14l2.5 2.5 2.5-2.5M9.5 9.5h5"/>'),
    img2pdf: p('<rect x="2.5" y="4" width="11" height="9" rx="1.2"/><path d="M2.5 11l3-3 3 3 2-2 3 3"/><path d="M12 15.5h3.5M15 12.5l3 3-3 3"/><path d="M19 9v11.5"/>'),
    pdf2img: p(page + '<path d="M8 17l2.5-3 2 2 1.5-1.5 2 2.5"/><circle cx="9.5" cy="11" r="1"/>'),
    sign: p('<path d="M3 17c2.5 0 3.5-9 6-9s1 9 3.5 9 2-4 4-4 1.5 2 4.5 2"/><path d="M3 21h18"/>'),
    numbers: p(page + '<path d="M10 18h4M12 18v-5l-1.5 1"/>'),
    header: p(page + '<path d="M8 6.5h4M8 18h8"/><path d="M8 10.5h8M8 13.5h8" opacity=".45"/>'),
    bookmark: p('<path d="M7 3h10a1 1 0 0 1 1 1v17l-6-4-6 4V4a1 1 0 0 1 1-1z"/>'),
    toc: p(page + '<path d="M8 10h5M8 13h5M8 16h5M15.5 10h.5M15.5 13h.5M15.5 16h.5"/>'),
    labels: p('<path d="M3.5 12.5V4.5a1 1 0 0 1 1-1h8l8 8-9 9-8-8z"/><circle cx="8" cy="8" r="1.4"/>'),
    meta: p(page + '<circle cx="12" cy="14" r="3.2"/><path d="M12 13.2v2.4M12 11.9v.1"/>'),
    metaclean: p(page + '<path d="M9.5 11.5l5 5M14.5 11.5l-5 5"/>'),
    grayscale: p('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" opacity=".35" stroke="none"/>'),
    invert: p(page + '<circle cx="11.5" cy="14" r="3.6"/><path d="M11.5 10.4a3.6 3.6 0 0 1 0 7.2z" fill="currentColor" stroke="none"/>'),
    paper: p('<path d="M6 2.8h8l4 4V20a1.2 1.2 0 0 1-1.2 1.2H6A1.2 1.2 0 0 1 4.8 20V4A1.2 1.2 0 0 1 6 2.8z" fill="currentColor" fill-opacity=".18"/><path d="M14 2.8V7h4"/>'),
    enhance: p(page + '<path d="M11.5 10.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/><path d="M15.5 16.5l.4 1 1 .4-1 .4-.4 1-.4-1-1-.4 1-.4z"/>'),
    scanlook: p('<rect x="3" y="12" width="18" height="6" rx="1.2"/><path d="M6 12V5.5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1V12M6.5 15h5"/>'),
    crop: p('<path d="M6.5 2.5v13a2 2 0 0 0 2 2h13"/><path d="M2.5 6.5h13a2 2 0 0 1 2 2v13"/>'),
    blankremove: p(page + '<path d="M9 14.5h6"/>'),
    flatten: p('<path d="M12 3l9 4.5-9 4.5-9-4.5z"/><path d="M3 12l9 4.5 9-4.5M3 16.5L12 21l9-4.5" opacity=".55"/>'),
    bates: p(page + '<rect x="7.5" y="13.5" width="9" height="5" rx=".8"/><path d="M9.5 16h5"/>'),
    watermark: p(page + '<path d="M8 17l8-8M9 10.5h3"/>'),
    form: p('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 8h4M7 12h10M7 16h10"/><rect x="14" y="6.5" width="3" height="3" rx=".5"/>'),
    lock: p('<rect x="4.5" y="10.5" width="15" height="10.5" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><path d="M12 15v2"/>'),
    unlock: p('<rect x="4.5" y="10.5" width="15" height="10.5" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 7.6-1.7"/><path d="M12 15v2"/>'),
    upload: p('<path d="M12 15V3.5M7.5 8 12 3.5 16.5 8"/><path d="M4 14.5V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4.5"/>'),
    shield: p('<path d="M12 2.8 4.5 5.6v6c0 4.7 3.2 8.3 7.5 9.6 4.3-1.3 7.5-4.9 7.5-9.6v-6z"/><path d="m8.8 12 2.2 2.2 4.3-4.4"/>'),
    check: p('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
    download: p('<path d="M12 3.5V15M7.5 10.5 12 15l4.5-4.5"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>'),
    share: p('<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="5.5" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4M8.2 13.2l7.6 4"/>'),
    trash: p('<path d="M4 6.5h16M9.5 6.5V4h5v2.5M6.5 6.5 7.5 20h9l1-13.5"/>'),
    rotl: p('<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 3.5V8h4.5"/>'),
    rotr: p('<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 3.5V8h-4.5"/>'),
    plus: p('<path d="M12 5v14M5 12h14"/>'),
    back: p('<path d="M15 5l-7 7 7 7"/>'),
    pdf2word: p(page + '<path d="M8 11.5l1.3 5 1.7-4 1.7 4 1.3-5"/>'),
    pdf2txt: p(page + '<path d="M8.5 11h7M8.5 14h7M8.5 17h4"/>'),
    ocr: p('<path d="M3 7.5V4.5A1.5 1.5 0 0 1 4.5 3h3M16.5 3h3A1.5 1.5 0 0 1 21 4.5v3M21 16.5v3a1.5 1.5 0 0 1-1.5 1.5h-3M7.5 21h-3A1.5 1.5 0 0 1 3 19.5v-3"/><path d="M7.5 9h9M7.5 12h9M7.5 15h5"/>'),
    heic2jpg: p('<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M3 15l5-5 4 4 3-3 6 6"/><circle cx="16" cy="8.5" r="1.5"/><path d="M9 21h6"/>'),
    txt2pdf: p('<path d="M4 5h9M4 9h9M4 13h6"/><path d="M15 12h3.5M17.5 9l3 3-3 3"/><path d="M14 18h7"/>'),
    offline: p('<path d="M2.5 8.5a14 14 0 0 1 19 0M5.5 12a9.5 9.5 0 0 1 13 0M8.5 15.5a5 5 0 0 1 7 0"/><circle cx="12" cy="19" r="1.2"/><path d="M3 3l18 18"/>'),
    user: p('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
    copy: p('<rect x="8" y="8" width="12.5" height="12.5" rx="1.5"/><path d="M16 8V5a1.5 1.5 0 0 0-1.5-1.5h-9A1.5 1.5 0 0 0 4 5v9.5A1.5 1.5 0 0 0 5.5 16H8"/>'),
    blankpage: p(page + '<path d="M11.5 11v6M8.5 14h6"/>'),
    deletepages: p(page + '<path d="M9 12.5l5 5M14 12.5l-5 5"/>'),
    reverse: p('<path d="M7 3.5v17M3.5 7 7 3.5 10.5 7"/><path d="M17 20.5v-17M13.5 17l3.5 3.5 3.5-3.5"/>'),
    interleave: p('<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><path d="M10 7.5h4.5a2 2 0 0 1 2 2V12M14 16.5H9.5a2 2 0 0 1-2-2V12"/>'),
    halves: p('<rect x="3" y="4.5" width="18" height="15" rx="1.5"/><path d="M12 2.5v19" stroke-dasharray="2.2 2.2"/>'),
    nup: p('<rect x="3" y="3" width="18" height="18" rx="1.5"/><rect x="6" y="6" width="5" height="5" rx=".6"/><rect x="13" y="6" width="5" height="5" rx=".6"/><rect x="6" y="13" width="5" height="5" rx=".6"/><rect x="13" y="13" width="5" height="5" rx=".6"/>'),
    booklet: p('<path d="M12 6.5C9.5 4.8 6.5 4.5 3 5v13.5c3.5-.5 6.5-.2 9 1.5 2.5-1.7 5.5-2 9-1.5V5c-3.5-.5-6.5-.2-9 1.5z"/><path d="M12 6.5V20"/>'),
    search: p('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
    guide: p('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><path d="M8 7.5h8M8 11h6"/>'),
  };
  const LOGO = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 3h11l7 7v17a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" fill="var(--accent)"/><path d="M19 3v5a2 2 0 0 0 2 2h5z" fill="var(--mark)"/><path d="M11 17h10M11 21.5h7" stroke="var(--accent-ink)" stroke-width="2.2" stroke-linecap="round"/></svg>`;

  const ADS = window.PDFACILE_ADS || {};
  const T = (x) => (window.PDFACILE_T ? window.PDFACILE_T(x) : x);
  const lang = () => (window.PDFACILE_I18N ? window.PDFACILE_I18N.lang() : "it");
  const isEn = () => lang() === "en";
  /** Runs fn with the given language active (used to build links to the other language). */
  function withLang(l, fn) {
    const prev = window.PDFACILE_LANG;
    window.PDFACILE_LANG = l;
    try { return fn(); } finally { window.PDFACILE_LANG = prev; }
  }
  const EN = () => window.PDFACILE_EN || { tools: {}, categories: {}, site: {} };
  const adsOn = () => /^ca-pub-\d{10,20}$/.test(ADS.client || "");
  const adLive = (name) => adsOn() && !!(ADS.slots || {})[name];
  const adSlot = (name) => (adLive(name)
    ? `<div class="ad ad-${name} ad-live" data-ad="${name}"><span class="ad-label">${T("Pubblicità")}</span></div>`
    : `<div class="ad ad-${name}" data-ad="${name}" hidden></div>`);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const isSpa = () => window.PDFACILE_MODE === "spa";
  const isStatic = () => window.PDFACILE_MODE === "static"; // scripts/build.mjs
  const site = () => (isEn() ? Object.assign({}, M.site, EN().site) : M.site);

  /** A tool in the current language. `slug` stays the internal id; `path` is the localized URL slug. */
  function tool(id) {
    const base = M.tools.find((t) => t.slug === id);
    if (!base) return undefined;
    if (!isEn()) return Object.assign({}, base, { path: base.slug });
    const o = EN().tools[id] || {};
    return Object.assign({}, base, o, { slug: base.slug, path: o.slug || base.slug });
  }
  const allTools = () => M.tools.map((t) => tool(t.slug));
  const toolByPath = (path) => allTools().find((t) => t.path === path);
  const catName = (id) => (isEn() ? EN().categories[id] : (M.categories.find((c) => c.id === id) || {}).name);

  // Links. Static site: /it-path/ and /en/en-path/. Preview: #it-path and #en-en-path.
  const pre = () => (isEn() ? (isSpa() ? "en-" : "/en/") : (isSpa() ? "" : "/"));
  function href(id) {
    if (!id) return isSpa() ? (isEn() ? "#en" : "#") : (isEn() ? "/en/" : "/");
    const t = tool(id);
    const p = t ? t.path : id;
    return isSpa() ? "#" + pre() + p : pre() + p + "/";
  }
  const GUIDES = () => (isEn() ? window.PDFACILE_GUIDES_EN : window.PDFACILE_GUIDES) || [];
  const guide = (slug) => GUIDES().find((g) => g.slug === slug);
  function ghref(slug) {
    if (isSpa()) return isEn() ? (slug ? "#en-guide-" + slug : "#en-guides") : (slug ? "#guida-" + slug : "#guide");
    return isEn() ? (slug ? "/en/guides/" + slug + "/" : "/en/guides/") : (slug ? "/guide/" + slug + "/" : "/guide/");
  }
  const phref = () => (isSpa() ? (isEn() ? "#en-privacy" : "#privacy") : (isEn() ? "/en/privacy/" : "/privacy/"));
  // Information pages: kind → [Italian slug, English slug]
  const INFO = { about: ["chi-siamo", "about"], contact: ["contatti", "contact"], terms: ["termini", "terms"], security: ["sicurezza", "security"] };
  // Tools whose engine is downloaded on first use (offline only afterwards).
  const NEEDS_FIRST_USE = ["ocr-pdf", "proteggi-pdf", "sblocca-pdf", "heic-in-pdf", "heic-in-jpg"];
  function privacyBadge(t) {
    const later = NEEDS_FIRST_USE.includes(t.slug);
    const strong = isEn() ? "Private: your file is never uploaded to any server." : "Privato: il file non viene caricato su nessun server.";
    const sub = isEn() ? (later ? "Works in airplane mode too, after the first use." : "Works in airplane mode too, after your first visit.")
      : (later ? "Funziona anche in modalità aereo, dopo il primo utilizzo." : "Funziona anche in modalità aereo, dopo la prima visita.");
    return `<p class="privacy-badge">${ICONS.lock}<span><strong>${strong}</strong> ${sub} <a href="${ihref("security")}">${isEn() ? "How it works" : "Come funziona"}</a></span></p>`;
  }
  /** All FAQ of a tool page (also used for the FAQPage structured data). */
  function toolFaq(id) {
    return (tool(id).faq || []).concat((CONTENT()[id] || {}).faq || []);
  }
  const ihref = (kind) => { const sl = INFO[kind][isEn() ? 1 : 0]; return isSpa() ? "#" + (isEn() ? "en-" : "") + sl : (isEn() ? "/en/" : "/") + sl + "/"; };
  const EMAIL = "info@facilepdf.it";
  // Public source code of the site.
  const SOURCE = "https://github.com/scapeccio/facilepdf";
  const TOOLS_HOST = "strumenti.facilepdf.it";
  // The site's own address: a normal page opened on the tools address is sent back here (core.js).
  const SITE_HOST = "facilepdf.it";
  // Italian guide ↔ English guide (only where both exist).
  const GUIDE_PAIRS = { "ridurre-pdf-sotto-1-mb": "reduce-pdf-size-under-1-mb", "unire-pdf-dal-telefono": "merge-pdf-on-phone", "scansionare-documento-telefono-pdf": "scan-document-with-phone-to-pdf", "convertire-pdf-in-word": "convert-pdf-to-word-free", "firma-grafica-o-digitale": "electronic-vs-digital-signature", "siti-pdf-online-sono-sicuri": "are-online-pdf-tools-safe", "pdf-senza-caricarlo-online": "edit-pdf-without-uploading", "numerazione-bates-pdf": "bates-numbering-pdf", "tesi-in-pdfa": "convert-thesis-to-pdfa", "oscurare-dati-personali-pdf": "redact-personal-data-pdf", "eliminare-pagine-pdf": "delete-pages-from-pdf" };
  /** URL of the same page in the other language: kind = home | tool | guides | guide | privacy. */
  function altHref(kind, id) {
    const other = isEn() ? "it" : "en";
    let gid = id;
    if (kind === "guide") {
      gid = isEn() ? Object.keys(GUIDE_PAIRS).find((k) => GUIDE_PAIRS[k] === id) : GUIDE_PAIRS[id];
      if (!gid) kind = "guides";
    }
    return withLang(other, () => (kind === "tool" ? href(id) : kind === "guides" ? ghref("") : kind === "guide" ? ghref(gid) : kind === "privacy" ? phref() : INFO[kind] ? ihref(kind) : href("")));
  }

  const CONTENT = () => (isEn() ? window.PDFACILE_CONTENT_EN : window.PDFACILE_CONTENT) || {};
  /** Breadcrumb trail: [{name, url}], the last item is the current page. */
  function crumbs(items) {
    return `<nav class="crumbs" aria-label="${T("Percorso")}"><ol>${items.map((it, i) => i < items.length - 1
      ? `<li><a href="${it.url}">${esc(it.name)}</a></li>`
      : `<li aria-current="page">${esc(it.name)}</li>`).join("")}</ol></nav>`;
  }
  const toolCrumbs = (t) => [{ name: "Home", url: href("") }, { name: catName(t.cat), url: href("") + (isSpa() ? "" : "#" + t.cat) }, { name: t.name, url: href(t.slug) }];
  const guideCrumbs = (g) => [{ name: "Home", url: href("") }, { name: T("Guide"), url: ghref("") }].concat(g ? [{ name: g.title, url: ghref(g.slug) }] : []);
  const icon = (t) => `<span class="ico" data-cat="${t.cat}">${ICONS[t.icon]}</span>`;

  function header(kind = "home", id = "") {
    return `<header class="site-header wrap">
  <a class="logo" href="${href("")}">${LOGO}<span>${M.site.name}</span><span class="dedica" aria-hidden="true">${isEn() ? "for Cristiana" : "per Cristiana"} ♥</span></a>
  <nav class="row" style="gap:20px"><a class="header-link" href="${href("")}">${T("Strumenti")}</a><a class="header-link" href="${ghref("")}">${T("Guide")}</a><a class="header-link lang-switch" href="${altHref(kind, id)}" hreflang="${isEn() ? "it" : "en"}" lang="${isEn() ? "it" : "en"}" title="${isEn() ? "Italiano" : "English"}">${isEn() ? "IT" : "EN"}</a></nav>
</header>`;
  }
  function footer() {
    return `<footer class="site-footer wrap">
  <span>© ${M.site.name} · ${T("Strumenti PDF che funzionano nel tuo browser")} · <span class="dedication">${isEn() ? "Dedicated to Cristiana" : "Dedicato a Cristiana"} <span class="heart" aria-hidden="true">♥</span></span></span>
  <span class="row footer-links" style="gap:8px 16px"><a href="${ghref("")}">${T("Guide")}</a><a href="${ihref("security")}">${isEn() ? "Security" : "Sicurezza"}</a><a href="${ihref("about")}">${isEn() ? "About" : "Chi siamo"}</a><a href="${ihref("contact")}">${isEn() ? "Contact" : "Contatti"}</a><a href="${ihref("terms")}">${isEn() ? "Terms of use" : "Termini d'uso"}</a><a href="${phref()}">Privacy</a><a href="#" id="cookie-settings" hidden>${T("Preferenze cookie")}</a></span>
</footer>`;
  }
  function card(t, cls = "") {
    return `<a class="card${cls ? " " + cls : ""}" data-cat="${t.cat}" href="${href(t.slug)}">${icon(t)}<h3>${esc(t.name)}</h3><p>${esc(t.short)}</p></a>`;
  }
  // Home: how many tools each category shows before «Mostra tutti» (wide screens / phones).
  const SHOW = { wide: 8, phone: 6 };
  /** Tools listed on the home page and in suggestions: variants (home: false) only come up in the search. */
  const listed = () => allTools().filter((t) => t.home !== false);
  /** Popular tools first, then the rest in catalogue order. */
  function byPopularity(list) {
    const pop = M.popular || [];
    const rank = (t) => { const i = pop.indexOf(t.slug); return i < 0 ? pop.length : i; };
    return list.map((t, i) => [t, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map((x) => x[0]);
  }
  const countLabel = (n) => (isEn() ? `${n} ${n === 1 ? "tool" : "tools"}` : `${n} ${n === 1 ? "strumento" : "strumenti"}`);
  const moreLabel = (n) => (isEn() ? `Show all (${n})` : `Mostra tutti (${n})`);
  function home() {
    const popular = (M.popular || []).map(tool).filter(Boolean);
    const cats = M.categories.map((c) => {
      const items = listed().filter((t) => t.cat === c.id);
      if (!items.length) return "";
      const cards = items.map((t, i) => card(t, [i >= SHOW.phone ? "extra-m" : "", i >= SHOW.wide ? "extra" : ""].filter(Boolean).join(" "))).join("");
      const more = items.length > SHOW.phone ? `<button type="button" class="more${items.length > SHOW.wide ? "" : " more-m"}">${moreLabel(items.length)}</button>` : "";
      return `<section class="cat acc" id="${c.id}" data-cat="${c.id}"><h2><button type="button" class="acc-btn" aria-expanded="true" aria-controls="${c.id}-list"><span class="dot" aria-hidden="true"></span><span class="acc-name">${esc(catName(c.id))}</span><span class="count">${countLabel(items.length)}</span><span class="chev" aria-hidden="true"></span></button></h2>
    <div class="acc-body" id="${c.id}-list"><div class="grid">${cards}</div>${more}</div></section>`;
    }).join("\n  ");
    const hints = isEn() ? ["merge", "compress", "PDF/A", "password"] : ["unire", "comprimere", "PDF/A", "password"];
    return `<main class="wrap">
  <section class="hero">
    <h1>${T("Lavora sui PDF")} <span class="mark">${T("senza caricarli")}</span> ${T("da nessuna parte.")}</h1>
    <p>${T("Unisci, dividi, comprimi, firma e converti i tuoi PDF con pochi click e gratis. Il tutto nel massimo della riservatezza, infatti i documenti vengono elaborati sul tuo computer o telefono senza essere inviati al server.")}</p>
    <form class="search" role="search" action="#">
      ${ICONS.search}
      <input id="tool-search" type="search" autocomplete="off" enterkeyhint="search" aria-label="${T("Cerca uno strumento")}" placeholder="${T("Cerca uno strumento: unire, comprimere, password…")}" data-short="${T("Cerca uno strumento…")}">
    </form>
    <p class="search-hint"><span>${T("Prova:")}</span> ${hints.map((h) => `<button type="button" data-q="${h}">${h}</button>`).join("")}</p>
    <ul class="trust">
      <li>${ICONS.shield}<span><strong>${isEn() ? "No uploads" : "Nessun caricamento"}</strong> ${isEn() ? "Your files never leave your device." : "I file non lasciano il tuo dispositivo."}</span></li>
      <li>${ICONS.offline}<span><strong>${isEn() ? "Works offline" : "Funziona offline"}</strong> ${isEn() ? "Even in airplane mode, after the first visit." : "Anche in modalità aereo, dopo la prima visita."}</span></li>
      <li>${ICONS.user}<span><strong>${isEn() ? "No account" : "Nessun account"}</strong> ${isEn() ? "Free, no sign-up, no watermarks." : "Gratis, senza registrazione né filigrane."}</span></li>
    </ul>
    <a class="trust-link" href="${ihref("security")}">${isEn() ? "How we protect your files →" : "Come proteggiamo i tuoi file →"}</a>
  </section>
  <div id="shared" hidden></div>
  <section class="cat search-results" id="search-results" aria-live="polite" hidden></section>
  <div id="catalog">
  <section class="cat popular"><h2>${T("Più usati")}</h2><div class="grid">${popular.map((t) => card(t)).join("")}</div></section>
  ${adSlot("home")}
  <nav class="catnav" aria-label="${T("Categorie")}">${M.categories.filter((c) => listed().some((t) => t.cat === c.id)).map((c) => `<a href="#${c.id}" data-cat="${c.id}">${esc(catName(c.id))}</a>`).join("")}</nav>
  ${cats}
  </div>
  ${GUIDES().length ? `<section class="cat"><h2>${T("Guide")}</h2><div class="grid">${GUIDES().slice(0, 4).map(guideCard).join("")}</div></section>` : ""}
</main>`;
  }
  function dropKind(t) {
    if (t.drop) return t.drop;
    if (t.accept.includes("pdf")) return t.accept.includes("image") ? T("PDF o immagini") : "PDF";
    if (t.accept.includes("text")) return "TXT";
    if (t.accept.includes("heic") && !t.accept.includes("png")) return "HEIC";
    return "JPG, PNG, WebP, HEIC";
  }
  /** The work area of a tool: file picker, options, result. On the published site it lives in its own page,
      served from a separate origin (see toolFrame), so that nothing else on the tool page can read the files. */
  function toolApp(slug) {
    const t = tool(slug);
    return `<div class="app" id="app" data-tool="${t.slug}">
    <label class="drop" id="drop">
      ${ICONS.upload}
      <strong>${T(t.multiple ? "Scegli i file" : "Scegli il file")}</strong>
      <span>${T(t.multiple ? "oppure trascinali qui" : "oppure trascinalo qui")} · ${dropKind(t)}</span>
      <input type="file" id="file-input" accept="${t.accept}" ${t.multiple ? "multiple" : ""}>
    </label>
    <noscript><p class="notice error">${T("Per usare questo strumento attiva JavaScript nel browser.")}</p></noscript>
  </div>`;
  }
  /** Address of a tool's isolated work area, relative to the tools origin: /strumento/<it-path>/ or /strumento/en/<en-path>/. */
  const framePath = (slug) => "/strumento/" + (isEn() ? "en/" : "") + tool(slug).path + "/";
  const FRAME = () => window.PDFACILE_FRAME || {};
  /** The isolated frame that holds the work area on a tool page (its address is set by core.js). */
  function toolFrame(t) {
    return `<div class="tool-frame-wrap"><iframe class="tool-frame" id="tool-frame" title="${esc(t.name)}" data-path="${framePath(t.slug)}" data-origin="${esc(FRAME().origin || "")}" data-site="${esc(FRAME().site || "")}" allow="web-share"></iframe>
    <noscript><p class="notice error">${T("Per usare questo strumento attiva JavaScript nel browser.")}</p></noscript></div>`;
  }
  /** Illustration in a tool page's text (static pages only). */
  const figure = (f) => (f && isStatic() ? `<figure><img src="${f.src}" width="${f.w}" height="${f.h}" alt="${esc(f.alt)}" loading="lazy"><figcaption>${esc(f.cap)}</figcaption></figure>` : "");
  function toolPage(slug) {
    const t = tool(slug);
    const related = allTools().filter((x) => x.slug !== slug && x.cat === t.cat).slice(0, 4);
    const c = CONTENT()[slug] || {};
    const faq = toolFaq(slug);
    const guides = GUIDES().filter((g) => g.tools.includes(slug)).slice(0, 3);
    return `<main class="wrap" data-cat="${t.cat}">
  ${crumbs(toolCrumbs(t))}
  <div class="tool-head">${icon(t)}<h1>${esc(t.name)}</h1><p>${esc(t.short)}</p>
    </div>
  ${privacyBadge(t)}
  ${isStatic() ? toolFrame(t) : toolApp(slug)}
  ${c.see && tool(c.see[0]) ? `<p class="see-also">${esc(c.see[1])} <a href="${href(c.see[0])}">${esc(tool(c.see[0]).name)} →</a></p>` : ""}
  <aside class="ad-side-wrap">${adSlot("side")}</aside>
  ${c.intro ? `<section class="about"><h2>${esc(c.h || t.name)}</h2>${c.intro.map((p) => `<p>${esc(p)}</p>`).join("")}${figure(c.fig)}
    ${c.uses ? `<h3>${T("Quando ti serve")}</h3><ul>${c.uses.map((u) => `<li>${esc(u)}</li>`).join("")}</ul>` : ""}
    ${(c.more || []).map((m) => `<h3>${esc(m.h)}</h3>${m.p.map((x) => `<p>${esc(x)}</p>`).join("")}${m.li ? `<ul>${m.li.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}${figure(m.fig)}`).join("")}</section>` : ""}
  <section class="content">
    <div><h2>${T("Come si fa")}</h2><ol>${t.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol></div>
    ${faq.length ? `<div><h2>${T("Domande frequenti")}</h2>${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div>` : ""}
  </section>
  ${adSlot("tool")}
  ${guides.length ? `<section class="cat"><h2>${T("Guide utili")}</h2><div class="grid">${guides.map(guideCard).join("")}</div></section>` : ""}
  ${related.length ? `<section class="cat"><h2>${T("Altri strumenti")}</h2><div class="grid">${related.map(card).join("")}</div></section>` : ""}
</main>`;
  }
  function privacy() {
    const top = crumbs([{ name: "Home", url: href("") }, { name: "Privacy", url: "" }]);
    if (isEn()) {
      return `<main class="wrap">${top}<article class="prose">
  <h1>Privacy</h1>
  <p>${M.site.name} processes documents directly in your browser. The files you choose are not uploaded to any server: they stay on your device and disappear when you close the page.</p>
  <h2>What we don't collect</h2>
  <p>We don't see, store or analyze the content of your files. No sign-up is needed.</p>
  <h2>Technical data</h2>
  <p>Like any website, the service hosting the pages records technical request data (IP address, browser type) for security and aggregate statistics. Fonts and PDF libraries are served from our own domain (facilepdf.it and ${TOOLS_HOST}).${adsOn() ? "" : " The site uses no third-party services and no cookies."}</p>
  ${adsOn() ? `<h2>Advertising and cookies</h2>
  <p>The site is funded by Google AdSense advertising. Google and its partners may use cookies to show ads, including personalized ones, only if you consent in the message shown on your first visit. You can change your choice at any time with “Cookie preferences” at the bottom of the page.</p>
  <p>Ads never appear in the tools' work area: it is served from a separate address (${TOOLS_HOST}) where no advertising or third-party code is loaded, so ads cannot access the files you open. The <a href="${ihref("security")}">security page</a> explains how.</p>
  <p>How Google uses data: <a href="https://policies.google.com/technologies/partner-sites" rel="noopener">policies.google.com/technologies/partner-sites</a>.</p>` : ""}
  ${adsOn() ? `<h2>Third-party advertising cookies</h2>
  <p>Third-party vendors, including Google, use cookies to serve ads based on your previous visits to this and other websites. Google's use of advertising cookies enables it and its partners to serve ads based on your visits to this site and/or other sites on the Internet.</p>
  <p>You can opt out of personalized advertising in <a href="https://adssettings.google.com" rel="noopener">Google Ads Settings</a>, and opt out of many third-party vendors' cookies at <a href="https://www.youronlinechoices.eu" rel="noopener">youronlinechoices.eu</a> (Europe) or <a href="https://www.aboutads.info/choices" rel="noopener">aboutads.info</a>.</p>` : ""}
  <h2>Browser storage</h2>
  <p>When you pass a file from one tool to another (“Continue with…”), the file is kept in your browser's storage, in the tools' area (${TOOLS_HOST}), for a few moments and then deleted. A file you share with FacilePDF from another app on your phone is moved to the tools' area as soon as you choose a tool.</p>
  <h2>Contact</h2>
  <p>For any privacy question, or to exercise your rights under the GDPR, write to <a href="mailto:${EMAIL}">${EMAIL}</a>.</p>
</article></main>`;
    }
    return `<main class="wrap">${top}<article class="prose">
  <h1>Privacy</h1>
  <p>${M.site.name} elabora i documenti direttamente nel tuo browser. I file che scegli non vengono caricati su nessun server: restano sul tuo dispositivo e spariscono quando chiudi la pagina.</p>
  <h2>Cosa non raccogliamo</h2>
  <p>Non vediamo, non salviamo e non analizziamo il contenuto dei tuoi file. Non serve registrarsi.</p>
  <h2>Dati tecnici</h2>
  <p>Come ogni sito, il servizio che ospita le pagine registra dati tecnici delle richieste (indirizzo IP, tipo di browser) per sicurezza e statistiche aggregate. I caratteri e le librerie per i PDF sono serviti dal nostro stesso dominio (facilepdf.it e ${TOOLS_HOST}).${adsOn() ? "" : " Il sito non usa servizi di terze parti né cookie."}</p>
  ${adsOn() ? `<h2>Pubblicità e cookie</h2>
  <p>Il sito si mantiene con la pubblicità di Google AdSense. Google e i suoi partner possono usare cookie per mostrare annunci, anche personalizzati, solo se dai il consenso nel messaggio che compare alla prima visita. Puoi cambiare scelta in qualsiasi momento con «Preferenze cookie» in fondo alla pagina.</p>
  <p>Gli annunci non compaiono mai nell'area di lavoro degli strumenti: è servita da un indirizzo separato (${TOOLS_HOST}) dove non si carica nessuna pubblicità né codice di terzi, quindi gli annunci non possono accedere ai file che apri. La pagina <a href="${ihref("security")}">Sicurezza</a> spiega come.</p>
  <p>Informazioni su come Google usa i dati: <a href="https://policies.google.com/technologies/partner-sites" rel="noopener">policies.google.com/technologies/partner-sites</a>.</p>` : ""}
  ${adsOn() ? `<h2>Cookie pubblicitari di terze parti</h2>
  <p>Fornitori terzi, tra cui Google, utilizzano cookie per mostrare annunci in base alle tue visite precedenti a questo e ad altri siti. L'uso dei cookie pubblicitari consente a Google e ai suoi partner di mostrare annunci basati sulle tue visite a questo sito e/o ad altri siti su Internet.</p>
  <p>Puoi disattivare la pubblicità personalizzata dalle <a href="https://adssettings.google.com" rel="noopener">Impostazioni annunci di Google</a>, e i cookie di molti fornitori terzi su <a href="https://www.youronlinechoices.eu/it/" rel="noopener">youronlinechoices.eu</a>.</p>` : ""}
  <h2>Memoria del browser</h2>
  <p>Quando passi un file da uno strumento all'altro («Continua con…»), il file viene salvato per pochi istanti nella memoria del tuo browser, nell'area degli strumenti (${TOOLS_HOST}), e poi cancellato. Un file che condividi con FacilePDF da un'altra app del telefono viene spostato nell'area degli strumenti appena scegli lo strumento.</p>
  <h2>Contatti</h2>
  <p>Per qualsiasi domanda sulla privacy, o per esercitare i tuoi diritti previsti dal GDPR, scrivi a <a href="mailto:${EMAIL}">${EMAIL}</a>.</p>
</article></main>`;
  }

  function about() {
    const top = crumbs([{ name: "Home", url: href("") }, { name: isEn() ? "About" : "Chi siamo", url: "" }]);
    const n = M.tools.length;
    if (isEn()) return `<main class="wrap">${top}<article class="prose">
  <h1>About FacilePDF</h1>
  <p class="lead">Simple, free and private PDF tools that work in your browser, with no sign-up and without uploading your files.</p>
  <h2>How it started</h2>
  <p>My wife Cristiana asked me how to work with PDF files. So I asked Claude, Anthropic's AI assistant, to help me put together facilepdf.it: a set of simple tools that do everything on your own device, without sending your files anywhere. The site is dedicated to her.</p>
  <h2>What we want to do</h2>
  <p>Make the PDF chores everyone runs into easy: a form to sign, a document that's too big for an upload form, photos to turn into a PDF, pages to merge or split. Today there are ${n} tools, in Italian and English, with guides for the most common problems.</p>
  <h2>Privacy first</h2>
  <p>Most online PDF services upload your documents to their servers. FacilePDF does the opposite: every tool runs <strong>inside your browser</strong>, using your phone or computer. The tools also run in a separate area of the site, where no advertising or third-party code is loaded and no connection to other sites is allowed. The <a href="${ihref("security")}">security page</a> explains how it works and how to check it yourself.</p>
  <h2>Open source</h2>
  <p>The site's code is <a href="${SOURCE}" rel="noopener">public on GitHub</a>, so anyone can see what it does. It is built on well-known open-source libraries: pdf.js, pdf-lib, qpdf and Tesseract.</p>
  <h2>Free, without sign-up</h2>
  <p>No accounts, no daily limits and no watermarks on your files.</p>
  <h2>Why there are ads</h2>
  <p>The advertising is a contribution towards the Claude subscription that the site was built with and keeps being improved with. Ads appear on the site's pages, never in the area where you open your files.</p>
  <h2>Get in touch</h2>
  <p>Ideas, problems or a tool you'd like to see? <a href="${ihref("contact")}">Contact us</a>.</p>
</article></main>`;
    return `<main class="wrap">${top}<article class="prose">
  <h1>Chi siamo</h1>
  <p class="lead">Strumenti PDF semplici, gratuiti e privati, che funzionano nel browser del tuo PC o telefono, senza registrazione e senza caricare i tuoi file.</p>
  <h2>Com'è nato</h2>
  <p>Il sito è dedicato a mia moglie Cristiana. Mi aveva chiesto come fare per lavorare con alcuni PDF che le servivano per il lavoro. Così con l'aiuto di Claude, l'assistente di intelligenza artificiale di Anthropic, ho messo su facilepdf.it: una raccolta di strumenti semplici che fanno tutto sul tuo dispositivo senza inviare i file su Internet.</p>
  <h2>Cosa vogliamo fare</h2>
  <p>Rendere facili le incombenze con i PDF che capitano a tutti: un modulo da firmare, un documento troppo pesante per un portale o per la PEC, delle foto da trasformare in PDF, pagine da unire o dividere. Oggi gli strumenti sono ${n}, in italiano e in inglese, con guide per i problemi più comuni.</p>
  <h2>Prima di tutto la privacy</h2>
  <p>La maggior parte dei servizi PDF online carica i tuoi documenti sui propri server. FacilePDF fa il contrario: ogni strumento funziona nel browser del tuo telefono o computer. Inoltre gli strumenti girano in un'area separata del sito, dove non viene caricata alcuna pubblicità né codice di terzi e connessione verso altri siti non sono permesse. La pagina <a href="${ihref("security")}">Sicurezza</a> spiega come funziona e come verificarlo da solo.</p>
  <h2>Codice aperto</h2>
  <p>Il codice del sito è <a href="${SOURCE}" rel="noopener">pubblicato su GitHub</a>: chiunque può controllare come funziona. Si basa su librerie open source molto diffuse: pdf.js, pdf-lib, qpdf e Tesseract.</p>
  <h2>Gratis, senza registrazione</h2>
  <p>Nessun account richiesto, nessun limite giornaliero e nessuna filigrana sui tuoi file.</p>
  <h2>Perché c'è la pubblicità</h2>
  <p>Con la pubblicità spero di pagare almeno in parte l'abbonamento a Claude, con cui il sito è stato costruito e continua a essere mantenuto. Gli annunci compaiono nelle pagine del sito, ma mai nell'area dove apri i file.</p>
  <h2>Scrivici</h2>
  <p>Idee, problemi o uno strumento che vorresti? <a href="${ihref("contact")}">Contattaci</a>.</p>
</article></main>`;
  }

  function contact() {
    const top = crumbs([{ name: "Home", url: href("") }, { name: isEn() ? "Contact" : "Contatti", url: "" }]);
    const box = `<p class="contact-mail"><a href="mailto:${EMAIL}">${EMAIL}</a></p>`;
    if (isEn()) return `<main class="wrap">${top}<article class="prose">
  <h1>Contact</h1>
  <p>For questions, suggestions, problems with a tool or privacy requests, write to:</p>
  ${box}
  <p class="muted">If the link doesn't open your email app, copy the address above.</p>
  <h2>Reporting a problem</h2>
  <p>To help us fix it quickly, tell us:</p>
  <ul><li>which tool you were using;</li><li>the device and browser (for example “Android, Chrome”);</li><li>the message that appeared, if any.</li></ul>
  <p><strong>Please don't attach your documents</strong>: we never need them, and the tools work without sending files anywhere.</p>
  <p>We usually reply within a few working days.</p>
</article></main>`;
    return `<main class="wrap">${top}<article class="prose">
  <h1>Contatti</h1>
  <p>Per domande, suggerimenti, problemi con uno strumento o richieste sulla privacy, scrivi a:</p>
  ${box}
  <p class="muted">Se il link non apre l'app di posta, copia l'indirizzo qui sopra.</p>
  <h2>Segnalare un problema</h2>
  <p>Per aiutarci a risolverlo in fretta, indicaci:</p>
  <ul><li>quale strumento stavi usando;</li><li>il dispositivo e il browser (ad esempio «Android, Chrome»);</li><li>il messaggio che è comparso, se c'era.</li></ul>
  <p><strong>Non allegare i tuoi documenti</strong>: non ci servono mai, e gli strumenti funzionano senza inviare file da nessuna parte.</p>
  <p>Di solito rispondiamo entro pochi giorni lavorativi.</p>
</article></main>`;
  }
  function terms() {
    const top = crumbs([{ name: "Home", url: href("") }, { name: isEn() ? "Terms of use" : "Termini d'uso", url: "" }]);
    if (isEn()) return `<main class="wrap">${top}<article class="prose">
  <h1>Terms of use</h1>
  <p class="small muted">Last updated: 5 December 2026</p>
  <h2>The service</h2>
  <p>FacilePDF offers free tools to work with PDF files and images. The tools run in your browser: the files you choose are processed on your device and are not uploaded to our servers.</p>
  <h2>Acceptable use</h2>
  <p>You may use FacilePDF for personal and professional purposes. You must only process files you have the right to use, and you must not use the service for illegal purposes, to infringe other people's rights or to try to disrupt the site.</p>
  <h2>Your files</h2>
  <p>You remain the sole owner of your files and of the results. Since we never receive your documents, keeping copies is up to you: <strong>always keep the originals</strong>, especially before compressing, protecting or modifying a document.</p>
  <h2>No warranty</h2>
  <p>The service is provided “as is” and free of charge. We do our best to keep it working and accurate, but we cannot guarantee it will always be available, error-free or suitable for a specific purpose. Results such as text recognition (OCR) or PDF to Word conversion may contain errors: always check them.</p>
  <h2>Limitation of liability</h2>
  <p>To the extent permitted by law, we are not liable for any loss of data, damage or costs arising from the use of the site or from the impossibility of using it.</p>
  <h2>Signatures and legal value</h2>
  <p>The “Sign PDF” tool adds a graphic signature. It is not a qualified electronic signature: check with the recipient whether it is accepted for your document.</p>
  <h2>Advertising and links</h2>
  <p>The site shows advertising and may contain links to third-party sites, which we do not control and are not responsible for.</p>
  <h2>Changes</h2>
  <p>We may update these terms and the service. The current version is always on this page.</p>
  <h2>Contact</h2>
  <p>For any question about these terms, write to <a href="mailto:${EMAIL}">${EMAIL}</a>.</p>
</article></main>`;
    return `<main class="wrap">${top}<article class="prose">
  <h1>Termini d'uso</h1>
  <p class="small muted">Ultimo aggiornamento: 5 dicembre 2026</p>
  <h2>Il servizio</h2>
  <p>FacilePDF offre strumenti gratuiti per lavorare con file PDF e immagini. Gli strumenti funzionano nel tuo browser: i file che scegli vengono elaborati sul tuo dispositivo e non vengono caricati sui nostri server.</p>
  <h2>Uso consentito</h2>
  <p>Puoi usare FacilePDF per scopi personali e professionali. Devi elaborare solo file che hai il diritto di usare, e non puoi usare il servizio per scopi illeciti, per violare diritti altrui o per tentare di danneggiare il sito.</p>
  <h2>I tuoi file</h2>
  <p>Resti l'unico titolare dei tuoi file e dei risultati. Poiché non riceviamo mai i tuoi documenti, conservarne una copia spetta a te: <strong>conserva sempre gli originali</strong>, soprattutto prima di comprimere, proteggere o modificare un documento.</p>
  <h2>Nessuna garanzia</h2>
  <p>Il servizio è fornito «così com'è» e gratuitamente. Facciamo il possibile perché funzioni bene, ma non possiamo garantire che sia sempre disponibile, privo di errori o adatto a uno scopo specifico. Risultati come il riconoscimento del testo (OCR) o la conversione in Word possono contenere errori: controllali sempre.</p>
  <h2>Limitazione di responsabilità</h2>
  <p>Nei limiti consentiti dalla legge, non siamo responsabili di perdite di dati, danni o costi derivanti dall'uso del sito o dall'impossibilità di usarlo.</p>
  <h2>Firme e valore legale</h2>
  <p>Lo strumento «Firma PDF» aggiunge una firma grafica. Non è una firma digitale qualificata: verifica con il destinatario se è accettata per il tuo documento.</p>
  <h2>Pubblicità e link</h2>
  <p>Il sito mostra pubblicità e può contenere link a siti di terzi, che non controlliamo e di cui non siamo responsabili.</p>
  <h2>Modifiche</h2>
  <p>Possiamo aggiornare questi termini e il servizio. La versione in vigore è sempre in questa pagina.</p>
  <h2>Contatti</h2>
  <p>Per qualsiasi domanda su questi termini, scrivi a <a href="mailto:${EMAIL}">${EMAIL}</a>.</p>
</article></main>`;
  }
  /** Bilingual "page not found" (the address may belong to either language). */
  function notFound() {
    return `<main class="wrap"><section class="hero" style="padding-block:48px">
  <h1>Pagina non trovata</h1>
  <p>L'indirizzo che hai aperto non esiste o è cambiato. Gli strumenti sono tutti nella <a href="/">home</a>.</p>
  <p lang="en" class="muted">Page not found. All the tools are on the <a href="/en/">home page</a>.</p>
  <div class="row"><a class="btn primary" href="/">Vai agli strumenti</a><a class="btn" href="/en/" lang="en">Go to the tools</a></div>
</section></main>`;
  }

  function security() {
    const top = crumbs([{ name: "Home", url: href("") }, { name: isEn() ? "Security and privacy" : "Sicurezza e privacy", url: "" }]);
    const faqs = securityFaq();
    const faqHtml = faqs.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("");
    if (isEn()) return `<main class="wrap">${top}<article class="prose">
  <h1>Security and privacy: your files never leave your device</h1>
  <p>Most online PDF services ask you to <strong>upload</strong> your document: the file travels to their servers, gets processed there and comes back. FacilePDF works differently. Every tool runs <strong>inside your browser</strong>, using your phone's or computer's processor. Your PDF is never sent to us or to anyone else.</p>
  <h2>How it works</h2>
  <ol>
    <li>When you open a tool, your browser downloads the page and the PDF engine (open-source libraries such as pdf.js, pdf-lib, qpdf and Tesseract), just like any web page. The tool itself loads in a separate, isolated area (see below).</li>
    <li>When you choose a file, it is read <strong>locally</strong> by your browser. It is not sent over the internet.</li>
    <li>The result is created on your device and saved with “Download”. When you close the page, nothing is left on our side — because nothing ever reached us.</li>
  </ol>
  <h2>The work area is isolated</h2>
  <p>On a tool page, the part where you choose the file, process it and download the result is a frame served from a separate address, <strong>${TOOLS_HOST}</strong>. The rest of the page (text, guides, ads) comes from facilepdf.it. This separation gives two guarantees:</p>
  <ul>
    <li><strong>The page can't see into the tool.</strong> Browsers don't let a script on one site read the content of a frame from another site (the <em>same-origin policy</em>). So no script on the page, ad scripts included, can read the file you open.</li>
    <li><strong>The tool can't send anything out.</strong> The work area has a strict security policy (<em>Content Security Policy</em>): it can only run FacilePDF's own code, loads nothing from other sites and is forbidden any connection to addresses outside ${TOOLS_HOST}. No advertising or third-party code runs there.</li>
  </ul>
  <p>Advanced users can check it: in the browser's developer tools, the <em>Network</em> panel shows the policy in the <code>Content-Security-Policy</code> header of the ${TOOLS_HOST} page.</p>
  <h2>Check it yourself, in airplane mode</h2>
  <p>You don't have to take our word for it:</p>
  <ol>
    <li>Open FacilePDF and the tool you need (the first visit needs the internet, to download the page).</li>
    <li>Turn on <strong>airplane mode</strong>, or disconnect Wi-Fi.</li>
    <li>Choose your file and use the tool: it works the same, because it doesn't need to send anything.</li>
  </ol>
  <p class="muted">Text recognition (OCR), Protect/Unlock PDF and the HEIC tools download their engine the first time you use them; after that they work offline too.</p>
  <h2>What we don't do</h2>
  <ul>
    <li>We don't receive, store or read your documents.</li>
    <li>We don't ask you to create an account or give your email.</li>
    <li>We don't add watermarks or change your files beyond what you ask.</li>
  </ul>
  <h2>Ideal for confidential documents</h2>
  <p>Because files stay on your device, FacilePDF is a good fit for documents you'd rather not upload anywhere: contracts, payslips, tax returns, bank statements, ID cards, medical records. For an extra layer, you can also <a href="${href("proteggi-pdf")}">password-protect a PDF</a> with 256-bit AES encryption before sending it.</p>
  <h2>Open source</h2>
  <p>The site's code is <a href="${SOURCE}" rel="noopener">public on GitHub</a>. Anyone can read it and check that it does what this page says.</p>
  <h2>Advertising</h2>
  <p>The site is funded by Google AdSense advertising, a contribution towards its running costs. Ads appear on the site's pages (home, guides, the text around the tools), never inside the work area, where no third-party code is loaded. Details are in the <a href="${phref()}">privacy policy</a>.</p>
  <h2>Frequently asked questions</h2>
  ${faqHtml}
</article></main>`;
    return `<main class="wrap">${top}<article class="prose">
  <h1>Sicurezza e privacy: i tuoi file non lasciano il dispositivo</h1>
  <p>La maggior parte dei servizi PDF online ti chiede di <strong>caricare</strong> il documento: il file viaggia su Internet fino ai loro server, viene elaborato e poi torna indietro. FacilePDF funziona diversamente. Ogni strumento lavora <strong>dentro il tuo browser</strong>, usando il processore del tuo telefono o computer. Il tuo PDF non viene mai inviato a noi né a nessun altro.</p>
  <h2>Come funziona</h2>
  <ol>
    <li>Quando apri uno strumento, il browser scarica la pagina e il motore PDF (librerie open source come pdf.js, pdf-lib, qpdf e Tesseract), come per qualsiasi pagina web. Lo strumento vero e proprio si carica in un'area separata e isolata.</li>
    <li>Quando scegli un file, il browser lo legge <strong>in locale</strong> e non viene inviato su Internet.</li>
    <li>Il risultato viene creato sul tuo dispositivo e salvato con «Scarica». Quando chiudi la pagina, da noi non resta nulla, perché nulla ci è mai arrivato.</li>
  </ol>
  <h2>L'area di lavoro è isolata</h2>
  <p>In una pagina strumento, la parte del sito in cui scegli il file, lo elabori e scarichi il risultato è un riquadro servito da un indirizzo separato, <strong>${TOOLS_HOST}</strong>. Il resto della pagina (testi, guide, pubblicità) arriva da facilepdf.it. Questa separazione dà due garanzie:</p>
  <ul>
    <li>I browser impediscono a uno script di un sito di leggere il contenuto di un riquadro di un altro sito (la regola detta <em>same-origin policy</em>). Quindi nessuno script della pagina, nemmeno quelli della pubblicità, può leggere il file che apri.</li>
    <li><strong>Lo strumento non può inviare nulla all'esterno</strong> dato che l'area di lavoro ha una regola di sicurezza severa (<em>Content Security Policy</em>): può eseguire solo il codice di FacilePDF, non carica nulla da altri siti e le è vietata qualunque connessione verso indirizzi diversi da ${TOOLS_HOST}. Lì non gira nessuna pubblicità né codice di terzi.</li>
  </ul>
  <p>Puoi verificare facilmente con gli strumenti per sviluppatori del browser: il pannello <em>Rete</em> mostra la regola nell'intestazione <code>Content-Security-Policy</code> della pagina di ${TOOLS_HOST}.</p>
  <h2>Verificalo da solo, in modalità aereo</h2>
  <p>Non devi fidarti sulla parola:</p>
  <ol>
    <li>Apri FacilePDF e lo strumento che ti serve (la prima visita richiede Internet, per scaricare la pagina).</li>
    <li>Attiva la <strong>modalità aereo</strong>, oppure scollega il Wi-Fi.</li>
    <li>Scegli il file e usa lo strumento: funziona lo stesso, perché non ha bisogno di inviare nulla.</li>
  </ol>
  <p class="muted">Il riconoscimento del testo (OCR), Proteggi/Sblocca PDF e gli strumenti HEIC scaricano il loro motore al primo utilizzo e poi funzionano anche offline.</p>
  <h2>Cosa non facciamo</h2>
  <ul>
    <li>Non riceviamo, non conserviamo e non leggiamo i tuoi documenti.</li>
    <li>Non ti chiediamo di creare un account né di lasciare la tua email.</li>
    <li>Non aggiungiamo filigrane e non modifichiamo i file oltre a ciò che chiedi.</li>
  </ul>
  <h2>Adatto ai documenti riservati</h2>
  <p>Visto che i file restano sul tuo dispositivo, FacilePDF è adatto ai documenti che preferiresti non caricare da nessuna parte: contratti, buste paga, dichiarazioni dei redditi, estratti conto, documenti d'identità, referti medici. Per una protezione in più puoi anche <a href="${href("proteggi-pdf")}">proteggere il PDF con una password</a>, con cifratura AES a 256 bit, prima di inviarlo.</p>
  <h2>Codice aperto</h2>
  <p>Il codice del sito è <a href="${SOURCE}" rel="noopener">pubblico su GitHub</a>. Chiunque può leggerlo e controllare che faccia quello che dice questa pagina.</p>
  <h2>Pubblicità</h2>
  <p>Il sito si mantiene con la pubblicità di Google AdSense, come contributo alle spese. Gli annunci compaiono nelle pagine del sito (home, guide, testi intorno agli strumenti), mai dentro l'area di lavoro, dove non si carica nessun codice di terzi. I dettagli sono nell'<a href="${phref()}">informativa privacy</a>.</p>
  <h2>Domande frequenti</h2>
  ${faqHtml}
</article></main>`;
  }
  function securityFaq() {
    return isEn() ? [
      ["Are my files uploaded to a server?", "No. Every tool runs in your browser, on your device. Your files are never sent to FacilePDF or to third parties."],
      ["How can I be sure?", "Open the tool, then turn on airplane mode and use it: it keeps working because it doesn't send anything. Advanced users can also watch the browser's network panel while using a tool, check the security policy of the work area, or read the site's code, which is public on GitHub."],
      ["Can the ads read my files?", "No. The tools run in a separate area, served from " + TOOLS_HOST + ", where no ads or third-party code are loaded. The browser doesn't let the scripts on the rest of the page, ads included, read what happens in that area."],
      ["Is FacilePDF GDPR-friendly?", "Since your documents are never transferred to us, we don't process their content at all. The privacy policy explains the few technical data that any website records, and the advertising cookies, which are only used with your consent."],
      ["Can I use it for work documents?", "Yes. Many people use browser-based tools precisely so that confidential documents don't leave their device. Always follow your organization's rules on document handling."],
    ] : [
      ["I miei file vengono caricati su un server?", "No. Ogni strumento funziona nel tuo browser, sul tuo dispositivo. I file non vengono mai inviati a FacilePDF né a terzi."],
      ["Come posso esserne sicuro?", "Apri lo strumento, poi attiva la modalità aereo e usalo: continua a funzionare perché non invia nulla. Gli utenti esperti possono anche osservare il pannello «Rete» del browser mentre usano uno strumento, controllare la regola di sicurezza dell'area di lavoro o leggere il codice del sito, che è pubblico su GitHub."],
      ["La pubblicità può leggere i miei file?", "No. Gli strumenti funzionano in un'area separata, servita da " + TOOLS_HOST + ", dove non si carica nessuna pubblicità né codice di terzi. Il browser impedisce agli script del resto della pagina, compresi quelli degli annunci, di leggere quello che succede in quell'area."],
      ["FacilePDF rispetta il GDPR?", "Visto che i tuoi documenti non ci vengono mai trasmessi, non ne trattiamo il contenuto in alcun modo. L'informativa privacy spiega i pochi dati tecnici che ogni sito registra e i cookie pubblicitari, usati solo con il tuo consenso."],
      ["Posso usarlo per documenti di lavoro?", "Sì. Molte persone usano strumenti che lavorano nel browser proprio perché i documenti riservati non lascino il dispositivo. Segui sempre le regole della tua organizzazione sulla gestione dei documenti."],
    ];
  }

  function guideCard(g) {
    return `<a class="card guide-card" href="${ghref(g.slug)}"><span class="ico" data-cat="modifica">${ICONS.guide}</span><h3>${esc(g.title)}</h3><p>${esc(g.short)}</p></a>`;
  }
  function linkTools(html) {
    return html.replace(/\{\{tool:([a-z0-9-]+)\}\}/g, (m, s) => { const t = tool(s); return t ? `<a href="${href(s)}">${esc(t.name)}</a>` : m; });
  }
  /* Groups on the guides index, by Italian slug (English guides follow GUIDE_PAIRS). A guide in no group goes under «Altre guide». */
  const GUIDE_TOPICS = [
    { it: "Inviare e caricare documenti", en: "Sending and uploading documents", slugs: ["ridurre-pdf-sotto-1-mb", "inviare-documenti-pesanti-pec", "scansionare-documento-telefono-pdf"] },
    { it: "Organizzare le pagine", en: "Organizing pages", slugs: ["eliminare-pagine-pdf", "unire-pdf-dal-telefono", "numerazione-bates-pdf"] },
    { it: "Convertire", en: "Converting", slugs: ["convertire-pdf-in-word", "aprire-foto-heic-iphone", "tesi-in-pdfa"] },
    { it: "Firme, privacy e sicurezza", en: "Signatures, privacy and security", slugs: ["firma-grafica-o-digitale", "oscurare-dati-personali-pdf", "siti-pdf-online-sono-sicuri", "pdf-senza-caricarlo-online"] },
  ];
  function guidesIndex() {
    const all = GUIDES();
    const key = (g) => (isEn() ? Object.keys(GUIDE_PAIRS).find((k) => GUIDE_PAIRS[k] === g.slug) : g.slug);
    const used = new Set();
    const groups = GUIDE_TOPICS.map((t) => {
      const list = t.slugs.map((s) => all.find((g) => key(g) === s)).filter(Boolean);
      list.forEach((g) => used.add(g.slug));
      return [isEn() ? t.en : t.it, list];
    });
    groups.push([T("Altre guide"), all.filter((g) => !used.has(g.slug))]);
    const intro = isEn()
      ? ["Each guide starts from a real situation: a file too big for a portal, a scan to send from your phone, a PDF to turn into Word, a document to sign or to clean of personal data. It explains why the problem happens, the steps to solve it with FacilePDF's tools and what to check before you send the file.",
        "The tools in the guides work in your browser: your files are never uploaded. The date at the top of each guide tells you when it was last updated."]
      : ["Ogni guida parte da una situazione concreta: un file troppo pesante per un portale o per la PEC, una scansione da fare col telefono, un PDF da trasformare in Word, un documento da firmare o da ripulire dai dati personali. Spiega perché succede, i passaggi per risolvere con gli strumenti di FacilePDF e cosa controllare prima di inviare il file.",
        "Gli strumenti usati nelle guide funzionano nel browser: i tuoi file non vengono mai caricati su un server. La data in cima a ogni guida indica quando è stata aggiornata l'ultima volta."];
    return `<main class="wrap">${crumbs(guideCrumbs(null))}
  <section class="hero"><h1>${T("Guide")}</h1><p>${isEn() ? "How to solve the most common PDF problems: files that are too big, phone scans, conversions, signatures." : "Come risolvere i problemi più comuni con i PDF: documenti troppo pesanti, scansioni col telefono, invii via PEC, firme."}</p></section>
  <section class="prose guides-intro">${intro.map((p) => `<p>${esc(p)}</p>`).join("")}</section>
  ${groups.filter(([, list]) => list.length).map(([name, list]) => `<section class="cat"><h2>${esc(name)}</h2><div class="grid">${list.map(guideCard).join("")}</div></section>`).join("\n  ")}
</main>`;
  }
  function guidePage(slug) {
    const g = guide(slug);
    const tools = g.tools.map(tool).filter(Boolean);
    const date = new Date(g.date + "T12:00:00Z").toLocaleDateString(isEn() ? "en-GB" : "it-IT", { day: "numeric", month: "long", year: "numeric" });
    return `<main class="wrap">${crumbs(guideCrumbs(g))}
  <article class="prose guide">
    <h1>${esc(g.title)}</h1>
    <p class="small muted">${isEn() ? "Updated " + date : "Aggiornata il " + date}</p>
    ${linkTools(g.body)}
  </article>
  ${adSlot("tool")}
  <section class="cat"><h2>${T("Strumenti usati in questa guida")}</h2><div class="grid">${tools.map(card).join("")}</div></section>
  <section class="cat"><h2>${T("Altre guide")}</h2><div class="grid">${GUIDES().filter((x) => x.slug !== slug).slice(0, 3).map(guideCard).join("")}</div></section>
</main>`;
  }

  window.PDFACILE_VIEWS = { TOOLS_HOST, SITE_HOST, security, securityFaq, toolFaq, about, contact, terms, notFound, ihref, INFO, lang, isEn, withLang, site, allTools, toolByPath, catName, phref, altHref, GUIDE_PAIRS, guide, ghref, guidesIndex, guidePage, toolCrumbs, guideCrumbs, adsOn, adSlot, toolApp, framePath, ICONS, LOGO, esc, href, tool, icon, header, footer, home, toolPage, privacy, card, listed, byPopularity, countLabel };
})();
