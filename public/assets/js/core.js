/* FacilePDF — app runtime: page shell, file intake, thumbnails, action bar,
   results, hand-off between tools and saving. Tool logic lives in tools.js. */
(function () {
  const M = window.PDFACILE;
  const V = window.PDFACILE_VIEWS;
  const SPA = window.PDFACILE_MODE === "spa";
  // A tool's work area served on its own (the isolated frame of a tool page): see Frame below.
  const FRAMED = document.documentElement.classList.contains("framed");
  // A normal page of the site opened on the tools' address (the same files are served there): it must never load
  // advertising next to the work areas, so it shows no ads and goes back to the site's own address.
  const ON_TOOLS_HOST = !FRAMED && location.hostname === V.TOOLS_HOST;
  const BASE = SPA ? "assets/" : "/assets/";
  const TOOLS = (window.PDFACILE_TOOLS = window.PDFACILE_TOOLS || {});
  const { ICONS, esc } = V;

  /* ---------- small helpers ---------- */
  const U = {
    esc,
    BASE,
    el(html) {
      const t = document.createElement("template");
      t.innerHTML = html.trim();
      return t.content.firstElementChild;
    },
    fmtSize(n) {
      if (n < 1024) return n + " B";
      const dec = (x) => (V.lang() === "en" ? x : x.replace(".", ","));
      if (n < 1024 * 1024) return dec((n / 1024).toFixed(n < 10240 ? 1 : 0)) + " KB";
      return dec((n / 1024 / 1024).toFixed(n < 10485760 ? 2 : 1)) + " MB";
    },
    baseName(name) {
      return String(name || "documento").replace(/\.[^.]+$/, "").replace(/[\\/:*?"<>|]+/g, "_").slice(0, 80) || "documento";
    },
    async bytes(file) {
      return new Uint8Array(await file.arrayBuffer());
    },
    pdfBlob(bytes) {
      return new Blob([bytes], { type: "application/pdf" });
    },
    isPdf(file) {
      return file.type === "application/pdf" || /\.pdf$/i.test(file.name);
    },
    sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
    nextFrame: () => new Promise((r) => requestAnimationFrame(() => r())),

    /** "1-3, 5, 8-" → [[1,3],[5,5],[8,max]] (1-based, inclusive). Throws on invalid input. */
    parseRanges(text, max) {
      const out = [];
      const parts = String(text).split(/[,;]+/).map((s) => s.trim()).filter(Boolean);
      if (!parts.length) throw new Error("Scrivi almeno una pagina o un intervallo, ad esempio 1-3, 5.");
      for (const part of parts) {
        const m = part.match(/^(\d*)\s*[-–]\s*(\d*)$/) || part.match(/^(\d+)$/);
        if (!m) throw new Error(`«${part}» non è un intervallo valido. Usa ad esempio 1-3, 5, 8-10.`);
        let a, b;
        if (m.length === 2) { a = b = +m[1]; } else { a = m[1] ? +m[1] : 1; b = m[2] ? +m[2] : max; }
        if (a < 1 || b < 1 || a > max || b > max) throw new Error(`Il documento ha ${max} pagine: «${part}» va oltre.`);
        if (a > b) [a, b] = [b, a];
        out.push([a, b]);
      }
      return out;
    },
    rangesToText(indices) {
      // 0-based sorted indices → "1-3, 5"
      const s = [...indices].sort((a, b) => a - b);
      const parts = [];
      for (let i = 0; i < s.length; i++) {
        let j = i;
        while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++;
        parts.push(i === j ? `${s[i] + 1}` : `${s[i] + 1}-${s[j] + 1}`);
        i = j;
      }
      return parts.join(", ");
    },

    /* ---------- PDF libraries ---------- */
    lib() {
      return window.PDFLib;
    },
    pdfjs() {
      const L = window.pdfjsLib;
      if (!L.GlobalWorkerOptions.workerSrc) L.GlobalWorkerOptions.workerSrc = window.PDFACILE_WORKER || BASE + "vendor/pdf.worker.min.mjs";
      return L;
    },
    /** Opens a PDF with pdf.js for rendering (extra: more getDocument options). Throws Error with code "encrypted" if a password is needed. */
    async openView(bytes, extra = {}) {
      const L = U.pdfjs();
      const task = L.getDocument({
        data: bytes.slice(0),
        ...extra,
        // wasm: decoders for JPEG 2000 and JBIG2 images (common in scans) and colour profiles, all served by this site.
        ...(window.PDFACILE_PREVIEW ? {} : { cMapUrl: BASE + "vendor/cmaps/", cMapPacked: true, standardFontDataUrl: BASE + "vendor/standard_fonts/", wasmUrl: BASE + "vendor/pdfjs-wasm/", iccUrl: BASE + "vendor/pdfjs-iccs/" }),
        // pdf.js 6 never compiles code from a PDF (the old isEvalSupported switch is gone) and scripting stays off.
      });
      task.onPassword = () => {
        task.destroy();
      };
      try {
        const doc = await task.promise;
        // pdf.js 6 moved destroy() from the document to its loading task; the tools still call view.destroy().
        if (typeof doc.destroy !== "function") doc.destroy = () => task.destroy();
        return doc;
      } catch (e) {
        if (e && (e.name === "PasswordException" || /password/i.test(e.message))) throw U.encryptedError();
        throw U.brokenError(e);
      }
    },
    /** Opens a PDF with pdf-lib for editing. */
    async openEdit(bytes) {
      const { PDFDocument } = U.lib();
      try {
        return await PDFDocument.load(bytes, { updateMetadata: false });
      } catch (e) {
        if (e && /encrypt/i.test(e.message || e.name)) throw U.encryptedError();
        throw U.brokenError(e);
      }
    },
    encryptedError() {
      const e = new Error("Questo PDF è protetto da password o da limitazioni. Sbloccalo prima di continuare.");
      e.code = "encrypted";
      return e;
    },
    brokenError(cause) {
      const e = new Error("Il file non sembra un PDF valido o è danneggiato.");
      e.cause = cause;
      return e;
    },
    async savePdf(doc) {
      return U.pdfBlob(await doc.save({ useObjectStreams: true }));
    },

    /** Renders one page (1-based) to a canvas of about `width` CSS px. */
    async renderPage(view, n, { width = 160, scale = null, rotation = 0 } = {}) {
      const page = await view.getPage(n);
      const base = page.getViewport({ scale: 1, rotation: (page.rotate + rotation) % 360 });
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const s = scale || (width / base.width) * dpr;
      const vp = page.getViewport({ scale: s, rotation: (page.rotate + rotation) % 360 });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(vp.width);
      canvas.height = Math.ceil(vp.height);
      const ctx = canvas.getContext("2d", { alpha: false });
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      page.cleanup();
      return canvas;
    },
    /** Renders thumbnails one at a time as they scroll into view. */
    lazyThumbs(view, entries) {
      // entries: [{n, sheet}] — sheet receives the canvas.
      const queue = [];
      let running = false;
      const pump = async () => {
        if (running) return;
        running = true;
        while (queue.length) {
          const item = queue.shift();
          try {
            const c = await U.renderPage(view, item.n, { width: 150 });
            item.sheet.innerHTML = "";
            item.sheet.appendChild(c);
            item.onDone && item.onDone(c);
          } catch (e) { /* leave the blank sheet */ }
        }
        running = false;
      };
      const io = "IntersectionObserver" in window
        ? new IntersectionObserver((list) => {
            for (const en of list) if (en.isIntersecting) {
              io.unobserve(en.target);
              queue.push(en.target.__thumb);
              pump();
            }
          }, { rootMargin: "300px" })
        : null;
      for (const e of entries) {
        e.sheet.__thumb = e;
        if (io) io.observe(e.sheet); else queue.push(e);
      }
      if (!io) pump();
    },
    /** Applies a CSS rotation to a thumbnail canvas, shrinking it when sideways. */
    rotateThumb(canvas, deg) {
      if (!canvas) return;
      const side = deg % 180 !== 0;
      const r = Math.min(canvas.width, canvas.height) / Math.max(canvas.width, canvas.height);
      canvas.style.transform = `rotate(${deg}deg)${side ? ` scale(${r.toFixed(3)})` : ""}`;
    },

    /** Page geometry helper for drawing in "display" coordinates (top-left origin, as the reader sees the page). */
    geom(page) {
      const box = page.getCropBox();
      const rot = (((page.getRotation().angle || 0) % 360) + 360) % 360;
      const dw = rot % 180 ? box.height : box.width;
      const dh = rot % 180 ? box.width : box.height;
      function toPdf(x, y) {
        switch (rot) {
          case 90: return [box.x + y, box.y + x];
          case 180: return [box.x + box.width - x, box.y + y];
          case 270: return [box.x + box.width - y, box.y + box.height - x];
          default: return [box.x + x, box.y + box.height - y];
        }
      }
      return { rot, dw, dh, toPdf };
    },

    async zip(outputs, name) {
      const z = new window.JSZip();
      const used = new Set();
      for (const o of outputs) {
        let n = o.name, i = 2;
        while (used.has(n)) n = o.name.replace(/(\.[^.]+)$/, ` (${i++})$1`);
        used.add(n);
        z.file(n, o.blob);
      }
      return { blob: await z.generateAsync({ type: "blob" }), name };
    },

    /* ---------- qpdf (WebAssembly), loaded on demand ---------- */
    _qpdf: null,
    loadScript(src) {
      return new Promise((res, rej) => {
        const s = document.createElement("script");
        s.src = src;
        s.onload = res;
        s.onerror = () => rej(new Error("Impossibile caricare " + src));
        document.head.appendChild(s);
      });
    },
    async qpdf() {
      if (window.PDFACILE_PREVIEW) throw new Error("Nell'anteprima questa funzione non è attiva: funziona sul sito pubblicato.");
      if (!U._qpdf) {
        U._qpdf = (async () => {
          if (!window.Module || typeof window.Module !== "function") await U.loadScript(BASE + "vendor/qpdf.js");
          const factory = window.Module;
          const log = [];
          const mod = await factory({
            locateFile: () => BASE + "vendor/qpdf.wasm",
            noInitialRun: true,
            print: (t) => log.push(t),
            printErr: (t) => log.push(t),
          });
          mod.__log = log;
          return mod;
        })();
        U._qpdf.catch(() => { U._qpdf = null; });
      }
      return U._qpdf;
    },
    /** Runs qpdf on `bytes`; args use "IN" and "OUT" placeholders. Returns {ok, code, out, log}. */
    async runQpdf(bytes, args) {
      const q = await U.qpdf();
      q.__log.length = 0;
      const id = Math.random().toString(36).slice(2);
      const IN = `/in-${id}.pdf`, OUT = `/out-${id}.pdf`;
      q.FS.writeFile(IN, bytes);
      let code;
      try {
        code = q.callMain(args.map((a) => (a === "IN" ? IN : a === "OUT" ? OUT : a)));
      } catch (e) {
        code = typeof e?.status === "number" ? e.status : 2;
      }
      let out = null;
      try { out = q.FS.readFile(OUT); } catch (e) { /* no output */ }
      try { q.FS.unlink(IN); } catch (e) {}
      try { q.FS.unlink(OUT); } catch (e) {}
      // qpdf exit code 3 = succeeded with warnings.
      return { ok: (code === 0 || code === 3) && !!out, code, out, log: q.__log.join("\n") };
    },
    /** "needs-password" | "restricted" (opens without password but has limits) | "plain". */
    async encryption(bytes) {
      try {
        const d = await U.openView(bytes);
        const perms = await d.getPermissions().catch(() => null);
        d.destroy();
        return perms ? "restricted" : "plain";
      } catch (e) {
        return e.code === "encrypted" ? "needs-password" : "plain";
      }
    },
  };

  /* ---------- saving ---------- */
  const downloadsCap = window.claude && typeof window.claude.use === "function"
    ? window.claude.use("downloads").catch(() => null)
    : Promise.resolve(null);

  /* Firefox (and possibly Safari) ignores downloads started inside a frame served from another site, so in the
     isolated work area those browsers save through a new tab of the tools site: the frame hands the file straight
     to that tab (same origin, no ads), and the tab downloads it. Chromium browsers download from the frame. */
  const saveInTab = () => Frame.inside && !navigator.userAgentData;
  function saveViaTab(blob, name) {
    const w = window.open("/strumento/scarica/" + (V.lang() === "en" ? "?lang=en" : ""), "_blank");
    if (!w) throw new Error("Il browser ha bloccato la scheda per il download: consenti le finestre pop-up per strumenti.facilepdf.it e riprova.");
    const onMessage = (e) => {
      if (e.source !== w || e.origin !== location.origin || !e.data || e.data.pdfacileSave !== "ready") return;
      window.removeEventListener("message", onMessage);
      w.postMessage({ pdfacileSave: "file", blob, name }, location.origin);
    };
    window.addEventListener("message", onMessage);
    setTimeout(() => window.removeEventListener("message", onMessage), 120000);
    return true;
  }

  async function saveFile(blob, name) {
    if (saveInTab()) return saveViaTab(blob, name);
    const cap = await downloadsCap;
    if (cap) {
      try {
        await cap.save({ filename: name, data: blob });
        return true;
      } catch (e) {
        if (e && e.code === "declined") return false;
        if (e && e.code === "rejected_extension") throw new Error("Questo tipo di file non si può scaricare da qui.");
        if (e && e.code === "host_unavailable") throw new Error("Questa app non può salvare file: apri la pagina in un browser.");
        if (e && e.code === "rate_limited") throw new Error("Attendi un attimo e riprova.");
        // fall through to a normal download
      }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 60000);
    return true;
  }
  function canShareFiles(blob, name) {
    if (SPA || !navigator.canShare) return false;
    try {
      return navigator.canShare({ files: [new File([blob], name, { type: blob.type })] });
    } catch (e) {
      return false;
    }
  }

  /* ---------- hand-off between tools (IndexedDB, a few minutes at most) ---------- */
  const Handoff = {
    db() {
      return new Promise((res, rej) => {
        const r = indexedDB.open("pdfacile", 1);
        r.onupgradeneeded = () => r.result.createObjectStore("handoff");
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
    },
    async put(files) {
      try {
        const db = await Handoff.db();
        const items = files.map((f) => ({ name: f.name, type: f.type || "application/pdf", blob: f.blob || f }));
        await new Promise((res, rej) => {
          const tx = db.transaction("handoff", "readwrite");
          tx.objectStore("handoff").put({ ts: Date.now(), items }, "pending");
          tx.oncomplete = res;
          tx.onerror = () => rej(tx.error);
        });
        return true;
      } catch (e) {
        return false;
      }
    },
    async peek() {
      try {
        const db = await Handoff.db();
        const v = await new Promise((res) => {
          const r = db.transaction("handoff").objectStore("handoff").get("pending");
          r.onsuccess = () => res(r.result);
          r.onerror = () => res(null);
        });
        if (!v || Date.now() - v.ts > 15 * 60 * 1000) return null;
        return v.items.map((i) => new File([i.blob], i.name, { type: i.type }));
      } catch (e) {
        return null;
      }
    },
    async clear() {
      try {
        const db = await Handoff.db();
        db.transaction("handoff", "readwrite").objectStore("handoff").delete("pending");
      } catch (e) {}
    },
  };

  function accepts(tool, file) {
    return tool.accept.split(",").some((a) => {
      a = a.trim();
      if (a === "application/pdf") return U.isPdf(file);
      if (a.endsWith("/*")) return (file.type || "").startsWith(a.slice(0, -1));
      if (a.startsWith(".")) return file.name.toLowerCase().endsWith(a);
      return file.type === a || (a.startsWith("image/") && new RegExp("\\." + a.split("/")[1] + "$", "i").test(file.name));
    });
  }

  function goTo(slug) {
    if (Frame.inside) Frame.post({ type: "go", slug });
    else location.href = V.href(slug);
  }
  /** Scrolls an element into view; inside the frame, the tool page does the scrolling. */
  function reveal(el, block) {
    if (!Frame.inside) return el.scrollIntoView({ behavior: "smooth", block });
    const r = el.getBoundingClientRect();
    Frame.post({ type: "scroll", y: Math.round(r.top + window.scrollY), h: Math.round(r.height), block });
  }

  /* ---------- isolated work area ----------
     On the published site a tool page (with its ads) shows the work area in an iframe served from another
     origin (strumenti.facilepdf.it). The browser's same-origin policy keeps every script of the tool page,
     ads included, out of that frame, and the frame's own security rules (CSP) forbid it any connection
     to other sites. The two sides only exchange layout messages: no file ever goes from the frame to the page. */
  const Frame = {
    inside: FRAMED && window.parent !== window,
    post(msg) {
      // Layout data only (sizes, positions, a tool name): never file contents. Sent only to the page's own
      // origin, never "*": the browser drops a message whose target origin does not match the parent.
      if (!Frame.inside) return;
      const data = Object.assign({ pdfacile: 1 }, msg);
      for (const o of Frame.parents()) window.parent.postMessage(data, o);
    },
    /** Origins the parent page may have: the one the browser reports (ancestorOrigins, or the referrer) if trusted,
        otherwise every allowed origin, since a mismatched target is simply discarded. */
    parents() {
      if (Frame._parents) return Frame._parents;
      let seen = "";
      try { seen = (location.ancestorOrigins && location.ancestorOrigins[0]) || (document.referrer && new URL(document.referrer).origin) || ""; } catch (e) { /* unknown */ }
      const all = [location.origin, ...(document.documentElement.dataset.parents || "").split(" ").filter(Boolean)];
      return (Frame._parents = seen && Frame.trusted(seen) ? [seen] : [...new Set(all)]);
    },
    /** Origins allowed to embed the frame and talk to it (listed by the build on <html data-parents>). */
    trusted(origin) {
      if (origin === location.origin) return true;
      if ((document.documentElement.dataset.parents || "").split(" ").includes(origin)) return true;
      const local = (o) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o);
      return local(location.origin) && local(origin);
    },
    /** Inside the frame: report the height, follow the visible part of the page, accept shared files. */
    serve(api) {
      if (!Frame.inside) return;
      const root = document.documentElement;
      root.classList.add("in-frame");
      let last = 0;
      const height = () => {
        const h = Math.ceil(document.body.getBoundingClientRect().height);
        if (h !== last) { last = h; Frame.post({ type: "height", h }); }
      };
      new ResizeObserver(height).observe(document.body);
      window.addEventListener("message", (e) => {
        if (e.source !== window.parent || !Frame.trusted(e.origin) || !e.data || !e.data.pdfacile) return;
        const d = e.data;
        if (d.type === "viewport") {
          // Where the page's visible area starts and ends, so the action bar and the side panel stay in view.
          root.style.setProperty("--vp-top", Math.max(0, +d.top || 0) + "px");
          root.style.setProperty("--vp-bottom", Math.max(0, +d.bottom || 0) + "px");
        } else if (d.type === "files" && Array.isArray(d.files) && api) {
          api.intake(d.files.filter((f) => f instanceof File));
        }
      });
      height();
      Frame.post({ type: "ready" });
    },
    /** On the tool page: load the frame, size it, and pass on files shared from another app. */
    async mount(frame) {
      const site = frame.dataset.site || "";
      const prod = site && [site, site.replace("://", "://www.")].includes(location.origin);
      const origin = window.PDFACILE_FRAME_ORIGIN || (prod && frame.dataset.origin) || location.origin;
      const isolated = origin !== location.origin;
      let ready = false, pending = null, late = null;
      const send = (msg) => frame.contentWindow && frame.contentWindow.postMessage(Object.assign({ pdfacile: 1 }, msg), origin);
      const deliver = () => { if (ready && pending) { send({ type: "files", files: pending }); pending = null; } };
      let queued = false;
      const viewport = () => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => {
          queued = false;
          const r = frame.getBoundingClientRect();
          send({ type: "viewport", top: Math.round(Math.max(0, -r.top)), bottom: Math.round(Math.max(0, r.bottom - window.innerHeight)) });
        });
      };
      window.addEventListener("message", (e) => {
        if (e.source !== frame.contentWindow || e.origin !== origin || !e.data || !e.data.pdfacile) return;
        const d = e.data;
        if (d.type === "height") {
          frame.style.height = Math.max(120, Math.min(+d.h || 0, 100000)) + "px";
          viewport();
        } else if (d.type === "ready") {
          ready = true;
          if (late) { late.remove(); late = null; }
          viewport();
          deliver();
        } else if (d.type === "go") {
          const t = V.allTools().find((x) => x.slug === d.slug);
          if (t) location.href = V.href(t.slug);
        } else if (d.type === "scroll") {
          const top = frame.getBoundingClientRect().top + window.scrollY + (+d.y || 0);
          const y = d.block === "center" ? top - Math.max(16, (window.innerHeight - (+d.h || 0)) / 2) : top - 16;
          window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
        }
      });
      window.addEventListener("scroll", viewport, { passive: true });
      window.addEventListener("resize", viewport);
      frame.src = origin + frame.dataset.path;
      // If the work area never answers (no connection, tools address unreachable), say so instead of showing a blank box.
      setTimeout(() => {
        if (ready) return;
        late = U.el(`<p class="notice error" role="alert">${esc(V.isEn() ? "The tool didn't load. Check your connection and reload the page." : "Lo strumento non si è caricato. Controlla la connessione e ricarica la pagina.")}</p>`);
        frame.after(late);
      }, 20000);
      // A file shared from another app (Android "Share") arrives on this site's storage: hand it to the
      // frame and delete it here, before any ad script is loaded on this page.
      if (isolated) {
        const list = await Handoff.peek();
        if (list && list.length) { await Handoff.clear(); pending = list; deliver(); }
      }
    },
  };

  /* ---------- advertising (Google AdSense, off until configured in ads-config.js) ---------- */
  const Ads = {
    cfg: window.PDFACILE_ADS || {},
    on() { return V.adsOn() && !ON_TOOLS_HOST; },
    demo() { return !V.adsOn() && !ON_TOOLS_HOST && !!window.PDFACILE_ADS_DEMO; },
    loaded: false,
    load() {
      if (Ads.loaded) return;
      Ads.loaded = true;
      const s = document.createElement("script");
      s.async = true;
      s.crossOrigin = "anonymous";
      s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(Ads.cfg.client);
      document.head.appendChild(s);
    },
    fill(box) {
      const name = box.dataset.ad;
      if (box.dataset.filled) return;
      // The side column only exists on wide screens: don't request an ad nobody sees.
      if (name === "side" && !window.matchMedia("(min-width: 1480px)").matches) return;
      const slot = (Ads.cfg.slots || {})[name];
      if (Ads.on() && slot) {
        const size = name === "side" ? 'style="display:inline-block;width:160px;height:600px"' : 'style="display:block" data-ad-format="auto" data-full-width-responsive="true"';
        box.innerHTML = `<span class="ad-label">Pubblicità</span><ins class="adsbygoogle" ${size} data-ad-client="${esc(Ads.cfg.client)}" data-ad-slot="${esc(slot)}"></ins>`;
        box.hidden = false;
        box.dataset.filled = "1";
        Ads.load();
        try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
        // Open the slot only when an ad is really shown (AdSense marks the <ins> "filled" or "unfilled").
        const ins = box.querySelector("ins");
        const check = () => { const st = ins.getAttribute("data-ad-status"); box.classList.toggle("ad-filled", st === "filled"); return !!st; };
        if (!check()) { const mo = new MutationObserver(() => { if (check()) mo.disconnect(); }); mo.observe(ins, { attributes: true, attributeFilter: ["data-ad-status"] }); }
      } else if (Ads.demo()) {
        const where = { home: "home", tool: "sotto lo strumento", side: "colonna laterale 160×600" }[name];
        box.innerHTML = `<span class="ad-label">Pubblicità</span><div class="ad-demo">Spazio pubblicitario · ${where}</div>`;
        box.hidden = false;
        box.dataset.filled = "1";
      }
    },
    fillAll(root) {
      root.querySelectorAll("[data-ad]").forEach(Ads.fill);
      const link = root.querySelector("#cookie-settings");
      if (link && Ads.on() && Object.values(Ads.cfg.slots || {}).some(Boolean)) {
        link.hidden = false;
        link.onclick = (e) => {
          e.preventDefault();
          // Google's consent message (AdSense → Privacy e messaggi) lets visitors change their choice.
          window.googlefc = window.googlefc || {};
          window.googlefc.callbackQueue = window.googlefc.callbackQueue || [];
          window.googlefc.callbackQueue.push(() => window.googlefc.showRevocationMessage && window.googlefc.showRevocationMessage());
        };
      }
    },
  };

  /* ---------- suggestion chips ("Continua con…", files shared from another app) ---------- */
  /** Fills `box` with one chip per tool: the first `limit` (popular first), the others behind «Altri strumenti». */
  function toolChips(box, tools, limit, make, first = []) {
    // `first`: tools to suggest before the popular ones (a tool's `next` in meta.js).
    const rank = (t) => { const i = first.indexOf(t.slug); return i < 0 ? first.length : i; };
    const list = V.byPopularity(tools).map((t, i) => [t, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map((x) => x[0]);
    list.forEach((t, i) => { const c = make(t); if (i >= limit) c.hidden = true; box.append(c); });
    if (list.length > limit) {
      const more = U.el(`<button class="chip more-chip" type="button">${esc(V.isEn() ? `More tools (${list.length - limit})` : `Altri strumenti (${list.length - limit})`)}</button>`);
      more.onclick = () => { box.querySelectorAll(".chip[hidden]").forEach((c) => (c.hidden = false)); more.remove(); };
      box.append(more);
    }
  }

  /* ---------- home: search, categories (an accordion on phones), «Mostra tutti» ---------- */
  const fold = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  function mountCatalog(root) {
    const catalog = root.querySelector("#catalog");
    if (!catalog) return;
    document.documentElement.classList.add("js");
    const phone = window.matchMedia("(max-width: 640px)");
    const sections = [...catalog.querySelectorAll(".acc")];
    const setOpen = (s, open) => { s.classList.toggle("closed", !open); s.querySelector(".acc-btn").setAttribute("aria-expanded", String(open)); };
    // On phones the categories start closed (the one in the address, e.g. /#organizza, open).
    const fromHash = () => decodeURIComponent(location.hash.slice(1));
    if (phone.matches) sections.forEach((s) => setOpen(s, s.id === fromHash()));
    window.addEventListener("hashchange", () => { const s = sections.find((x) => x.id === fromHash()); if (s) setOpen(s, true); });
    sections.forEach((s) => {
      s.querySelector(".acc-btn").onclick = () => { if (phone.matches) setOpen(s, s.classList.contains("closed")); };
      const more = s.querySelector(".more");
      if (more) more.onclick = () => { s.classList.add("open-all"); more.remove(); };
    });
    // Search: name, description and keywords of every tool (variants included), accents ignored.
    const input = root.querySelector("#tool-search");
    const out = root.querySelector("#search-results");
    if (!input || !out) return;
    if (phone.matches && input.dataset.short) input.placeholder = input.dataset.short;
    const index = V.allTools().map((t) => ({ t, text: fold([t.name, t.short, t.kw, V.catName(t.cat)].join(" ")) }));
    const run = () => {
      const q = input.value.trim();
      const words = fold(q).split(/\s+/).filter(Boolean);
      if (!words.length) { out.hidden = true; out.innerHTML = ""; catalog.hidden = false; return; }
      const hits = V.byPopularity(index.filter((x) => words.every((w) => x.text.includes(w))).map((x) => x.t));
      const n = hits.length;
      const title = V.isEn() ? `${n} ${n === 1 ? "result" : "results"} for “${q}”` : `${n} ${n === 1 ? "risultato" : "risultati"} per «${q}»`;
      out.innerHTML = `<h2>${esc(title)}</h2>${n ? `<div class="grid">${hits.map((t) => V.card(t)).join("")}</div>`
        : `<p class="muted">${esc(V.isEn() ? "No tool found. Try another word, or browse the categories below." : "Nessuno strumento trovato. Prova con un'altra parola o sfoglia le categorie qui sotto.")}</p>`}`;
      out.hidden = false;
      catalog.hidden = n > 0;
    };
    input.addEventListener("input", run);
    input.addEventListener("keydown", (e) => { if (e.key === "Escape") { input.value = ""; run(); } });
    input.form.addEventListener("submit", (e) => { e.preventDefault(); const first = out.querySelector(".card"); if (first) location.href = first.href; });
    root.querySelectorAll(".search-hint [data-q]").forEach((b) => (b.onclick = () => { input.value = b.dataset.q; run(); input.focus(); }));
    if (input.value) run(); // the browser may restore the text when going back
  }

  /* ---------- tool page controller ---------- */
  function mountTool(app) {
    const slug = app.dataset.tool;
    // Tools whose result is not the PDF itself (images, text, tables, attachments, a comparison report).
    const NO_PDF_OUT = new Set(["pdf-in-jpg", "pdf-in-png", "pdf-in-webp", "pdf-in-word", "pdf-in-excel", "pdf-in-csv", "pdf-in-testo", "estrai-immagini-pdf", "estrai-allegati-pdf", "confronta-pdf"]);
    const meta = V.tool(slug);
    const impl = TOOLS[slug];
    const drop = app.querySelector("#drop");
    const input = app.querySelector("#file-input");
    let files = [];
    let busyLock = false;

    const notice = U.el('<div class="notice error" role="alert" hidden></div>');
    const work = U.el(`<div class="work${impl.side === false ? " no-side" : ""}${impl.sideFirst ? " side-first" : ""}" hidden>
        <div class="panel main"></div>
        ${impl.side === false ? "" : '<aside class="panel side"></aside>'}
      </div>`);
    const busy = U.el(`<div class="panel busy" hidden aria-live="polite"><strong class="busy-text">Elaborazione…</strong><div class="bar indeterminate"><i></i></div><span class="small muted busy-sub"></span></div>`);
    const result = U.el('<div class="panel result" hidden aria-live="polite"></div>');
    const bar = U.el(`<div class="actionbar" hidden>
        <span class="status"></span>
        <span class="row"><button class="btn ghost" type="button" data-act="restart">Ricomincia</button>
        <button class="btn primary big" type="button" data-act="run">${esc(meta.action)}</button></span>
      </div>`);
    // A digitally signed PDF loses its signature when it is changed: say so before the person works on it.
    const sigNote = U.el('<p class="notice warn" role="note" hidden>Hai scelto un PDF firmato digitalmente. Qualsiasi modifica rende la firma non valida: il PDF che scaricherai non risulterà più firmato. Conserva l\'originale e, se serve, fallo firmare di nuovo dopo le modifiche.</p>');
    app.prepend(notice);
    notice.after(sigNote);
    if ((impl.needsQpdf || impl.needsEngine) && window.PDFACILE_PREVIEW) {
      app.prepend(U.el('<p class="notice">Nell\'anteprima su claude.ai questo strumento non è attivo, perché usa un motore che sarà incluso nel sito pubblicato. Gli altri strumenti funzionano.</p>'));
    }
    app.append(work, busy, result, bar);
    const main = work.querySelector(".main");
    const side = work.querySelector(".side");
    const runBtn = bar.querySelector('[data-act="run"]');

    const ctx = {
      meta, U, main, side, files: () => files,
      setStatus(t) { bar.querySelector(".status").textContent = t || ""; },
      setReady(ok) { runBtn.disabled = !ok; },
      setActionLabel(t) { runBtn.textContent = t; },
      progress(fraction, text) {
        const b = busy.querySelector(".bar");
        if (fraction == null) { b.classList.add("indeterminate"); b.firstElementChild.style.width = ""; }
        else { b.classList.remove("indeterminate"); b.firstElementChild.style.width = Math.round(fraction * 100) + "%"; }
        if (text != null) busy.querySelector(".busy-sub").textContent = text;
      },
      /** Opens the file picker to add more files (multi-file tools). */
      pickMore() { input.click(); },
      error: showError,
      restart,
    };

    function showError(e) {
      const msg = typeof e === "string" ? e : e && e.message ? e.message : "Si è verificato un errore.";
      notice.innerHTML = esc(msg);
      if (e && e.code === "notext" && files[0]) {
        const b = U.el('<button class="btn" type="button" style="margin-left:8px">Usa l\'OCR</button>');
        b.onclick = async () => { await Handoff.put([files[0]]); goTo("ocr-pdf"); };
        notice.append(" ", b);
      }
      if (e && e.code === "encrypted" && files[0]) {
        const b = U.el('<button class="btn" type="button" style="margin-left:8px">Sblocca questo PDF</button>');
        b.onclick = async () => { await Handoff.put([files[0]]); goTo("sblocca-pdf"); };
        notice.append(" ", b);
      }
      notice.hidden = false;
      reveal(notice, "center");
      if (e && !(e instanceof Error && !e.cause) && e.cause) console.error(e.cause);
    }
    function show(view) {
      drop.hidden = view !== "drop";
      work.hidden = view !== "work";
      busy.hidden = view !== "busy";
      result.hidden = view !== "result";
      bar.hidden = view !== "work";
    }
    function restart() {
      files = [];
      main.innerHTML = "";
      if (side) side.innerHTML = "";
      result.innerHTML = "";
      notice.hidden = true;
      sigNote.hidden = true;
      input.value = "";
      impl.reset && impl.reset();
      show("drop");
      if (impl.noFileNeeded) { show("work"); Promise.resolve(impl.onFiles(ctx, [], { append: false })).catch(showError); }
    }

    async function intake(list) {
      notice.hidden = true;
      const incoming = [...list].filter((f) => f && f.size !== undefined);
      if (!incoming.length) return;
      const ok = incoming.filter((f) => accepts(meta, f));
      if (!ok.length) {
        showError(meta.accept.includes("pdf") ? "Scegli un file PDF." : "Scegli immagini JPG, PNG o WebP.");
        return;
      }
      if (ok.length < incoming.length) setTimeout(() => showError(`${incoming.length - ok.length} file ignorati perché non sono del tipo giusto.`), 0);
      const append = meta.multiple && files.length > 0 && !work.hidden;
      const newFiles = meta.multiple ? ok : ok.slice(0, 1);
      files = append ? files.concat(newFiles) : newFiles;
      show("work");
      ctx.setReady(false);
      ctx.setStatus("Caricamento…");
      try {
        await impl.onFiles(ctx, newFiles, { append });
        if (!append) sigNote.hidden = true;
        if (!NO_PDF_OUT.has(slug) && (await signed(newFiles))) sigNote.hidden = false;
      } catch (e) {
        if (!append) restart();
        showError(e);
      }
    }

    async function signed(list) {
      const kit = window.PDFACILE_KIT;
      if (!kit || !kit.forms) return false;
      for (const f of list) if (U.isPdf(f) && kit.forms.hasDigitalSignature(await U.bytes(f))) return true;
      return false;
    }

    input.addEventListener("change", () => intake(input.files).finally(() => { input.value = ""; }));
    ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("over"); }));
    ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("over"); }));
    drop.addEventListener("drop", (e) => intake(e.dataTransfer.files));
    // Files dropped on the work area are added (multi-file tools).
    work.addEventListener("dragover", (e) => { if (meta.multiple) e.preventDefault(); });
    work.addEventListener("drop", (e) => { if (meta.multiple) { e.preventDefault(); intake(e.dataTransfer.files); } });

    bar.querySelector('[data-act="restart"]').onclick = restart;
    runBtn.onclick = async () => {
      if (busyLock) return;
      busyLock = true;
      notice.hidden = true;
      busy.querySelector(".busy-text").textContent = impl.busyText || "Elaborazione in corso…";
      ctx.progress(null, "");
      show("busy");
      await U.nextFrame();
      try {
        const res = await impl.run(ctx);
        (Array.isArray(res) ? res : res.outputs).forEach((o) => { o.name = window.PDFACILE_I18N.tName(o.name); });
        renderResult(res);
        show("result");
        reveal(result, "start");
      } catch (e) {
        show("work");
        showError(e);
      } finally {
        busyLock = false;
      }
    };

    function renderResult(res) {
      const outputs = Array.isArray(res) ? res : res.outputs;
      const extra = Array.isArray(res) ? "" : res.html || "";
      const title = (!Array.isArray(res) && res.title) || (outputs.length > 1 ? `${outputs.length} file pronti` : "Fatto!");
      result.innerHTML = `<span class="done-ico">${ICONS.check}</span><h2>${esc(title)}</h2>${extra}<div class="files"></div><div class="row main-actions" style="justify-content:center"></div>`;
      const list = result.querySelector(".files");
      const actions = result.querySelector(".main-actions");
      const saveBtn = (o, label, primary) => {
        const b = U.el(`<button class="btn ${primary ? "primary big" : ""}" type="button">${ICONS.download}<span>${esc(label)}</span></button>`);
        b.onclick = async () => {
          try { await saveFile(o.blob, o.name); } catch (e) { showError(e); }
        };
        return b;
      };
      if (outputs.length === 1) {
        const o = outputs[0];
        list.append(U.el(`<div class="file"><span>${esc(o.name)}</span><small>${U.fmtSize(o.blob.size)}</small></div>`));
        actions.append(saveBtn(o, "Scarica", true));
        if (canShareFiles(o.blob, o.name)) {
          const s = U.el(`<button class="btn big" type="button">${ICONS.share}<span>Condividi</span></button>`);
          s.onclick = () => navigator.share({ files: [new File([o.blob], o.name, { type: o.blob.type })] }).catch(() => {});
          actions.append(s);
        }
      } else {
        const shown = outputs.slice(0, 50);
        for (const o of shown) {
          const row = U.el(`<div class="file"><span>${esc(o.name)}</span><span class="row"><small>${U.fmtSize(o.blob.size)}</small></span></div>`);
          const b = U.el(`<button class="btn icon-btn" type="button" aria-label="Scarica ${esc(o.name)}">${ICONS.download}</button>`);
          b.onclick = async () => { try { await saveFile(o.blob, o.name); } catch (e) { showError(e); } };
          row.querySelector(".row").append(b);
          list.append(row);
        }
        if (outputs.length > shown.length) list.append(U.el(`<p class="small muted">… e altri ${outputs.length - shown.length} file, inclusi nello ZIP.</p>`));
        const zipBtn = U.el(`<button class="btn primary big" type="button">${ICONS.download}<span>Scarica tutto (ZIP)</span></button>`);
        zipBtn.onclick = async () => {
          zipBtn.disabled = true;
          try {
            const z = await U.zip(outputs, (res.zipName || U.baseName(files[0]?.name) + "_facilepdf") + ".zip");
            await saveFile(z.blob, z.name);
          } catch (e) { showError(e); } finally { zipBtn.disabled = false; }
        };
        actions.append(zipBtn);
      }
      // With several files, the download button comes before the (possibly long) list.
      if (outputs.length > 1) {
        list.before(actions);
        list.prepend(U.el(`<span class="small muted">File inclusi nello ZIP (puoi anche scaricarli uno per uno)</span>`));
      }
      const again = U.el('<button class="btn ghost" type="button">Ricomincia</button>');
      again.onclick = restart;
      actions.append(again);

      // "Continua con…" for a single PDF result.
      if (outputs.length === 1 && /\.pdf$/i.test(outputs[0].name)) {
        const next = V.listed().filter((t) => t.slug !== slug && t.accept.includes("pdf") && t.slug !== "sblocca-pdf");
        const chips = U.el(`<div style="display:grid;gap:8px;justify-items:center"><span class="small muted">Continua con questo file</span><div class="chips"></div></div>`);
        toolChips(chips.querySelector(".chips"), next, 6, (t) => {
          const c = U.el(`<button class="chip" type="button" data-cat="${t.cat}">${V.icon(t)}${esc(t.name)}</button>`);
          c.onclick = async () => {
            await Handoff.put([{ name: outputs[0].name, type: "application/pdf", blob: outputs[0].blob }]);
            goTo(t.slug);
          };
          return c;
        }, (V.tool(slug) || {}).next || []);
        result.append(chips);
      }
    }

    show("drop");
    // Tools that can start without a file (e.g. text typed in the page).
    if (impl.noFileNeeded) {
      show("work");
      Promise.resolve(impl.onFiles(ctx, [], { append: false })).catch(showError);
    }
    // A file handed over from another tool or shared from another app.
    Handoff.peek().then((list) => {
      if (!list) return;
      const ok = list.filter((f) => accepts(meta, f));
      if (ok.length) { Handoff.clear(); intake(ok); }
    });
    return { intake };
  }

  /* ---------- home: files shared from other apps ---------- */
  async function mountHome(root) {
    const box = root.querySelector("#shared");
    if (!box) return false;
    const list = await Handoff.peek();
    if (!list || !list.length) return false;
    const isPdf = list.every(U.isPdf);
    box.className = "shared-banner";
    box.innerHTML = `<strong>${list.length === 1 ? `Hai aperto «${esc(list[0].name)}»` : `Hai aperto ${list.length} file`}</strong><span class="small">Scegli cosa farne:</span><div class="chips" style="justify-content:flex-start"></div>`;
    const chips = box.querySelector(".chips");
    toolChips(chips, V.listed().filter((t) => (isPdf ? t.accept.includes("pdf") : !t.accept.includes("pdf"))), 8,
      (t) => U.el(`<a class="chip" data-cat="${t.cat}" href="${V.href(t.slug)}">${V.icon(t)}${esc(t.name)}</a>`));
    box.hidden = false;
    return true;
  }

  /* ---------- boot ---------- */
  function renderSpa() {
    const root = document.getElementById("root");
    let hash = location.hash.replace(/^#/, "");
    const en = hash === "en" || hash.startsWith("en-");
    window.PDFACILE_LANG = en ? "en" : "it";
    document.documentElement.lang = window.PDFACILE_LANG;
    if (en) hash = hash.replace(/^en-?/, "");
    const name = M.site.name;
    let mainHtml, title, kind = "home", id = "";
    const t = V.toolByPath(hash);
    const gslug = en ? (hash.startsWith("guide-") && hash.slice(6)) : (hash.startsWith("guida-") && hash.slice(6));
    const g = gslug && V.guide(gslug);
    if (t) { mainHtml = V.toolPage(t.slug); title = t.title; kind = "tool"; id = t.slug; }
    else if (g) { mainHtml = V.guidePage(g.slug); title = `${g.title} | ${name}`; kind = "guide"; id = g.slug; }
    else if (hash === (en ? "guides" : "guide")) { mainHtml = V.guidesIndex(); title = `${en ? "Guides" : "Guide"} | ${name}`; kind = "guides"; }
    else if (hash === "privacy") { mainHtml = V.privacy(); title = `Privacy | ${name}`; kind = "privacy"; }
    else if (Object.keys(V.INFO).some((k) => V.INFO[k][en ? 1 : 0] === hash)) {
      kind = Object.keys(V.INFO).find((k) => V.INFO[k][en ? 1 : 0] === hash);
      mainHtml = V[kind]();
      title = `${{ about: en ? "About" : "Chi siamo", contact: en ? "Contact" : "Contatti", terms: en ? "Terms of use" : "Termini d'uso", security: en ? "Security and privacy" : "Sicurezza e privacy" }[kind]} | ${name}`;
    }
    else { mainHtml = V.home(); title = name; }
    root.innerHTML = V.header(kind, id) + mainHtml + V.footer();
    document.title = title;
    window.scrollTo(0, 0);
    bind(root);
  }
  /** Suggests the other language once, when the browser language doesn't match the page. */
  function languageHint(root) {
    if (SPA) return;
    const pageLang = V.lang();
    const browser = (navigator.language || "").slice(0, 2).toLowerCase();
    const wantEn = pageLang === "it" && browser && browser !== "it";
    const wantIt = pageLang === "en" && browser === "it";
    if (!wantEn && !wantIt) return;
    try { if (localStorage.getItem("pdfacile-langhint")) return; } catch (e) {}
    const link = root.querySelector(".lang-switch");
    if (!link) return;
    const bar = U.el(`<div class="lang-hint wrap" role="note"><span>${wantEn ? "This page is also available in English." : "Questa pagina è disponibile anche in italiano."}</span>
      <a class="btn" href="${link.getAttribute("href")}">${wantEn ? "English version" : "Versione italiana"}</a>
      <button class="btn ghost icon-btn" type="button" aria-label="${wantEn ? "Close" : "Chiudi"}">×</button></div>`);
    bar.querySelector("button").onclick = () => { bar.remove(); try { localStorage.setItem("pdfacile-langhint", "1"); } catch (e) {} };
    root.querySelector(".site-header").after(bar);
  }
  /** Long press on the logo (touch screens) shows the dedication instead of opening the link menu. */
  function dedication(root) {
    const logo = root.querySelector(".logo");
    if (!logo) return;
    let timer = null, shown = false;
    logo.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse") return;
      shown = false;
      timer = setTimeout(() => {
        shown = true;
        logo.classList.add("show-dedica");
        setTimeout(() => logo.classList.remove("show-dedica"), 2500);
      }, 550);
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => logo.addEventListener(ev, () => clearTimeout(timer)));
    logo.addEventListener("contextmenu", (e) => { if (shown || timer) e.preventDefault(); });
    logo.addEventListener("click", (e) => { if (shown) { e.preventDefault(); shown = false; } });
  }
  async function bind(root) {
    if (V.lang() === "en") window.PDFACILE_I18N.translateTree(root.body || root);
    if (FRAMED) {
      // The isolated work area: no ads, no header, nothing but the tool.
      const app = root.querySelector("#app");
      if (app && TOOLS[app.dataset.tool]) Frame.serve(mountTool(app));
      return;
    }
    if (ON_TOOLS_HOST) { location.replace("https://" + V.SITE_HOST + location.pathname + location.search + location.hash); return; }
    languageHint(root);
    dedication(root);
    mountCatalog(root);
    const app = root.querySelector("#app");
    const frame = root.querySelector("#tool-frame");
    if (app && TOOLS[app.dataset.tool]) { mountTool(app); Ads.fillAll(root); }
    else if (frame) { await Frame.mount(frame).catch(() => {}); Ads.fillAll(root); }
    // A file shared from another app waits in this site's storage: no ads on the page while it does.
    else if (!(await mountHome(root).catch(() => false))) Ads.fillAll(root);
  }

  window.PDFACILE_CORE = { U, saveFile, Handoff, goTo, Ads, Frame };

  document.addEventListener("DOMContentLoaded", () => {
    if (SPA) {
      window.addEventListener("hashchange", renderSpa);
      renderSpa();
    } else {
      bind(document);
      if ("serviceWorker" in navigator && window.isSecureContext && !ON_TOOLS_HOST) {
        const reg = FRAMED ? navigator.serviceWorker.register("/strumento/sw.js", { scope: "/strumento/" }) : navigator.serviceWorker.register("/sw.js");
        // Keep this page and the files it loaded for offline use (they were requested before the worker controlled the page).
        reg.then(() => navigator.serviceWorker.ready).then((r) => {
          const assets = performance.getEntriesByType("resource").map((x) => x.name).filter((n) => n.startsWith(location.origin + "/assets/"));
          if (r.active) r.active.postMessage({ page: location.pathname, assets });
        }).catch(() => {});
      }
    }
  });
})();
