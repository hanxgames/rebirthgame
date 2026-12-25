/* ReBirth ana sayfası (2026-12-24): dil, film döngüsü, haritadan şehre kaydırma, perde, beş harita, kriz dosyaları, galeri,
 * canlı gazete, telsiz, mini oyunlar. Kitaplık yok. */
(function () {
  "use strict";
  var doc = document.documentElement;
  var body = document.body;
  doc.classList.add("js");
  var I = window.RB_I18N || { tr: {}, en: {} };
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var genis = window.matchMedia("(min-width: 861px)");
  var saveData = !!(navigator.connection && navigator.connection.saveData);

  /* ------------------------------------------------------------------ dil */
  /* 11 dil (js/dil.js); tr/en sözlüğü i18n.js'te, diğerleri js/i18n/<kod>.js (başlarken yüklenir). Eksik anahtar en → tr'ye düşer. */
  var D = window.RBDil;
  // eski ?lang= ana sayfa adresleri (oyun, paylaşımlar, Google dizini) o dilin statik sayfasına gider: /?lang=en → /en/
  if (!D.sabit()) {
    var eskiDil = D.coz(new URLSearchParams(location.search).get("lang"));
    if (eskiDil) { location.replace(D.sayfa(eskiDil) + location.hash); return; }
  }
  var lang = D.sec();
  function t(k) {
    var v = (I[lang] || {})[k];
    if (v == null && lang !== "tr") v = (I.en || {})[k];
    if (v == null) v = (I.tr || {})[k];
    return v == null ? k : v;
  }
  window.RBSite = { t: t, lang: function () { return lang; } };
  function ml() { return D.ana(lang); }   // ses, fragman ve ekran görüntüleri yalnız tr/en

  function applyLang(first) {
    D.uygula(lang);
    document.title = t("meta.title");
    var md = $('meta[name="description"]');
    if (md) md.setAttribute("content", t("meta.desc"));
    $$("[data-i18n]").forEach(function (e) { var v = t(e.getAttribute("data-i18n")); if (typeof v === "string") e.textContent = v; });
    $$("[data-i18n-html]").forEach(function (e) { e.innerHTML = t(e.getAttribute("data-i18n-html")); });
    $$("[data-i18n-attr]").forEach(function (e) {
      e.getAttribute("data-i18n-attr").split(",").forEach(function (p) {
        var kv = p.split(":");
        if (kv.length === 2) e.setAttribute(kv[0].trim(), t(kv[1].trim()));
      });
    });
    $("#soundBtn").setAttribute("aria-label", t("nav.sound"));
    $("#burger").setAttribute("aria-label", t("nav.menu"));
    $$("a[data-keep-lang]").forEach(function (a) { a.href = a.getAttribute("data-keep-lang") + "?lang=" + lang; });
    // rehberler yalnız tr/en (tools/statik.py): Türkçe → /tr/rehber/, diğer diller İngilizcesi
    $$("a[data-rehber]").forEach(function (a) { a.href = lang === "tr" ? "/tr/rehber/" : "/en/guide/"; });
    $$("a[data-rehber-yol]").forEach(function (a) { var y = a.getAttribute("data-rehber-yol").split("|"); a.href = lang === "tr" ? "/tr/rehber/" + y[0] + "/" : "/en/guide/" + y[1] + "/"; });
    kareler();
    krizKur();
    galeriKur();
    gazeteKur();
    updateBests();
    if (!first) {
      document.dispatchEvent(new CustomEvent("rb:lang"));
      if (arc.started) mountGame(arc.id);
    }
  }
  D.menu($("#langBtn"), lang, function (k) {
    D.yukle(k, function () { lang = k; applyLang(false); sfx("ui_tik", 0.5); });
  }, true);

  function sfx(n, v) { if (window.RBHost) RBHost.sfx(n, v); }

  /* ------------------------------------------------------------------ dile göre kareler (arayüzlü ekranlar tr/en) */
  function kareler() {
    $$("img[data-kare]").forEach(function (im) { im.src = "assets/kare/" + im.getAttribute("data-kare") + "_" + ml() + (im.getAttribute("data-kare") === "sefer" && window.innerWidth > 700 ? "" : "_k") + ".webp"; });
  }

  /* ------------------------------------------------------------------ kriz masası: liste + dosya */
  var CRISES = [
    { k: "c1", ico: "✚", c: "#66b86b", days: 120 }, { k: "c2", ico: "◎", c: "#ee6a5c", days: 90 },
    { k: "c3", ico: "≋", c: "#52a1e0", days: 70 }, { k: "c4", ico: "☑", c: "#b698ea", days: 80 },
    { k: "c5", ico: "➜", c: "#f1ad2a", days: 100 }, { k: "c6", ico: "◉", c: "#5cc9d6", days: 150 },
    { k: "c7", ico: "❄", c: "#bfe0ff", days: 90 }
  ];
  var krizSec = 0;
  function krizKur() {
    $("#krizListe").innerHTML = CRISES.map(function (c, i) {
      return '<button type="button" role="tab" aria-selected="' + (i === krizSec) + '" class="' + (i === krizSec ? "is-on" : "") + '" style="--c:' + c.c + '" data-i="' + i + '"><em aria-hidden="true">' +
        c.ico + "</em><b>" + t(c.k + ".n") + "</b><span>" + t(c.k + ".t") + "</span></button>";
    }).join("");
    krizDosya();
  }
  function krizDosya() {
    var c = CRISES[krizSec];
    $("#krizDosya").innerHTML = '<div class="kriz__ust">' + t(c.k + ".t") + ", " + t(c.k + ".m") + "</div><h3>" + t(c.k + ".n") + "</h3><p>" + t(c.k + ".b") +
      '</p><div class="kriz__alt"><span>' + c.days + " " + t("crisis.days") + '</span><em class="rozet">' + t("dis.premium") + "</em></div>";
  }
  $("#krizListe").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    krizSec = +b.getAttribute("data-i");
    $$("#krizListe button").forEach(function (x, i) { x.classList.toggle("is-on", i === krizSec); x.setAttribute("aria-selected", i === krizSec); });
    krizDosya();
    sfx("damga", 0.35);
  });

  /* ------------------------------------------------------------------ galeri şeridi + büyük görüntü */
  var GAL = ["tarsel", "*sefer", "*insa", "kesra", "*meclis", "*emir", "gece", "*golge", "varzan", "*politika", "halvarya", "*hedef", "saranis", "*gazete", "ucak", "*olay", "gunbatimi"];
  function kare(ad, kucuk) { return "assets/kare/" + (ad.charAt(0) === "*" ? ad.slice(1) + "_" + ml() : ad) + (kucuk ? "_k" : "") + ".webp"; }
  function galeriKur() {
    $("#galleryGrid").innerHTML = GAL.map(function (g, i) {
      return '<button type="button" data-i="' + i + '" aria-label="' + (i + 1) + " / " + GAL.length + '"><img src="' + kare(g, true) + '" alt="ReBirth" loading="lazy" decoding="async" width="760" height="428"></button>';
    }).join("");
  }
  var lb = { el: $("#lightbox"), img: $("#lightboxImg"), i: 0 };
  $("#galleryGrid").addEventListener("click", function (e) {
    var f = e.target.closest("button");
    if (!f) return;
    lb.i = +f.getAttribute("data-i");
    lb.img.src = kare(GAL[lb.i], false);
    lb.el.classList.add("is-open");
    lb.el.setAttribute("aria-hidden", "false");
    body.style.overflow = "hidden";
  });
  $(".gal-ok").addEventListener("click", function (e) {
    var b = e.target.closest("button"), s = $("#galleryGrid");
    if (b) s.scrollBy({ left: +b.getAttribute("data-yon") * (s.firstChild.offsetWidth + 10), behavior: reduce ? "auto" : "smooth" });
  });
  function stepLightbox(d) { lb.i = (lb.i + d + GAL.length) % GAL.length; lb.img.src = kare(GAL[lb.i], false); }
  function closeLightbox() {
    lb.el.classList.remove("is-open");
    lb.el.setAttribute("aria-hidden", "true");
    body.style.overflow = "";
  }
  lb.el.addEventListener("click", function (e) { if (e.target === lb.img) stepLightbox(1); else closeLightbox(); });

  /* ------------------------------------------------------------------ gazete: haberler.json (oyunun menüsüyle ortak akış) */
  var haber = null;
  function gazeteKur() {
    var ic = $("#gzIc");
    if (!haber) { ic.innerHTML = '<div class="paper__bos"></div>'; return; }
    function m(o) { return o ? (o[lang] || o.en || o.tr || "") : ""; }
    function kac(x) { return String(x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
    function yol(h) { return "haberler.html?lang=" + lang + "#" + encodeURIComponent(h.id); }
    function gor(h) { var g = h.gorsel; if (g && typeof g === "object") g = g[lang] || g.en || g.tr; return g ? String(g).replace(/^https:\/\/rebirthgame\.tr\//, "") : ""; }
    function gun(h) { try { return new Date(h.tarih + "T12:00:00").toLocaleDateString(D.html(lang), { day: "numeric", month: "long", year: "numeric" }); } catch (e) { return h.tarih; } }
    var hep = (haber.haberler || []).concat(haber.guncellemeler || []).filter(function (h) { return h && h.id && h.baslik && !(h.bitis && Date.now() >= Date.parse(String(h.bitis).slice(0, 10)) + 864e5); })
      .sort(function (a, b) { return String(b.eklendi || b.tarih).localeCompare(String(a.eklendi || a.tarih)); }).slice(0, 5);
    if (!hep.length) return;
    var b = hep[0], son = (haber.guncellemeler || [])[0];
    $("#gzSayi").textContent = son && son.surum ? t("news.ver") + " " + son.surum : "";
    $("#gzTarih").textContent = gun(b);
    ic.innerHTML = '<div class="paper__main"><a href="' + yol(b) + '"><img class="paper__photo" src="' + kac(gor(b)) + '" alt="" loading="lazy" width="640" height="360"><h3 class="paper__head">' + kac(m(b.baslik)) +
      '</h3></a><p class="paper__lead">' + kac(m(b.ozet)) + '</p></div><div class="paper__side">' + hep.slice(1).map(function (h) {
        return '<a href="' + yol(h) + '"><img src="' + kac(gor(h)) + '" alt="" loading="lazy" width="116" height="65"><h4>' + kac(m(h.baslik)) + "</h4><span>" + kac(gun(h)) + "</span></a>";
      }).join("") + "</div>";
  }
  new IntersectionObserver(function (ents, o) {
    if (!ents[0].isIntersecting) return;
    o.disconnect();
    fetch("haberler.json?t=" + Math.floor(Date.now() / 300000)).then(function (r) { return r.json(); }).then(function (j) { haber = j; gazeteKur(); }).catch(function () {});
  }, { rootMargin: "900px 0px" }).observe($("#gazete"));

  /* ------------------------------------------------------------------ mini oyun salonu */
  var arc = { stage: $("#arcStage"), cur: null, id: "hava", started: false, visible: false };
  function updateBests() {
    $$(".arc-tab").forEach(function (b) {
      var v = window.RBHost ? RBHost.best(b.getAttribute("data-game")) : 0;
      b.querySelector(".arc-tab__best").textContent = v > 0 ? t("arc.best") + " " + v : "";
    });
  }
  function loadGame(id, cb) {
    if (window.RBGames && window.RBGames[id]) return cb();
    var s = document.createElement("script");
    s.src = "js/games/" + id + ".js";
    s.onload = cb;
    s.onerror = function () { arc.stage.innerHTML = '<div class="arcade__loading">—</div>'; };
    body.appendChild(s);
  }
  function mountGame(id) {
    if (arc.cur) { try { arc.cur.destroy(); } catch (e) {} arc.cur = null; }
    arc.id = id;
    arc.started = true;
    arc.stage.innerHTML = '<div class="arcade__loading">' + t("arc.loading") + "</div>";
    loadGame(id, function () {
      if (arc.id !== id) return;
      arc.stage.innerHTML = "";
      try { arc.cur = RBHost.mount(id, arc.stage, function () { updateBests(); }); } catch (e) { console.error(e); }
      if (!arc.visible && arc.cur && arc.cur.pause) arc.cur.pause();
    });
  }
  $("#arcTabs").addEventListener("click", function (e) {
    var b = e.target.closest(".arc-tab");
    if (!b || (b.classList.contains("is-on") && arc.started)) return;
    $$(".arc-tab").forEach(function (x) { x.classList.toggle("is-on", x === b); });
    sfx("ui_onay", 0.45);
    mountGame(b.getAttribute("data-game"));
  });
  new IntersectionObserver(function (ents) {
    ents.forEach(function (en) {
      arc.visible = en.isIntersecting;
      if (en.isIntersecting) {
        if (!arc.started) mountGame(arc.id);
        else if (arc.cur && arc.cur.resume) arc.cur.resume();
      } else if (arc.cur && arc.cur.pause) arc.cur.pause();
    });
  }, { rootMargin: "120px 0px" }).observe(arc.stage);

  /* ------------------------------------------------------------------ ses: müzik + efekt + seslendirme */
  var music = null, soundOn = false, duck = 1, musicTween = null;
  try { if (localStorage.getItem("rb_mute") == null && window.RBHost) RBHost.setMuted(true); } catch (e) {}
  soundOn = window.RBHost ? !RBHost.isMuted() : false;
  var soundBtn = $("#soundBtn");
  function musicTarget() { return soundOn && !document.hidden ? 0.32 * duck : 0; }
  function fadeMusic() {
    if (!music) return;
    var target = musicTarget();
    if (target > 0 && music.paused) { var p = music.play(); if (p && p.catch) p.catch(function () {}); }
    if (musicTween) clearInterval(musicTween);
    musicTween = setInterval(function () {
      var v = music.volume + (target - music.volume) * 0.18;
      if (Math.abs(v - target) < 0.01) { v = target; clearInterval(musicTween); musicTween = null; if (v === 0) music.pause(); }
      music.volume = clamp(v, 0, 1);
    }, 40);
  }
  function setSound(on) {
    soundOn = on;
    if (window.RBHost) RBHost.setMuted(!on);
    soundBtn.setAttribute("aria-pressed", on ? "true" : "false");
    if (on && !music) { music = new Audio("assets/audio/muzik_menu.mp3"); music.loop = true; music.volume = 0; }
    fadeMusic();
  }
  function setDuck(d) { duck = d; fadeMusic(); }
  soundBtn.setAttribute("aria-pressed", soundOn ? "true" : "false");
  soundBtn.addEventListener("click", function () { setSound(!soundOn); if (soundOn) sfx("ui_onay", 0.5); });
  if (soundOn) {
    /* daha önce sesi açmış ziyaretçi: müzik ilk dokunuşta başlar (tarayıcı otomatik çalma kuralı) */
    var kick = function () { setSound(true); window.removeEventListener("pointerdown", kick); window.removeEventListener("keydown", kick); };
    window.addEventListener("pointerdown", kick);
    window.addEventListener("keydown", kick);
  }
  document.addEventListener("visibilitychange", fadeMusic);

  /* ------------------------------------------------------------------ telsiz (oyun içi seslendirme + dalga) */
  var radio = { el: $("#radio"), cv: $("#radioWave"), audio: null, actx: null, an: null, buf: null, live: false, visible: false, raf: 0, btn: null };
  radio.cx = radio.cv.getContext("2d");
  function radioSize() {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    radio.cv.width = Math.round(radio.cv.clientWidth * dpr);
    radio.cv.height = Math.round(60 * dpr);
  }
  function radioDraw(ts) {
    radio.raf = 0;
    var c = radio.cx, w = radio.cv.width, h = radio.cv.height;
    c.clearRect(0, 0, w, h);
    c.strokeStyle = "rgba(82,161,224,.12)";
    c.lineWidth = 1;
    for (var gx = 0; gx < w; gx += w / 24) { c.beginPath(); c.moveTo(gx, 0); c.lineTo(gx, h); c.stroke(); }
    c.lineWidth = Math.max(1.5, h / 30);
    c.strokeStyle = radio.live ? "#7fc4ff" : "rgba(127,196,255,.45)";
    c.beginPath();
    var n = 160, i, y;
    if (radio.live && radio.an) radio.an.getByteTimeDomainData(radio.buf);
    for (i = 0; i <= n; i++) {
      var x = (i / n) * w;
      if (radio.live && radio.an) {
        var v = (radio.buf[Math.floor((i / n) * (radio.buf.length - 1))] - 128) / 128;
        y = h / 2 + v * h * 0.9;
      } else {
        y = h / 2 + Math.sin(i * 0.35 + ts * 0.004) * h * 0.03 + (Math.random() - 0.5) * h * 0.05;
      }
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.stroke();
    if (radio.visible || radio.live) radio.raf = requestAnimationFrame(radioDraw);
  }
  function radioLoop() { if (!radio.raf) radio.raf = requestAnimationFrame(radioDraw); }
  function radioStop() {
    radio.live = false;
    radio.el.classList.remove("is-live");
    if (radio.btn) radio.btn.classList.remove("is-playing");
    setDuck(1);
  }
  radio.el.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-voice]");
    if (!b) return;
    if (!soundOn) setSound(true);
    if (!radio.actx) {
      try {
        radio.actx = new (window.AudioContext || window.webkitAudioContext)();
        radio.an = radio.actx.createAnalyser();
        radio.an.fftSize = 1024;
        radio.buf = new Uint8Array(radio.an.fftSize);
        radio.an.connect(radio.actx.destination);
      } catch (err) { radio.actx = null; }
    }
    if (radio.actx && radio.actx.state === "suspended") radio.actx.resume();
    if (radio.audio) { radio.audio.pause(); radioStop(); }
    var a = new Audio("assets/audio/ses/" + ml() + "/" + b.getAttribute("data-voice") + ".mp3");
    radio.audio = a;
    if (radio.actx) { try { radio.actx.createMediaElementSource(a).connect(radio.an); } catch (err) {} }
    a.addEventListener("ended", function () { if (radio.audio === a) radioStop(); });
    radio.btn = b;
    b.classList.add("is-playing");
    radio.el.classList.add("is-live");
    radio.live = true;
    setDuck(0.3);
    var p = a.play();
    if (p && p.catch) p.catch(function () { radioStop(); });
    radioLoop();
  });

  /* ------------------------------------------------------------------ felaket efektleri (canvas) */
  var fxCards = $$(".il[data-fx]").map(function (card) {
    var cv = card.querySelector(".dis__fx");
    return { card: card, type: card.getAttribute("data-fx"), cv: cv, cx: cv.getContext("2d"), p: [], vis: false, w: 0, h: 0, next: 0, flash: 0, haze: null };
  });
  function fxSize(f) {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    f.w = f.cv.width = Math.round(f.cv.clientWidth * dpr);
    f.h = f.cv.height = Math.round(f.cv.clientHeight * dpr);
    f.p = [];
    var i, n;
    if (f.type === "rain") {
      n = 150;
      for (i = 0; i < n; i++) f.p.push({ x: Math.random() * f.w * 1.3, y: Math.random() * f.h, l: (10 + Math.random() * 18) * dpr, s: (9 + Math.random() * 9) * dpr });
    } else if (f.type === "dust") {
      n = 110;
      for (i = 0; i < n; i++) f.p.push({ x: Math.random() * f.w, y: Math.random() * f.h, r: (0.6 + Math.random() * 2.2) * dpr, s: (0.6 + Math.random() * 2.6) * dpr, a: 0.15 + Math.random() * 0.45, o: Math.random() * 6 });
      f.haze = f.cx.createLinearGradient(0, 0, f.w, 0);
      f.haze.addColorStop(0, "rgba(216,176,113,0)");
      f.haze.addColorStop(0.5, "rgba(216,176,113,.16)");
      f.haze.addColorStop(1, "rgba(216,176,113,0)");
    } else if (f.type === "snow" || f.type === "ash") {
      // Halvarya: yavaş, salınan kar; Saranis: rüzgârla yatık düşen kül + volkan tarafında nabız gibi kızıl parıltı
      var kar = f.type === "snow";
      n = kar ? 140 : 120;
      for (i = 0; i < n; i++) f.p.push({ x: Math.random() * f.w, y: Math.random() * f.h, r: (kar ? 0.8 + Math.random() * 2.2 : 0.7 + Math.random() * 2) * dpr, s: (kar ? 0.35 + Math.random() * 1.1 : 0.5 + Math.random() * 1.3) * dpr, a: kar ? 0.45 + Math.random() * 0.5 : 0.25 + Math.random() * 0.5, o: Math.random() * 6 });
      if (!kar) {
        f.haze = f.cx.createRadialGradient(f.w * 0.22, f.h * 0.85, 0, f.w * 0.22, f.h * 0.85, f.w * 0.55);
        f.haze.addColorStop(0, "rgba(255,120,50,.32)");
        f.haze.addColorStop(1, "rgba(255,120,50,0)");
      }
    } else {
      for (i = 0; i < 70; i++) f.p.push({ live: 0, x: 0, y: 0, vx: 0, vy: 0, r: 0, a: 0, dust: false });
    }
  }
  function quake(f) {
    f.card.classList.remove("is-shaking");
    void f.card.offsetWidth;
    f.card.classList.add("is-shaking");
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var pts = [[0.35, 0.46], [0.65, 0.48], [0.5, 0.5], [0.15, 0.53], [0.8, 0.4]];
    f.p.forEach(function (q, i) {
      var c = pts[i % pts.length];
      q.live = 1; q.dust = i % 3 === 0;
      q.x = c[0] * f.w + (Math.random() - 0.5) * 60 * dpr; q.y = c[1] * f.h;
      q.vx = (Math.random() - 0.5) * 3 * dpr; q.vy = q.dust ? -(0.3 + Math.random()) * dpr : -(2 + Math.random() * 4) * dpr;
      q.r = q.dust ? (8 + Math.random() * 16) * dpr : (1.5 + Math.random() * 3) * dpr;
      q.a = q.dust ? 0.35 : 1;
    });
    if (f.vis && soundOn) sfx("patlama2", 0.18);
    setTimeout(function () { f.card.classList.remove("is-shaking"); }, 1100);
  }
  var fxRaf = 0, fxLast = 0;
  function fxFrame(ts) {
    fxRaf = 0;
    var dt = Math.min(2.5, (ts - (fxLast || ts)) / 16.67);
    fxLast = ts;
    var any = false;
    fxCards.forEach(function (f) {
      if (!f.vis || (genis.matches && !f.card.classList.contains("is-on"))) return;
      any = true;
      var c = f.cx, w = f.w, h = f.h;
      c.clearRect(0, 0, w, h);
      if (f.type === "rain") {
        c.strokeStyle = "rgba(190,215,255,.38)";
        c.lineWidth = Math.max(1, w / 900);
        c.beginPath();
        f.p.forEach(function (d) {
          d.y += d.s * dt; d.x -= d.s * 0.28 * dt;
          if (d.y > h) { d.y = -d.l; d.x = Math.random() * w * 1.3; }
          c.moveTo(d.x, d.y); c.lineTo(d.x + d.l * 0.28, d.y - d.l);
        });
        c.stroke();
        if (ts > f.next) { f.flash = 1; f.next = ts + 4500 + Math.random() * 5000; }
        if (f.flash > 0) {
          c.fillStyle = "rgba(220,235,255," + (f.flash * 0.35).toFixed(3) + ")";
          c.fillRect(0, 0, w, h);
          f.flash -= 0.06 * dt;
        }
      } else if (f.type === "dust") {
        c.fillStyle = f.haze;
        var off = (ts * 0.05) % w;
        c.save(); c.translate(off - w, 0); c.fillRect(0, 0, w, h); c.translate(w, 0); c.fillRect(0, 0, w, h); c.restore();
        f.p.forEach(function (d) {
          d.x += d.s * dt; d.y += Math.sin(ts * 0.001 + d.o) * 0.3 * dt;
          if (d.x > w + 4) { d.x = -4; d.y = Math.random() * h; }
          c.globalAlpha = d.a;
          c.fillStyle = "#e0bd84";
          c.fillRect(d.x, d.y, d.r * 2, d.r);
        });
        c.globalAlpha = 1;
      } else if (f.type === "snow") {
        c.fillStyle = "#f4f8ff";
        f.p.forEach(function (d) {
          d.y += d.s * dt; d.x += Math.sin(ts * 0.0011 + d.o) * 0.35 * dt;
          if (d.y > h + 4) { d.y = -4; d.x = Math.random() * w; }
          c.globalAlpha = d.a;
          c.beginPath(); c.arc(d.x, d.y, d.r, 0, 6.283); c.fill();
        });
        c.globalAlpha = 1;
      } else if (f.type === "ash") {
        c.globalAlpha = 0.65 + Math.sin(ts * 0.0021) * 0.35;
        c.fillStyle = f.haze;
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#a59d94";
        f.p.forEach(function (d) {
          d.y += d.s * dt; d.x += (d.s * 0.7 + Math.sin(ts * 0.0009 + d.o) * 0.2) * dt;
          if (d.y > h + 4 || d.x > w + 4) { if (Math.random() < 0.5) { d.x = -4; d.y = Math.random() * h; } else { d.x = Math.random() * w; d.y = -4; } }
          c.globalAlpha = d.a;
          c.fillRect(d.x, d.y, d.r, d.r);
        });
        c.globalAlpha = 1;
      } else {
        if (ts > f.next) { quake(f); f.next = ts + 6000 + Math.random() * 3000; }
        f.p.forEach(function (q) {
          if (!q.live) return;
          q.x += q.vx * dt; q.y += q.vy * dt;
          if (q.dust) { q.r += 0.25 * dt; q.a -= 0.006 * dt; } else { q.vy += 0.25 * dt; q.a -= 0.012 * dt; }
          if (q.a <= 0 || q.y > h + 10) { q.live = 0; return; }
          c.globalAlpha = Math.max(0, q.a);
          c.fillStyle = q.dust ? "#8a7a66" : "#2a201a";
          if (q.dust) { c.beginPath(); c.arc(q.x, q.y, q.r, 0, 6.283); c.fill(); } else c.fillRect(q.x, q.y, q.r, q.r);
        });
        c.globalAlpha = 1;
      }
    });
    if (any) fxRaf = requestAnimationFrame(fxFrame);
  }
  var fxIO = new IntersectionObserver(function (ents) {
    ents.forEach(function (en) {
      var f = fxCards.filter(function (x) { return x.card === en.target; })[0];
      if (!f) return;
      f.vis = en.isIntersecting && !reduce;
      if (f.vis) { if (!f.w) fxSize(f); if (f.type === "quake") f.next = performance.now() + 900; fxLast = 0; if (!fxRaf) fxRaf = requestAnimationFrame(fxFrame); }
    });
  }, { threshold: 0.05 });
  fxCards.forEach(function (f) {
    fxIO.observe(f.card);
    if (f.type === "quake") {
      f.card.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse" && f.w) { quake(f); f.next = performance.now() + 6000; } });
      f.card.addEventListener("click", function () { if (f.w) { quake(f); f.next = performance.now() + 6000; } });
    }
  });

  /* ------------------------------------------------------------------ videolar: yakınken yükle, görünürken oynat */
  var noLoops = saveData || reduce;
  function ensureSrc(v) {
    if (!v.getAttribute("poster") && v.getAttribute("data-poster")) v.poster = v.getAttribute("data-poster");
    if (v.getAttribute("src") || noLoops) return;
    v.src = v.getAttribute("data-src");
  }
  function play(v) { if (noLoops || !v.getAttribute("src")) return; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  function posterYukle(v) { if (!v.getAttribute("poster")) v.poster = v.getAttribute("data-poster"); }
  var loadIO = new IntersectionObserver(function (ents) {
    ents.forEach(function (en) { if (en.isIntersecting) { posterYukle(en.target); loadIO.unobserve(en.target); } });
  }, { rootMargin: "900px 0px" });
  var playIO = new IntersectionObserver(function (ents) {
    ents.forEach(function (en) {
      var v = en.target;
      v._gor = en.isIntersecting;
      if (v._gor && !v._kapali) { ensureSrc(v); play(v); } else v.pause();
    });
  }, { rootMargin: "120px 0px" });
  $$("video[data-src]").forEach(function (v) { if (v.id !== "heroVideo") loadIO.observe(v); });
  $$("video.dongu").forEach(function (v) { playIO.observe(v); });

  var heroVideo = $("#heroVideo");
  if (!noLoops) {
    heroVideo.src = heroVideo.getAttribute(window.innerWidth < 700 ? "data-src-m" : "data-src");
    heroVideo.addEventListener("playing", function () { heroVideo.classList.add("is-hazir"); }, { once: true });
    playIO.observe(heroVideo);
  }

  /* ------------------------------------------------------------------ perde: üç sahne sırayla oynar */
  (function () {
    var el = $("#perde"), vs = $$("video", el), bs = $$(".perde__sec button", el), i = 0, gor = false, raf = 0;
    function adim() {
      raf = 0;
      var v = vs[i];
      bs[i].style.setProperty("--p", v.duration ? (v.currentTime / v.duration).toFixed(3) : 0);
      if (gor && !noLoops) raf = requestAnimationFrame(adim);
    }
    function ac(n) {
      vs[i].pause();
      bs[i].style.setProperty("--p", 0);
      i = n;
      vs.forEach(function (v, k) { v.classList.toggle("is-on", k === i); });
      bs.forEach(function (b, k) { b.classList.toggle("is-on", k === i); });
      ensureSrc(vs[i]);
      try { vs[i].currentTime = 0; } catch (e) {}
      if (gor) play(vs[i]);
      if (vs[(i + 1) % 3]) posterYukle(vs[(i + 1) % 3]);
    }
    vs.forEach(function (v, k) { v.addEventListener("ended", function () { if (k === i) setTimeout(function () { if (k === i && gor) ac((i + 1) % 3); }, 900); }); });
    bs.forEach(function (b, k) { b.addEventListener("click", function () { ac(k); sfx("ui_tik", 0.4); }); });
    new IntersectionObserver(function (en) {
      gor = en[0].isIntersecting;
      if (gor) { ensureSrc(vs[i]); play(vs[i]); if (!raf) raf = requestAnimationFrame(adim); } else vs[i].pause();
    }, { threshold: 0.25 }).observe(el);
  })();

  /* ------------------------------------------------------------------ beş harita: üstüne gelinen şerit açılır */
  (function () {
    var il = $$(".il");
    function ac(x) {
      il.forEach(function (e) {
        var on = e === x, v = $("video", e);
        e.classList.toggle("is-on", on);
        v._kapali = genis.matches && !on;
        if (v._kapali) v.pause(); else if (v._gor) { ensureSrc(v); play(v); }
      });
      setTimeout(function () { fxCards.forEach(function (f) { if (f.card === x && f.vis) { fxSize(f); if (!fxRaf) fxRaf = requestAnimationFrame(fxFrame); } }); }, 620);
    }
    il.forEach(function (e) {
      e.addEventListener("click", function () { if (genis.matches && !e.classList.contains("is-on")) ac(e); });
      e.addEventListener("focus", function () { if (genis.matches) ac(e); });
    });
    function kur() { ac($(".il.is-on") || il[0]); }
    kur();
    genis.addEventListener("change", kur);
  })();

  /* ------------------------------------------------------------------ haritadan şehre: kaydırmaya bağlı kare dizisi */
  var masa = (function () {
    var el = $("#hikaye"), cv = $("#masaTuval"), cx = cv.getContext("2d"), caps = $$(".masa__cap", el), dar = window.innerWidth < 700;
    var N = dar ? 60 : 120, kok = "assets/film/masa/" + (dar ? "k/" : "g/"), im = [], son = -1, tick = false, basladi = false;
    function ad(i) { return kok + ("00" + i).slice(-3) + ".webp"; }
    function al(i, bitti) {
      if (im[i]) { if (bitti) bitti(); return; }
      var g = im[i] = new Image();
      g.onload = function () { g.ok = true; if (Math.abs(i - hedef()) < 6) { son = -1; ciz(); } if (bitti) bitti(); };
      g.onerror = function () { if (bitti) bitti(); };
      g.fetchPriority = "low";
      g.src = ad(i);
    }
    // önce seyrek, sonra araları: hızlı kaydırmada da görüntü hep var
    function yukle() {
      if (basladi) return;
      basladi = true;
      if (reduce) { al(N - 1); return; }
      var sira = [], g = 8, i;
      for (; g >= 1; g = g / 2) for (i = 0; i < N; i += g) if (sira.indexOf(i) < 0) sira.push(i);
      var k = 0;
      // en çok 6 istek uçuşta; sahne ekrandan uzaklaşınca durur ki alttaki kapak ve videolar beklemesin
      var ucan = 0, bekler = false;
      function uygun() {
        var r = el.getBoundingClientRect(), vh = window.innerHeight;
        return (k < N / 8 || window.scrollY > 40) && r.bottom > -vh && r.top < vh * 2;
      }
      function dalga() {
        bekler = false;
        while (ucan < 6 && k < sira.length) {
          if (!uygun()) { if (!bekler) { bekler = true; window.addEventListener("scroll", dalga, { once: true, passive: true }); } return; }
          ucan++;
          al(sira[k++], function () { ucan--; if (!bekler) dalga(); });
        }
      }
      dalga();
    }
    function oran() {
      var r = el.getBoundingClientRect(), y = el.offsetHeight - window.innerHeight;
      return y > 0 ? clamp(-r.top / y, 0, 1) : 1;
    }
    function hedef() { return reduce ? N - 1 : Math.round(clamp(oran() / 0.94, 0, 1) * (N - 1)); }
    function boy() {
      var d = Math.min(dar ? 2 : 1.5, window.devicePixelRatio || 1);
      cv.width = Math.round(cv.clientWidth * d); cv.height = Math.round(cv.clientHeight * d); son = -1;
    }
    function ciz() {
      var i = hedef(), j = i, k;
      for (k = 0; k < N; k++) { if (im[i - k] && im[i - k].ok) { j = i - k; break; } if (im[i + k] && im[i + k].ok) { j = i + k; break; } }
      if (!im[j] || !im[j].ok || j === son) return;
      son = j;
      var g = im[j], o = Math.max(cv.width / g.naturalWidth, cv.height / g.naturalHeight), w = g.naturalWidth * o, h = g.naturalHeight * o;
      cx.drawImage(g, (cv.width - w) * 0.5, (cv.height - h) * 0.5, w, h);
    }
    function guncelle() {
      tick = false;
      var r = el.getBoundingClientRect();
      if (r.bottom < -50 || r.top > window.innerHeight + 50) return;
      if (!cv.width || cv.width < 10) boy();
      ciz();
      var p = oran(), n = reduce ? 3 : p < 0.2 ? 0 : p < 0.4 ? 1 : p < 0.6 ? 2 : 3;
      caps.forEach(function (c, i) { c.classList.toggle("is-on", i === n); });
    }
    new IntersectionObserver(function (en, o) { if (en[0].isIntersecting) { o.disconnect(); boy(); yukle(); } }, { rootMargin: "120% 0px" }).observe(el);
    return { kaydir: function () { if (!tick) { tick = true; requestAnimationFrame(guncelle); } }, boy: function () { boy(); guncelle(); } };
  })();
  var enSon = window.innerWidth;
  window.addEventListener("scroll", function () { masa.kaydir(); navSolid(); }, { passive: true });
  window.addEventListener("resize", function () {
    if (window.innerWidth === enSon && !genis.matches) return;     // telefonda adres çubuğu açılıp kapanınca yeniden boyama yok
    enSon = window.innerWidth;
    masa.boy(); radioSize();
    fxCards.forEach(function (f) { if (f.w) fxSize(f); });
  });

  /* ------------------------------------------------------------------ gezinme */
  var nav = $("#nav"), burger = $("#burger"), links = $("#navLinks");
  function navSolid() {
    nav.classList.toggle("is-solid", window.scrollY > 40);
  }
  function menu(open) {
    links.classList.toggle("is-open", open);
    clearTimeout(menu.t);
    if (open) nav.classList.add("is-menu");
    else menu.t = setTimeout(function () { nav.classList.remove("is-menu"); }, 380);
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    body.style.overflow = open ? "hidden" : "";
  }
  burger.addEventListener("click", function () { menu(!links.classList.contains("is-open")); });
  links.addEventListener("click", function (e) { if (e.target.closest("a")) menu(false); });
  var navMap = {};
  $$("#navLinks a").forEach(function (a) { navMap[a.getAttribute("href").split("#")[1]] = a; });   // "#oyun" ya da statik sayfada "/en/#oyun"
  var secIO = new IntersectionObserver(function (ents) {
    ents.forEach(function (en) {
      if (!en.isIntersecting) return;
      $$("#navLinks a").forEach(function (a) { a.classList.remove("is-active"); });
      if (navMap[en.target.id]) navMap[en.target.id].classList.add("is-active");
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  $$("main > section[id]").forEach(function (s) { secIO.observe(s); });

  /* ------------------------------------------------------------------ film penceresi (YouTube yalnız tıklayınca yüklenir) */
  var FILM = { tr: "lbI2z1j_ER4", en: "zxwfF60-wj8" }, FILM_ACILIS = Date.parse("2026-12-24T17:00:30Z");
  var modal = $("#trailerModal"), kutu = $("#filmKutu");
  function openTrailer() {
    var k = ml();
    kutu.innerHTML = Date.now() >= FILM_ACILIS
      ? '<iframe src="https://www.youtube-nocookie.com/embed/' + FILM[k] + '?autoplay=1&rel=0&playsinline=1" title="ReBirth" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>'
      : '<video controls autoplay playsinline poster="assets/video/fragman_' + k + '.jpg" src="assets/video/fragman_' + k + '.mp4"></video>';
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    body.style.overflow = "hidden";
    setDuck(0);
  }
  function closeTrailer() {
    kutu.innerHTML = "";
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    body.style.overflow = "";
    setDuck(1);
  }
  $$("[data-trailer]").forEach(function (b) { b.addEventListener("click", openTrailer); });
  modal.addEventListener("click", function (e) { if (e.target.closest("[data-close]")) closeTrailer(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (modal.classList.contains("is-open")) closeTrailer();
      if (lb.el.classList.contains("is-open")) closeLightbox();
      if (links.classList.contains("is-open")) menu(false);
    } else if (lb.el.classList.contains("is-open")) {
      if (e.key === "ArrowRight") stepLightbox(1);
      if (e.key === "ArrowLeft") stepLightbox(-1);
    }
  });

  /* ------------------------------------------------------------------ başlat */
  // süreli kampanya rozetleri (ör. PC çıkış indirimi) bitiş tarihinden sonra kendiliğinden kalkar
  $$("[data-sale-until]").forEach(function (e) { if (Date.now() > Date.parse(e.getAttribute("data-sale-until"))) e.remove(); });
  D.kanonik("https://rebirthgame.tr/");
  // iPhone/iPad'de üst çubuktaki mağaza düğmesi App Store'a gider (iPadOS masaüstü kimliği: MacIntel + dokunmatik)
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) {
    var navMagaza = $(".nav__play");
    if (navMagaza) {
      navMagaza.removeAttribute("data-i18n");
      navMagaza.textContent = "App Store";
      navMagaza.href = "https://apps.apple.com/app/id6821863283";
    }
  }
  var basladi = false;
  document.addEventListener("rb:sozluk", function (e) { if (basladi && e.detail === lang) applyLang(false); });
  D.yukle(lang, function () {   // tr/en dışındaki dilin sözlüğü gelince (yükleme perdesi bu arada açık)
    basladi = true;
    applyLang(true);
    navSolid();
    radioSize();
    masa.kaydir();
    if (location.hash.length > 1) { var h = document.getElementById(location.hash.slice(1)); if (h) h.scrollIntoView({ behavior: "instant" }); }
    new IntersectionObserver(function (ents) {
      ents.forEach(function (en) { radio.visible = en.isIntersecting; if (radio.visible) radioLoop(); });
    }).observe(radio.el);
  });
})();
