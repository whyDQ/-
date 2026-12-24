/* 橙赛门户首页：读取 sites.json，渲染子站卡片。修改清单或后台发布后刷新即可。 */
(function () {
  'use strict';

  var grid = document.getElementById('cardGrid');
  var countEl = document.getElementById('siteCount');
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function normalizeUrl(u) {
    var s = String(u || '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s) || s.charAt(0) === '/' || s.charAt(0) === '.') return s;
    return '/' + s;
  }

  function siteHref(site) {
    var p = normalizeUrl(site.path || '');
    if (/^https?:\/\//i.test(p)) return p;
    if (p && /\/index\.html$/.test(p)) return p;
    if (p) return p.replace(/\/?$/, '/') + 'index.html';
    return '/s/' + encodeURIComponent(site.slug || '') + '/index.html';
  }

  function render(sites) {
    grid.removeAttribute('aria-busy');
    if (!sites.length) {
      grid.innerHTML = '<div class="state-card">还没有已发布的子站。请登录编辑器发布第一个子站。</div>';
      if (countEl) countEl.textContent = '';
      return;
    }
    if (countEl) countEl.textContent = '共 ' + sites.length + ' 个入口';
    grid.innerHTML = sites.map(function (site) {
      var href = siteHref(site);
      var accent = /^#[0-9a-fA-F]{3,8}$/.test(site.themeColor || '') ? site.themeColor : '#FF6B00';
      var cover = normalizeUrl(site.cover || '');
      var title = esc(site.title || site.slug || '未命名子站');
      var summary = esc(site.summary || site.description || '');
      var coverHtml = cover
        ? '<img src="' + esc(cover) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">'
        : '';
      return (
        '<a class="site-card" href="' + esc(href) + '" style="--card-accent:' + esc(accent) + '">' +
          '<div class="card-cover">' +
            coverHtml +
            '<span class="card-badge"><i></i>独立子站</span>' +
          '</div>' +
          '<div class="card-body">' +
            '<h3 class="card-title">' + title + '</h3>' +
            (summary ? '<p class="card-summary">' + summary + '</p>' : '') +
            '<div class="card-foot">' +
              '<span>' + esc(site.updatedLabel || '') + '</span>' +
              '<span class="card-cta">进入子站' +
                '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>' +
              '</span>' +
            '</div>' +
          '</div>' +
        '</a>'
      );
    }).join('');
  }

  function fmtDate(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' 更新';
  }

  fetch('/sites.json', { cache: 'no-store' })
    .then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .then(function (list) {
      var sites = (Array.isArray(list) ? list : [])
        .filter(function (s) { return s && s.status === 'published'; })
        .sort(function (a, b) { return (Number(a.order) || 999) - (Number(b.order) || 999); })
        .map(function (s) { s.updatedLabel = fmtDate(s.updatedAt); return s; });
      render(sites);
    })
    .catch(function () {
      grid.removeAttribute('aria-busy');
      grid.innerHTML = '<div class="state-card">子站清单加载失败，请刷新页面重试。</div>';
    });
})();
