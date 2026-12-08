/* ICG Real Estate — ekip Supabase adaptoru (public site).
   public.public_consultants view'ini okur (anon key); private tabloya
   erisim YOKTUR. Basarisiz olursa reddeder, eski team.json/fallback
   zinciri aynen calisir. */
window.fetchTeamSupabase = (function () {
  'use strict';

  var SUPABASE_URL = 'https://wtlzazdntrkqtynwdjdz.supabase.co';
  var ANON_KEY = 'sb_publishable_759h8_BPnELI4x5RNxQesQ_7AlUXQyG';

  function toLegacy(r) {
    // public_consultants: foto/ad/unvan/bio + iletisim (telefon/e-posta/ig).
    // Dogum/ise-baslangic/ciro/audit/auth alanlari BURADA YOKTUR.
    var ig = (r.instagram_username || '').trim().replace(/^@+/, '');
    return {
      name: r.full_name || '—',
      role: r.title || 'Gayrimenkul Danışmanı',
      photo: r.photo_url || '',
      bio: r.bio || '',
      phone: r.phone || '',
      email: (r.email || '').trim(),
      instagram: ig ? 'https://www.instagram.com/' + ig : '',
      instagramHandle: ig ? '@' + ig : ''
    };
  }

  return function () {
    return fetch(SUPABASE_URL + '/rest/v1/public_consultants?select=*&order=full_name', {
      headers: { apikey: ANON_KEY }
    })
      .then(function (res) {
        if (!res.ok) throw new Error('http ' + res.status);
        return res.json();
      })
      .then(function (rows) {
        return (Array.isArray(rows) ? rows : []).map(toLegacy);
      });
  };
})();
