/* ReBirth — rehber sayfası paylaşımı (tools/statik.py üretir: #rehber-veri JSON + #rehber-paylas kutusu).
   Haberlerdeki "Paylaş" penceresi (js/paylas.js): hikâye/gönderi görseli, bağlantı ve Reddit metin gönderisi (Markdown). */
(function () {
  "use strict";
  var v = document.getElementById("rehber-veri"), kutu = document.getElementById("rehber-paylas");
  if (!v || !kutu || !window.RBPaylas) return;
  var k;
  try { k = JSON.parse(v.textContent); } catch (e) { return; }
  var dil = document.documentElement.lang || "en";
  kutu.appendChild(window.RBPaylas.dugme(k, dil));
  kutu.appendChild(window.RBPaylas.kopya(k, dil));
})();
