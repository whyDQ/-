/* 橙赛子站通用渲染内核：只读当前子站的 window.SITE_CONTENT，渲染到 #subsite-app。
   每个子站各自加载自己的 content.js 与 theme.css，样式通过 CSS 变量注入，互不干扰。 */
(function () {
  'use strict';

  var root = document.getElementById('subsite-app');
  if (!root) return;
  var C = window.SITE_CONTENT;

  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function safeUrl(u) {
    var s = String(u || '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s) || s.charAt(0) === '/' || s.charAt(0) === '#' || s.indexOf('./') === 0) return s;
    return '';
  }

  function safeColor(c, fallback) {
    return /^#[0-9a-fA-F]{3,8}$/.test(String(c || '').trim()) ? String(c).trim() : fallback;
  }

  if (!C || typeof C !== 'object') {
    root.innerHTML = '<div class="ss-empty" style="padding:80px 24px">该子站内容尚未配置或加载失败，请稍后再试。</div>';
    return;
  }

  var meta = C.meta || {};
  var theme = C.theme || {};
  var hero = C.hero || {};
  var sections = Array.isArray(C.sections) ? C.sections : [];
  var footer = C.footer || {};

  /* ---- 页面标题与主题变量 ---- */
  var siteTitle = meta.title || '橙赛子站';
  document.title = siteTitle + ' · 橙赛 ORANGE CAMPUS';
  var descEl = document.querySelector('meta[name="description"]');
  if (descEl && meta.description) descEl.setAttribute('content', meta.description);

  var style = document.documentElement.style;
  style.setProperty('--ss-primary', safeColor(theme.primary, '#FF6B00'));
  style.setProperty('--ss-accent', safeColor(theme.accent, '#FFB25E'));
  style.setProperty('--ss-bg', safeColor(theme.bg, '#FBF8F4'));
  style.setProperty('--ss-ink', safeColor(theme.ink, '#14161A'));
  if (theme.radius !== undefined && theme.radius !== null && theme.radius !== '') {
    var rad = parseInt(theme.radius, 10);
    if (!isNaN(rad) && rad >= 0 && rad <= 40) style.setProperty('--ss-radius', rad + 'px');
  }
  if (theme.font === 'serif') {
    style.setProperty('--ss-font', '"Songti SC", "Noto Serif SC", "SimSun", Georgia, serif');
  }

  /* ---- 顶部导航 ---- */
  var navLinks = sections
    .filter(function (s) { return s && s.title; })
    .slice(0, 5)
    .map(function (s) { return '<a href="#sec-' + esc(s.id || '') + '">' + esc(s.title) + '</a>'; })
    .join('');

  var headerHtml =
    '<a class="ss-skip" href="#ss-main">跳到主要内容</a>' +
    '<header class="ss-header">' +
      '<div class="ss-header-inner">' +
        '<a class="ss-brand" href="/s/' + esc(meta.slug || '') + '/index.html">' +
          '<span class="ss-brand-dot" aria-hidden="true">' + esc(siteTitle.charAt(0)) + '</span>' +
          '<span class="ss-brand-name">' + esc(siteTitle) + '</span>' +
        '</a>' +
        '<nav class="ss-nav" aria-label="子站导航">' +
          navLinks +
          '<a class="ss-nav-portal" href="/">← 全部子站</a>' +
        '</nav>' +
      '</div>' +
    '</header>';

  /* ---- Hero ---- */
  var heroImg = safeUrl(hero.image);
  var heroHtml =
    '<section class="ss-hero">' +
      '<div class="ss-hero-inner">' +
        '<div class="ss-hero-copy">' +
          (meta.eyebrow ? '<p class="ss-eyebrow">' + esc(meta.eyebrow) + '</p>' : '') +
          '<h1>' + esc(hero.title || siteTitle) + '</h1>' +
          (hero.subtitle ? '<p class="ss-hero-sub">' + esc(hero.subtitle) + '</p>' : '') +
        '</div>' +
        '<div class="ss-hero-visual' + (heroImg ? '' : ' is-empty') + '">' +
          (heroImg ? '<img src="' + esc(heroImg) + '" alt="" onerror="this.style.display=\'none\';this.parentNode.classList.add(\'is-empty\')">' : '') +
        '</div>' +
      '</div>' +
    '</section>';

  /* ---- 区块渲染 ---- */
  function renderText(sec) {
    var body = String(sec.body || '').trim();
    var paras = body ? body.split(/\n\s*\n|\n/).map(function (p) { return p.trim(); }).filter(Boolean) : [];
    return paras.length
      ? paras.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('')
      : '<p class="ss-empty">暂无内容</p>';
  }

  function renderCards(sec) {
    var items = Array.isArray(sec.items) ? sec.items : [];
    items = items.filter(function (it) { return it && (it.title || it.desc || it.image); });
    if (!items.length) return '<div class="ss-empty">暂无内容</div>';
    return '<div class="ss-cards">' + items.map(function (it) {
      var img = safeUrl(it.image);
      var link = safeUrl(it.link);
      var inner =
        (img ? '<div class="ss-card-img"><img src="' + esc(img) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'"></div>' : '') +
        '<div class="ss-card-body">' +
          '<h3 class="ss-card-title">' + esc(it.title || '') + '</h3>' +
          (it.desc ? '<p class="ss-card-desc">' + esc(it.desc) + '</p>' : '') +
          (link ? '<span class="ss-card-more">查看详情 →</span>' : '') +
        '</div>';
      return link
        ? '<a class="ss-card" href="' + esc(link) + '"' + (/^https?:/i.test(link) ? ' target="_blank" rel="noopener"' : '') + '>' + inner + '</a>'
        : '<div class="ss-card">' + inner + '</div>';
    }).join('') + '</div>';
  }

  function renderList(sec) {
    var items = Array.isArray(sec.items) ? sec.items : [];
    items = items.filter(function (it) { return it && (typeof it === 'string' ? it.trim() : (it.title || it.desc)); });
    if (!items.length) return '<div class="ss-empty">暂无内容</div>';
    return '<ul class="ss-list">' + items.map(function (it) {
      if (typeof it === 'string') return '<li>' + esc(it) + '</li>';
      return '<li>' + (it.title ? '<strong>' + esc(it.title) + '</strong>' : '') + esc(it.desc || '') + '</li>';
    }).join('') + '</ul>';
  }

  function renderImage(sec) {
    var img = safeUrl(sec.image);
    if (!img) return '<div class="ss-empty">尚未设置图片</div>';
    return '<figure class="ss-figure"><img src="' + esc(img) + '" alt="' + esc(sec.caption || sec.title || '') + '" loading="lazy" onerror="this.style.display=\'none\'">' +
      (sec.caption ? '<figcaption>' + esc(sec.caption) + '</figcaption>' : '') + '</figure>';
  }

  function renderSection(sec, idx) {
    if (!sec || typeof sec !== 'object') return '';
    var type = sec.type || 'text';
    if (type !== 'text' && type !== 'cards' && type !== 'list' && type !== 'image') return '';
    var body = type === 'text' ? renderText(sec)
      : type === 'cards' ? renderCards(sec)
      : type === 'list' ? renderList(sec)
      : renderImage(sec);
    var id = sec.id || ('sec-' + (idx + 1));
    return '<section class="ss-section" id="sec-' + esc(id) + '">' +
      (sec.title ? '<h2 class="ss-section-title">' + esc(sec.title) + '</h2>' : '') +
      body + '</section>';
  }

  var sectionsHtml = sections.map(renderSection).join('');

  var footerHtml =
    '<footer class="ss-footer">' +
      (footer.text ? '<p>' + esc(footer.text) + '</p>' : '') +
      '<p>© ' + new Date().getFullYear() + ' ' + esc(siteTitle) + ' · <a href="/">返回全部子站</a></p>' +
    '</footer>';

  root.innerHTML =
    headerHtml +
    '<main id="ss-main">' +
      heroHtml +
      '<div class="ss-main">' +
        (sectionsHtml || '<div class="ss-empty">该子站正在建设中，敬请期待。</div>') +
      '</div>' +
    '</main>' +
    footerHtml;
})();
