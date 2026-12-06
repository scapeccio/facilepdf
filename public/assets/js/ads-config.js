/* FacilePDF — pubblicità (Google AdSense).
   Finché "client" è vuoto, il sito non mostra pubblicità e non carica nulla da Google.
   Dopo l'approvazione di AdSense:
   1. client: il tuo codice editore, es. "ca-pub-1234567890123456"
   2. slots: l'ID di ogni unità pubblicitaria creata in AdSense (Annunci → Per unità annuncio → Display)
   3. esegui `npm run build` (crea anche ads.txt e aggiorna le regole di sicurezza) e pubblica.
   Il messaggio per il consenso ai cookie si attiva in AdSense → Privacy e messaggi → GDPR. */
window.PDFACILE_ADS = window.PDFACILE_ADS || {
  client: "ca-pub-8025788534797499",
  slots: {
    home: "2673466926",    // home, tra la prima e la seconda categoria
    tool: "5686643073",    // pagina strumento, sotto l'area di lavoro
    side: "6752312737",    // colonna fissa a destra, solo schermi larghi (160×600)
  },
};
