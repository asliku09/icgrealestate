/* ICG Real Estate — CMS veri adaptoru (public site).
   portal.public_consultants benzeri Blok 28 anon view'larini okur:
     * site_content_public     → ana sayfa/hakkimizda icerik ayarlari
     * cms_activities_public   → yayinlanmis aktiviteler
     * blog_public             → yayinlanmis blog yazilari
   Basarisizlikta promises null doner; sayfalar mevcut statik tasarimla
   calismaya devam eder (degrade). */
window.ICGCmsData = (function () {
  'use strict';

  var SUPABASE_URL = 'https://wtlzazdntrkqtynwdjdz.supabase.co';
  var ANON_KEY = 'sb_publishable_759h8_BPnELI4x5RNxQesQ_7AlUXQyG';

  function fetchView(view) {
    return fetch(SUPABASE_URL + '/rest/v1/' + view + '?select=*', {
      headers: { apikey: ANON_KEY, Authorization: 'Bearer ' + ANON_KEY }
    })
      .then(function (res) {
        if (!res.ok) throw new Error('http ' + res.status);
        return res.json();
      })
      .catch(function () { return null; });
  }

  function load() {
    return Promise.all([
      fetchView('site_content_public'),
      fetchView('cms_activities_public'),
      fetchView('blog_public')
    ]).then(function (parts) {
      var site = {};
      if (Array.isArray(parts[0])) {
        parts[0].forEach(function (r) {
          if (r.key) site[r.key] = r.value;
        });
      }
      return {
        site: site,
        activities: Array.isArray(parts[1]) ? parts[1] : null,
        blog: Array.isArray(parts[2]) ? parts[2] : null
      };
    });
  }

  return { load: load };
})();
