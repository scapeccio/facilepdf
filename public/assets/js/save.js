/* FacilePDF — download tab of the tools site (strumenti.facilepdf.it/strumento/scarica/).
   Firefox ignores downloads started inside the isolated frame of a tool page, so the frame opens this tab
   (same origin) and passes it the file directly; this tab, a top-level page, starts the download.
   No ads, no third-party code, and the same strict security policy as the frame. */
(function () {
  const en = new URLSearchParams(location.search).get("lang") === "en";
  document.documentElement.lang = en ? "en" : "it";
  const $ = (id) => document.getElementById(id);
  const T = en
    ? { title: "Download started", wait: "Download in progress…", none: "No file to download", noneHint: "Go back to the tool tab and press Download again.", hint: "If the download didn't start, press the button below. You can close this tab afterwards.", again: "Download again", close: "Close this tab" }
    : { title: "Download avviato", wait: "Download in corso…", none: "Nessun file da scaricare", noneHint: "Torna alla scheda dello strumento e premi di nuovo Scarica.", hint: "Se il download non è partito, premi il pulsante qui sotto. Poi puoi chiudere questa scheda.", again: "Scarica di nuovo", close: "Chiudi questa scheda" };
  let file = null;
  $("title").textContent = T.wait;
  $("again").textContent = T.again;
  $("close").textContent = T.close;
  $("close").onclick = () => window.close();
  $("again").onclick = () => save();

  function save() {
    if (!file) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file.blob);
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 60000);
  }

  window.addEventListener("message", (e) => {
    if (e.origin !== location.origin || e.source !== window.opener || !e.data || e.data.pdfacileSave !== "file" || !(e.data.blob instanceof Blob)) return;
    file = { blob: e.data.blob, name: String(e.data.name || "documento.pdf").replace(/[\\/:*?"<>|]+/g, "_") };
    document.title = file.name;
    $("title").textContent = T.title;
    $("file").textContent = file.name;
    $("hint").textContent = T.hint;
    $("again").hidden = false;
    save();
  });

  if (window.opener) window.opener.postMessage({ pdfacileSave: "ready" }, location.origin);
  setTimeout(() => { if (!file) { $("title").textContent = T.none; $("hint").textContent = T.noneHint; } }, 5000);
})();
