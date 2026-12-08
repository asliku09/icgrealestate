/* ICG Real Estate — ilan açıklaması HTML sanitizer (public site).
   Portal RichEditor (src/lib/richText.ts) ile AYNI allowlist:
     * İzinli etiketler: p, br, b/strong, i/em, u, h1-h4, ul/ol/li,
       div, span, a, table/thead/tbody/tr/td/th, blockquote.
     * Tüm öznitelikler temizlenir; yalnız A etiketinde http(s) href
       (+ target/rel sabit) ve TEK text-align style bildirimi kalır.
     * script/style/iframe/img/event handler ve tüm tehlikeli içerik
       tamamen temizlenir → XSS güvenliği.
   Kullanım: ICGDescSanitize.sanitize(html) → güvenli HTML string. */
var ICGDescSanitize = (function () {
  'use strict';

  var TAG_OK = {
    P: 1, BR: 1, B: 1, STRONG: 1, I: 1, EM: 1, U: 1,
    H1: 1, H2: 1, H3: 1, H4: 1, UL: 1, OL: 1, LI: 1,
    DIV: 1, SPAN: 1, A: 1, TABLE: 1, THEAD: 1, TBODY: 1,
    TR: 1, TD: 1, TH: 1, BLOCKQUOTE: 1
  };
  var TAG_OK = {
    P: 1, BR: 1, B: 1, STRONG: 1, I: 1, EM: 1, U: 1,
    H1: 1, H2: 1, H3: 1, H4: 1, UL: 1, OL: 1, LI: 1,
    DIV: 1, SPAN: 1, A: 1, TABLE: 1, THEAD: 1, TBODY: 1,
    TR: 1, TD: 1, TH: 1, BLOCKQUOTE: 1
  };
  /* Blok 26.7: güvenli CSS bildirim kümesi — hizalama + tipografi.
     Her bildirim TEK TEK denetlenir; güvenli olmayan bildirim
     (expression/url/javascript içerebilecek) atılır. */
  var STIL_IZINLI = [
    { ad: /^text-align$/i, deger: /^(left|center|right|justify)$/i },
    { ad: /^font-size$/i, deger: /^[0-9.]+(px|em|rem|pt|%)$/i },
    { ad: /^color$/i, deger: /^(#[0-9a-f]{3,8}|rgb\([^()]*\)|rgba\([^()]*\)|[a-z]+)$/i },
    { ad: /^background-color$/i, deger: /^(#[0-9a-f]{3,8}|rgb\([^()]*\)|rgba\([^()]*\)|transparent)$/i },
    { ad: /^font-weight$/i, deger: /^(bold|normal|[1-9]00)$/i },
    { ad: /^font-style$/i, deger: /^(normal|italic)$/i },
    { ad: /^line-height$/i, deger: /^[0-9.]+(px|em|rem|%)$/i },
    { ad: /^font-family$/i, deger: /^[a-z0-9 '"\-,&]+$/i }
  ];

  function guvenliStil(rawStyle) {
    var parts = (rawStyle || '')
      .split(';').map(function (p) { return p.trim(); }).filter(Boolean);
    var kalan = [];
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      var ikiNokta = p.indexOf(':');
      if (ikiNokta < 1) continue;
      var ad = p.slice(0, ikiNokta).trim();
      var deger = p.slice(ikiNokta + 1).trim();
      for (var j = 0; j < STIL_IZINLI.length; j++) {
        var k = STIL_IZINLI[j];
        if (k.ad.test(ad) && k.deger.test(deger)) {
          kalan.push(ad.toLowerCase() + ': ' + deger.toLowerCase());
          break;
        }
      }
    }
    return kalan.join('; ');
  }
  /* İçeriğiyle birlikte TAMAMEN atılan etiketler (unwrap bile yapılmaz). */
  var TAG_DROP = {
    SCRIPT: 1, STYLE: 1, IFRAME: 1, OBJECT: 1, EMBED: 1, NOSCRIPT: 1,
    LINK: 1, META: 1, BASE: 1, FORM: 1, INPUT: 1, BUTTON: 1,
    SELECT: 1, TEXTAREA: 1
  };

  function sanitizeNode(node) {
    if (node.nodeType === 3) return [node]; /* metin düğümü */
    if (node.nodeType !== 1) return [];
    var tag = node.tagName;
    if (TAG_DROP[tag]) return [];
    if (!TAG_OK[tag]) {
      /* İzinli olmayan etiket: yalnız içeriği korunur (unwrap);
         script/style/img/metinsiz öğeler tamamen atılır. */
      var kids = Array.prototype.slice.call(node.childNodes);
      var out = [];
      for (var i = 0; i < kids.length; i++) {
        out = out.concat(sanitizeNode(kids[i]));
      }
      return out;
    }
    var keepStyle = '';
    var rawStyle = node.getAttribute('style') || '';
    if (rawStyle) keepStyle = guvenliStil(rawStyle);
    var el = node.cloneNode(false);
    while (el.attributes.length) {
      el.removeAttribute(el.attributes[0].name);
    }
    if (tag === 'A') {
      var href = node.getAttribute('href') || '';
      if (/^https?:\/\//i.test(href)) {
        el.setAttribute('href', href);
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noopener noreferrer');
      }
    }
    if (keepStyle) el.setAttribute('style', keepStyle + ';');
    var kids2 = Array.prototype.slice.call(node.childNodes);
    for (var k = 0; k < kids2.length; k++) {
      var out2 = sanitizeNode(kids2[k]);
      for (var m = 0; m < out2.length; m++) el.appendChild(out2[m]);
    }
    return [el];
  }

  function sanitize(html) {
    var s = String(html == null ? '' : html);
    if (!s || s.indexOf('<') === -1) return s;
    var host = document.createElement('div');
    host.innerHTML = s;
    var safe = document.createElement('div');
    var kids = Array.prototype.slice.call(host.childNodes);
    for (var i = 0; i < kids.length; i++) {
      var out = sanitizeNode(kids[i]);
      for (var j = 0; j < out.length; j++) safe.appendChild(out[j]);
    }
    return safe.innerHTML;
  }

  return { sanitize: sanitize };
})();
