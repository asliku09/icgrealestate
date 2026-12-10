/* ICG Real Estate — kadro canlı yükleme + site etkileşimleri */
(function () {
  'use strict';

  var TEAM_URL = 'team.json';
  var POLL_MS = 30000; // 30 saniyede bir tazele (canlı takip)
  var lastSignature = '';

  // Telefonu tel: bağlantısına çevir (+ ve rakam kalsın)
  function telHref(phone) {
    var d = (phone || '').replace(/[^\d+]/g, '');
    if (d.charAt(0) !== '+') {
      if (d.indexOf('0') === 0) d = '+9' + d; // 0xxx -> +90xxx
      else d = '+' + d;
    }
    return 'tel:' + d;
  }

  function initials(name) {
    return (name || '?').trim().split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toLocaleUpperCase('tr-TR');
  }

  function signature(list) {
    return JSON.stringify((list || []).map(function (p) { return [p.name, p.role, p.phone, p.phoneOffice, p.phoneMobile, p.email, p.photo, p.bio, p.instagram, p.instagramHandle]; }));
  }

  // HTML attribute kacisi (DB degerleri title/href icinde kullanilir).
  function escAttr(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // Iletisim ikonlari: ince cizgisel SVG (emoji yok), altin/bronz ton.
  // telefon -> tel:, e-posta -> mailto:, IG -> profil. Numara/adres/
  // kullanici adi kartta acik metin OLMAZ; sadece ikon gorunur.
  // Hem Supabase (phone/email) hem eski team.json (phoneOffice/phoneMobile)
  // satirlariyla calisir.
  var SVG_OPEN = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var ICON_PHONE = SVG_OPEN + '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.9.5 2.8.7a2 2 0 0 1 1.7 2Z"/></svg>';
  var ICON_MAIL = SVG_OPEN + '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></svg>';
  var ICON_IG = SVG_OPEN + '<rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4.5"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none"/></svg>';

  function contactIcons(p) {
    var out = '';
    var mobile = p.phone || p.phoneMobile || '';
    var office = (!p.phone && p.phoneOffice) ? p.phoneOffice : '';
    if (office && office === mobile) office = '';
    if (mobile) out += '<a href="' + telHref(mobile) + '" title="Telefon" aria-label="Telefon">' + ICON_PHONE + '</a>';
    if (office) out += '<a href="' + telHref(office) + '" title="Ofis telefonu" aria-label="Ofis telefonu">' + ICON_PHONE + '</a>';
    var email = (p.email || '').replace(/["<>\s]/g, '');
    if (email && email.indexOf('@') > 0) out += '<a href="mailto:' + escAttr(email) + '" title="E-posta" aria-label="E-posta">' + ICON_MAIL + '</a>';
    var igHref = p.instagram || '';
    if (igHref) out += '<a href="' + escAttr(igHref) + '" target="_blank" rel="noopener" title="Instagram" aria-label="Instagram">' + ICON_IG + '</a>';
    return out ? '<div class="team-contact">' + out + '</div>' : '';
  }

  function renderTeam(list, updatedAt) {
    var grid = document.getElementById('teamGrid');
    var updated = document.getElementById('teamUpdated');
    if (!grid) return;
    if (!list || !list.length) {
      grid.innerHTML = '<div class="team-skeleton">Henüz danışman bilgisi bulunamadı. <strong>danışmanlar</strong> klasörüne ad + .txt ve fotoğraf ekleyip <strong>KADROYU-GUNCELLE</strong> dosyasını çalıştırın.</div>';
      return;
    }
    // Sabit kadro sıralaması: mustafa, uğur, feray, gizem, salih, gülşah
    var ORDER = ['mustafa çelik', 'uğur mumcu', 'feray bakthavar', 'gizem karataş', 'salih özdemir', 'gülşah erdal'];
    function ordIx(name) {
      var n = (name || '').toLocaleLowerCase('tr-TR');
      var ix = ORDER.indexOf(n);
      return ix === -1 ? 99 : ix;
    }
    var sorted = list.slice().sort(function (a, b) { return ordIx(a.name) - ordIx(b.name); });
    grid.innerHTML = sorted.map(function (p) {
      var isBroker = /broker/i.test(p.role || '');
      var photo = p.photo
        ? '<img src="' + p.photo + '" alt="' + p.name + '" loading="lazy" onerror="this.parentNode.innerHTML=\'<div style=display:flex;align-items:center;justify-content:center;height:100%;font-size:3rem;color:#fff;font-weight:700>' + initials(p.name) + '</div>\'">'
        : '<div style="display:flex;align-items:center;justify-content:center;height:100%;font-size:3rem;color:#fff;font-weight:700">' + initials(p.name) + '</div>';
      return '<div class="team-card">' +
        '<div class="team-photo">' + photo + '</div>' +
        '<h3>' + p.name + '</h3>' +
        '<span class="team-role' + (isBroker ? ' broker' : '') + '">' + (p.role || 'Danışman') + '</span>' +
        (p.bio ? '<p class="muted">' + p.bio + '</p>' : '') +
        contactIcons(p) +
        '</div>';
    }).join('');
    if (updated) updated.textContent = updatedAt ? 'Son güncelleme: ' + updatedAt : '';
  }

  function applyPayload(payload) {
    if (!payload || !payload.team) return;
    var sig = signature(payload.team);
    if (sig !== lastSignature) {
      lastSignature = sig;
      renderTeam(payload.team, payload.generatedAt);
    }
  }

  // 1) Supabase public ekip (basarili olursa kullanilir)
  // 2) Sunucu üzerinden (http) taze team.json
  // 3) Gömülü yedek + canlı script tazeleme
  function fetchTeam() {
    var sup = (typeof window.fetchTeamSupabase === 'function')
      ? window.fetchTeamSupabase()
      : Promise.reject(new Error('supabase yok'));
    sup.then(function (team) {
      applyPayload({ team: team, generatedAt: '' });
    }).catch(function () {
      fetchJsonTeam();
    });
  }

  function fetchJsonTeam() {
    fetch(TEAM_URL + '?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(applyPayload)
      .catch(function () { fallbackPoll(); });
  }

  // 2) Dosyadan açıldığında (file://) gömülü yedek + canlı script tazeleme
  function fallbackPoll() {
    if (window.__TEAM_FALLBACK__) applyPayload(window.__TEAM_FALLBACK__);
    var s = document.createElement('script');
    s.src = 'team-fallback.js?t=' + Date.now();
    s.onload = function () { if (window.__TEAM_FALLBACK__) applyPayload(window.__TEAM_FALLBACK__); s.remove(); };
    s.onerror = function () { s.remove(); };
    document.body.appendChild(s);
  }

  function tick() {
    if (window.ICG_NO_TEAM) return;
    if (window.location.protocol.indexOf('http') === 0) fetchTeam();
    else fallbackPoll();
  }

  // İlk yükleme + periyodik canlı kontrol
  tick();
  setInterval(tick, POLL_MS);

  // Mobil menü
  var btn = document.getElementById('menuBtn');
  var nav = document.getElementById('nav');
  if (btn && nav) {
    btn.addEventListener('click', function () { nav.classList.toggle('open'); });
    nav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        nav.classList.remove('open');
        if (typeof bandYukOlcer === 'function') bandYukOlcer(); // menü kapandı; band ölçüsünü tazele
      });
    });
  }

  // Header gölgesi
  var header = document.getElementById('header');
  window.addEventListener('scroll', function () {
    if (header) header.classList.toggle('scrolled', window.scrollY > 10);
  });

  // Mobil: sabit header bandının GERÇEK yüksekliğini scroll-margin'e aktar.
  // CSS (max-width:960px) bloğundaki section[id]{scroll-margin-top:calc(var(--bandYuk) + 12px)}
  // bu ölçümü kullanır; menü açıkken ölçülmez (bant uzar, ölçüm yanıltır).
  // Masaüstünde değişken hiç set edilmez → 164px natif davranışı aynen korunur.
  var MOBILE_MQ = window.matchMedia('(max-width: 960px)');
  function bandYukOlcer() {
    if (!header || !MOBILE_MQ.matches) {
      document.documentElement.style.removeProperty('--bandYuk');
      return;
    }
    if (nav && nav.classList.contains('open')) return; // menü açıkken ölçme
    document.documentElement.style.setProperty('--bandYuk', header.offsetHeight + 'px');
  }
  bandYukOlcer();
  window.addEventListener('resize', bandYukOlcer);
  // İlk ölçümdeğeri yazı tipleri/görseller oturmadan erken alınabilir;
  // load ve font hazır olduğunda (ve menü her kapandığında) tazele.
  window.addEventListener('load', bandYukOlcer);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(bandYukOlcer);

  // Yıl
  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();

  // Blok 24: Sayfanın başına ve sonuna gitme butonları.
  // Sağ altta sabit; sol dikey şerit (telefon/WhatsApp) ile çakışmaz.
  // Baş butonu sayfa kaydırıldığında, son butonu sayfanın sonuna
  // yaklaşıldığında görünür; tıklamalar yumuşak kaydırma yapar.
  (function () {
    var wrap = document.createElement('div');
    wrap.className = 'scroll-nav';
    var up = document.createElement('button');
    up.type = 'button';
    up.className = 'scroll-btn';
    up.setAttribute('aria-label', 'Sayfanın başına git');
    up.title = 'Sayfanın Başına Git';
    up.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
    var down = document.createElement('button');
    down.type = 'button';
    down.className = 'scroll-btn';
    down.setAttribute('aria-label', 'Sayfanın sonuna git');
    down.title = 'Sayfanın Sonuna Git';
    down.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>';
    wrap.appendChild(up);
    wrap.appendChild(down);
    document.body.appendChild(wrap);

    var hasShown = false;
    function refresh() {
      var y = window.scrollY || document.documentElement.scrollTop || 0;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var showUp = y > 400;
      var showDown = max - y > 400;
      up.style.display = showUp ? 'flex' : 'none';
      down.style.display = showDown ? 'flex' : 'none';
      if (showUp || showDown) {
        wrap.classList.add('show');
        hasShown = true;
      } else if (hasShown) {
        wrap.classList.remove('show');
      }
    }
    window.addEventListener('scroll', refresh, { passive: true });
    window.addEventListener('resize', refresh);
    refresh();

    up.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    down.addEventListener('click', function () {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
    });
  })();

  // İletişim tercihi butonları -> form konusunu önceden seç
  var prefBtns = document.querySelectorAll('[data-topic]');
  for (var pi = 0; pi < prefBtns.length; pi++) {
    (function (b) {
      b.addEventListener('click', function () {
        var t = document.getElementById('fTopic');
        var want = b.getAttribute('data-topic');
        if (t && want) {
          for (var i = 0; i < t.options.length; i++) {
            if (t.options[i].text === want) { t.selectedIndex = i; break; }
          }
        }
      });
    })(prefBtns[pi]);
  }

  // İletişim formu -> WhatsApp + E-posta (adres: mail icg.txt)
  var CONTACT_EMAIL = 'icgrealestate@gmail.com';
  var form = document.getElementById('contactForm');
  function formData() {
    return {
      name: document.getElementById('fName').value.trim(),
      phone: document.getElementById('fPhone').value.trim(),
      topic: document.getElementById('fTopic').value,
      msg: document.getElementById('fMsg').value.trim()
    };
  }
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = formData();
      var text = 'Merhaba, ben ' + d.name + ' (' + d.phone + '). Konu: ' + d.topic + (d.msg ? '. Mesaj: ' + d.msg : '');
      window.open('https://wa.me/905323881072?text=' + encodeURIComponent(text), '_blank');
    });
    var mailBtn = document.getElementById('mailBtn');
    if (mailBtn) {
      mailBtn.addEventListener('click', function () {
        var d = formData();
        var subject = 'Site formu: ' + d.topic;
        var body = 'Ad Soyad: ' + d.name + '\nTelefon: ' + d.phone + '\nKonu: ' + d.topic + (d.msg ? '\nMesaj: ' + d.msg : '');
        window.location.href = 'mailto:' + CONTACT_EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      });
    }
  }
})();

/* ============================================================
   BLOK 31 — Türkçe karakter uyumu (font fallback)
   Tangerine (el yazısı başlık fontu) İ/ğ/Ğ/ş/Ş karakterlerini
   içermediğinden; bu karakterleri barındıran başlıklar en yakın
   alternatif olan Cormorant Garamond italic'e otomatik düşer.
   Jost/Cormorant tam Türkçe destekli olduğundan menü/metinler
   etkilenmez. MutationObserver ile dinamik render'ları da kapsar.
   ============================================================ */
(function () {
  'use strict';
  var TK = /[İğĞşŞ]/;
  var SEL = '.page-hero h1, .blog-detail h1, .dinfo h1, #gizliDetail h2, .hero h1';
  function tkDuzelt(root) {
    try {
      var liste = (root || document).querySelectorAll(SEL);
      for (var i = 0; i < liste.length; i++) {
        var el = liste[i];
        if (TK.test(el.textContent)) el.classList.add('tk-yazi');
        else if (el.classList.contains('tk-yazi')) el.classList.remove('tk-yazi');
      }
    } catch (e) { /* sessiz: tasarım etkilenmez */ }
  }
  tkDuzelt(document);
  if (window.MutationObserver && document.body) {
    new MutationObserver(function () { tkDuzelt(document); })
      .observe(document.body, { childList: true, subtree: true });
  } else {
    document.addEventListener('DOMContentLoaded', function () { tkDuzelt(document); });
  }
})();
