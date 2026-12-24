/* =============================================================
   橙赛 · 空白内容模板（content.template.js）
   -------------------------------------------------------------
   用途：备份 / 重置 / 从零开始时使用的最小可用模板。
   注意：本文件【不参与页面加载】，页面实际读取的是 content.js。
   用法：把本文件整段复制，覆盖 content.js，再按注释改文字即可。
   字段详解与更多可复制片段见 CONTENT-GUIDE.md。
   ============================================================= */
window.SITE_CONTENT = {

  /* 1. 站点信息 */
  site: {
    name: '橙赛',
    nameEn: 'ORANGE CAMPUS',
    slogan: '让每一场商赛，都成为你的主场。',
    pageTitle: '橙赛 ORANGE CAMPUS｜大学生商科竞赛与活动聚合平台',
    pageDescription: '在这里填写站点描述（搜索引擎与分享卡片会用到）。'
  },

  /* 2. 赛道分类（可删减；新增时 key 用小写英文，cls 建议沿用内置配色类） */
  categories: [
    { key: 'engineering', label: '工科', icon: 'cpu', cls: 'cat-engineering', cover: 'assets/img/cover-challenge.webp' },
    { key: 'business', label: '商科', icon: 'briefcase', cls: 'cat-business', cover: 'assets/img/cover-business.webp' },
    { key: 'math', label: '数学建模', icon: 'sigma', cls: 'cat-math', cover: 'assets/img/cover-math.webp' },
    { key: 'code', label: '程序设计', icon: 'code', cls: 'cat-code', cover: 'assets/img/cover-compdesign.webp' },
    { key: 'art', label: '艺术', icon: 'palette', cls: 'cat-art', cover: 'assets/img/cover-ad.webp' },
    { key: 'practice', label: '社会实践', icon: 'flag', cls: 'cat-practice', cover: 'assets/img/cover-practice.webp' },
    { key: 'innovation', label: '创新创业', icon: 'rocket', cls: 'cat-innovation', cover: 'assets/img/cover-innovation.webp' }
  ],

  /* 3. 各区块标题与提示文案（{featured} {total} {count} 会自动替换为数量） */
  sections: {
    news: { title: '热门赛事快讯', moreLabel: '全部快讯', moreToast: '快讯每日 09:00 更新。' },
    deadlines: { title: '近期截止提醒' },
    quick: { num: '01', eyebrow: 'EXPLORE BY TRACK', title: '你的赛道，一键直达', desc: '热门竞赛与校园活动，按兴趣快速筛选' },
    competitions: {
      num: '02',
      eyebrow: 'SELECTED COMPETITIONS',
      title: '本周值得报名的竞赛',
      desc: '精选 {featured} 场高含金量赛事，覆盖商科、数模、编程、艺术与创新创业。',
      hint: '默认展示 {featured} 场精选赛事 · 每日 09:00 更新',
      expandedHint: '已展开全部 {total} 场赛事',
      viewAllLabel: '查看全部 {total} 场',
      collapseLabel: '收起至 {featured} 场精选'
    },
    insights: { num: '03', eyebrow: 'INSIGHTS & COMMUNITY', title: '商赛情报局', desc: '备赛干货、高校动态与队友招募，一站配齐。', learnLabel: '进入学习中心' },
    ranking: { title: '高校活跃度榜单', subtitle: '本月商赛参与热度', moreLabel: '查看完整榜单', note: '每周一更新', moreToast: '完整榜单每周一更新。' },
    teams: { title: '组队招募', subtitle: '寻找合拍的队友', moreLabel: '查看全部队伍', online: '12 人在线', moreToast: '当前展示最新 {count} 支队伍，点击「发布」即可发起你的组队招募' }
  },

  /* 4. 首屏轮播 + 快讯 */
  hero: {
    autoplay: 5600,                       // 自动切换间隔（毫秒）；0 = 不自动播放
    slides: [
      {
        compId: 'demo-comp',              // 对应 competitions 里的赛事 id
        badge: '报名进行中',
        org: '主办方名称 · 主办',
        titleHtml: '赛事名称<br><em>高亮词</em>',
        desc: '一句话介绍这场赛事最吸引人的地方。',
        meta: [
          { icon: 'pin', text: '线下总决赛' },
          { icon: 'users', text: '团队赛 3 人' },
          { icon: 'coin', text: '免报名费' }
        ],
        image: 'assets/img/banner-1.webp',
        imageAlt: '轮播图说明文字',
        theme: 'warm',                    // 可省略；'cool' 为冷色调蒙层
        flip: false                       // 可省略；true 为图片水平翻转
      }
    ],
    news: [
      { tag: '报名', title: '快讯标题', time: '2 小时前', comp: 'demo-comp' }
    ]
  },

  /* 5. 竞赛（复制 { ... }, 整段即可新增一场） */
  competitions: [
    {
      id: 'demo-comp',                    // 唯一英文 id
      title: '示例赛事名称',
      organizer: '示例主办方',
      catKey: 'business',                 // 主赛道，取自 categories 的 key
      categories: ['business'],           // 可被哪些赛道筛到
      mode: '线上',                       // 线上 / 线下 / 线上线下
      fee: 0,                             // 0 = 免费；数字 = 报名费
      feeUnit: '队',                      // 可省略；报名费单位
      cover: 'assets/img/cover-business.webp',
      deadline: '2027-06-30',             // 固定截止日期（当天 23:59:59 截止）
      // deadlineInDays: 14,              // 或：从今天起第 14 天截止（二选一，都写时优先 deadline）
      opened: '2026-12-01',               // 可省略；报名开始日期，或改用 openedDaysAgo: 7
      heat: 8000,                         // 热度（“热门”排序用）
      featured: true,                     // true = 出现在首页默认精选卡片
      order: 1,                           // “全部”排序，越小越靠前
      teamSize: '3–5 人',
      tags: ['标签一', '标签二'],
      intro: '赛事简介（详情弹窗显示）。',
      highlights: ['亮点一', '亮点二'],
      awards: ['一等奖：证书 + 奖金', '二等奖：证书'],
      schedule: [['报名启动', '即日起开放报名'], ['报名截止', '截止日 23:59'], ['全国总决赛', '次年 3 月']]
    }
  ],

  /* 6. 干货文章 + 情报局展示顺序 */
  guides: {
    featureBadge: '编辑精选',
    feature: 'first',                     // 左侧大卡片展示哪篇文章
    list: []                              // 右侧小卡片文章 id，如 ['second', 'third']
  },
  articles: {
    first: {
      tag: '备赛指南',
      tags: ['备赛指南', '新手友好'],
      title: '示例文章标题',
      author: '作者名',
      role: '作者头衔',
      date: '12.15',
      read: '1.0 万阅读',
      readTime: '6 分钟阅读',
      cover: 'assets/img/guide-feature.webp',
      coverAlt: '封面图说明',
      excerpt: '大卡片上的一句话摘要。',
      lead: '正文导语。',
      body: `
        <h3>小标题</h3>
        <p>正文段落。</p>
        <ul><li><strong>要点：</strong>说明文字</li></ul>
      `,
      tip: '<strong>提示：</strong>文末提示框内容。'
    }
  },

  /* 7. 高校活跃度榜单（score 0–100；trend 正数上升 / 负数下降 / 0 持平） */
  ranking: [
    { name: '示例大学 A', score: 95.0, trend: 1 },
    { name: '示例大学 B', score: 90.0, trend: 0 },
    { name: '示例大学 C', score: 86.5, trend: -1 }
  ],

  /* 8. 组队招募 */
  teams: [
    { id: 't1', project: '项目或竞赛名称 · 缺 1 位队友', needs: '需要的技能', size: '2/4 人', name: '某同学', school: '某大学', avatar: '某', color: 'orange' }
  ],

  /* 9. 搜索框热门关键词 */
  search: { suggestions: ['商科', '数学建模', '创新创业', '免费', '线上'] },

  /* 10. 页脚 */
  footer: {
    desc: '平台简介文字。',
    stats: [
      { value: '320', sup: '+', label: '合作高校' },
      { value: '1,200', sup: '+', label: '年均赛事与活动' },
      { value: '50', sup: '万+', label: '服务大学生' }
    ],
    quickTitle: '快速导航',
    quickLinks: [
      { label: '热门竞赛', href: '#competitions' },
      { label: '备赛干货', href: '#insights' },
      { label: '组队招募', href: '#community' }
    ],
    partnerTitle: '入驻与合作',
    partners: [
      { icon: 'flag', label: '赛事主办方入驻', action: 'publishModal' },
      { icon: 'graduation', label: '高校 / 社团合作', toast: '请发送邮件至 {email}' }
    ],
    contactLabel: '商务合作',
    contactEmail: 'bd@chengsai.cn',
    qrTitle: '关注公众号',
    qrImage: 'assets/img/qr-code.png',
    qrAlt: '微信公众号二维码',
    qrLines: ['扫码关注公众号', '获取最新赛事日历'],
    qrTags: ['赛事提醒', '备赛资料'],
    copyright: '© 2026 示例公司 版权所有',
    icp: { text: '沪ICP备00000000号-1', href: 'https://beian.miit.gov.cn/' },
    police: { text: '沪公网安备 00000000000000号', href: 'https://beian.mps.gov.cn/' },
    legal: [
      { label: '隐私政策', toast: '隐私政策说明文字。' },
      { label: '服务条款', toast: '服务条款说明文字。' }
    ]
  }

};
