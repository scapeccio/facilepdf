/* FacilePDF — proteggi-pdf. Loaded only in this tool's work area, after tools/common.js. */
(function () {
  const { T, V, I, esc, core, tr, isEn, pageGrid, fileHeader, radios, val, plural, loadSingle, isHeic, heicToJpeg, pageParagraphs, extractAll, buildDocx, previewPages } = window.PDFACILE_KIT;

  /* ---------- Proteggi PDF ---------- */
  T["proteggi-pdf"] = {
    needsQpdf: true,
    busyText: "Cifratura in corso…",
    async onFiles(ctx, [file]) {
      const u = core();
      this.bytes = await u.bytes(file); this.file = file;
      ctx.main.innerHTML = fileHeader(file) + `<p class="small muted">Il PDF sarà cifrato con AES a 256 bit. Per aprirlo servirà la password.</p>
        <div class="field"><label for="pw1">Password</label><input id="pw1" type="password" autocomplete="new-password" minlength="4"></div>
        <div class="field"><label for="pw2">Ripeti la password</label><input id="pw2" type="password" autocomplete="new-password"></div>
        <label class="check"><input type="checkbox" id="showpw"> Mostra password</label>`;
      ctx.side.innerHTML = `<h3>Cosa consentire a chi lo apre</h3>
        <label class="check"><input type="checkbox" id="allow-print" checked> Stampare</label>
        <label class="check"><input type="checkbox" id="allow-copy" checked> Copiare testo e immagini</label>
        <label class="check"><input type="checkbox" id="allow-modify" checked> Modificare</label>
        <p class="small muted">Questi limiti sono rispettati dai lettori PDF più diffusi, ma non sono una protezione assoluta. La password per aprire il file, invece, è una cifratura vera.</p>`;
      const check = () => {
        const a = ctx.main.querySelector("#pw1").value, b = ctx.main.querySelector("#pw2").value;
        const ok = a.length >= 4 && a === b;
        ctx.setStatus(a.length < 4 ? "Scegli una password di almeno 4 caratteri" : a !== b ? "Le due password non coincidono" : "Pronto");
        ctx.setReady(ok);
      };
      ctx.main.addEventListener("input", check);
      ctx.main.querySelector("#showpw").onchange = (e) => ctx.main.querySelectorAll("input[type=password],input[data-pw]").forEach((i) => { i.dataset.pw = 1; i.type = e.target.checked ? "text" : "password"; });
      check();
    },
    async run(ctx) {
      const u = core();
      const pw = ctx.main.querySelector("#pw1").value;
      const owner = Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => b.toString(16).padStart(2, "0")).join("");
      const r = [];
      if (!ctx.side.querySelector("#allow-print").checked) r.push("--print=none");
      if (!ctx.side.querySelector("#allow-copy").checked) r.push("--extract=n");
      if (!ctx.side.querySelector("#allow-modify").checked) r.push("--modify=none");
      ctx.progress(null, "Carico il motore di cifratura…");
      const res = await u.runQpdf(this.bytes, ["IN", "--encrypt", pw, owner, "256", ...r, "--", "OUT"]);
      if (!res.ok) {
        if ((await u.encryption(this.bytes)) !== "plain") throw new Error("Questo PDF è già protetto: sbloccalo prima di cambiare la password.");
        throw new Error("Non sono riuscito a proteggere questo PDF.");
      }
      return { title: "PDF protetto", html: '<p class="small muted">Conserva la password: senza di essa il file non si può aprire.</p>', outputs: [{ blob: u.pdfBlob(res.out), name: `${u.baseName(this.file.name)}_protetto.pdf` }] };
    },
  };

  /* ---------- Modifica permessi: limits without a password to open ---------- */
  T["permessi-pdf"] = {
    needsQpdf: true,
    busyText: "Applico i permessi…",
    async onFiles(ctx, [file]) {
      const u = core();
      this.bytes = await u.bytes(file); this.file = file;
      const enc = await u.encryption(this.bytes);
      if (enc === "needs-password") throw u.encryptedError();
      this.restricted = enc === "restricted";
      const box = (id, label) => `<label class="check"><input type="checkbox" id="${id}" checked> ${esc(label)}</label>`;
      ctx.main.innerHTML = fileHeader(file) + `<p class="small muted" style="margin-top:12px">Il PDF si aprirà senza password, ma con i limiti che scegli. ${this.restricted ? "<strong>Ha già dei limiti:</strong> verranno sostituiti da quelli nuovi." : ""}</p>
        <div class="field"><label for="owner">Password per cambiare i permessi (facoltativa)</label><input id="owner" type="password" autocomplete="new-password">
          <span class="hint">Se la lasci vuota ne viene creata una casuale: nessuno, nemmeno tu, potrà cambiare i permessi con i programmi che li rispettano.</span></div>
        <label class="check"><input type="checkbox" id="showpw"> Mostra password</label>`;
      ctx.side.innerHTML = `<h3>Cosa consentire</h3>
        <div class="field"><span class="label">Stampa</span>${radios("pm-print", [["full", "Sì"], ["low", "Bassa qualità"], ["none", "No"]], "full", "cols")}</div>
        ${box("pm-copy", "Copiare testo e immagini")}
        ${box("pm-modify", "Modificare il contenuto")}
        ${box("pm-annotate", "Aggiungere commenti")}
        ${box("pm-form", "Compilare i moduli")}
        ${box("pm-assemble", "Inserire, ruotare o eliminare pagine")}
        <p class="small muted">I permessi sono rispettati dai lettori PDF più diffusi, ma non sono una protezione assoluta: per impedire l'apertura usa «Proteggi PDF».</p>`;
      ctx.main.querySelector("#showpw").onchange = (e) => { ctx.main.querySelector("#owner").type = e.target.checked ? "text" : "password"; };
      const sync = () => {
        const any = val(ctx.side, "pm-print") !== "full" || [...ctx.side.querySelectorAll("input[type=checkbox]")].some((c) => !c.checked);
        ctx.setStatus(any ? "Pronto" : "Togli almeno un permesso");
        ctx.setReady(any);
      };
      ctx.side.addEventListener("change", sync);
      sync();
    },
    async run(ctx) {
      const u = core();
      let bytes = this.bytes;
      if (this.restricted) {
        const d = await u.runQpdf(bytes, ["IN", "--decrypt", "OUT"]);
        if (!d.ok) throw new Error("Non riesco a togliere i limiti attuali di questo PDF.");
        bytes = d.out;
      }
      const owner = ctx.main.querySelector("#owner").value || Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => b.toString(16).padStart(2, "0")).join("");
      const yn = (id) => (ctx.side.querySelector(id).checked ? "y" : "n");
      const args = ["IN", "--encrypt", "", owner, "256", `--print=${val(ctx.side, "pm-print")}`, `--extract=${yn("#pm-copy")}`, `--modify-other=${yn("#pm-modify")}`, `--annotate=${yn("#pm-annotate")}`, `--form=${yn("#pm-form")}`, `--assemble=${yn("#pm-assemble")}`, "--", "OUT"];
      ctx.progress(null, "Carico il motore di cifratura…");
      const res = await u.runQpdf(bytes, args);
      if (!res.ok) throw new Error("Non sono riuscito ad applicare i permessi a questo PDF.");
      return { title: "Permessi applicati", html: '<p class="small muted">Il file si apre normalmente; i lettori PDF più diffusi applicano i limiti scelti.</p>', outputs: [{ blob: u.pdfBlob(res.out), name: `${u.baseName(this.file.name)}_permessi.pdf` }] };
    },
  };
})();
