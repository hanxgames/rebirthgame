/* ReBirth — rehber sayfası (tools/statik.py üretir): paylaşım kutusu (#rehber-veri JSON + #rehber-paylas) ve bölüm videoları.
   Haberlerdeki "Paylaş" penceresi (js/paylas.js): hikâye/gönderi görseli, bağlantı ve Reddit metin gönderisi (Markdown).
   Videolar (.news-video[data-yt]): sayfa açılışında YouTube'a istek gitmez; kapağa dokununca youtube-nocookie oynatıcısı yüklenir. */
(function () {
  "use strict";
  Array.prototype.forEach.call(document.querySelectorAll(".news-video[data-yt]"), function (kutu) {
    kutu.addEventListener("click", function () {
      if (kutu.classList.contains("is-on")) return;
      var id = kutu.getAttribute("data-yt");
      if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return;
      var oyn = document.createElement("iframe");
      oyn.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0&playsinline=1&hl=" + (document.documentElement.lang || "en");
      oyn.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      oyn.allowFullscreen = true;
      oyn.referrerPolicy = "strict-origin-when-cross-origin";
      oyn.title = kutu.getAttribute("aria-label") || "Video";
      kutu.classList.add("is-on");
      kutu.textContent = "";
      kutu.appendChild(oyn);
    });
  });

  var v = document.getElementById("rehber-veri"), kutu = document.getElementById("rehber-paylas");
  if (!v || !kutu || !window.RBPaylas) return;
  var k;
  try { k = JSON.parse(v.textContent); } catch (e) { return; }
  var dil = document.documentElement.lang || "en";
  kutu.appendChild(window.RBPaylas.dugme(k, dil));
  kutu.appendChild(window.RBPaylas.kopya(k, dil));
})();
