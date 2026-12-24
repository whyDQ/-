/* =========================================================
   橙赛 ORANGE CAMPUS — Homepage Interactions
   ========================================================= */
(function () {
  'use strict';

  /* ---------- Helpers ---------- */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const icon = (name, cls = '') => `<svg class="icon ${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const escapeHTML = (value = '') => String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const escapeRegExp = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pad2 = (n) => String(n).padStart(2, '0');
  const DAY = 86400000;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const nowAtLoad = new Date();
  const startOfToday = new Date(nowAtLoad.getFullYear(), nowAtLoad.getMonth(), nowAtLoad.getDate());
  const dateFromToday = (offsetDays, hours = 0, minutes = 0, seconds = 0) =>
    new Date(startOfToday.getFullYear(), startOfToday.getMonth(), startOfToday.getDate() + offsetDays, hours, minutes, seconds);

  const fmtMD = (date) => `${date.getMonth() + 1}.${pad2(date.getDate())}`;
  const fmtFull = (date) => `${date.getFullYear()}.${pad2(date.getMonth() + 1)}.${pad2(date.getDate())}`;
  const isoInputDate = (date) => `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;

  const scrollToEl = (el, block = 'start') => {
    if (!el) return;
    el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block });
  };

  /* =========================================================
     Content source: content.js → window.SITE_CONTENT
     页面所有可变内容都从 content.js 读取；这里只做校验、补默认值与渲染。
     ========================================================= */
  const CONTENT = window.SITE_CONTENT;

  function showContentError() {
    const box = document.createElement('div');
    box.className = 'content-error';
    box.setAttribute('role', 'alert');
    box.innerHTML = '<strong>内容文件 content.js 未能加载</strong><span>请检查 content.js 是否存在语法错误（常见原因：缺少逗号、引号或括号未闭合），修复后刷新页面即可。</span>';
    if (document.body) document.body.prepend(box);
    else document.addEventListener('DOMContentLoaded', () => document.body.prepend(box));
  }

  if (!CONTENT || typeof CONTENT !== 'object') {
    console.error('[橙赛 · 内容检查] window.SITE_CONTENT 不存在：请确认 index.html 已加载 content.js，且 content.js 没有语法错误。');
    showContentError();
    return;
  }

  const issues = [];
  const warn = (message) => issues.push(message);
  const num = (value, fallback) => {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  };
  const str = (value, fallback = '') => (typeof value === 'string' && value.trim() ? value : fallback);
  const isObj = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
  const tpl = (template, vars = {}) => String(template).replace(/\{(\w+)\}/g, (m, key) => (key in vars ? String(vars[key]) : m));

  /* ---------- Site ---------- */
  const SITE = Object.assign({
    name: '橙赛',
    nameEn: 'ORANGE CAMPUS',
    slogan: '让每一场商赛，都成为你的主场。',
    pageTitle: '',
    pageDescription: ''
  }, isObj(CONTENT.site) ? CONTENT.site : {});

  /* ---------- Category Config ---------- */
  const DEFAULT_CATEGORIES = [
    { key: 'engineering', label: '工科', icon: 'cpu', cls: 'cat-engineering', cover: '/assets/img/cover-challenge.jpg' },
    { key: 'business', label: '商科', icon: 'briefcase', cls: 'cat-business', cover: '/assets/img/cover-business.jpg' },
    { key: 'math', label: '数学建模', icon: 'sigma', cls: 'cat-math', cover: '/assets/img/cover-math.jpg' },
    { key: 'code', label: '程序设计', icon: 'code', cls: 'cat-code', cover: '/assets/img/cover-compdesign.jpg' },
    { key: 'art', label: '艺术', icon: 'palette', cls: 'cat-art', cover: '/assets/img/cover-ad.jpg' },
    { key: 'practice', label: '社会实践', icon: 'flag', cls: 'cat-practice', cover: '/assets/img/cover-practice.jpg' },
    { key: 'innovation', label: '创新创业', icon: 'rocket', cls: 'cat-innovation', cover: '/assets/img/cover-innovation.jpg' }
  ];
  const DEFAULT_COVERS = Object.fromEntries(DEFAULT_CATEGORIES.map((c) => [c.key, c.cover]));
  const CATEGORIES = { all: { label: '全部', icon: 'grid', cls: 'cat-all' } };
  const CATEGORY_COVERS = {};
  (function buildCategories() {
    const source = Array.isArray(CONTENT.categories) && CONTENT.categories.length ? CONTENT.categories : null;
    if (!source) warn('categories 为空或拼写有误（正确字段名为 categories），已使用内置 7 个赛道');
    (source || DEFAULT_CATEGORIES).forEach((cat, i) => {
      if (!isObj(cat)) { warn(`categories 第 ${i + 1} 项格式有误，已跳过`); return; }
      const key = str(cat.key, '').trim();
      if (!key || key === 'all') { warn(`categories 第 ${i + 1} 项的 key 无效（不能为空或 all），已跳过`); return; }
      if (CATEGORIES[key]) { warn(`categories 中 key「${key}」重复，后者已跳过`); return; }
      CATEGORIES[key] = { label: str(cat.label, key), icon: str(cat.icon, 'grid'), cls: str(cat.cls, 'cat-all') };
      CATEGORY_COVERS[key] = str(cat.cover, DEFAULT_COVERS[key] || '/assets/img/cover-business.jpg');
    });
  })();
  const CATEGORY_KEY_BY_LABEL = Object.fromEntries(
    Object.entries(CATEGORIES).filter(([k]) => k !== 'all').map(([k, v]) => [v.label, k])
  );
  const MODE_ICON = { '线上': 'monitor', '线下': 'pin', '线上线下': 'layers' };

  /* ---------- Competition Data (supports fixed dates & relative days) ---------- */
  function parseDateValue(value, hours, minutes, seconds) {
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
    if (typeof value !== 'string') return null;
    const m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(value.trim());
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    const date = new Date(y, mo - 1, d, hours, minutes, seconds);
    if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
    return date;
  }

  function buildComps() {
    const rawList = Array.isArray(CONTENT.competitions) ? CONTENT.competitions : [];
    if (!rawList.length) warn('competitions 为空或拼写有误（正确字段名为 competitions），页面将没有赛事卡片');
    const seen = new Set();
    const fallbackCat = Object.keys(CATEGORIES).find((k) => k !== 'all') || 'business';
    const list = [];

    rawList.forEach((def, index) => {
      if (!isObj(def)) { warn(`competitions 第 ${index + 1} 条格式有误，已跳过`); return; }
      const title = str(def.title, `未命名赛事 ${index + 1}`);
      if (!str(def.title, '')) warn(`competitions 第 ${index + 1} 条缺少 title（赛事名称）`);

      let id = str(def.id, `comp-${index + 1}`).trim();
      if (seen.has(id)) {
        warn(`competitions 中 id「${id}」重复，已自动改为「${id}-${index + 1}」，建议手动改成唯一 id`);
        id = `${id}-${index + 1}`;
      }
      seen.add(id);

      let catKey = def.catKey;
      if (!CATEGORIES[catKey] || catKey === 'all') {
        warn(`竞赛「${title}」的 catKey「${def.catKey}」不在 categories 中，已回退为「${CATEGORIES[fallbackCat].label}」`);
        catKey = fallbackCat;
      }

      let cats = [];
      if (Array.isArray(def.categories)) {
        cats = def.categories.filter((k) => {
          if (CATEGORIES[k] && k !== 'all') return true;
          warn(`竞赛「${title}」的 categories 中有未知赛道「${k}」，已忽略`);
          return false;
        });
      }
      if (!cats.length) cats = [catKey];

      let mode = def.mode;
      if (!MODE_ICON[mode]) {
        if (def.mode !== undefined) warn(`竞赛「${title}」的 mode「${def.mode}」无效（可选：线上 / 线下 / 线上线下），已回退为「线上」`);
        mode = '线上';
      }

      let startDate = parseDateValue(def.opened, 9, 0, 0);
      if (def.opened && !startDate) warn(`竞赛「${title}」的 opened「${def.opened}」无法识别（应为 YYYY-MM-DD），已按 openedDaysAgo 计算`);
      if (!startDate) startDate = dateFromToday(-Math.max(0, num(def.openedDaysAgo, 0)), 9, 0, 0);

      let deadline = parseDateValue(def.deadline, 23, 59, 59);
      if (def.deadline && !deadline) warn(`竞赛「${title}」的 deadline「${def.deadline}」无法识别（应为 YYYY-MM-DD），已改用 deadlineInDays`);
      if (!deadline) deadline = dateFromToday(num(def.deadlineInDays, 14), 23, 59, 59);

      const fee = Math.max(0, num(def.fee, 0));
      const schedule = (Array.isArray(def.schedule) ? def.schedule : [])
        .filter((step) => Array.isArray(step) && step.length >= 2 && str(step[0], '') && str(step[1], ''))
        .map((step) => [String(step[0]), String(step[1])]);

      list.push({
        id,
        title,
        organizer: str(def.organizer, '主办方待补充'),
        catKey,
        categories: cats,
        mode,
        fee,
        feeUnit: str(def.feeUnit, ''),
        cover: str(def.cover, CATEGORY_COVERS[catKey] || '/assets/img/cover-business.jpg'),
        heat: num(def.heat, 0),
        featured: Boolean(def.featured),
        order: num(def.order, index + 1),
        teamSize: str(def.teamSize, '以官方通知为准'),
        tags: Array.isArray(def.tags) ? def.tags.filter((t) => typeof t === 'string' && t.trim()) : [],
        intro: str(def.intro, ''),
        highlights: Array.isArray(def.highlights) ? def.highlights.filter((h) => typeof h === 'string' && h.trim()) : [],
        awards: Array.isArray(def.awards) ? def.awards.filter((a) => typeof a === 'string' && a.trim()) : [],
        schedule: schedule.length ? schedule : [['报名启动', '即日起开放报名'], ['报名截止', '截止日 23:59'], ['后续安排', '请关注主办方通知']],
        startDate,
        deadline,
        createdAt: startDate.getTime(),
        userAdded: false
      });
    });

    if (list.length && !list.some((c) => c.featured)) {
      list.slice(0, 8).forEach((c) => { c.featured = true; });
      warn('没有赛事设置 featured: true，已默认将前 8 场设为精选展示');
    }
    return list;
  }

  const comps = buildComps();
  const compById = (id) => comps.find((c) => c.id === id);
  const catLabel = (comp) => (CATEGORIES[comp.catKey] || CATEGORIES.all).label;
  const feeText = (comp) => (comp.fee > 0 ? `报名费 ¥${comp.fee}${comp.feeUnit ? '/' + comp.feeUnit : ''}` : '免费');
  const isUrgent = (comp) => comp.deadline.getTime() - Date.now() <= 5.5 * DAY;
  const isExpired = (comp) => comp.deadline.getTime() <= Date.now();

  /* ---------- Hero slides & news ---------- */
  const HERO = isObj(CONTENT.hero) ? CONTENT.hero : {};
  const HERO_SLIDES = (Array.isArray(HERO.slides) ? HERO.slides : []).filter((s, i) => {
    if (!isObj(s)) { warn(`hero.slides 第 ${i + 1} 项格式有误，已跳过`); return false; }
    if (!str(s.titleHtml, '')) warn(`hero.slides 第 ${i + 1} 张缺少 titleHtml（轮播标题）`);
    if (!str(s.image, '')) warn(`hero.slides 第 ${i + 1} 张缺少 image（轮播图路径）`);
    if (s.compId && !compById(s.compId)) warn(`hero.slides 第 ${i + 1} 张的 compId「${s.compId}」不在 competitions 中，点击报名 / 详情将无效`);
    return true;
  });
  if (!HERO_SLIDES.length) warn('hero.slides 为空，首屏轮播将没有内容');
  const HERO_AUTOPLAY = Math.max(0, num(HERO.autoplay, 5600));

  const NEWS = (Array.isArray(HERO.news) ? HERO.news : []).filter((item, i) => {
    if (!isObj(item) || !str(item.title, '')) { warn(`hero.news 第 ${i + 1} 条缺少 title，已跳过`); return false; }
    if (item.comp && !compById(item.comp)) warn(`hero.news 第 ${i + 1} 条「${item.title}」的 comp「${item.comp}」不在 competitions 中，点击将无法定位赛事`);
    return true;
  });

  /* ---------- Articles & Guides ---------- */
  const ARTICLES = {};
  if (isObj(CONTENT.articles)) {
    Object.entries(CONTENT.articles).forEach(([id, a]) => {
      if (!isObj(a) || !str(a.title, '')) { warn(`articles.${id} 缺少 title，已跳过`); return; }
      if (!str(a.body, '')) warn(`文章「${a.title}」缺少 body（正文），打开后内容为空`);
      if (!str(a.cover, '')) warn(`文章「${a.title}」缺少 cover（封面图）`);
      ARTICLES[id] = a;
    });
  }
  if (!Object.keys(ARTICLES).length) warn('articles 为空或拼写有误（正确字段名为 articles），干货区将没有文章');
  const GUIDES = isObj(CONTENT.guides) ? CONTENT.guides : {};
  if (GUIDES.feature && !ARTICLES[GUIDES.feature]) warn(`guides.feature「${GUIDES.feature}」不在 articles 中，已改用第一篇文章`);
  (Array.isArray(GUIDES.list) ? GUIDES.list : []).forEach((id) => {
    if (!ARTICLES[id]) warn(`guides.list 中的「${id}」不在 articles 中，已忽略`);
  });

  /* ---------- Ranking / Teams / Search ---------- */
  const RANKING = (Array.isArray(CONTENT.ranking) ? CONTENT.ranking : []).filter((item, i) => {
    if (!isObj(item) || !str(item.name, '')) { warn(`ranking 第 ${i + 1} 项缺少 name，已跳过`); return false; }
    const score = num(item.score, 0);
    if (score < 0 || score > 100) warn(`ranking 中「${item.name}」的 score 应在 0–100 之间（当前为 ${item.score}）`);
    return true;
  });
  if (!RANKING.length) warn('ranking 为空，高校活跃度榜单将不显示');

  const TEAMS = (Array.isArray(CONTENT.teams) ? CONTENT.teams : []).filter((t, i) => {
    if (!isObj(t) || !str(t.project, '')) { warn(`teams 第 ${i + 1} 项缺少 project，已跳过`); return false; }
    return true;
  }).map((t, i) => ({
    id: str(t.id, `team-seed-${i + 1}`),
    project: t.project,
    needs: str(t.needs, ''),
    size: str(t.size, ''),
    name: str(t.name, '同学'),
    school: str(t.school, ''),
    avatar: str(t.avatar, String(t.name || '同').slice(0, 1)),
    color: str(t.color, 'orange')
  }));
  if (!TEAMS.length) warn('teams 为空，组队招募模块将不显示队伍');

  const SEARCH_SUGGESTIONS = (isObj(CONTENT.search) && Array.isArray(CONTENT.search.suggestions) && CONTENT.search.suggestions.length)
    ? CONTENT.search.suggestions.filter((s) => typeof s === 'string' && s.trim())
    : ['商科', '数学建模', '创新创业', '免费', '线上'];

  /* ---------- Section copy ---------- */
  const SECTIONS = isObj(CONTENT.sections) ? CONTENT.sections : {};
  const section = (name, defaults) => Object.assign({}, defaults, isObj(SECTIONS[name]) ? SECTIONS[name] : {});
  const SEC = {
    news: section('news', { title: '热门赛事快讯', moreLabel: '全部快讯', moreToast: '快讯每日 09:00 更新，更多校园动态请关注「橙赛」公众号' }),
    deadlines: section('deadlines', { title: '近期截止提醒' }),
    quick: section('quick', { num: '01', eyebrow: 'EXPLORE BY TRACK', title: '你的赛道，一键直达', desc: '热门竞赛与校园活动，按兴趣快速筛选' }),
    competitions: section('competitions', {
      num: '02',
      eyebrow: 'SELECTED COMPETITIONS',
      title: '本周值得报名的竞赛',
      desc: '精选 {featured} 场高含金量赛事，覆盖商科、数模、编程、艺术与创新创业。',
      hint: '默认展示 {featured} 场精选赛事 · 每日 09:00 更新',
      expandedHint: '已展开全部 {total} 场赛事',
      viewAllLabel: '查看全部 {total} 场',
      collapseLabel: '收起至 {featured} 场精选'
    }),
    insights: section('insights', { num: '03', eyebrow: 'INSIGHTS & COMMUNITY', title: '商赛情报局', desc: '备赛干货、高校动态与队友招募，一站配齐。', learnLabel: '进入学习中心' }),
    ranking: section('ranking', { title: '高校活跃度榜单', subtitle: '本月商赛参与热度', moreLabel: '查看完整榜单', note: '每周一更新', moreToast: '完整榜单覆盖 100 所高校，每周一 09:00 更新' }),
    teams: section('teams', { title: '组队招募', subtitle: '寻找合拍的队友', moreLabel: '查看全部 128 支队伍', online: '12 人在线', moreToast: '当前展示最新 {count} 支队伍，点击「发布」即可发起你的组队招募' })
  };

  /* ---------- Footer ---------- */
  const FOOTER = Object.assign({
    desc: '',
    stats: [],
    quickTitle: '快速导航',
    quickLinks: [],
    partnerTitle: '入驻与合作',
    partners: [],
    contactLabel: '商务合作',
    contactEmail: 'bd@chengsai.cn',
    qrTitle: '关注公众号',
    qrImage: '/assets/img/qr-code.png',
    qrAlt: '',
    qrLines: [],
    qrTags: [],
    copyright: '',
    icp: null,
    police: null,
    legal: []
  }, isObj(CONTENT.footer) ? CONTENT.footer : {});
  if (!isObj(CONTENT.footer)) warn('footer 为空或拼写有误（正确字段名为 footer），页脚信息将不完整');

  /* ---------- Theme: 外观（颜色 / 字体 / 圆角 / 组件样式 / 自定义 CSS） ---------- */
  const THEME = isObj(CONTENT.theme) ? CONTENT.theme : {};
  const THEME_COLOR_KEYS = [
    ['primary', '主色'], ['ink', '标题文字色'], ['text', '正文文字色'],
    ['muted', '次要文字色'], ['pageBg', '浅灰背景色'], ['footerBg', '页脚背景色']
  ];
  const hexToRgb = (hex) => {
    let h = String(hex || '').trim().replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  };
  const rgbToHex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
  const mixHex = (hex, target, ratio) => {
    const a = hexToRgb(hex);
    const b = hexToRgb(target);
    if (!a || !b) return hex;
    return rgbToHex(a[0] + (b[0] - a[0]) * ratio, a[1] + (b[1] - a[1]) * ratio, a[2] + (b[2] - a[2]) * ratio);
  };
  const OVERRIDE_SELECTORS = {
    page: 'body',
    header: '.site-header',
    navLink: '.nav-link',
    brand: '.brand-text strong',
    btnPrimary: '.btn-primary',
    btnOutline: '.btn-outline',
    sectionTitle: '.section-title',
    sectionDesc: '.section-desc',
    eyebrow: '.eyebrow',
    filterTab: '.tab',
    compCard: '.comp-card',
    compTitle: '.comp-title button',
    compMeta: '.comp-meta-row',
    quickName: '.quick-name',
    guideFeatureTitle: '.guide-feature h3',
    guideRowTitle: '.guide-row-title',
    rankName: '.rank-name',
    teamTitle: '.team-title',
    footer: '.site-footer',
    footerTitle: '.footer-col h4',
    footerLink: '.footer-col > a, .footer-link-btn',
    footerDesc: '.footer-desc'
  };

  function buildThemeCss() {
    const css = [];
    if (hexToRgb(THEME.footerBg) && String(THEME.footerBg).toUpperCase() !== '#111318') {
      css.push(`.site-footer { background: ${THEME.footerBg}; }`);
    }
    if (str(THEME.fontFamily, '')) {
      css.push(`body, button, input, select, textarea { font-family: ${THEME.fontFamily}; }`);
    }
    const ov = isObj(THEME.overrides) ? THEME.overrides : {};
    Object.keys(ov).forEach((key) => {
      const sel = OVERRIDE_SELECTORS[key];
      const o = ov[key];
      if (!sel || !isObj(o)) {
        if (!sel) warn(`theme.overrides 中的「${key}」不是可识别的组件，已忽略`);
        return;
      }
      const decl = [];
      if (hexToRgb(o.color)) decl.push(`color: ${o.color}`);
      if (hexToRgb(o.background)) decl.push(`background: ${o.background}`);
      if (num(o.fontSize, 0) > 0) decl.push(`font-size: ${num(o.fontSize, 0)}px`);
      if (o.fontWeight) decl.push(`font-weight: ${o.fontWeight}`);
      if (o.underline === 'underline' || o.underline === 'none') decl.push(`text-decoration: ${o.underline}`);
      if (o.textAlign) decl.push(`text-align: ${o.textAlign}`);
      if (o.letterSpacing !== undefined && o.letterSpacing !== '') decl.push(`letter-spacing: ${num(o.letterSpacing, 0)}px`);
      if (num(o.lineHeight, 0) > 0) decl.push(`line-height: ${num(o.lineHeight, 0)}`);
      if (num(o.radius, -1) >= 0) decl.push(`border-radius: ${num(o.radius, 0)}px`);
      if (typeof o.shadow === 'string' && o.shadow) decl.push(`box-shadow: ${o.shadow}`);
      if (num(o.marginTop, 0) !== 0) decl.push(`margin-top: ${num(o.marginTop, 0)}px`);
      if (num(o.marginLeft, 0) !== 0) decl.push(`margin-left: ${num(o.marginLeft, 0)}px`);
      if (decl.length) css.push(`${sel} { ${decl.map((d) => d + ' !important').join('; ')}; }`);
    });
    if (str(THEME.customCss, '')) css.push(THEME.customCss);
    return css.join('\n');
  }

  function applyTheme() {
    THEME_COLOR_KEYS.forEach(([key, label]) => {
      if (THEME[key] !== undefined && THEME[key] !== '' && !hexToRgb(THEME[key])) {
        warn(`theme.${key}（${label}）「${THEME[key]}」不是有效的 #RRGGBB 颜色，已忽略`);
      }
    });
    const root = document.documentElement;
    const setVar = (k, v) => root.style.setProperty(k, v);
    if (hexToRgb(THEME.primary) && String(THEME.primary).toUpperCase() !== '#FF6B00') {
      const p = THEME.primary;
      const rgb = hexToRgb(p);
      setVar('--orange', p);
      setVar('--orange-rgb', `${rgb[0]} ${rgb[1]} ${rgb[2]}`);
      setVar('--orange-500', mixHex(p, '#FFFFFF', 0.10));
      setVar('--orange-600', mixHex(p, '#000000', 0.05));
      setVar('--orange-700', mixHex(p, '#000000', 0.15));
      setVar('--orange-800', mixHex(p, '#000000', 0.28));
      setVar('--orange-50', mixHex(p, '#FFFFFF', 0.95));
      setVar('--orange-100', mixHex(p, '#FFFFFF', 0.89));
      setVar('--orange-200', mixHex(p, '#FFFFFF', 0.80));
      setVar('--orange-deep', mixHex(p, '#000000', 0.07));
      setVar('--orange-accent', mixHex(p, '#FFFFFF', 0.16));
      setVar('--orange-soft', mixHex(p, '#FFFFFF', 0.42));
      setVar('--orange-hi', mixHex(p, '#FFFFFF', 0.60));
      setVar('--orange-tint', mixHex(p, '#FFFFFF', 0.95));
    }
    if (hexToRgb(THEME.ink)) setVar('--ink', THEME.ink);
    if (hexToRgb(THEME.text)) setVar('--text', THEME.text);
    if (hexToRgb(THEME.muted)) {
      setVar('--muted', THEME.muted);
      if (String(THEME.muted).toUpperCase() !== '#667085') setVar('--muted-2', mixHex(THEME.muted, '#FFFFFF', 0.22));
    }
    if (hexToRgb(THEME.pageBg)) setVar('--bg', THEME.pageBg);
    const rs = num(THEME.radiusScale, 1);
    if (rs >= 0 && rs !== 1) {
      setVar('--radius-xl', Math.round(24 * rs) + 'px');
      setVar('--radius-lg', Math.round(20 * rs) + 'px');
      setVar('--radius-md', Math.round(16 * rs) + 'px');
      setVar('--radius-sm', Math.round(12 * rs) + 'px');
    }
    if (num(THEME.containerWidth, 0) > 0) setVar('--container', num(THEME.containerWidth, 1240) + 'px');
    if (num(THEME.headerHeight, 0) > 0) setVar('--header-h', num(THEME.headerHeight, 72) + 'px');

    let styleEl = document.getElementById('site-theme-css');
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'site-theme-css';
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = buildThemeCss();
  }

  /* ---------- Layout: 版面 / 图层（板块顺序、文件夹分组、自定义板块） ---------- */
  const LAYOUT_BUILTINS = { hero: '#home', quick: '#activities', competitions: '#competitions', insights: '#insights' };
  const LAYOUT_BUILTIN_NAMES = { hero: '首屏轮播', quick: '快捷入口', competitions: '竞赛推荐', insights: '资讯榜单' };

  function layoutDefault() {
    return [
      { id: 'blk-hero', type: 'hero', name: '首屏轮播', visible: true },
      { id: 'blk-quick', type: 'quick', name: '快捷入口', visible: true },
      { id: 'blk-competitions', type: 'competitions', name: '竞赛推荐', visible: true },
      { id: 'blk-insights', type: 'insights', name: '资讯榜单', visible: true }
    ];
  }

  function applyLayout() {
    const mainEl = document.querySelector('main');
    if (!mainEl) return;
    let rootEl = document.getElementById('layoutRoot');
    if (!rootEl) {
      rootEl = document.createElement('div');
      rootEl.id = 'layoutRoot';
      rootEl.className = 'layout-root';
      mainEl.insertBefore(rootEl, mainEl.firstChild);
    }
    const builtinEls = {};
    Object.keys(LAYOUT_BUILTINS).forEach((k) => {
      const node = document.querySelector(LAYOUT_BUILTINS[k]);
      if (node) builtinEls[k] = node;
    });
    Object.keys(builtinEls).forEach((k) => {
      const node = builtinEls[k];
      if (node.parentNode) node.parentNode.removeChild(node);
      node.hidden = false;
    });

    const usedBuiltins = new Set();
    let customSeq = 0;

    function renderNode(node, parentEl) {
      if (!isObj(node)) return;
      const visible = node.visible !== false;

      if (node.type === 'group') {
        const g = document.createElement('div');
        g.className = 'layout-group';
        if (node.id) g.dataset.blockId = String(node.id);
        const p = isObj(node.props) ? node.props : {};
        if (p.background) g.style.background = p.background;
        const pt = num(p.paddingTop, 0), pb = num(p.paddingBottom, 0), pl = num(p.paddingLeft, 0), pr = num(p.paddingRight, 0);
        if (pt || pb || pl || pr) g.style.padding = `${pt}px ${pr}px ${pb}px ${pl}px`;
        if (num(p.radius, 0) > 0) { g.style.borderRadius = num(p.radius, 0) + 'px'; g.style.overflow = 'hidden'; }
        if (num(p.maxWidth, 0) > 0) { g.style.maxWidth = num(p.maxWidth, 0) + 'px'; g.style.marginLeft = 'auto'; g.style.marginRight = 'auto'; }
        if (!visible) g.hidden = true;
        (Array.isArray(node.children) ? node.children : []).forEach((c) => renderNode(c, g));
        parentEl.appendChild(g);
        return;
      }

      if (node.type === 'custom') {
        const sec = document.createElement('section');
        sec.className = 'custom-block';
        if (node.id) sec.dataset.blockId = String(node.id);
        const p = isObj(node.props) ? node.props : {};
        if (p.background) sec.style.background = p.background;
        if (p.color) sec.style.color = p.color;
        if (num(p.fontSize, 0) > 0) sec.style.fontSize = num(p.fontSize, 0) + 'px';
        sec.style.paddingTop = num(p.paddingTop, 56) + 'px';
        sec.style.paddingBottom = num(p.paddingBottom, 56) + 'px';
        const inner = document.createElement('div');
        inner.className = 'container';
        if (num(p.maxWidth, 0) > 0) inner.style.maxWidth = num(p.maxWidth, 0) + 'px';
        if (p.align) inner.style.textAlign = p.align;
        inner.innerHTML = typeof p.html === 'string' ? p.html : '';
        sec.appendChild(inner);
        if (!visible) sec.hidden = true;
        parentEl.appendChild(sec);
        return;
      }

      const el = builtinEls[node.type];
      if (!el) { warn(`layout 中出现未知的板块类型「${node.type}」，已跳过`); return; }
      if (usedBuiltins.has(node.type)) { warn(`layout 中内置板块「${LAYOUT_BUILTIN_NAMES[node.type] || node.type}」出现了多次，只显示第一个`); return; }
      usedBuiltins.add(node.type);
      el.hidden = !visible;
      parentEl.appendChild(el);
    }

    const list = Array.isArray(CONTENT.layout) ? CONTENT.layout : layoutDefault();
    if (CONTENT.layout !== undefined && !Array.isArray(CONTENT.layout)) warn('layout 应为数组（板块列表），已使用默认版面');
    list.forEach((n) => renderNode(n, rootEl));
  }

  /* ---------- State ---------- */
  const state = {
    tab: 'all',
    category: 'all',
    mode: 'all',
    fee: 'all',
    search: '',
    showAll: false,
    registered: new Set(),
    regCodes: new Map(),
    user: null,
    teams: TEAMS.map((t) => ({ ...t })),
    joinedTeams: new Set()
  };

  /* ---------- DOM Refs ---------- */
  const siteHeader = $('#siteHeader');
  const searchBox = $('#searchBox');
  const searchForm = $('#searchForm');
  const searchInput = $('#searchInput');
  const searchClear = $('#searchClear');
  const searchPanel = $('#searchPanel');
  const quickGrid = $('#quickGrid');
  const compGrid = $('#compGrid');
  const emptyState = $('#emptyState');
  const resultSummary = $('#resultSummary');
  const activeFilters = $('#activeFilters');
  const resultsHint = $('#resultsHint');
  const viewAllLabel = $('#viewAllLabel');
  const newsList = $('#newsList');
  const deadlineList = $('#deadlineList');
  const teamList = $('#teamList');
  const authArea = $('#authArea');
  const drawer = $('#mobileDrawer');
  const menuToggle = $('#menuToggle');
  const drawerAuthBtn = $('#drawerAuthBtn');
  const toastRegion = $('#toastRegion');

  let drawerOpen = false;
  let drawerLastFocus = null;
  let lastFocused = null;
  let activeSearchIndex = -1;

  /* ---------- Toast ---------- */
  function showToast(message, type = 'info') {
    if (!toastRegion) return;
    while (toastRegion.children.length >= 3) toastRegion.firstElementChild.remove();
    const el = document.createElement('div');
    el.className = `toast toast--${type}`;
    const iconName = type === 'success' ? 'check' : type === 'error' ? 'close' : 'sparkles';
    el.innerHTML = `<span class="toast-icon">${icon(iconName)}</span><span>${escapeHTML(message)}</span>`;
    toastRegion.appendChild(el);
    setTimeout(() => {
      el.classList.add('is-leaving');
      setTimeout(() => el.remove(), 260);
    }, 3200);
  }

  /* ---------- Render: Site & Section Copy ---------- */
  function applySite() {
    if (SITE.pageTitle) document.title = SITE.pageTitle;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && SITE.pageDescription) metaDesc.setAttribute('content', SITE.pageDescription);
    $$('[data-site-name]').forEach((el) => { el.textContent = SITE.name; });
    $$('[data-site-name-en]').forEach((el) => { el.textContent = SITE.nameEn; });
    $$('[data-site-slogan]').forEach((el) => { el.textContent = SITE.slogan; });
    $$('a.brand').forEach((el) => el.setAttribute('aria-label', `${SITE.name}首页`));
  }

  function sectionVars() {
    return {
      featured: comps.filter((c) => c.featured || c.userAdded).length,
      total: comps.length,
      count: state.teams.length
    };
  }

  function applySections() {
    const vars = sectionVars();
    $$('[data-sec]').forEach((el) => {
      const path = el.dataset.sec.split('.');
      let value = SEC;
      for (const part of path) value = value && value[part];
      if (typeof value === 'string' && value.trim()) el.textContent = tpl(value, vars);
    });
  }

  /* ---------- Render: Hero Carousel (from content.hero.slides) ---------- */
  function renderHero() {
    const track = $('#carouselTrack');
    const dotsWrap = $('#carouselDots');
    const totalEl = $('#slideTotal');
    const total = HERO_SLIDES.length;
    if (totalEl) totalEl.textContent = pad2(total);

    if (track) {
      track.innerHTML = HERO_SLIDES.map((s, i) => {
        const active = i === 0;
        const tag = i === 0 ? 'h1' : 'h2';
        const comp = compById(s.compId);
        const compId = comp ? comp.id : '';
        const meta = (Array.isArray(s.meta) ? s.meta : [])
          .filter((m) => isObj(m) && str(m.text, ''))
          .map((m) => `<li>${icon(str(m.icon, 'check'))}${escapeHTML(m.text)}</li>`).join('');
        const classes = ['slide'];
        if (s.flip) classes.push('slide--flip');
        if (active) classes.push('is-active');
        return `
          <article class="${classes.join(' ')}" data-slide="${i}" data-comp="${escapeHTML(compId)}" aria-roledescription="幻灯片" aria-label="第 ${i + 1} 张，共 ${total} 张"${active ? '' : ' aria-hidden="true" inert'}>
            <div class="slide-media"><img src="${escapeHTML(s.image || '')}" alt="${escapeHTML(s.imageAlt || '')}"${active ? ' fetchpriority="high"' : ''}></div>
            <div class="${s.theme === 'cool' ? 'slide-overlay slide-overlay--cool' : 'slide-overlay'}"></div>
            <div class="slide-content">
              <div class="slide-eyebrow anim" style="--d:.05s">
                <span class="badge-glass"><i class="pulse-dot"></i>${escapeHTML(s.badge || '报名进行中')}</span>
                ${s.org ? `<span class="slide-org">${escapeHTML(s.org)}</span>` : ''}
              </div>
              <${tag} class="slide-title anim" style="--d:.12s">${s.titleHtml || escapeHTML(s.title || '')}</${tag}>
              <p class="slide-desc anim" style="--d:.2s">${escapeHTML(s.desc || '')}</p>
              <ul class="slide-meta anim" style="--d:.27s">${meta}</ul>
              <div class="slide-actions anim" style="--d:.34s">
                <button type="button" class="btn btn-primary btn-lg" data-signup="${escapeHTML(compId)}">立即报名${icon('arrow-right')}</button>
                <button type="button" class="btn btn-ghost btn-lg" data-detail="${escapeHTML(compId)}">查看赛事详情</button>
              </div>
            </div>
          </article>`;
      }).join('');
    }

    if (dotsWrap) {
      dotsWrap.innerHTML = HERO_SLIDES.map((s, i) => {
        const comp = compById(s.compId);
        const label = str(s.dotLabel, '') || (comp ? comp.title : String(s.titleHtml || '').replace(/<[^>]+>/g, ''));
        return `<button type="button" class="dot${i === 0 ? ' is-active' : ''}" role="tab" aria-selected="${i === 0}" aria-label="第 ${i + 1} 张：${escapeHTML(label)}" data-goto="${i}"></button>`;
      }).join('');
    }
  }

  /* ---------- Render: Guides (from content.articles + content.guides) ---------- */
  function renderGuides() {
    const wrap = $('#guides');
    if (!wrap) return;
    const ids = Object.keys(ARTICLES);
    if (!ids.length) { wrap.innerHTML = ''; return; }
    const featureId = (GUIDES.feature && ARTICLES[GUIDES.feature]) ? GUIDES.feature : ids[0];
    const feature = ARTICLES[featureId];
    const tags = (Array.isArray(feature.tags) && feature.tags.length ? feature.tags : [feature.tag])
      .filter((t) => typeof t === 'string' && t.trim());
    const listIds = (Array.isArray(GUIDES.list) ? GUIDES.list : ids).filter((id) => ARTICLES[id] && id !== featureId);
    const author = str(feature.author, '橙赛编辑部');
    const avatar = str(feature.avatar, author.slice(0, 1));

    wrap.innerHTML = `
      <article class="guide-feature" data-article="${escapeHTML(featureId)}" role="button" tabindex="0" aria-label="阅读文章：${escapeHTML(feature.title)}">
        <img src="${escapeHTML(feature.cover || '')}" alt="${escapeHTML(str(feature.coverAlt, feature.title))}">
        <div class="guide-feature-overlay"></div>
        <span class="guide-badge">${escapeHTML(str(GUIDES.featureBadge, '编辑精选'))}</span>
        <span class="guide-readtime">${icon('clock')}${escapeHTML(str(feature.readTime, ''))}</span>
        <div class="guide-feature-body">
          <div class="guide-feature-tags">${tags.map((t) => `<span>${escapeHTML(t)}</span>`).join('')}</div>
          <h3>${escapeHTML(feature.title)}</h3>
          <p>${escapeHTML(str(feature.excerpt, str(feature.lead, '')))}</p>
          <div class="guide-meta">
            <span class="avatar avatar--orange">${escapeHTML(avatar)}</span>
            <span>${escapeHTML(author)}${feature.role ? ` · ${escapeHTML(feature.role)}` : ''}</span>
            <i></i><span>${escapeHTML(str(feature.date, ''))}</span><i></i><span>${escapeHTML(str(feature.read, ''))}</span>
          </div>
        </div>
      </article>
      <div class="guide-list">
        ${listIds.map((id) => {
          const a = ARTICLES[id];
          const meta = [str(a.read, ''), str(a.date, '')].filter(Boolean).join(' · ');
          return `
            <button type="button" class="guide-row" data-article="${escapeHTML(id)}">
              <img src="${escapeHTML(a.cover || '')}" alt="${escapeHTML(str(a.coverAlt, a.title))}">
              <span class="guide-row-content">
                <span class="guide-row-meta"><em>${escapeHTML(str(a.tag, '干货'))}</em><span>${escapeHTML(meta)}</span></span>
                <span class="guide-row-title">${escapeHTML(a.title)}</span>
              </span>
              <span class="guide-row-arrow">${icon('arrow-up-right')}</span>
            </button>`;
        }).join('')}
      </div>`;
  }

  /* ---------- Render: Ranking (from content.ranking) ---------- */
  function renderRank() {
    const el = $('#rankList');
    if (!el) return;
    el.innerHTML = RANKING.map((item, i) => {
      const rank = i + 1;
      const score = Math.max(0, Math.min(100, num(item.score, 0)));
      const trend = num(item.trend, 0);
      let trendHTML = '<span class="trend trend--flat">—</span>';
      if (trend > 0) trendHTML = `<span class="trend trend--up">${icon('arrow-up')}${Math.abs(trend)}</span>`;
      else if (trend < 0) trendHTML = `<span class="trend trend--down">↓${Math.abs(trend)}</span>`;
      return `
        <li class="rank-row">
          <span class="rank-no${rank <= 3 ? ` rank-no--${rank}` : ''}">${rank}</span>
          <div class="rank-main">
            <div class="rank-name">${escapeHTML(item.name)}${trendHTML}</div>
            <div class="rank-bar"><span style="width:${score}%"></span></div>
          </div>
          <span class="rank-score">${score.toFixed(1)}</span>
        </li>`;
    }).join('');
  }

  /* ---------- Render: Footer (from content.footer) ---------- */
  function renderFooter() {
    const top = $('#footerTop');
    const bottom = $('#footerBottom');
    const f = FOOTER;
    const email = str(f.contactEmail, 'bd@chengsai.cn');
    const fill = (text) => escapeHTML(String(text || '').replace(/\{email\}/g, email));
    const list = (value) => (Array.isArray(value) ? value : []);

    if (top) {
      top.innerHTML = `
        <div class="footer-brand">
          <a class="brand brand--light" href="#home" aria-label="${escapeHTML(SITE.name)}首页">
            <svg class="logo-mark" aria-hidden="true"><use href="#i-logo"/></svg>
            <span class="brand-text"><strong>${escapeHTML(SITE.name)}</strong><span class="brand-sub">${escapeHTML(SITE.nameEn)}</span></span>
          </a>
          <p class="footer-desc">${escapeHTML(str(f.desc, ''))}</p>
          <div class="footer-stats">
            ${list(f.stats).map((s) => `<div><strong>${escapeHTML(String(s.value ?? ''))}${s.sup ? `<sup>${escapeHTML(String(s.sup))}</sup>` : ''}</strong><span>${escapeHTML(str(s.label, ''))}</span></div>`).join('')}
          </div>
        </div>
        <div class="footer-col">
          <h4>${escapeHTML(str(f.quickTitle, '快速导航'))}</h4>
          ${list(f.quickLinks).map((l) => `<a href="${escapeHTML(str(l.href, '#'))}">${escapeHTML(str(l.label, ''))}</a>`).join('')}
        </div>
        <div class="footer-col footer-col--partner">
          <h4>${escapeHTML(str(f.partnerTitle, '入驻与合作'))}</h4>
          ${list(f.partners).map((p) => (p.action === 'publishModal'
            ? `<button type="button" class="footer-link-btn" data-open-modal="publishModal">${icon(str(p.icon, 'flag'))}${escapeHTML(str(p.label, ''))}</button>`
            : `<button type="button" class="footer-link-btn" data-toast="${fill(p.toast || p.label)}">${icon(str(p.icon, 'link'))}${escapeHTML(str(p.label, ''))}</button>`)).join('')}
          <div class="footer-contact">
            <span>${escapeHTML(str(f.contactLabel, '商务合作'))}</span>
            <a href="mailto:${escapeHTML(email)}">${escapeHTML(email)}</a>
          </div>
        </div>
        <div class="footer-col footer-qr">
          <h4>${escapeHTML(str(f.qrTitle, '关注公众号'))}</h4>
          <div class="qr-tile"><img src="${escapeHTML(str(f.qrImage, '/assets/img/qr-code.png'))}" alt="${escapeHTML(str(f.qrAlt, ''))}" width="120" height="120"></div>
          <p>${list(f.qrLines).map((line) => escapeHTML(String(line))).join('<br>')}</p>
          <div class="qr-tags">${list(f.qrTags).map((t) => `<span>${escapeHTML(String(t))}</span>`).join('')}</div>
        </div>`;
    }

    if (bottom) {
      const legal = [];
      if (isObj(f.icp) && str(f.icp.text, '')) legal.push(`<a href="${escapeHTML(str(f.icp.href, '#'))}" target="_blank" rel="noopener noreferrer">${escapeHTML(f.icp.text)}</a>`);
      if (isObj(f.police) && str(f.police.text, '')) legal.push(`<a href="${escapeHTML(str(f.police.href, '#'))}" target="_blank" rel="noopener noreferrer">${escapeHTML(f.police.text)}</a>`);
      list(f.legal).forEach((item) => {
        if (!isObj(item) || !str(item.label, '')) return;
        legal.push(`<button type="button" data-toast="${fill(item.toast || item.label)}">${escapeHTML(item.label)}</button>`);
      });
      bottom.innerHTML = `<p>${escapeHTML(str(f.copyright, ''))}</p><div class="footer-legal">${legal.join('')}</div>`;
    }
  }

  /* ---------- Publish form category options (from content.categories) ---------- */
  function buildPublishCategories() {
    const select = $('#pubCategory');
    if (!select) return;
    select.innerHTML = '<option value="">请选择赛道</option>' + Object.keys(CATEGORIES)
      .filter((k) => k !== 'all')
      .map((k) => `<option value="${escapeHTML(CATEGORIES[k].label)}">${escapeHTML(CATEGORIES[k].label)}</option>`)
      .join('');
  }

  /* ---------- Content self-check report ---------- */
  function reportIssues() {
    if (!issues.length) return;
    console.warn(`[橙赛 · 内容检查] 共 ${issues.length} 条提醒（修改 content.js 后可消除）：`);
    issues.forEach((msg, i) => console.warn(`  ${i + 1}. ${msg}`));
    setTimeout(() => {
      showToast(`内容检查有 ${issues.length} 条提醒，请按 F12 查看控制台`, 'info');
    }, 800);
  }

  /* ---------- Render: Quick Entries ---------- */
  function quickCount(key) {
    if (key === 'all') return comps.length;
    return comps.filter((c) => c.categories.includes(key)).length;
  }

  function renderQuick() {
    quickGrid.innerHTML = Object.entries(CATEGORIES).map(([key, cat]) => {
      const active = state.category === key;
      return `
        <button type="button" class="quick-item${active ? ' is-active' : ''}" data-category="${key}" aria-pressed="${active}">
          <span class="quick-icon ${cat.cls}">${icon(cat.icon)}</span>
          <span class="quick-name">${cat.label}</span>
          <span class="quick-count">${quickCount(key)} 场</span>
        </button>`;
    }).join('');
  }

  /* ---------- Render: Hero Side Lists ---------- */
  function renderNews() {
    newsList.innerHTML = NEWS.map((item, i) => `
      <button type="button" class="news-item" data-focus="${item.comp}">
        <span class="news-rank">${pad2(i + 1)}</span>
        <span class="news-body">
          <span class="news-title">${escapeHTML(item.title)}</span>
          <span class="news-meta"><span class="news-tag">${escapeHTML(item.tag)}</span><span>·</span><span>${escapeHTML(item.time)}</span></span>
        </span>
      </button>`).join('');
  }

  function renderDeadlines() {
    const upcoming = comps
      .filter((c) => c.deadline.getTime() > Date.now())
      .sort((a, b) => a.deadline - b.deadline)
      .slice(0, 3);
    deadlineList.innerHTML = upcoming.map((c) => {
      const days = Math.max(1, Math.floor((c.deadline.getTime() - Date.now()) / DAY));
      const d = c.deadline;
      return `
        <button type="button" class="deadline-item" data-focus="${c.id}">
          <span class="date-tile"><small>${d.getMonth() + 1}月</small><strong>${pad2(d.getDate())}</strong></span>
          <span class="deadline-info">
            <span class="deadline-title">${escapeHTML(c.title)}</span>
            <span class="deadline-sub">${fmtMD(d)} 23:59 截止</span>
          </span>
          <span class="deadline-pill${days <= 5 ? ' is-urgent' : ''}">剩 ${days} 天</span>
        </button>`;
    }).join('');
  }

  /* ---------- Render: Competitions ---------- */
  function getFilteredComps() {
    const hasFilter = state.category !== 'all' || state.mode !== 'all' || state.fee !== 'all' || state.search.trim() !== '';
    const base = state.showAll || hasFilter ? comps.slice() : comps.filter((c) => c.featured || c.userAdded);
    let list = base;

    if (state.category !== 'all') list = list.filter((c) => c.categories.includes(state.category));
    if (state.mode !== 'all') list = list.filter((c) => c.mode === state.mode);
    if (state.fee !== 'all') list = list.filter((c) => (state.fee === 'free' ? c.fee === 0 : c.fee > 0));

    const q = state.search.trim().toLowerCase();
    if (q) {
      list = list.filter((c) => [c.title, c.organizer, catLabel(c), ...(c.tags || []), c.mode, c.intro].join(' ').toLowerCase().includes(q));
    }

    const sorters = {
      all: (a, b) => {
        if (a.userAdded !== b.userAdded) return a.userAdded ? -1 : 1;
        if (state.showAll) return a.order - b.order;
        if (hasFilter) return b.heat - a.heat;
        return a.order - b.order;
      },
      latest: (a, b) => (b.startDate - a.startDate) || (b.createdAt - a.createdAt),
      deadline: (a, b) => a.deadline - b.deadline,
      hot: (a, b) => b.heat - a.heat
    };
    return list.sort(sorters[state.tab] || sorters.all);
  }

  function cardHTML(c, index) {
    const cat = CATEGORIES[c.catKey] || CATEGORIES.all;
    const expired = isExpired(c);
    const urgent = !expired && isUrgent(c);
    const registered = state.registered.has(c.id);
    let statusChip = `<span class="chip chip-status${urgent ? ' is-urgent' : ''}"><i></i>${urgent ? '即将截止' : '报名中'}</span>`;
    if (expired) statusChip = '<span class="chip chip-status is-expired"><i></i>已截止</span>';
    let signupBtn = `<button type="button" class="btn btn-primary btn-signup" data-signup="${c.id}">立即报名${icon('arrow-right')}</button>`;
    if (registered) signupBtn = `<button type="button" class="btn btn-primary btn-signup is-registered" data-signup="${c.id}" disabled>已报名${icon('check')}</button>`;
    else if (expired) signupBtn = `<button type="button" class="btn btn-primary btn-signup is-expired" data-signup="${c.id}" disabled>已截止</button>`;
    return `
      <article class="comp-card" data-id="${c.id}" style="--i:${Math.min(index, 7)}">
        <div class="comp-cover">
          <img src="${escapeHTML(c.cover)}" alt="${escapeHTML(c.title)}封面" width="800" height="500">
          <div class="comp-cover-top">
            <span class="chip chip-cat ${cat.cls}"><i></i>${cat.label}</span>
            ${statusChip}
          </div>
          <div class="comp-cover-bottom">
            <span class="chip chip-glass">${icon(MODE_ICON[c.mode])}${c.mode}</span>
            <span class="chip chip-glass">${icon('coin')}${feeText(c)}</span>
          </div>
          <button type="button" class="cover-hit" data-detail="${c.id}" aria-label="查看 ${escapeHTML(c.title)} 详情"></button>
        </div>
        <div class="comp-body">
          <h3 class="comp-title"><button type="button" data-detail="${c.id}">${escapeHTML(c.title)}</button></h3>
          <p class="comp-meta-row">
            ${icon('building')}<span>${escapeHTML(c.organizer)}</span>
            <span class="verified" title="已认证主办方">${icon('shield')}</span>
          </p>
          <p class="comp-meta-row comp-period">${icon('calendar')}<span>报名 ${fmtMD(c.startDate)} – ${fmtMD(c.deadline)}</span></p>
          <div class="comp-foot">
            <div class="countdown${urgent ? ' is-urgent' : ''}" data-deadline="${c.deadline.getTime()}">
              <span class="countdown-label">距截止</span>
              <span class="countdown-time">--</span>
            </div>
            ${signupBtn}
          </div>
        </div>
      </article>`;
  }

  function renderActiveFilters() {
    const chips = [];
    if (state.showAll) chips.push({ type: 'showAll', label: '全部赛事' });
    if (state.category !== 'all') chips.push({ type: 'category', label: `赛道：${CATEGORIES[state.category].label}` });
    if (state.mode !== 'all') chips.push({ type: 'mode', label: `形式：${state.mode}` });
    if (state.fee !== 'all') chips.push({ type: 'fee', label: `费用：${state.fee === 'free' ? '免费' : '需报名费'}` });
    if (state.search.trim()) {
      const q = state.search.trim();
      chips.push({ type: 'search', label: `搜索：${q.length > 12 ? q.slice(0, 12) + '…' : q}` });
    }

    activeFilters.innerHTML = chips.map((chip) => `
      <span class="filter-chip">${escapeHTML(chip.label)}
        <button type="button" data-clear="${chip.type}" aria-label="移除筛选：${escapeHTML(chip.label)}">${icon('close')}</button>
      </span>`).join('') + (chips.length > 1 ? '<button type="button" class="clear-filters" data-clear="all">清空筛选</button>' : '');

    const vars = sectionVars();
    resultsHint.textContent = state.showAll
      ? tpl(SEC.competitions.expandedHint, vars)
      : tpl(SEC.competitions.hint, vars);
    resultsHint.hidden = chips.length > 0;
  }

  function renderComps() {
    const list = getFilteredComps();
    compGrid.innerHTML = list.map((c, i) => cardHTML(c, i)).join('');
    compGrid.hidden = list.length === 0;
    emptyState.hidden = list.length !== 0;
    resultSummary.innerHTML = `共 <strong>${list.length}</strong> 场赛事`;
    renderActiveFilters();
    if (viewAllLabel) {
      const vars = sectionVars();
      viewAllLabel.textContent = state.showAll
        ? tpl(SEC.competitions.collapseLabel, vars)
        : tpl(SEC.competitions.viewAllLabel, vars);
    }
    updateCountdowns();
  }

  function syncFilterUI() {
    $$('.tab').forEach((tab) => {
      const on = tab.dataset.tab === state.tab;
      tab.classList.toggle('is-active', on);
      tab.setAttribute('aria-selected', String(on));
    });

    const labels = {
      mode: { all: '全部', '线上': '线上', '线下': '线下', '线上线下': '线上线下' },
      fee: { all: '全部', free: '免费', paid: '需报名费' }
    };
    $$('.dropdown').forEach((dd) => {
      const type = dd.dataset.dropdown;
      const value = state[type];
      const valueEl = dd.querySelector('[data-filter-value]');
      const trigger = dd.querySelector('.filter-trigger');
      if (valueEl) valueEl.textContent = labels[type][value];
      if (trigger) trigger.classList.toggle('is-active', value !== 'all');
      $$('.dropdown-option', dd).forEach((opt) => {
        const on = opt.dataset.value === value;
        opt.classList.toggle('is-selected', on);
        opt.setAttribute('aria-selected', String(on));
      });
    });

    $$('.quick-item').forEach((item) => {
      const on = item.dataset.category === state.category;
      item.classList.toggle('is-active', on);
      item.setAttribute('aria-pressed', String(on));
    });
  }

  function renderAll() {
    renderQuick();
    syncFilterUI();
    renderComps();
  }

  function resetFiltersState() {
    state.tab = 'all';
    state.category = 'all';
    state.mode = 'all';
    state.fee = 'all';
    state.search = '';
    state.showAll = false;
    searchInput.value = '';
    const mobileInput = $('#mobileSearchInput');
    if (mobileInput) mobileInput.value = '';
    updateSearchBox();
    closeSearchPanel();
  }

  function clearFilter(type) {
    if (type === 'all') {
      resetFiltersState();
    } else if (type === 'category') {
      state.category = 'all';
    } else if (type === 'mode') {
      state.mode = 'all';
    } else if (type === 'fee') {
      state.fee = 'all';
    } else if (type === 'search') {
      state.search = '';
      searchInput.value = '';
      const mobileInput = $('#mobileSearchInput');
      if (mobileInput) mobileInput.value = '';
      updateSearchBox();
    } else if (type === 'showAll') {
      state.showAll = false;
    }
    syncFilterUI();
    renderComps();
  }

  /* ---------- Focus / Locate a Competition ---------- */
  function focusCompetition(id) {
    const comp = compById(id);
    if (!comp) return;

    const isVisible = getFilteredComps().some((c) => c.id === id);
    if (!isVisible) {
      resetFiltersState();
      const inDefault = comp.featured || comp.userAdded;
      if (!inDefault) {
        state.search = comp.title;
        searchInput.value = comp.title;
        updateSearchBox();
      }
      syncFilterUI();
      renderComps();
    }

    closeSearchPanel();
    closeDrawer(true);

    requestAnimationFrame(() => {
      const card = Array.from(compGrid.children).find((el) => el.dataset.id === id);
      if (!card) return;
      scrollToEl(card, 'center');
      card.classList.remove('is-highlight');
      void card.offsetWidth;
      card.classList.add('is-highlight');
      setTimeout(() => card.classList.remove('is-highlight'), 2400);
    });
  }

  /* ---------- Countdown ---------- */
  function updateCountdowns() {
    const now = Date.now();
    $$('[data-deadline]').forEach((el) => {
      const deadline = Number(el.dataset.deadline);
      const target = el.querySelector('.countdown-time') || el;
      const diff = deadline - now;
      if (diff <= 0) {
        target.textContent = '已截止';
        el.classList.add('is-urgent');
        return;
      }
      const total = Math.floor(diff / 1000);
      const days = Math.floor(total / 86400);
      const hours = Math.floor((total % 86400) / 3600);
      const minutes = Math.floor((total % 3600) / 60);
      const seconds = total % 60;
      target.textContent = days > 0
        ? `${days}天 ${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`
        : `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
    });
  }

  /* ---------- Search ---------- */
  function updateSearchBox() {
    const hasValue = searchInput.value.trim().length > 0;
    searchBox.classList.toggle('has-value', hasValue);
    searchClear.hidden = !hasValue;
  }

  function searchBlob(c) {
    return [c.title, c.organizer, catLabel(c), ...(c.tags || []), c.mode, c.intro].join(' ').toLowerCase();
  }

  function highlightText(text, query) {
    const safe = escapeHTML(text);
    const q = query.trim();
    if (!q) return safe;
    try {
      return safe.replace(new RegExp(`(${escapeRegExp(escapeHTML(q))})`, 'gi'), '<mark>$1</mark>');
    } catch (e) {
      return safe;
    }
  }

  function searchCompHTML(c, query) {
    return `
      <button type="button" class="search-result" data-search-comp="${c.id}">
        <img class="search-result-thumb" src="${c.cover}" alt="">
        <span class="search-result-text">
          <span class="search-result-title">${highlightText(c.title, query)}</span>
          <span class="search-result-sub">${escapeHTML(catLabel(c))} · ${escapeHTML(c.organizer)} · 截止 ${fmtMD(c.deadline)}</span>
        </span>
        ${icon('arrow-up-right')}
      </button>`;
  }

  function searchArticleHTML(id, article, query) {
    return `
      <button type="button" class="search-result" data-search-article="${id}">
        <span class="search-result-icon">${icon('book')}</span>
        <span class="search-result-text">
          <span class="search-result-title">${highlightText(article.title, query)}</span>
          <span class="search-result-sub">${escapeHTML(article.tag)} · ${escapeHTML(article.read)} · ${escapeHTML(article.author)}</span>
        </span>
        ${icon('arrow-up-right')}
      </button>`;
  }

  function closeSearchPanel() {
    if (!searchPanel) return;
    searchPanel.hidden = true;
    searchInput.setAttribute('aria-expanded', 'false');
    activeSearchIndex = -1;
  }

  function renderSearchPanel(rawQuery) {
    const q = rawQuery.trim();
    const qLower = q.toLowerCase();
    let html = '';

    if (!q) {
      html += `<div class="search-group-label">热门搜索</div>
        <div class="search-suggest">${SEARCH_SUGGESTIONS.map((s) => `<button type="button" data-search-suggest="${escapeHTML(s)}">${escapeHTML(s)}</button>`).join('')}</div>`;
      const featured = comps.filter((c) => c.featured);
      const hot = (featured.length ? featured : comps.slice()).sort((a, b) => b.heat - a.heat).slice(0, 3);
      html += `<div class="search-group-label">大家都在看</div>${hot.map((c) => searchCompHTML(c, '')).join('')}`;
      html += `<div class="search-panel-foot"><span>按 Enter 搜索全部赛事</span><span>ESC 关闭</span></div>`;
    } else {
      const compMatches = comps.filter((c) => searchBlob(c).includes(qLower)).slice(0, 5);
      const articleMatches = Object.entries(ARTICLES)
        .filter(([, a]) => [a.title, a.tag, a.lead, a.author].join(' ').toLowerCase().includes(qLower))
        .slice(0, 3);

      if (!compMatches.length && !articleMatches.length) {
        html = `<div class="search-empty">没有找到与「<strong>${escapeHTML(q)}</strong>」相关的内容<br>试试「商科」「数学建模」「创新」等关键词</div>`;
      } else {
        if (compMatches.length) {
          html += `<div class="search-group-label">竞赛 · ${compMatches.length}</div>${compMatches.map((c) => searchCompHTML(c, q)).join('')}`;
        }
        if (articleMatches.length) {
          html += `<div class="search-group-label">干货文章 · ${articleMatches.length}</div>${articleMatches.map(([id, a]) => searchArticleHTML(id, a, q)).join('')}`;
        }
        html += `<div class="search-panel-foot"><span>${compMatches.length ? '按 Enter 筛选全部相关竞赛' : '按 Enter 阅读第一篇干货'}</span><span>↑↓ 选择 · ESC 关闭</span></div>`;
      }
    }

    searchPanel.innerHTML = html;
    searchPanel.hidden = false;
    searchInput.setAttribute('aria-expanded', 'true');
    activeSearchIndex = -1;
  }

  function updateActiveSearchResult() {
    const results = $$('.search-result', searchPanel);
    results.forEach((el, i) => el.classList.toggle('is-active', i === activeSearchIndex));
    if (activeSearchIndex >= 0 && results[activeSearchIndex]) {
      results[activeSearchIndex].scrollIntoView({ block: 'nearest' });
    }
  }

  function applySearch(rawQuery) {
    const q = rawQuery.trim();
    if (!q) return;
    state.search = q;
    state.category = 'all';
    state.mode = 'all';
    state.fee = 'all';
    state.tab = 'all';
    state.showAll = false;
    searchInput.value = q;
    const mobileInput = $('#mobileSearchInput');
    if (mobileInput) mobileInput.value = q;
    updateSearchBox();
    syncFilterUI();
    renderComps();
    closeSearchPanel();
    searchInput.blur();
    scrollToEl($('#competitions'));
    if (!getFilteredComps().length) showToast('没有找到匹配的竞赛，试试其他关键词或放宽筛选', 'info');
  }

  /* ---------- Modals ---------- */
  function syncBodyLock() {
    const anyModal = $$('.modal').some((m) => !m.hidden);
    document.body.classList.toggle('modal-open', anyModal || drawerOpen);
  }

  function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    if (id === 'authModal') {
      if (state.user) {
        showToast(`你已登录：${state.user.name}`, 'info');
        return;
      }
      resetAuthForOpen();
    }
    if (id === 'publishModal') resetPublishForOpen();
    if (id === 'teamModal') {
      const form = $('#teamForm');
      form.reset();
      clearFormErrors(form);
    }
    if (drawerOpen) closeDrawer(true);
    closeAllDropdowns();
    closeSearchPanel();
    closeUserMenu();

    lastFocused = document.activeElement;
    modal.hidden = false;
    syncBodyLock();

    requestAnimationFrame(() => {
      const target = modal.querySelector('[data-autofocus]')
        || modal.querySelector('.modal-dialog input:not([type="hidden"]):not([disabled]), .modal-dialog select, .modal-dialog textarea')
        || modal.querySelector('.modal-close');
      if (target) {
        try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); }
      }
    });
  }

  function closeModal(modal) {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    syncBodyLock();
    if (lastFocused && document.contains(lastFocused)) {
      try { lastFocused.focus({ preventScroll: true }); } catch (e) { lastFocused.focus(); }
    }
    lastFocused = null;
  }

  function closeTopModal() {
    const open = $$('.modal').filter((m) => !m.hidden);
    if (open.length) closeModal(open[open.length - 1]);
  }

  function trapFocus(e, container) {
    const focusables = $$('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])', container)
      .filter((el) => el.offsetParent !== null || el === document.activeElement);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  /* ---------- Drawer ---------- */
  function openDrawer() {
    drawerLastFocus = document.activeElement;
    drawerOpen = true;
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    menuToggle.setAttribute('aria-expanded', 'true');
    syncBodyLock();
    setTimeout(() => {
      const target = drawer.querySelector('.drawer-search input') || drawer.querySelector('.drawer-panel a, .drawer-panel button');
      if (target) target.focus({ preventScroll: true });
    }, 180);
  }

  function closeDrawer(skipFocus = false) {
    if (!drawerOpen) return;
    drawerOpen = false;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    menuToggle.setAttribute('aria-expanded', 'false');
    syncBodyLock();
    if (!skipFocus && drawerLastFocus && document.contains(drawerLastFocus)) {
      try { drawerLastFocus.focus({ preventScroll: true }); } catch (e) { drawerLastFocus.focus(); }
    }
    drawerLastFocus = null;
  }

  /* ---------- Auth ---------- */
  let authTab = 'login';
  let codeTimer = null;
  let codeSeconds = 0;

  function updateAuthUI() {
    if (state.user) {
      authArea.innerHTML = `
        <button type="button" class="user-chip" id="userChip" aria-expanded="false" aria-haspopup="menu">
          <span class="avatar avatar--orange">${escapeHTML(state.user.avatar)}</span>
          <strong>${escapeHTML(state.user.name)}</strong>
          ${icon('chevron-down')}
        </button>
        <div class="user-menu" id="userMenu" role="menu" hidden>
          <button type="button" role="menuitem" data-user-action="registrations">${icon('book')}我的报名<span style="margin-left:auto;color:var(--orange-700);font-weight:800">${state.registered.size}</span></button>
          <button type="button" role="menuitem" data-user-action="logout">${icon('arrow-up-right')}退出登录</button>
        </div>`;
      drawerAuthBtn.textContent = `已登录 · ${state.user.name}（点击退出）`;
      delete drawerAuthBtn.dataset.openModal;
      drawerAuthBtn.dataset.userAction = 'logout';
    } else {
      authArea.innerHTML = `<button type="button" class="btn btn-primary btn-auth" data-open-modal="authModal">登录 / 注册</button>`;
      drawerAuthBtn.textContent = '登录 / 注册';
      drawerAuthBtn.dataset.openModal = 'authModal';
      delete drawerAuthBtn.dataset.userAction;
    }
  }

  function closeUserMenu() {
    const menu = $('#userMenu');
    const chip = $('#userChip');
    if (menu) menu.hidden = true;
    if (chip) chip.setAttribute('aria-expanded', 'false');
  }

  function handleUserAction(action) {
    closeUserMenu();
    if (action === 'logout') {
      state.user = null;
      updateAuthUI();
      showToast('已退出登录，期待下次再见', 'info');
      return;
    }
    if (action === 'registrations') {
      const titles = Array.from(state.registered).map((id) => compById(id)).filter(Boolean).map((c) => c.title);
      if (!titles.length) {
        showToast('你还没有报名任何赛事，去挑一场心仪的比赛吧', 'info');
        scrollToEl($('#competitions'));
      } else {
        const text = titles.length > 2 ? `${titles.slice(0, 2).join('、')} 等 ${titles.length} 场` : titles.join('、');
        showToast(`已报名 ${titles.length} 场：${text}`, 'success');
        scrollToEl($('#competitions'));
      }
    }
  }

  function setAuthTab(tab) {
    authTab = tab;
    $$('.auth-tab').forEach((btn) => {
      const on = btn.dataset.authTab === tab;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', String(on));
    });
    const schoolField = $('#authSchoolField');
    if (schoolField) schoolField.hidden = tab !== 'register';
    const title = $('#authTitle');
    if (title) title.textContent = tab === 'register' ? '注册橙赛' : '登录橙赛';
    const sub = $('.auth-sub');
    if (sub) sub.textContent = tab === 'register' ? '加入 50 万+ 大学生，开启你的竞赛成长档案。' : '发现赛事、组队备赛、记录你的每一次成长。';
    const submit = $('#authSubmit');
    if (submit) submit.textContent = tab === 'register' ? '注册并登录' : '登录';
    clearFormErrors($('#authForm'));
  }

  function resetAuthForOpen() {
    clearInterval(codeTimer);
    codeTimer = null;
    codeSeconds = 0;
    const sendBtn = $('#sendCodeBtn');
    if (sendBtn) {
      sendBtn.disabled = false;
      sendBtn.textContent = '获取验证码';
    }
    const form = $('#authForm');
    if (form) {
      form.reset();
      clearFormErrors(form);
    }
    const agree = $('#authAgree');
    if (agree) agree.checked = true;
    setAuthTab('login');
  }

  function startCodeCountdown() {
    const sendBtn = $('#sendCodeBtn');
    codeSeconds = 60;
    sendBtn.disabled = true;
    sendBtn.textContent = `重新获取(${codeSeconds}s)`;
    clearInterval(codeTimer);
    codeTimer = setInterval(() => {
      codeSeconds -= 1;
      if (codeSeconds <= 0) {
        clearInterval(codeTimer);
        codeTimer = null;
        sendBtn.disabled = false;
        sendBtn.textContent = '获取验证码';
      } else {
        sendBtn.textContent = `重新获取(${codeSeconds}s)`;
      }
    }, 1000);
  }

  /* ---------- Form helpers ---------- */
  function setFieldError(id, message) {
    const input = document.getElementById(id);
    const err = document.querySelector(`[data-error-for="${id}"]`);
    if (err) err.textContent = message || '';
    if (input) {
      input.classList.toggle('is-invalid', Boolean(message));
      if (message) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    }
  }

  function clearFormErrors(form) {
    if (!form) return;
    $$('.field-error', form).forEach((el) => { el.textContent = ''; });
    $$('.is-invalid', form).forEach((el) => {
      el.classList.remove('is-invalid');
      el.removeAttribute('aria-invalid');
    });
  }

  function focusFirstInvalid(form) {
    const invalid = form.querySelector('.is-invalid');
    if (invalid) {
      try { invalid.focus({ preventScroll: false }); } catch (e) { invalid.focus(); }
    }
  }

  const phonePattern = /^1[3-9]\d{9}$/;
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  /* ---------- Signup ---------- */
  let currentSignupId = null;

  function openSignup(id) {
    const comp = compById(id);
    if (!comp) return;
    currentSignupId = id;
    const body = $('#signupBody');

    if (state.registered.has(id)) {
      renderSignupSuccess(comp, state.regCodes.get(id) || 'CS2026-XXXXXX');
      openModal('signupModal');
      return;
    }

    if (isExpired(comp)) {
      showToast('该赛事已截止报名，看看其他还在报名的赛事吧', 'info');
      return;
    }

    body.innerHTML = `
      <div class="modal-head" style="padding:26px 28px 0">
        <p class="eyebrow"><span class="eyebrow-num">SIGN UP</span>赛事报名</p>
        <h2 id="signupTitle">填写报名信息</h2>
        <p>信息仅用于赛事报名与通知，请确保真实有效。</p>
      </div>
      <div class="modal-body">
        <div class="signup-summary">
          <img src="${comp.cover}" alt="">
          <div>
            <strong>${escapeHTML(comp.title)}</strong>
            <span>${escapeHTML(comp.organizer)}</span>
            <span class="signup-deadline">报名截止 ${fmtFull(comp.deadline)} 23:59</span>
          </div>
        </div>
        <form class="form" id="signupForm" novalidate>
          <div class="field-row">
            <div class="field">
              <label for="signupName">姓名 <em>*</em></label>
              <input type="text" id="signupName" name="name" maxlength="20" placeholder="请输入真实姓名" autocomplete="name">
              <p class="field-error" data-error-for="signupName"></p>
            </div>
            <div class="field">
              <label for="signupPhone">手机号 <em>*</em></label>
              <input type="tel" id="signupPhone" name="phone" inputmode="numeric" maxlength="11" placeholder="用于接收赛事通知" autocomplete="tel">
              <p class="field-error" data-error-for="signupPhone"></p>
            </div>
          </div>
          <div class="field">
            <label for="signupSchool">所在高校 <em>*</em></label>
            <input type="text" id="signupSchool" name="school" maxlength="30" placeholder="例如：上海财经大学" autocomplete="organization">
            <p class="field-error" data-error-for="signupSchool"></p>
          </div>
          <div class="field">
            <label>参赛形式 <em>*</em></label>
            <div class="radio-pills">
              <label class="radio-pill"><input type="radio" name="signupType" value="个人参赛" checked><span>${icon('user')}个人参赛</span></label>
              <label class="radio-pill"><input type="radio" name="signupType" value="团队参赛"><span>${icon('users')}团队参赛</span></label>
            </div>
          </div>
          <label class="check-line">
            <input type="checkbox" id="signupAgree" checked>
            <span class="checkbox-ui">${icon('check')}</span>
            <span>我已阅读并同意《赛事报名须知》，并保证所填信息真实有效</span>
          </label>
          <p class="field-error" data-error-for="signupAgree"></p>
          <button type="submit" class="btn btn-primary btn-block btn-lg">确认报名${icon('arrow-right')}</button>
          <p class="form-hint">演示环境：提交后将生成报名编号，不会真实发送短信。</p>
        </form>
      </div>`;
    openModal('signupModal');
  }

  function renderSignupSuccess(comp, code) {
    const body = $('#signupBody');
    body.innerHTML = `
      <div class="modal-body">
        <div class="signup-success">
          <div class="success-mark">${icon('check')}</div>
          <h2 id="signupTitle">报名成功！</h2>
          <p>${escapeHTML(comp.title)} 的报名信息已提交，赛事小助手会在 1–2 个工作日内通过短信联系你。</p>
          <div class="signup-code">报名编号 · ${escapeHTML(code)}</div>
          <div class="signup-success-actions">
            <button type="button" class="btn btn-outline" data-signup-detail="${comp.id}">查看赛事详情</button>
            <button type="button" class="btn btn-primary" data-modal-close>完成</button>
          </div>
        </div>
      </div>`;
  }

  function submitSignupForm(form) {
    const comp = compById(currentSignupId);
    if (!comp) return;
    clearFormErrors(form);
    const name = $('#signupName').value.trim();
    const phone = $('#signupPhone').value.trim();
    const school = $('#signupSchool').value.trim();
    const agree = $('#signupAgree').checked;
    let valid = true;

    if (name.length < 2) { setFieldError('signupName', '请填写至少 2 个字的真实姓名'); valid = false; }
    if (!phonePattern.test(phone)) { setFieldError('signupPhone', '请输入正确的 11 位手机号'); valid = false; }
    if (school.length < 2) { setFieldError('signupSchool', '请填写所在高校名称'); valid = false; }
    if (!agree) { setFieldError('signupAgree', '请先阅读并同意《赛事报名须知》'); valid = false; }

    if (!valid) {
      focusFirstInvalid(form);
      showToast('请检查标红的报名信息', 'error');
      return;
    }

    const code = `CS${new Date().getFullYear()}${Math.floor(100000 + Math.random() * 900000)}`;
    state.registered.add(comp.id);
    state.regCodes.set(comp.id, code);
    renderSignupSuccess(comp, code);
    renderComps();
    if (state.user) updateAuthUI();
    const dialog = $('#signupModal .modal-dialog');
    if (dialog) dialog.scrollTop = 0;
    showToast(`报名成功！报名编号 ${code}`, 'success');
  }

  /* ---------- Competition Detail ---------- */
  function openDetail(id) {
    const comp = compById(id);
    if (!comp) return;
    const cat = CATEGORIES[comp.catKey] || CATEGORIES.all;
    const expired = isExpired(comp);
    const urgent = !expired && isUrgent(comp);
    const registered = state.registered.has(comp.id);
    const schedule = comp.schedule.map((step, i) => {
      if (i === 0) return ['报名启动', `${fmtFull(comp.startDate)} 起`];
      if (i === 1) return ['报名截止', `${fmtFull(comp.deadline)} 23:59`];
      return step;
    });
    let signupAction = `<button type="button" class="btn btn-primary btn-lg" data-detail-signup="${comp.id}">${registered ? `已报名${icon('check')}` : `立即报名${icon('arrow-right')}`}</button>`;
    if (!registered && expired) {
      signupAction = `<button type="button" class="btn btn-primary btn-lg is-expired" data-detail-signup="${comp.id}" disabled>已截止</button>`;
    }
    const awardsText = comp.awards.length ? `${comp.awards.map((a) => escapeHTML(a)).join('；')}。` : '奖项设置以主办方官方通知为准。';
    const introText = comp.intro ? escapeHTML(comp.intro) : '赛事详情以主办方官方通知为准。';

    const body = $('#detailBody');
    body.innerHTML = `
      <div class="detail-hero">
        <img src="${escapeHTML(comp.cover)}" alt="${escapeHTML(comp.title)}">
        <div class="detail-hero-content">
          <div class="detail-tags">
            <span class="chip chip-cat ${cat.cls}"><i></i>${cat.label}</span>
            <span class="chip chip-glass">${icon(MODE_ICON[comp.mode])}${comp.mode}</span>
            <span class="chip chip-glass">${icon('coin')}${feeText(comp)}</span>
          </div>
          <h2 id="detailTitle">${escapeHTML(comp.title)}</h2>
          <p>${icon('building')}${escapeHTML(comp.organizer)}<span class="verified" style="color:#9CC2FF;display:inline-flex">${icon('shield')}</span></p>
        </div>
      </div>
      <div class="detail-body">
        <div class="detail-stats">
          <div class="detail-stat"><span>${icon('calendar')}报名时间</span><strong>${fmtMD(comp.startDate)} – ${fmtMD(comp.deadline)}</strong></div>
          <div class="detail-stat"><span>${icon('clock')}距截止</span><strong class="${urgent ? 'is-urgent' : ''}" data-deadline="${comp.deadline.getTime()}">--</strong></div>
          <div class="detail-stat"><span>${icon('users')}参赛人数</span><strong>${escapeHTML(comp.teamSize)}</strong></div>
          <div class="detail-stat"><span>${icon('coin')}费用</span><strong>${feeText(comp)}</strong></div>
        </div>
        <div class="detail-section">
          <h3>赛事简介</h3>
          <p>${introText}</p>
          <div class="detail-highlights">${comp.highlights.map((h) => `<span>${escapeHTML(h)}</span>`).join('')}</div>
        </div>
        <div class="detail-section">
          <h3>赛程安排</h3>
          <div class="detail-timeline">
            ${schedule.map(([title, desc]) => `<div class="detail-step"><span class="detail-step-dot"></span><div><strong>${escapeHTML(title)}</strong><span>${escapeHTML(desc)}</span></div></div>`).join('')}
          </div>
        </div>
        <div class="detail-section">
          <h3>奖项设置</h3>
          <p>${awardsText}</p>
        </div>
        <div class="detail-actions">
          ${signupAction}
          <button type="button" class="btn btn-outline btn-lg" data-share="${comp.id}">${icon('share')}分享给同学</button>
        </div>
      </div>`;
    openModal('detailModal');
    updateCountdowns();
    const dialog = $('#detailModal .modal-dialog');
    if (dialog) dialog.scrollTop = 0;
  }

  function shareText(text, successMessage) {
    const fallback = () => showToast(`请手动复制链接：${text}`, 'info');
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(() => showToast(successMessage, 'success')).catch(fallback);
    } else {
      fallback();
    }
  }

  /* ---------- Articles ---------- */
  function openArticle(id) {
    const article = ARTICLES[id];
    if (!article) {
      showToast('文章不存在或尚未发布', 'info');
      return;
    }
    const author = str(article.author, '橙赛编辑部');
    const body = $('#articleBody');
    body.innerHTML = `
      <div class="article-hero">
        <img src="${escapeHTML(str(article.cover, ''))}" alt="${escapeHTML(str(article.coverAlt, article.title))}">
        <div class="article-hero-content">
          <span class="guide-badge">${escapeHTML(str(article.tag, '干货'))}</span>
          <h2 id="articleTitle">${escapeHTML(article.title)}</h2>
          <div class="article-meta">
            <span class="avatar avatar--orange">${escapeHTML(str(article.avatar, author.slice(0, 1)))}</span>
            <span>${escapeHTML(author)}${article.role ? ` · ${escapeHTML(article.role)}` : ''}</span>
            <i></i><span>${escapeHTML(str(article.date, ''))}</span><i></i><span>${escapeHTML(str(article.readTime, ''))}</span>
          </div>
        </div>
      </div>
      <div class="article-content">
        <p class="lead">${escapeHTML(str(article.lead, ''))}</p>
        ${str(article.body, '')}
        ${article.tip ? `<div class="article-tip">${article.tip}</div>` : ''}
        <div class="article-footer">
          <span>本文由「橙赛」编辑部原创，转载请注明出处</span>
          <button type="button" class="btn btn-outline" data-article-share="${escapeHTML(id)}">${icon('share')}分享文章</button>
        </div>
      </div>`;
    openModal('articleModal');
    const dialog = $('#articleModal .modal-dialog');
    if (dialog) dialog.scrollTop = 0;
  }

  /* ---------- Publish Competition ---------- */
  function resetPublishForOpen() {
    const form = $('#publishForm');
    if (!form) return;
    form.reset();
    clearFormErrors(form);
    const feeField = $('#pubFeeAmountField');
    if (feeField) feeField.hidden = true;
    const deadline = $('#pubDeadline');
    const minDate = dateFromToday(1);
    deadline.min = isoInputDate(minDate);
    deadline.value = isoInputDate(dateFromToday(14));
  }

  function submitPublishForm(form) {
    clearFormErrors(form);
    const title = $('#pubTitle').value.trim();
    const organizer = $('#pubOrganizer').value.trim();
    const categoryLabel = $('#pubCategory').value;
    const mode = $('#pubMode').value;
    const feeType = $('#pubFee').value;
    const feeAmountRaw = $('#pubFeeAmount').value.trim();
    const deadlineRaw = $('#pubDeadline').value;
    const email = $('#pubEmail').value.trim();
    const intro = $('#pubIntro').value.trim();
    let valid = true;

    if (title.length < 4) { setFieldError('pubTitle', '赛事名称至少 4 个字'); valid = false; }
    if (organizer.length < 2) { setFieldError('pubOrganizer', '请填写主办方全称'); valid = false; }
    if (!categoryLabel) { setFieldError('pubCategory', '请选择所属赛道'); valid = false; }

    let fee = 0;
    if (feeType === 'paid') {
      fee = Number(feeAmountRaw);
      if (!feeAmountRaw || !Number.isInteger(fee) || fee < 1 || fee > 999) {
        setFieldError('pubFeeAmount', '请输入 1–999 之间的整数金额');
        valid = false;
      }
    }

    let deadline = null;
    if (!deadlineRaw) {
      setFieldError('pubDeadline', '请选择报名截止日期');
      valid = false;
    } else {
      const [y, m, d] = deadlineRaw.split('-').map(Number);
      deadline = new Date(y, m - 1, d, 23, 59, 59);
      if (Number.isNaN(deadline.getTime()) || deadline.getTime() <= Date.now()) {
        setFieldError('pubDeadline', '截止日期需晚于当前时间');
        valid = false;
      }
    }

    if (!emailPattern.test(email)) { setFieldError('pubEmail', '请输入正确的联系邮箱'); valid = false; }
    if (intro.length < 10) { setFieldError('pubIntro', '请至少用 10 个字介绍赛事亮点'); valid = false; }

    if (!valid) {
      focusFirstInvalid(form);
      showToast('请检查表单中标红的必填项', 'error');
      return;
    }

    const catKey = CATEGORY_KEY_BY_LABEL[categoryLabel] || 'business';
    const newComp = {
      id: `user-${Date.now()}`,
      title,
      organizer,
      catKey,
      categories: [catKey],
      mode,
      fee: feeType === 'paid' ? fee : 0,
      feeUnit: feeType === 'paid' ? '队' : '',
      cover: CATEGORY_COVERS[catKey] || CATEGORY_COVERS.business || '/assets/img/cover-business.jpg',
      deadlineInDays: 0,
      openedDaysAgo: 0,
      heat: 1200,
      featured: false,
      order: 999,
      teamSize: '以官方通知为准',
      tags: ['新发布', categoryLabel],
      intro,
      highlights: ['主办方直发', '新近上线', '审核已通过（演示）'],
      awards: ['奖项设置以主办方官方通知为准'],
      schedule: [['报名启动', '即日起开放报名'], ['报名截止', `${fmtFull(deadline)} 23:59`], ['后续安排', '请关注主办方后续通知']],
      startDate: new Date(),
      deadline,
      createdAt: Date.now(),
      userAdded: true
    };
    comps.push(newComp);

    closeModal($('#publishModal'));
    resetFiltersState();
    state.tab = 'latest';
    state.showAll = false;
    renderAll();
    showToast('发布成功！赛事已展示在「最新」列表中', 'success');
    setTimeout(() => focusCompetition(newComp.id), 120);
  }

  /* ---------- Teams ---------- */
  function renderTeams() {
    teamList.innerHTML = state.teams.map((t) => {
      const joined = state.joinedTeams.has(t.id);
      return `
        <article class="team-item${t.isNew ? ' is-new' : ''}">
          <h4 class="team-title">${escapeHTML(t.project)}</h4>
          <div class="team-tags">
            <span class="team-tag team-tag--need">需要 ${escapeHTML(t.needs)}</span>
            <span class="team-tag">${escapeHTML(t.size)}</span>
          </div>
          <div class="team-foot">
            <span class="avatar avatar--${t.color}">${escapeHTML(t.avatar)}</span>
            <span class="team-who">${escapeHTML(t.name)} · ${escapeHTML(t.school)}</span>
            <button type="button" class="team-join${joined ? ' is-joined' : ''}" data-join="${t.id}"${joined ? ' disabled' : ''}>${joined ? '已申请' : '加入'}</button>
          </div>
        </article>`;
    }).join('');
  }

  function joinTeam(id) {
    if (state.joinedTeams.has(id)) return;
    const team = state.teams.find((t) => t.id === id);
    if (!team) return;
    state.joinedTeams.add(id);
    renderTeams();
    showToast(`已向${team.name}发送组队申请，对方将通过站内信联系你`, 'success');
  }

  function submitTeamForm(form) {
    clearFormErrors(form);
    const project = $('#teamProject').value.trim();
    const needs = $('#teamNeeds').value.trim();
    const school = $('#teamSchool').value.trim();
    const contact = $('#teamContact').value.trim();
    let valid = true;

    if (project.length < 4) { setFieldError('teamProject', '请填写至少 4 个字的项目或竞赛名称'); valid = false; }
    if (needs.length < 2) { setFieldError('teamNeeds', '请填写需要的技能或角色'); valid = false; }
    if (school.length < 2) { setFieldError('teamSchool', '请填写所在高校'); valid = false; }
    if (contact.length < 2) { setFieldError('teamContact', '请填写微信号或 QQ 号，方便队友联系'); valid = false; }

    if (!valid) {
      focusFirstInvalid(form);
      showToast('请补全标红的组队信息', 'error');
      return;
    }

    state.teams.unshift({
      id: `team-${Date.now()}`,
      project,
      needs,
      size: '1/2 人',
      name: state.user ? state.user.name : '我',
      school,
      avatar: state.user ? state.user.avatar : '我',
      color: 'orange',
      isNew: true
    });
    renderTeams();
    closeModal($('#teamModal'));
    showToast('组队信息已发布，正在等待队友响应', 'success');
    setTimeout(() => {
      const first = teamList.querySelector('.team-item');
      if (first) {
        scrollToEl(first, 'center');
        first.classList.add('is-new');
      }
    }, 120);
  }

  /* ---------- Carousel ---------- */
  function initCarousel() {
    const carousel = $('#heroCarousel');
    if (!carousel) return;
    const slides = $$('.slide', carousel);
    const dots = $$('.dot', carousel);
    const progress = $('#carouselProgress');
    const currentEl = $('#slideCurrent');
    const AUTOPLAY = HERO_AUTOPLAY;
    const autoEnabled = AUTOPLAY > 0;
    let index = 0;
    let timer = null;
    let paused = false;
    let hovered = false;
    let focused = false;

    if (AUTOPLAY > 0) carousel.style.setProperty('--autoplay', `${AUTOPLAY / 1000}s`);
    else if (progress && progress.parentElement) progress.parentElement.hidden = true;

    if (slides.length <= 1) {
      const arrows = carousel.querySelector('.carousel-arrows');
      if (arrows) arrows.hidden = true;
      return;
    }

    function restartProgress() {
      if (!progress || reduceMotion) return;
      progress.style.animation = 'none';
      void progress.offsetWidth;
      progress.style.animation = '';
    }

    function schedule() {
      clearTimeout(timer);
      if (!autoEnabled || reduceMotion || paused) return;
      timer = setTimeout(() => goTo((index + 1) % slides.length), AUTOPLAY);
    }

    function goTo(nextIndex) {
      index = (nextIndex + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        const active = i === index;
        slide.classList.toggle('is-active', active);
        slide.setAttribute('aria-hidden', String(!active));
        try { slide.inert = !active; } catch (e) { /* noop */ }
      });
      dots.forEach((dot, i) => {
        const active = i === index;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-selected', String(active));
      });
      if (currentEl) currentEl.textContent = pad2(index + 1);
      restartProgress();
      if (!paused) schedule();
    }

    function applyPause() {
      const shouldPause = hovered || focused;
      if (shouldPause === paused) return;
      paused = shouldPause;
      clearTimeout(timer);
      carousel.classList.toggle('is-paused', paused);
      if (!paused) {
        restartProgress();
        schedule();
      }
    }

    const prevBtn = $('#slidePrev');
    const nextBtn = $('#slideNext');
    if (prevBtn) prevBtn.addEventListener('click', () => goTo(index - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => goTo(index + 1));
    dots.forEach((dot) => dot.addEventListener('click', () => goTo(Number(dot.dataset.goto))));

    carousel.addEventListener('mouseenter', () => { hovered = true; applyPause(); });
    carousel.addEventListener('mouseleave', () => { hovered = false; applyPause(); });
    carousel.addEventListener('focusin', (e) => {
      if (e.target.matches && e.target.matches(':focus-visible')) { focused = true; applyPause(); }
    });
    carousel.addEventListener('focusout', (e) => {
      if (!carousel.contains(e.relatedTarget)) { focused = false; applyPause(); }
    });
    carousel.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(index - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(index + 1); }
    });

    // Touch swipe
    let touchStartX = 0;
    let touchStartY = 0;
    carousel.addEventListener('touchstart', (e) => {
      const t = e.changedTouches[0];
      touchStartX = t.clientX;
      touchStartY = t.clientY;
    }, { passive: true });
    carousel.addEventListener('touchend', (e) => {
      const t = e.changedTouches[0];
      const dx = t.clientX - touchStartX;
      const dy = t.clientY - touchStartY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
        goTo(dx < 0 ? index + 1 : index - 1);
      }
    }, { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clearTimeout(timer);
      else schedule();
    });

    schedule();
  }

  /* ---------- Dropdown helpers ---------- */
  function closeAllDropdowns() {
    $$('.dropdown.is-open').forEach((dd) => {
      dd.classList.remove('is-open');
      const trigger = dd.querySelector('.filter-trigger');
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
    });
  }

  /* ---------- Reveal on Scroll ---------- */
  function initReveal() {
    const els = $$('.reveal');
    if (!('IntersectionObserver' in window) || reduceMotion) {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -4% 0px' });
    els.forEach((el) => io.observe(el));
  }

  /* ---------- Active Nav & Header ---------- */
  function setActiveNav(key) {
    $$('.nav-link, .drawer-nav a').forEach((link) => {
      link.classList.toggle('is-active', link.dataset.nav === key);
    });
  }

  let scrollTicking = false;
  let navLockKey = null;
  let navLockTimer = null;
  function lockNav(key) {
    navLockKey = key;
    clearTimeout(navLockTimer);
    navLockTimer = setTimeout(() => { navLockKey = null; }, 1600);
  }
  function onScroll() {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      scrollTicking = false;
      const y = window.scrollY || window.pageYOffset;
      siteHeader.classList.toggle('is-scrolled', y > 8);
      if (navLockKey) return;

      if (y < 160) {
        setActiveNav('home');
        return;
      }
      const topOf = (sel) => {
        const el = $(sel);
        return el ? el.getBoundingClientRect().top + y : Infinity;
      };
      const probe = y + 150;
      const actTop = topOf('#activities');
      const compTop = topOf('#competitions');
      const insTop = topOf('#insights');
      const current = $('.main-nav .nav-link.is-active');
      const currentKey = current ? current.dataset.nav : 'home';

      if (probe >= insTop) {
        if (!['learn', 'community', 'honor'].includes(currentKey)) setActiveNav('learn');
      } else if (probe >= compTop) {
        setActiveNav('competitions');
      } else if (probe >= actTop) {
        setActiveNav('activities');
      } else {
        setActiveNav('home');
      }
    });
  }

  /* ---------- Event Bindings ---------- */
  function bindEvents() {
    /* Broken image guard (capture phase: image error events do not bubble) */
    let imgWarned = false;
    document.addEventListener('error', (e) => {
      const t = e.target;
      if (!t || t.tagName !== 'IMG') return;
      console.warn(`[橙赛 · 内容检查] 图片加载失败：${t.getAttribute('src') || ''}（请确认文件位于 assets/img/ 且文件名一致）`);
      if (!imgWarned) {
        imgWarned = true;
        showToast('有图片未能加载，请检查 content.js 中的图片路径', 'error');
      }
    }, true);

    /* Tabs */
    $$('.tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        state.tab = tab.dataset.tab;
        syncFilterUI();
        renderComps();
      });
    });

    /* Filter dropdowns */
    $$('.filter-trigger').forEach((trigger) => {
      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const dd = trigger.closest('.dropdown');
        const willOpen = !dd.classList.contains('is-open');
        closeAllDropdowns();
        if (willOpen) {
          dd.classList.add('is-open');
          trigger.setAttribute('aria-expanded', 'true');
        }
      });
    });
    $$('.dropdown-option').forEach((option) => {
      option.addEventListener('click', () => {
        const dd = option.closest('.dropdown');
        const type = dd.dataset.dropdown;
        state[type] = option.dataset.value;
        closeAllDropdowns();
        syncFilterUI();
        renderComps();
      });
    });

    /* Hero side lists */
    newsList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-focus]');
      if (btn) focusCompetition(btn.dataset.focus);
    });
    deadlineList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-focus]');
      if (btn) focusCompetition(btn.dataset.focus);
    });
    const newsMore = $('#newsMore');
    if (newsMore) newsMore.addEventListener('click', () => {
      showToast(SEC.news.moreToast, 'info');
    });

    /* View all comps */
    const viewAll = $('#viewAllComps');
    if (viewAll) viewAll.addEventListener('click', () => {
      const wasShowAll = state.showAll;
      resetFiltersState();
      state.showAll = !wasShowAll;
      syncFilterUI();
      renderComps();
      scrollToEl($('#competitions'));
      const defaultCount = comps.filter((c) => c.featured || c.userAdded).length;
      showToast(wasShowAll ? `已收起，仅展示 ${defaultCount} 场精选赛事` : `已为你展开全部 ${comps.length} 场赛事`, 'info');
    });
    const emptyReset = $('#emptyReset');
    if (emptyReset) emptyReset.addEventListener('click', () => {
      resetFiltersState();
      syncFilterUI();
      renderComps();
    });

    /* Insights links */
    const enterLearn = $('#enterLearn');
    if (enterLearn) enterLearn.addEventListener('click', () => {
      const ids = Object.keys(ARTICLES);
      const featureId = (GUIDES.feature && ARTICLES[GUIDES.feature]) ? GUIDES.feature : ids[0];
      if (featureId) openArticle(featureId);
    });
    const rankMore = $('#rankMore');
    if (rankMore) rankMore.addEventListener('click', () => {
      showToast(SEC.ranking.moreToast, 'info');
    });
    const teamMore = $('#teamMore');
    if (teamMore) teamMore.addEventListener('click', () => {
      showToast(tpl(SEC.teams.moreToast, { count: state.teams.length }), 'info');
    });

    /* Guide feature keyboard support */
    const guideFeature = $('.guide-feature');
    if (guideFeature) guideFeature.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openArticle(guideFeature.dataset.article);
      }
    });

    /* Search */
    searchInput.addEventListener('focus', () => renderSearchPanel(searchInput.value));
    searchInput.addEventListener('input', () => {
      updateSearchBox();
      renderSearchPanel(searchInput.value);
    });
    searchInput.addEventListener('keydown', (e) => {
      const results = $$('.search-result', searchPanel);
      if (e.key === 'ArrowDown') {
        if (searchPanel.hidden) renderSearchPanel(searchInput.value);
        const list = $$('.search-result', searchPanel);
        if (!list.length) return;
        e.preventDefault();
        activeSearchIndex = (activeSearchIndex + 1) % list.length;
        updateActiveSearchResult();
      } else if (e.key === 'ArrowUp') {
        const list = $$('.search-result', searchPanel);
        if (!list.length) return;
        e.preventDefault();
        activeSearchIndex = (activeSearchIndex - 1 + list.length) % list.length;
        updateActiveSearchResult();
      } else if (e.key === 'Enter') {
        if (activeSearchIndex >= 0 && results[activeSearchIndex]) {
          e.preventDefault();
          results[activeSearchIndex].click();
        }
      } else if (e.key === 'Escape') {
        closeSearchPanel();
        searchInput.blur();
      }
    });
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = searchInput.value.trim();
      if (!q) {
        searchInput.focus();
        return;
      }
      const qLower = q.toLowerCase();
      const compMatches = comps.filter((c) => searchBlob(c).includes(qLower));
      if (!compMatches.length) {
        const articleMatch = Object.entries(ARTICLES).find(([, a]) => [a.title, a.tag, a.lead, a.author].join(' ').toLowerCase().includes(qLower));
        if (articleMatch) {
          closeSearchPanel();
          searchInput.blur();
          openArticle(articleMatch[0]);
          return;
        }
      }
      applySearch(q);
    });
    searchClear.addEventListener('click', () => {
      searchInput.value = '';
      updateSearchBox();
      if (state.search) {
        state.search = '';
        syncFilterUI();
        renderComps();
      }
      renderSearchPanel('');
      searchInput.focus();
    });

    /* Mobile search */
    const mobileSearchForm = $('#mobileSearchForm');
    mobileSearchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = $('#mobileSearchInput');
      const q = input.value.trim();
      if (!q) {
        input.focus();
        return;
      }
      closeDrawer(true);
      applySearch(q);
    });

    /* Auth */
    $$('.auth-tab').forEach((btn) => btn.addEventListener('click', () => setAuthTab(btn.dataset.authTab)));
    $('#sendCodeBtn').addEventListener('click', () => {
      const phone = $('#authPhone').value.trim();
      if (!phonePattern.test(phone)) {
        setFieldError('authPhone', '请输入正确的 11 位手机号');
        $('#authPhone').focus();
        return;
      }
      setFieldError('authPhone', '');
      startCodeCountdown();
      showToast('验证码已发送（演示验证码：123456）', 'success');
    });
    $('#authPhone').addEventListener('input', () => {
      if ($('#authPhone').classList.contains('is-invalid')) setFieldError('authPhone', '');
    });
    $('#authCode').addEventListener('input', () => {
      if ($('#authCode').classList.contains('is-invalid')) setFieldError('authCode', '');
    });
    $('#authAgree').addEventListener('change', () => setFieldError('authAgree', ''));
    $('#authForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      clearFormErrors(form);
      const phone = $('#authPhone').value.trim();
      const code = $('#authCode').value.trim();
      const school = $('#authSchool').value.trim();
      const agree = $('#authAgree').checked;
      let valid = true;
      if (!phonePattern.test(phone)) { setFieldError('authPhone', '请输入正确的 11 位手机号'); valid = false; }
      if (!/^\d{4,6}$/.test(code)) { setFieldError('authCode', '请输入 4–6 位数字验证码'); valid = false; }
      if (!agree) { setFieldError('authAgree', '请先阅读并同意用户协议与隐私政策'); valid = false; }
      if (!valid) {
        focusFirstInvalid(form);
        return;
      }
      state.user = {
        name: '林同学',
        avatar: '林',
        phone,
        school: school || ''
      };
      closeModal($('#authModal'));
      updateAuthUI();
      showToast(authTab === 'register' ? '注册成功，欢迎加入橙赛！' : '登录成功，欢迎回来，林同学！', 'success');
    });

    /* Publish */
    $('#pubFee').addEventListener('change', (e) => {
      const field = $('#pubFeeAmountField');
      field.hidden = e.target.value !== 'paid';
      if (e.target.value === 'paid') {
        const input = $('#pubFeeAmount');
        if (!input.value) input.value = '50';
      }
    });
    $('#publishForm').addEventListener('submit', (e) => {
      e.preventDefault();
      submitPublishForm(e.currentTarget);
    });
    ['pubTitle', 'pubOrganizer', 'pubCategory', 'pubFeeAmount', 'pubDeadline', 'pubEmail', 'pubIntro'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', () => {
        if (el.classList.contains('is-invalid')) setFieldError(id, '');
      });
    });

    /* Signup form (dynamic) */
    $('#signupBody').addEventListener('submit', (e) => {
      if (e.target && e.target.id === 'signupForm') {
        e.preventDefault();
        submitSignupForm(e.target);
      }
    });

    /* Team form */
    $('#teamForm').addEventListener('submit', (e) => {
      e.preventDefault();
      submitTeamForm(e.currentTarget);
    });
    ['teamProject', 'teamNeeds', 'teamSchool', 'teamContact'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', () => {
        if (el.classList.contains('is-invalid')) setFieldError(id, '');
      });
    });

    /* Drawer */
    menuToggle.addEventListener('click', openDrawer);
    $$('.drawer-nav a').forEach((link) => {
      link.addEventListener('click', () => {
        setActiveNav(link.dataset.nav);
        lockNav(link.dataset.nav);
        closeDrawer(true);
      });
    });

    /* Header nav links */
    $$('.nav-link').forEach((link) => {
      link.addEventListener('click', () => {
        setActiveNav(link.dataset.nav);
        lockNav(link.dataset.nav);
      });
    });

    /* Brand logo returns home */
    $$('.brand').forEach((brand) => {
      brand.addEventListener('click', () => {
        setActiveNav('home');
        lockNav('home');
      });
    });

    /* Auth area user chip */
    authArea.addEventListener('click', (e) => {
      const chip = e.target.closest('#userChip');
      if (!chip) return;
      const menu = $('#userMenu');
      if (!menu) return;
      const willOpen = menu.hidden;
      menu.hidden = !willOpen;
      chip.setAttribute('aria-expanded', String(willOpen));
    });

    /* Global click delegation */
    document.addEventListener('click', (e) => {
      const target = e.target;

      const userAction = target.closest('[data-user-action]');
      if (userAction) {
        handleUserAction(userAction.dataset.userAction);
        return;
      }

      const modalCloser = target.closest('[data-modal-close]');
      if (modalCloser) {
        if (modalCloser.tagName === 'A') e.preventDefault();
        const modal = modalCloser.closest('.modal');
        if (modal) closeModal(modal);
        return;
      }

      const modalOpener = target.closest('[data-open-modal]');
      if (modalOpener) {
        openModal(modalOpener.dataset.openModal);
        return;
      }

      const toastTrigger = target.closest('[data-toast]');
      if (toastTrigger) {
        showToast(toastTrigger.dataset.toast, 'info');
        return;
      }

      const signupBtn = target.closest('[data-signup]');
      if (signupBtn) {
        openSignup(signupBtn.dataset.signup);
        return;
      }

      const detailBtn = target.closest('[data-detail]');
      if (detailBtn) {
        openDetail(detailBtn.dataset.detail);
        return;
      }

      const focusBtn = target.closest('[data-focus]');
      if (focusBtn) {
        focusCompetition(focusBtn.dataset.focus);
        return;
      }

      const articleBtn = target.closest('[data-article]');
      if (articleBtn) {
        openArticle(articleBtn.dataset.article);
        return;
      }

      const clearBtn = target.closest('[data-clear]');
      if (clearBtn) {
        clearFilter(clearBtn.dataset.clear);
        return;
      }

      const joinBtn = target.closest('[data-join]');
      if (joinBtn) {
        joinTeam(joinBtn.dataset.join);
        return;
      }

      const quickBtn = target.closest('[data-category]');
      if (quickBtn) {
        const key = quickBtn.dataset.category;
        const next = state.category === key && key !== 'all' ? 'all' : key;
        resetFiltersState();
        state.category = next;
        syncFilterUI();
        renderComps();
        scrollToEl($('#competitions'));
        return;
      }

      const suggestBtn = target.closest('[data-search-suggest]');
      if (suggestBtn) {
        applySearch(suggestBtn.dataset.searchSuggest);
        return;
      }

      const searchComp = target.closest('[data-search-comp]');
      if (searchComp) {
        closeSearchPanel();
        searchInput.blur();
        focusCompetition(searchComp.dataset.searchComp);
        return;
      }

      const searchArticle = target.closest('[data-search-article]');
      if (searchArticle) {
        closeSearchPanel();
        searchInput.blur();
        openArticle(searchArticle.dataset.searchArticle);
        return;
      }

      const detailSignup = target.closest('[data-detail-signup]');
      if (detailSignup) {
        const id = detailSignup.dataset.detailSignup;
        closeModal($('#detailModal'));
        openSignup(id);
        return;
      }

      const shareBtn = target.closest('[data-share]');
      if (shareBtn) {
        const comp = compById(shareBtn.dataset.share);
        if (comp) {
          const url = `${location.href.split('#')[0]}#competitions`;
          shareText(url, '赛事链接已复制，快分享给同学吧');
        }
        return;
      }

      const signupDetail = target.closest('[data-signup-detail]');
      if (signupDetail) {
        const id = signupDetail.dataset.signupDetail;
        closeModal($('#signupModal'));
        openDetail(id);
        return;
      }

      const articleShare = target.closest('[data-article-share]');
      if (articleShare) {
        const url = `${location.href.split('#')[0]}#insights`;
        shareText(url, '文章链接已复制，快分享给同学吧');
        return;
      }

      const drawerCloser = target.closest('[data-drawer-close]');
      if (drawerCloser) {
        closeDrawer(drawerCloser.tagName === 'A');
        return;
      }

      /* Outside clicks */
      if (!target.closest('.dropdown')) closeAllDropdowns();
      if (!target.closest('#searchBox')) closeSearchPanel();
      if (!target.closest('#authArea')) closeUserMenu();
    });

    /* Keyboard */
    document.addEventListener('keydown', (e) => {
      const openModals = $$('.modal').filter((m) => !m.hidden);
      if (e.key === 'Escape') {
        if (openModals.length) { closeTopModal(); return; }
        if (drawerOpen) { closeDrawer(); return; }
        if ($('.dropdown.is-open')) { closeAllDropdowns(); return; }
        if (!searchPanel.hidden) { closeSearchPanel(); searchInput.blur(); return; }
        if (!$('#userMenu')?.hidden) { closeUserMenu(); return; }
      }

      if (e.key === 'Tab') {
        if (openModals.length) {
          trapFocus(e, openModals[openModals.length - 1].querySelector('.modal-dialog'));
        } else if (drawerOpen) {
          trapFocus(e, drawer.querySelector('.drawer-panel'));
        }
      }

      const isTyping = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName);
      if ((e.key === '/' && !isTyping) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        if (window.getComputedStyle(searchBox).display !== 'none') {
          searchInput.focus();
          searchInput.select();
        } else {
          openDrawer();
        }
      }
    });

    /* Window scroll */
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- Init ---------- */
  function init() {
    applyLayout();
    applyTheme();
    applySite();
    renderHero();
    renderQuick();
    applySections();
    renderNews();
    renderDeadlines();
    renderGuides();
    renderRank();
    renderFooter();
    buildPublishCategories();
    syncFilterUI();
    renderComps();
    renderTeams();
    updateAuthUI();
    initReveal();
    bindEvents();
    initCarousel();
    updateCountdowns();
    setInterval(updateCountdowns, 1000);
    onScroll();
    reportIssues();
  }

  init();
})();
