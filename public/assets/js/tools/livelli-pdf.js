/* FacilePDF — livelli-pdf: optional content groups (layers), as CAD drawings, maps and print files have.
   Lists them, previews the page with each one on or off, and saves either the new default visibility or a copy
   with some layers deleted for good (their marked content, images and annotations removed). */
(function () {
  const { T, esc, core, fileHeader, plural, radios, val, csTokens, eachContent, prune } = window.PDFACILE_KIT;

  const refId = (r) => `${r.objectNumber}R${r.generationNumber ? r.generationNumber : ""}`;

  /** OCG refs an /OC value (an OCG or an OCMD) depends on. */
  function ocgsOf(L, C, v) {
    const d = C.lookup(v);
    if (!(d instanceof L.PDFDict)) return [];
    if (d.get(L.PDFName.of("Type"))?.toString() === "/OCMD") {
      const g = d.get(L.PDFName.of("OCGs"));
      if (g instanceof L.PDFRef) return [g];
      const arr = C.lookup(g);
      return arr instanceof L.PDFArray ? arr.asArray().filter((x) => x instanceof L.PDFRef) : [];
    }
    return v instanceof L.PDFRef ? [v] : [];
  }

  T["livelli-pdf"] = {
    busyText: "Salvataggio dei livelli…",
    async onFiles(ctx, [file]) {
      const u = core();
      const L = u.lib();
      this.file = file;
      this.bytes = await u.bytes(file);
      const doc = await u.openEdit(this.bytes);
      if (doc.isEncrypted) throw u.encryptedError();
      const props = doc.catalog.lookup(L.PDFName.of("OCProperties"));
      const ocgs = props instanceof L.PDFDict ? props.lookup(L.PDFName.of("OCGs")) : null;
      const list = ocgs instanceof L.PDFArray ? ocgs.asArray().filter((r) => r instanceof L.PDFRef) : [];
      if (!list.length) throw new Error("Questo PDF non ha livelli. I livelli si trovano di solito nei disegni tecnici (CAD), nelle mappe e nei file per la stampa.");
      const d = props.lookup(L.PDFName.of("D"));
      const off = new Set();
      const offArr = d instanceof L.PDFDict ? d.lookup(L.PDFName.of("OFF")) : null;
      if (offArr instanceof L.PDFArray) offArr.asArray().forEach((r) => r instanceof L.PDFRef && off.add(refId(r)));
      const baseOff = d instanceof L.PDFDict && d.get(L.PDFName.of("BaseState"))?.toString() === "/OFF";
      const onArr = d instanceof L.PDFDict ? d.lookup(L.PDFName.of("ON")) : null;
      const on = new Set(onArr instanceof L.PDFArray ? onArr.asArray().map((r) => r instanceof L.PDFRef && refId(r)) : []);
      this.layers = list.map((r) => {
        const g = doc.context.lookup(r);
        const nm = g instanceof L.PDFDict ? g.lookup(L.PDFName.of("Name")) : null;
        const name = nm && nm.decodeText ? nm.decodeText() : "";
        const id = refId(r);
        return { id, name: name || `Livello ${id}`, visible: baseOff ? on.has(id) : !off.has(id), del: false };
      });
      this.view = await u.openView(this.bytes);
      this.page = 1;
      ctx.main.innerHTML = fileHeader(file, plural(this.view.numPages, "pagina", "pagine")) + `
        <div class="page-stage" id="lv-stage"></div>
        <div class="pager"><button class="btn icon-btn" type="button" id="lv-prev" aria-label="Pagina precedente">←</button><span id="lv-pno"></span><button class="btn icon-btn" type="button" id="lv-next" aria-label="Pagina successiva">→</button></div>`;
      ctx.side.innerHTML = `<h3>${plural(this.layers.length, "livello", "livelli")}</h3>
        <ul class="lv-list">${this.layers.map((l, i) => `<li><label class="check"><input type="checkbox" data-v="${i}" ${l.visible ? "checked" : ""}> <span>${esc(l.name)}</span></label>
          <label class="lv-del small"><input type="checkbox" data-d="${i}"> Elimina</label></li>`).join("")}</ul>
        <p class="hint small muted">Togli la spunta per nascondere un livello nell'anteprima. «Elimina» lo toglie dal file insieme al suo contenuto.</p>
        <div class="field"><span class="label">Nel file salvato</span>${radios("lvmode", [["state", "Livelli nascosti spenti"], ["flatten", "Tieni solo i visibili"]], "state")}</div>
        <p class="hint small muted" id="lv-mode-hint"></p>`;
      ctx.side.addEventListener("change", (e) => {
        const t = e.target;
        if (t.dataset.v != null) this.layers[+t.dataset.v].visible = t.checked;
        if (t.dataset.d != null) {
          const l = this.layers[+t.dataset.d];
          l.del = t.checked;
          const v = ctx.side.querySelector(`[data-v="${t.dataset.d}"]`);
          v.disabled = t.checked;
          v.closest("li").classList.toggle("deleted", t.checked);
        }
        this.render(ctx);
        this.sync(ctx);
      });
      ctx.main.querySelector("#lv-prev").onclick = () => { if (this.page > 1) { this.page--; this.render(ctx); } };
      ctx.main.querySelector("#lv-next").onclick = () => { if (this.page < this.view.numPages) { this.page++; this.render(ctx); } };
      await this.render(ctx);
      this.sync(ctx);
    },
    reset() { if (this.view) { this.view.destroy(); this.view = null; } },
    async render(ctx) {
      const n = this.page, token = (this.token = {});
      const page = await this.view.getPage(n);
      const cfg = await this.view.getOptionalContentConfig();
      for (const l of this.layers) { try { cfg.setVisibility(l.id, l.visible && !l.del); } catch (e) { /* unknown id */ } }
      const width = Math.min(820, ctx.main.clientWidth - 34);
      const base = page.getViewport({ scale: 1, rotation: page.rotate });
      const s = (width / base.width) * Math.min(window.devicePixelRatio || 1, 2);
      const vp = page.getViewport({ scale: s, rotation: page.rotate });
      const c = document.createElement("canvas");
      c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
      const g = c.getContext("2d", { alpha: false });
      g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
      await page.render({ canvasContext: g, viewport: vp, optionalContentConfigPromise: Promise.resolve(cfg) }).promise;
      if (token !== this.token) return;
      c.style.width = width + "px";
      const st = ctx.main.querySelector("#lv-stage");
      st.replaceChildren(c);
      ctx.main.querySelector("#lv-pno").textContent = `Pagina ${n} di ${this.view.numPages}`;
      ctx.main.querySelector("#lv-prev").disabled = n === 1;
      ctx.main.querySelector("#lv-next").disabled = n === this.view.numPages;
    },
    sync(ctx) {
      const del = this.layers.filter((l) => l.del).length, hidden = this.layers.filter((l) => !l.del && !l.visible).length;
      const mode = val(ctx.side, "lvmode");
      ctx.side.querySelector("#lv-mode-hint").textContent = mode === "flatten"
        ? "I livelli nascosti vengono eliminati con il loro contenuto: il file si vede uguale in tutti i programmi."
        : "I livelli restano nel file: chi lo apre può riaccendere quelli spenti dal pannello dei livelli del lettore PDF.";
      ctx.setStatus([del ? plural(del, "livello da eliminare", "livelli da eliminare") : "", hidden ? plural(hidden, "livello nascosto", "livelli nascosti") : ""].filter(Boolean).join(" · ") || "Tutti i livelli visibili");
      ctx.setReady(true);
    },
    async run(ctx) {
      const u = core();
      const L = u.lib();
      const doc = await u.openEdit(this.bytes);
      const C = doc.context;
      const flatten = val(ctx.side, "lvmode") === "flatten";
      const gone = new Set(this.layers.filter((l) => l.del || (flatten && !l.visible)).map((l) => l.id));
      const props = doc.catalog.lookup(L.PDFName.of("OCProperties"));
      if (gone.size) {
        // An /OC value is removed when every layer it depends on is removed.
        const dead = (v) => { const g = ocgsOf(L, C, v); return g.length > 0 && g.every((r) => gone.has(refId(r))); };
        doc.getPages().forEach((page, i) => {
          ctx.progress(i / doc.getPageCount(), `Pagina ${i + 1} di ${doc.getPageCount()}`);
          eachContent(doc, page, (src, res, holder) => {
            const propsDict = res && res.lookup(L.PDFName.of("Properties"));
            const xo = res && res.lookup(L.PDFName.of("XObject"));
            // XObjects belonging to a removed layer: swap them for an empty form in this resource dictionary.
            if (xo instanceof L.PDFDict) {
              for (const [k, ref] of xo.entries()) {
                const st = C.lookup(ref);
                const oc = st && st.dict && st.dict.get(L.PDFName.of("OC"));
                if (oc && dead(oc)) xo.set(k, C.register(C.stream("", { Type: "XObject", Subtype: "Form", BBox: [0, 0, 0, 0] })));
              }
            }
            const toks = csTokens(src);
            const cut = [];
            let start = -1, depth = 0, ops = [];
            for (let j = 0; j < toks.length; j++) {
              const t = toks[j];
              if (t.k !== "op") { ops.push(t); continue; }
              if (start >= 0) {
                if (t.v === "BDC" || t.v === "BMC") depth++;
                else if (t.v === "EMC" && --depth === 0) { cut.push([start, t.e]); start = -1; }
              } else if (t.v === "BDC" && ops.length >= 2 && ops[ops.length - 2].v === "/OC") {
                const last = ops[ops.length - 1];
                let oc = null;
                if (last.k === "name" && propsDict instanceof L.PDFDict) oc = propsDict.get(L.PDFName.of(last.v.slice(1)));
                if (oc && dead(oc)) { start = ops[ops.length - 2].s; depth = 1; }
              }
              ops = [];
            }
            if (start >= 0) cut.push([start, src.length]);
            if (!cut.length) return;
            let out = "", at = 0;
            for (const [a, b] of cut) { out += src.slice(at, a) + " "; at = b; }
            return out + src.slice(at);
          });
          const annots = page.node.Annots();
          if (annots) {
            const keep = annots.asArray().filter((r) => { const a = C.lookup(r); const oc = a instanceof L.PDFDict && a.get(L.PDFName.of("OC")); return !(oc && dead(oc)); });
            if (keep.length !== annots.size()) { if (keep.length) page.node.set(L.PDFName.of("Annots"), C.obj(keep)); else page.node.delete(L.PDFName.of("Annots")); }
          }
        });
      }
      // Default visibility, and the removed layers out of every list that names them.
      const rest = this.layers.filter((l) => !gone.has(l.id));
      const refOf = new Map();
      const ocgs = props.lookup(L.PDFName.of("OCGs"));
      ocgs.asArray().forEach((r) => r instanceof L.PDFRef && refOf.set(refId(r), r));
      const strip = (arr) => {
        if (!(arr instanceof L.PDFArray)) return;
        for (let i = arr.size() - 1; i >= 0; i--) {
          const v = arr.get(i);
          if (v instanceof L.PDFRef && gone.has(refId(v))) arr.remove(i);
          else { const inner = C.lookup(v); if (inner instanceof L.PDFArray) { strip(inner); } }
        }
      };
      strip(ocgs);
      let d = props.lookup(L.PDFName.of("D"));
      if (!(d instanceof L.PDFDict)) { d = C.obj({}); props.set(L.PDFName.of("D"), d); }
      for (const k of ["Order", "RBGroups", "Locked"]) strip(d.lookup(L.PDFName.of(k)));
      const configs = props.lookup(L.PDFName.of("Configs"));
      if (configs instanceof L.PDFArray) props.delete(L.PDFName.of("Configs"));
      d.delete(L.PDFName.of("AS")); // automatic states (print/view) would override the choice
      d.set(L.PDFName.of("BaseState"), L.PDFName.of("ON"));
      d.set(L.PDFName.of("ON"), C.obj(rest.filter((l) => l.visible).map((l) => refOf.get(l.id))));
      d.set(L.PDFName.of("OFF"), C.obj(rest.filter((l) => !l.visible).map((l) => refOf.get(l.id))));
      if (!rest.length) doc.catalog.delete(L.PDFName.of("OCProperties"));
      await doc.flush();
      prune(doc);
      const blob = new Blob([await doc.save({ useObjectStreams: true })], { type: "application/pdf" });
      return {
        title: "Livelli salvati",
        html: `<p class="small muted">${esc([gone.size ? plural(gone.size, "livello eliminato", "livelli eliminati") : "", rest.length ? plural(rest.filter((l) => l.visible).length, "livello visibile", "livelli visibili") : "", rest.some((l) => !l.visible) ? plural(rest.filter((l) => !l.visible).length, "livello spento", "livelli spenti") : ""].filter(Boolean).join(" · "))}</p>`,
        outputs: [{ blob, name: `${u.baseName(this.file.name)}_livelli.pdf` }],
      };
    },
  };
})();
