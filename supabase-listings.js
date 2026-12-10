/* ICG Real Estate — Supabase public veri adaptoru (public site).
   public.public_listings view'ini okuyup legacy {id,lines,cover,gallery}
   formatina cevirir; mevcut listings.js motoru aynen calisir.
   Private tabloya erisim YOKTUR (sadece public view + public foto URL). */
var SupabaseListings = (function () {
  'use strict';

  var SUPABASE_URL = 'https://wtlzazdntrkqtynwdjdz.supabase.co';
  var ANON_KEY = 'sb_publishable_759h8_BPnELI4x5RNxQesQ_7AlUXQyG';
  var PHOTO_BASE = SUPABASE_URL + '/storage/v1/object/public/listing-public/';
  var JSON_URL = 'ilanlar.json';
  var REFRESH_MS = 5 * 60 * 1000;
  /* Blok 26.4: zengin ilan içeriği (portal metadata.description_html /
     youtube_video_id) — Blok 25D migration'ının listing_public_content
     view'ından okunur. View canlıda yoksa null → eski düz metin
     davranışı aynen devam eder (fallback). */
  var RICH_URL = SUPABASE_URL + '/rest/v1/listing_public_content?select=*';
  var richMap = null; /* listing_id → {description_html, youtube_video_id} */

  var FEATURE_LABELS = {
    net: 'm² (Net)', brut: 'm² (Brüt)', m2: 'm²', binaM2: 'Bina m²',
    kat: 'Bulunduğu Kat', toplamKat: 'Kat Sayısı', katSayisi: 'Kat Sayısı',
    binaYasi: 'Bina Yaşı', isitma: 'Isıtma', banyo: 'Banyo Sayısı',
    balkon: 'Balkon', asansor: 'Asansör', otopark: 'Otopark',
    esyali: 'Eşyalı', site: 'Site İçerisinde', kullanim: 'Kullanım Durumu',
    cephe: 'Cephe', tapu: 'Tapu Durumu', kredi: 'Krediye Uygunluk',
    takas: 'Takas', arsaM2: 'Arsa m²', havuz: 'Havuz', bahce: 'Bahçe',
    ada: 'Ada', parsel: 'Parsel', imar: 'İmar Durumu',
    kaks: 'KAKS / Emsal', taks: 'TAKS', gabari: 'Gabari',
    odaSayisi: '', salonSayisi: ''
  };

  function num(n) {
    if (n === null || n === undefined || n === '') return '';
    var v = Number(n);
    return isNaN(v) ? '' : Math.round(v).toLocaleString('tr-TR');
  }

  function cur(c) {
    if (c === 'USD') return 'USD';
    if (c === 'EUR') return 'EUR';
    return 'TL';
  }

  function toLegacy(r) {
    var lines = [];
    var price = num(r.price);
    if (price) lines.push(price + ' ' + cur(r.currency));
    var loc = r.is_foreign
      ? (r.foreign_location || '')
      : [r.city, r.district, r.neighborhood].filter(Boolean).join(' / ');
    if (loc) lines.push(loc);
    if (r.property_type) lines.push('Kategori ' + r.property_type);
    lines.push('Durumu ' + (r.listing_type === 'kiralik' ? 'Kiralık' : 'Satılık'));
    if (r.sub_category) lines.push('Türü ' + r.sub_category);
    if (r.area_m2 !== null && r.area_m2 !== undefined && r.area_m2 !== '') {
      lines.push('m² ' + num(r.area_m2));
    }
    if (r.room_count) lines.push('Oda Sayısı ' + r.room_count);
    var feats = r.features || {};
    Object.keys(feats).forEach(function (k) {
      var v = feats[k];
      if (typeof v !== 'string' || v.trim() === '') return;
      var label = FEATURE_LABELS[k];
      if (label === '') return;
      lines.push((label || k) + ' ' + v.trim());
    });
    if (r.dues) lines.push('Aidat ' + r.dues + ' ' + cur(r.dues_currency));
    if (r.description) lines.push(r.description);
    var photos = Array.isArray(r.photo_paths) ? r.photo_paths : [];
    var urls = photos.filter(Boolean).map(function (p) { return PHOTO_BASE + p; });
    return {
      id: r.id,
      lines: lines,
      cover: urls.length ? urls[0] : '',
      gallery: urls.length > 1 ? urls.slice(1) : [],
      /* Blok 26.4: düz açıklama satırı işareti — zengin HTML mevcutsa
         bu satır specs tablosundan çıkarılıp ayrı biçimli blokta
         gösterilir (listings.js). */
      _descLine: r.description || ''
    };
  }

  function fetchJson(url) {
    return fetch(url + '?t=' + Date.now(), { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('http ' + res.status);
        return res.json();
      })
      .then(function (j) { return (j && j.listings) || []; })
      .catch(function () { return []; });
  }

  function fetchView() {
    return fetch(SUPABASE_URL + '/rest/v1/public_listings?select=*', {
      headers: { apikey: ANON_KEY, Authorization: 'Bearer ' + ANON_KEY }
    })
      .then(function (res) {
        if (!res.ok) throw new Error('http ' + res.status);
        return res.json();
      })
      .then(function (rows) {
        return (Array.isArray(rows) ? rows : []).map(toLegacy);
      })
      .catch(function () { return null; });
  }

  /* BLOK 30: statik ilanlar.json ARTIK canlı listeye karışmaz.
     Canlı (http/https) sitede yalnız public_listings view satırları
     gösterilir; legacy JSON ilanları (ilan1..4 test ilanları) yalnız
     yerel dosya önizlemesinde (file://, Supabase'e erişilemediğinde)
     fallback olarak kalır. DB erişilemezse canlı listede boş liste +
     "ilan bulunmuyor" notu görünür — test ilanları ASLA görünmez. */
  function isLocalPreview() {
    return window.location.protocol === 'file:';
  }

  function fetchRich() {
    return fetch(RICH_URL, {
      headers: { apikey: ANON_KEY, Authorization: 'Bearer ' + ANON_KEY }
    })
      .then(function (res) {
        if (!res.ok) throw new Error('http ' + res.status);
        return res.json();
      })
      .then(function (rows) {
        var map = {};
        (Array.isArray(rows) ? rows : []).forEach(function (r) {
          if (r && r.listing_id) {
            map[r.listing_id] = {
              description_html: r.description_html || '',
              youtube_video_id: r.youtube_video_id || ''
            };
          }
        });
        richMap = map;
      })
      .catch(function () { richMap = null; });
  }

  function load() {
    return Promise.all([fetchView(), fetchJson(JSON_URL), fetchRich()]).then(function (parts) {
      var dbRows = parts[0];
      var payload = dbRows === null
        ? { listings: isLocalPreview() ? parts[1] : [] }
        : { listings: dbRows };
      /* Blok 26.4: zengin içerik ilanlara eklenir (yalnız DB satırları;
         legacy json ilanlarında rich yok → fallback). Özet (_n) önbelleği
         varsa da tazelenir — aksi halde yenilemede eski kopya kalır. */
      if (payload.listings) {
        payload.listings.forEach(function (l) {
          var rich = richMap && richMap[l.id] ? richMap[l.id] : null;
          if (rich) l._rich = rich;
          else if (l._rich) delete l._rich;
          if (l._n) l._n._rich = l._rich || null;
        });
      }
      window.__LISTINGS_FALLBACK__ = payload;
      return payload;
    });
  }

  function boot() {
    load().then(function () {
      if (window.ListingsApp) ListingsApp.init({ fetchUrl: '' });
      setInterval(function () {
        load();
      }, REFRESH_MS);
    });
  }

  return { boot: boot };
})();
