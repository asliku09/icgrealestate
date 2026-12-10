/* ICG Real Estate — CMS icerik uygulayici (public site).
   cms-supabase.js'nin load() sonucunu sayfa elemanlarina uygular:
     * .hero-bg            → hero_video_url / hero_image_url override
     * #hakkimizda         → about_title / about_html / about_image_url
     * #cmsAktiviteler     → faaliyetler.html aktivite kartlari (grid)
   Icerik HTML'i desc-sanitize.js allowlist'inden gecer (XSS korumasi).
   Veri yoksa/alan bossa mevcut statik tasarim aynen korunur. */
window.ICGCmsContent = (function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function sanitize(html) {
    return window.ICGDescSanitize ? window.ICGDescSanitize.sanitize(html) : '';
  }

  function str(v) { return typeof v === 'string' ? v : (v == null ? '' : String(v)); }

  /* Ana sayfa: hero video / gorsel override.
     Hero arka plani koyudur (eski statik fotograflar bu sayfada bagli degil):
     * CMS'te video varsa video eklenir ve oynatilir.
     * Video yuklenemezse/otomatik oynatma engellenirse video kaldirilir;
       koyu arka plan aynen kalir (eski fotograflara otomatik donus yok).
     * Video yoksa CMS'teki hero_image_url kullanilir (manuel gorsel yonetimi). */
  function applyHero(site) {
    var heroBg = document.querySelector('.hero-bg');
    if (!heroBg) return;
    var videoUrl = str(site.hero_video_url);
    if (videoUrl) {
      var vid = document.createElement('video');
      vid.className = 'hero-video';
      vid.setAttribute('autoplay', '');
      vid.muted = true;
      vid.setAttribute('muted', '');
      vid.setAttribute('playsinline', '');
      vid.setAttribute('loop', '');
      vid.setAttribute('preload', 'auto');
      vid.setAttribute('aria-hidden', 'true');
      vid.src = videoUrl;
      vid.addEventListener('error', function () {
        vid.parentNode && vid.parentNode.removeChild(vid);
      });
      /* hero-bg'den SONRA eklenir: video, koyu arka planin uzerinde cizilir;
         ilk kare gelene kadar video alaninin kendisi koyu kalir. */
      heroBg.insertAdjacentElement('afterend', vid);
      var p = vid.play();
      if (p && typeof p.catch === 'function') {
        p.catch(function () {
          /* Otomatik oynatma engellendi: videoyu kaldir, koyu arka plan kalsin. */
          vid.parentNode && vid.parentNode.removeChild(vid);
        });
      }
      return;
    }
    var imgUrl = str(site.hero_image_url);
    if (imgUrl) heroBg.style.backgroundImage = 'url("' + imgUrl.replace(/"/g, '%22') + '")';
  }

  /* Hakkimizda: baslik / metin / gorsel override */
  function applyAbout(site) {
    var sec = document.getElementById('hakkimizda');
    if (!sec) return;
    var container = sec.querySelector('.container.narrow') || sec.querySelector('.container');
    if (!container) return;
    var title = str(site.about_title);
    if (title) {
      var h2 = container.querySelector('h2');
      if (h2) h2.textContent = title;
    }
    var html = str(site.about_html);
    if (html) {
      /* Mevcut paragraflari kaldır, sanitize edilmiş CMS metnini bas */
      Array.prototype.slice.call(container.querySelectorAll('p'))
        .slice(0, 6)
        .forEach(function (p) { if (p.textContent.indexOf('ICG, Investment Connection') !== -1 || p.textContent.indexOf('15 yıllık') !== -1 || p.textContent.indexOf('ICG olarak') !== -1 || p.textContent.indexOf('İster yeni') !== -1 || p.textContent.indexOf('Yatırım') !== -1) p.remove(); });
      var safe = sanitize(html);
      if (safe) {
        var wrap = document.createElement('div');
        wrap.className = 'about-cms';
        wrap.innerHTML = safe;
        var eyebrow = container.querySelector('.eyebrow');
        if (eyebrow) eyebrow.insertAdjacentElement('afterend', wrap);
        else container.appendChild(wrap);
      }
    }
    var imgUrl = str(site.about_image_url);
    if (imgUrl && !container.querySelector('.about-cms-img')) {
      var img = document.createElement('img');
      img.className = 'about-cms-img';
      img.src = imgUrl;
      img.alt = title || 'Hakkımızda';
      img.loading = 'lazy';
      container.appendChild(img);
    }
  }

  /* Faaliyetler sayfası: CMS aktiviteleri grid */
  function applyActivities(activities) {
    var host = document.getElementById('cmsAktiviteler');
    if (!host) return;
    if (!Array.isArray(activities) || activities.length === 0) {
      host.innerHTML = '<p class="muted">Aktivite bulunmuyor.</p>';
      return;
    }
    host.innerHTML = activities.map(function (a) {
      var img = str(a.image_url)
        ? '<div class="act-media"><img src="' + esc(a.image_url) + '" alt="' + esc(a.title) + '" loading="lazy"></div>'
        : '';
      var body = sanitize(str(a.body));
      return '<article class="card act-card">' +
        img +
        '<div class="act-body"><h3>' + esc(a.title) + '</h3>' +
        (body ? '<div class="act-text">' + body + '</div>' : '') +
        '</div></article>';
    }).join('');
  }

  function init(data) {
    if (!data) return;
    applyHero(data.site || {});
    if (document.getElementById('hakkimizda')) applyAbout(data.site || {});
    if (document.getElementById('cmsAktiviteler')) applyActivities(data.activities || []);
  }

  return { init: init, esc: esc };
})();

/* Otomatik baslatma: cms-content.js'i iceren sayfada (script'ler body sonunda
   yuklendigi icin DOM hazirdir) CMS verisini cek ve sayfa elemanlarina uygula.
   Blog sayfalari kendi load() akislarini kurar; burada sadece init calisir,
   eleman yoksa init icerigi no-op yapar. */
if (window.ICGCmsData) {
  window.ICGCmsData.load().then(function (d) {
    window.ICGCmsContent.init(d);
  });
}
