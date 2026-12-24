/* =============================================================
   橙赛 ORANGE CAMPUS · 内容模板（content.js）
   -------------------------------------------------------------
   这是页面【唯一需要编辑】的内容文件：轮播、快讯、赛事、干货文章、
   高校榜单、组队招募、页脚信息都在这里。
   改完保存 → 刷新 index.html 即可生效，不需要改 HTML / CSS，也不需要重新设计。

   ── 编辑须知 ──────────────────────────────────────────────
   1. 只修改引号 '...' 里的文字、数字，或 true / false；
      不要删除每行末尾的逗号、方括号 [ ] 和花括号 { }。
   2. 新增一条内容：复制一整段 { ... }, 粘贴到同一组内容里，再改文字。
   3. 截止日期二选一（两个都写时优先 deadline）：
      · deadline: '2027-03-15'  → 固定日期，当天 23:59:59 截止
      · deadlineInDays: 11      → 从今天起第 11 天截止（适合常驻演示数据）
   4. 图片统一放在 assets/img/ 目录，用 '/assets/img/文件名.jpg' 引用。
   5. 少量字段支持 HTML：
      · 轮播 titleHtml：<br> 换行、<em>橙色高亮</em>
      · 文章 body / tip：<h3> 小标题、<p> 段落、<ul><li> 列表、<strong> 加粗
   6. 写错时（缺逗号、字段名拼错、图片路径不存在等），刷新页面会弹出提醒，
      按 F12 打开控制台可看到具体原因。
   7. 字段详解与可复制片段见 CONTENT-GUIDE.md；
      空白模板见 content.template.js（不参与页面加载，仅作备份 / 重置用）。
   ============================================================= */
window.SITE_CONTENT = {

  /* ===========================================================
     1. 站点信息
     =========================================================== */
  site: {
    name: '橙赛',                       // 品牌中文名（导航、页脚、浏览器标题旁）
    nameEn: 'ORANGE CAMPUS',           // 品牌英文名（Logo 下方、页脚水印）
    slogan: '让每一场商赛，都成为你的主场。',   // 移动端菜单底部标语
    pageTitle: '橙赛 ORANGE CAMPUS｜大学生商科竞赛与活动聚合平台',
    pageDescription: '橙赛是面向大学生的商科竞赛与活动聚合平台，汇聚高含金量竞赛、备赛干货、高校榜单与组队招募，让每一场商赛都成为你的主场。'
  },

  /* ===========================================================
     2. 赛道分类（快捷入口 + 筛选 + 发布表单的赛道选项）
     key 用英文小写、不重复；label 是显示名称；
     icon 为图标名（cpu / briefcase / sigma / code / palette / flag / rocket 等）；
     cls 为配色类（cat-engineering / cat-business / cat-math / cat-code / cat-art / cat-practice / cat-innovation）。
     =========================================================== */
  categories: [
    { key: 'engineering', label: '工科', icon: 'cpu', cls: 'cat-engineering', cover: '/assets/img/cover-challenge.webp' },
    { key: 'business', label: '商科', icon: 'briefcase', cls: 'cat-business', cover: '/assets/img/cover-business.webp' },
    { key: 'math', label: '数学建模', icon: 'sigma', cls: 'cat-math', cover: '/assets/img/cover-math.webp' },
    { key: 'code', label: '程序设计', icon: 'code', cls: 'cat-code', cover: '/assets/img/cover-compdesign.webp' },
    { key: 'art', label: '艺术', icon: 'palette', cls: 'cat-art', cover: '/assets/img/cover-ad.webp' },
    { key: 'practice', label: '社会实践', icon: 'flag', cls: 'cat-practice', cover: '/assets/img/cover-practice.webp' },
    { key: 'innovation', label: '创新创业', icon: 'rocket', cls: 'cat-innovation', cover: '/assets/img/cover-innovation.webp' }
  ],

  /* ===========================================================
     3. 各区块标题与提示文案
     带 {featured} / {total} / {count} 的地方会自动替换为对应数量，无需手改数字。
     =========================================================== */
  sections: {
    news: {
      title: '热门赛事快讯',
      moreLabel: '全部快讯',
      moreToast: '快讯每日 09:00 更新，更多校园动态请关注「橙赛」公众号'
    },
    deadlines: {
      title: '近期截止提醒'
    },
    quick: {
      num: '01',
      eyebrow: 'EXPLORE BY TRACK',
      title: '你的赛道，一键直达',
      desc: '热门竞赛与校园活动，按兴趣快速筛选'
    },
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
    insights: {
      num: '03',
      eyebrow: 'INSIGHTS & COMMUNITY',
      title: '商赛情报局',
      desc: '备赛干货、高校动态与队友招募，一站配齐。',
      learnLabel: '进入学习中心'
    },
    ranking: {
      title: '高校活跃度榜单',
      subtitle: '本月商赛参与热度',
      moreLabel: '查看完整榜单',
      note: '每周一更新',
      moreToast: '完整榜单覆盖 100 所高校，每周一 09:00 更新'
    },
    teams: {
      title: '组队招募',
      subtitle: '寻找合拍的队友',
      moreLabel: '查看全部 128 支队伍',
      online: '12 人在线',
      moreToast: '当前展示最新 {count} 支队伍，点击「发布」即可发起你的组队招募'
    }
  },

  /* ===========================================================
     4. 首屏轮播 + 热门赛事快讯
     · autoplay：自动切换间隔（毫秒），5600 = 5.6 秒；填 0 则不自动播放
     · slides：轮播图，可增删；compId 填下方 competitions 里的赛事 id，
       点击「立即报名 / 查看赛事详情」会打开对应赛事
     · meta 里的 icon 可用：pin / users / coin / monitor / medal / layers / rocket / clock / calendar / trophy 等
     · theme: 'cool' 为冷色调蒙层（默认暖色）；flip: true 为图片水平翻转
     · news：快讯，comp 填对应赛事 id（点击可定位到该赛事卡片）
     =========================================================== */
  hero: {
    autoplay: 5600,
    slides: [
      {
        compId: 'business-elite',
        badge: '报名进行中',
        org: '中国商业经济学会 · 主办',
        titleHtml: '全国大学生<br><em>商业精英</em>挑战赛',
        desc: '把课堂里的商业理论，变成一份能打动评委的实战方案。与全国 300+ 高校学子同台，赢取名企实习直通卡。',
        meta: [
          { icon: 'pin', text: '全国赛区 · 线下总决赛' },
          { icon: 'users', text: '团队赛 4–6 人' },
          { icon: 'coin', text: '免报名费' }
        ],
        image: '/assets/img/banner-1.webp',
        imageAlt: '大学生团队围坐讨论商业方案'
      },
      {
        compId: 'math-modeling',
        badge: '教育部白名单赛事',
        org: '中国工业与应用数学学会 · 主办',
        titleHtml: '全国大学生<br><em>数学建模</em>竞赛',
        desc: '72 小时，用数学语言回应真实世界。从建模、求解到论文写作，完成一次完整的科研实战演练。',
        meta: [
          { icon: 'monitor', text: '线上参赛' },
          { icon: 'users', text: '3 人组队' },
          { icon: 'medal', text: '国家级 A 类' }
        ],
        image: '/assets/img/banner-2.webp',
        imageAlt: '数据分析仪表盘界面',
        theme: 'cool'
      },
      {
        compId: 'innovation',
        badge: '国赛直通 · 红旅赛道',
        org: '教育部 · 主办',
        titleHtml: '中国国际大学生<br><em>创新</em>大赛',
        desc: '把一个小点子，长成一份能落地的创业计划。项目孵化、导师陪跑、投融资对接，一站配齐。',
        meta: [
          { icon: 'layers', text: '线上线下结合' },
          { icon: 'users', text: '团队赛 3–15 人' },
          { icon: 'rocket', text: '国赛直通' }
        ],
        image: '/assets/img/banner-3.webp',
        imageAlt: '创业团队在路演现场向观众展示项目',
        flip: true
      }
    ],
    news: [
      { tag: '报名', title: '商业精英挑战赛报名通道正式开启', time: '2 小时前', comp: 'business-elite' },
      { tag: '动态', title: '数学建模竞赛发布 2027 赛题方向', time: '5 小时前', comp: 'math-modeling' },
      { tag: '通知', title: '中国国际大学生创新大赛校赛时间汇总', time: '昨天', comp: 'innovation' },
      { tag: '命题', title: '大广赛首批命题企业名单正式公布', time: '昨天', comp: 'ad' }
    ]
  },

  /* ===========================================================
     5. 竞赛数据（竞赛推荐区 + 近期截止提醒 + 搜索 + 详情弹窗共用）
     -----------------------------------------------------------
     必填：id（唯一英文标识）、title（赛事名称）、organizer（主办方）、
           catKey（主赛道，取自 categories 的 key）
     常用：categories（可被哪些赛道筛到，数组）、mode（'线上' / '线下' / '线上线下'）、
           fee（0 = 免费；数字 = 报名费金额，单位见 feeUnit，默认按“队”）、
           deadline 或 deadlineInDays（见文件顶部说明）、
           featured（true = 出现在首页默认 8 张精选卡片里）、
           order（“全部”排序，数字越小越靠前）、heat（热度，用于“热门”排序）、
           teamSize（人数说明）、tags（标签数组）、cover（封面图）、
           intro（简介）、highlights（亮点数组）、awards（奖项数组）、
           schedule（赛程，[阶段名, 说明] 的数组；前两项会自动替换为真实报名起止日期）
     =========================================================== */
  competitions: [
    {
      id: 'business-elite',
      title: '全国大学生商业精英挑战赛',
      organizer: '中国商业经济学会',
      catKey: 'business',
      categories: ['business', 'innovation'],
      mode: '线下',
      fee: 0,
      cover: '/assets/img/cover-business.webp',
      deadlineInDays: 11,
      openedDaysAgo: 6,
      heat: 9860,
      featured: true,
      order: 1,
      teamSize: '4–6 人',
      tags: ['商业分析', '案例路演', '名企直通'],
      intro: '面向全国高校在校生的综合性商业实战赛事。参赛团队需围绕真实企业命题完成市场分析、商业模式设计与现场路演，由名企高管与高校教授联合评审。',
      highlights: ['真实企业命题', '名企实习直通卡', '全国总决赛线下路演', '导师 1v1 陪跑'],
      awards: ['全国一等奖：¥20,000 + 名企实习直通卡', '全国二等奖：¥8,000 + 导师推荐信', '全国三等奖：¥3,000 + 荣誉证书', '所有完赛团队：电子参赛证明'],
      schedule: [['报名启动', '即日起开放报名'], ['报名截止', '截止日 23:59'], ['初赛方案提交', '截止后 14 天'], ['全国总决赛', '次年 3 月 · 上海']]
    },
    {
      id: 'math-modeling',
      title: '全国大学生数学建模竞赛',
      organizer: '中国工业与应用数学学会',
      catKey: 'math',
      categories: ['math', 'engineering'],
      mode: '线上',
      fee: 60,
      feeUnit: '队',
      cover: '/assets/img/cover-math.webp',
      deadlineInDays: 25,
      openedDaysAgo: 12,
      heat: 9240,
      featured: true,
      order: 2,
      teamSize: '3 人',
      tags: ['72 小时实战', '国赛含金量', '论文写作'],
      intro: '三人组队，在 72 小时内针对开放性问题完成建模、求解与论文写作。赛事强调数学方法在工程、经济与社会问题中的真实应用。',
      highlights: ['国家级 A 类学科竞赛', '72 小时全真模拟', '优秀论文公开出版', '保研加分认可度高'],
      awards: ['全国一等奖（前 1.5%）：获奖证书 + 优秀论文收录', '全国二等奖（前 6%）：获奖证书', '省级奖项：赛区获奖证书', '成功参赛奖：参赛证明'],
      schedule: [['报名注册', '即日起开放注册'], ['报名截止', '截止日 23:59'], ['赛前模拟练习', '截止后 7 天'], ['正式竞赛', '次年 1 月 · 连续 72 小时']]
    },
    {
      id: 'innovation',
      title: '中国国际大学生创新大赛',
      organizer: '教育部高等教育司',
      catKey: 'innovation',
      categories: ['innovation', 'business', 'practice', 'engineering'],
      mode: '线上线下',
      fee: 0,
      cover: '/assets/img/cover-innovation.webp',
      deadlineInDays: 18,
      openedDaysAgo: 3,
      heat: 11250,
      featured: true,
      order: 3,
      teamSize: '3–15 人',
      tags: ['国赛直通', '项目孵化', '红旅赛道'],
      intro: '覆盖高教主赛道、“青年红色筑梦之旅”赛道与产业命题赛道。大赛以真实创业项目为载体，推动科研成果与青年创意落地转化。',
      highlights: ['教育部主办', '国赛金奖保研加分', '投融资对接会', '红旅赛道专项支持'],
      awards: ['国赛金奖：¥50,000 孵化基金 + 金奖证书', '国赛银奖：¥20,000 孵化基金', '国赛铜奖：¥8,000 孵化基金', '优秀指导教师奖'],
      schedule: [['校赛选拔', '即日起开放报名'], ['报名截止', '截止日 23:59'], ['省赛复赛', '次年 1–2 月'], ['国赛总决赛', '次年 4 月']]
    },
    {
      id: 'acm',
      title: 'ACM-ICPC 国际大学生程序设计竞赛',
      organizer: '国际计算机学会（ACM）中国理事会',
      catKey: 'code',
      categories: ['code', 'engineering'],
      mode: '线上',
      fee: 80,
      feeUnit: '队',
      cover: '/assets/img/cover-acm.webp',
      deadlineInDays: 7,
      openedDaysAgo: 9,
      heat: 8730,
      featured: true,
      order: 4,
      teamSize: '3 人',
      tags: ['算法竞赛', '5 小时赛制', '区域赛直通'],
      intro: '三人一队、共用一台电脑，在 5 小时内解决 10–13 道算法与数据结构题目。亚洲区域赛选拔通道，适合有编程基础的理工科与商科量化方向学生。',
      highlights: ['区域赛晋级名额', '5 小时高强度赛制', '实时榜单排名', '名企校招绿色通道'],
      awards: ['区域赛金奖：晋级亚洲总决赛', '区域赛银奖 / 铜奖：获奖证书', '最佳女队奖', '优胜队伍：名企实习推荐'],
      schedule: [['网络预选赛报名', '即日起开放报名'], ['报名截止', '截止日 23:59'], ['线上热身赛', '截止后 3 天'], ['亚洲区域赛', '次年 3 月']]
    },
    {
      id: 'ad',
      title: '全国大学生广告艺术大赛',
      organizer: '中国高等教育学会广告教育专业委员会',
      catKey: 'art',
      categories: ['art', 'innovation'],
      mode: '线上',
      fee: 0,
      cover: '/assets/img/cover-ad.webp',
      deadlineInDays: 32,
      openedDaysAgo: 5,
      heat: 7680,
      featured: true,
      order: 5,
      teamSize: '1–5 人',
      tags: ['命题创作', '平面 / 视频', '创意策划'],
      intro: '以企业真实命题为创作对象，涵盖平面、视频、动画、互动与文案策划等类别。用年轻化表达回应品牌课题，是广告、设计、营销专业学生的高含金量舞台。',
      highlights: ['企业真实命题', '作品收录大广赛年鉴', '命题企业实习机会', '创作类别丰富'],
      awards: ['全国一等奖：¥5,000 + 获奖证书', '全国二等奖：¥2,000 + 获奖证书', '全国三等奖：获奖证书', '企业特别奖：品牌实习直通'],
      schedule: [['命题发布与报名', '即日起开放报名'], ['报名截止', '截止日 23:59'], ['作品创作与提交', '截止后 21 天'], ['全国总评审', '次年 3 月']]
    },
    {
      id: 'market-research',
      title: '全国大学生市场调查与分析大赛',
      organizer: '中国商业统计学会',
      catKey: 'business',
      categories: ['business', 'math'],
      mode: '线上',
      fee: 0,
      cover: '/assets/img/cover-market.webp',
      deadlineInDays: 3,
      openedDaysAgo: 14,
      heat: 8450,
      featured: true,
      order: 6,
      teamSize: '3–5 人',
      tags: ['市场调研', '数据分析', '报告答辩'],
      intro: '从选题、问卷设计、抽样调查到数据分析与报告撰写，完整经历一次市场调研项目。适合商科、统计、社会学等专业学生组队参加。',
      highlights: ['完整调研闭环', 'SPSS / Python 实战', '企业专家评审', '优秀报告推荐发表'],
      awards: ['全国一等奖：¥10,000 + 获奖证书', '全国二等奖：¥5,000 + 获奖证书', '全国三等奖：获奖证书', '优秀指导教师奖'],
      schedule: [['报名与知识赛', '即日起开放报名'], ['报名截止', '截止日 23:59'], ['实践赛校赛', '截止后 10 天'], ['全国总决赛', '次年 4 月']]
    },
    {
      id: 'challenge-cup',
      title: '“挑战杯”全国大学生课外学术科技作品竞赛',
      organizer: '共青团中央 · 中国科协 · 教育部',
      catKey: 'engineering',
      categories: ['engineering', 'practice', 'innovation'],
      mode: '线上线下',
      fee: 0,
      cover: '/assets/img/cover-challenge.webp',
      deadlineInDays: 45,
      openedDaysAgo: 8,
      heat: 10320,
      featured: true,
      order: 7,
      teamSize: '2–8 人',
      tags: ['学术科技', '三大赛之一', '成果转化'],
      intro: '被誉为中国大学生学术科技创新的“奥林匹克”盛会。作品覆盖自然科学、哲学社会科学与科技发明制作三大类，强调原创性与社会价值。',
      highlights: ['国家级三大赛', '本硕博同台竞技', '成果转化对接', '红色专项赛道'],
      awards: ['特等奖：¥30,000 + 奖杯证书', '一等奖：¥15,000 + 获奖证书', '二等奖 / 三等奖：获奖证书', '累进创新奖'],
      schedule: [['校赛作品申报', '即日起开放申报'], ['报名截止', '截止日 23:59'], ['省赛初评', '次年 1–2 月'], ['全国终审决赛', '次年 5 月']]
    },
    {
      id: 'practice',
      title: '全国大学生暑期社会实践专项行动',
      organizer: '中国大学生知行促进计划',
      catKey: 'practice',
      categories: ['practice', 'innovation'],
      mode: '线上',
      fee: 0,
      cover: '/assets/img/cover-practice.webp',
      deadlineInDays: 60,
      openedDaysAgo: 1,
      heat: 6420,
      featured: true,
      order: 8,
      teamSize: '5–12 人',
      tags: ['乡村振兴', '调研报告', '志愿时长'],
      intro: '围绕乡村振兴、基层治理与传统文化传承，组建实践团队走进县域与乡村，完成实地调研、公益服务与成果报告。',
      highlights: ['国家级社会实践证书', '志愿时长认证', '调研报告结集出版', '专项经费支持'],
      awards: ['全国十佳实践团队：¥10,000 项目经费', '优秀实践团队：荣誉证书 + 志愿时长', '优秀调研报告奖', '优秀指导教师奖'],
      schedule: [['团队报名与立项', '即日起开放报名'], ['报名截止', '截止日 23:59'], ['行前培训', '截止后 14 天'], ['成果评审与表彰', '次年 10 月']]
    },
    {
      id: 'ecommerce',
      title: '全国大学生电子商务“创新、创意及创业”挑战赛',
      organizer: '全国电子商务产教融合创新联盟',
      catKey: 'business',
      categories: ['business', 'practice', 'innovation'],
      mode: '线下',
      fee: 30,
      feeUnit: '队',
      cover: '/assets/img/cover-ecommerce.webp',
      deadlineInDays: 14,
      openedDaysAgo: 4,
      heat: 8120,
      featured: false,
      order: 9,
      teamSize: '3–5 人',
      tags: ['三创赛', '电商实战', '创业计划'],
      intro: '围绕电子商务新模式与新场景，完成选品、运营、营销与创业计划书。赛事强调“创新、创意及创业”的融合，是经管类专业最受欢迎的团队赛之一。',
      highlights: ['电商全链路实战', '企业导师评审', '优秀项目孵化', '校赛省赛国赛三级晋级'],
      awards: ['全国特等奖：¥15,000 + 获奖证书', '全国一等奖：¥8,000 + 获奖证书', '全国二等奖 / 三等奖：获奖证书', '最佳创新奖 / 最佳创业奖'],
      schedule: [['校赛报名', '即日起开放报名'], ['报名截止', '截止日 23:59'], ['省赛选拔', '次年 1 月'], ['全国总决赛', '次年 3 月']]
    },
    {
      id: 'fintech',
      title: '全国大学生金融科技创新大赛',
      organizer: '中国金融教育发展基金会',
      catKey: 'innovation',
      categories: ['innovation', 'business', 'engineering'],
      mode: '线上',
      fee: 0,
      cover: '/assets/img/cover-fintech.webp',
      deadlineInDays: 21,
      openedDaysAgo: 2,
      heat: 7910,
      featured: false,
      order: 10,
      teamSize: '2–5 人',
      tags: ['金融科技', '智能风控', '数字金融'],
      intro: '聚焦智能风控、数字人民币、绿色金融等真实业务场景，鼓励学生用数据与算法提出可落地的金融科技解决方案。',
      highlights: ['金融机构真实命题', '算法与业务双赛道', '风控沙盘演练', '金融机构实习直通'],
      awards: ['全国一等奖：¥12,000 + 实习直通', '全国二等奖：¥6,000 + 获奖证书', '全国三等奖：获奖证书', '优秀方案奖：机构参访名额'],
      schedule: [['线上报名', '即日起开放报名'], ['报名截止', '截止日 23:59'], ['方案初评', '截止后 10 天'], ['全国总决赛', '次年 4 月']]
    },
    {
      id: 'stat-modeling',
      title: '全国大学生统计建模大赛',
      organizer: '中国统计教育学会',
      catKey: 'math',
      categories: ['math', 'business'],
      mode: '线上',
      fee: 0,
      cover: '/assets/img/cover-stat.webp',
      deadlineInDays: 38,
      openedDaysAgo: 10,
      heat: 5890,
      featured: false,
      order: 11,
      teamSize: '3 人',
      tags: ['统计建模', '数据解读', '论文赛道'],
      intro: '以经济社会真实数据为对象，运用统计模型与机器学习方法完成选题、建模与论文撰写，注重数据解读能力与结论的可靠性。',
      highlights: ['真实统计数据开放', '统计与商科交叉', '论文写作训练', '优秀论文结集出版'],
      awards: ['全国一等奖：¥8,000 + 获奖证书', '全国二等奖：¥4,000 + 获奖证书', '全国三等奖：获奖证书', '优秀组织奖'],
      schedule: [['报名与选题', '即日起开放报名'], ['报名截止', '截止日 23:59'], ['论文提交', '截止后 20 天'], ['全国评审', '次年 4 月']]
    },
    {
      id: 'digital-art',
      title: '全国大学生数字艺术设计大赛',
      organizer: '中国高等教育学会设计教育专业委员会',
      catKey: 'art',
      categories: ['art', 'code'],
      mode: '线上',
      fee: 50,
      feeUnit: '队',
      cover: '/assets/img/cover-digitalart.webp',
      deadlineInDays: 28,
      openedDaysAgo: 7,
      heat: 5230,
      featured: false,
      order: 12,
      teamSize: '1–4 人',
      tags: ['数字艺术', 'AIGC 创作', '视觉设计'],
      intro: '面向数字媒体、视觉传达与交互设计方向，征集插画、动态影像、交互装置与 AIGC 辅助创作作品，鼓励技术与审美的融合表达。',
      highlights: ['AIGC 创作赛道', '青年设计师联展', '企业命题工作坊', '作品集收录'],
      awards: ['全国一等奖：¥6,000 + 获奖证书', '全国二等奖：¥3,000 + 获奖证书', '全国三等奖：获奖证书', '最佳创意奖 / 最佳技术奖'],
      schedule: [['报名与创作', '即日起开放报名'], ['报名截止', '截止日 23:59'], ['作品提交', '截止后 14 天'], ['年度联展', '次年 5 月']]
    },
    {
      id: 'comp-design',
      title: '中国大学生计算机设计大赛',
      organizer: '教育部高等学校计算机类专业教学指导委员会',
      catKey: 'code',
      categories: ['code', 'engineering', 'art'],
      mode: '线上',
      fee: 0,
      cover: '/assets/img/cover-compdesign.webp',
      deadlineInDays: 35,
      openedDaysAgo: 11,
      heat: 7010,
      featured: false,
      order: 13,
      teamSize: '1–5 人',
      tags: ['计算机设计', '软件应用', '数媒创作'],
      intro: '涵盖软件应用与开发、微课与教学辅助、数字媒体、人工智能应用等赛道，强调作品的技术完成度与真实应用价值。',
      highlights: ['多赛道并行', '作品现场答辩', '优秀作品路演', '指导教师专项奖'],
      awards: ['全国一等奖：¥8,000 + 获奖证书', '全国二等奖：¥4,000 + 获奖证书', '全国三等奖：获奖证书', '优秀指导教师奖'],
      schedule: [['校赛报名', '即日起开放报名'], ['报名截止', '截止日 23:59'], ['省赛推荐', '次年 1–2 月'], ['全国决赛', '次年 4 月']]
    }
  ],

  /* ===========================================================
     6. 干货文章 + 商赛情报局展示顺序
     · articles：以“文章 id”为键；卡片和阅读弹窗共用同一份数据
         tag 卡片标签 / tags 大卡片上的标签组 / title 标题 / author 作者 / role 头衔
         date 日期（如 12.15）/ read 阅读量文案 / readTime 阅读时长
         cover 封面图 / coverAlt 封面图说明 / excerpt 大卡片摘要 / lead 正文导语
         body 正文（HTML，支持 h3 / p / ul / li / strong）
         tip 文末提示框（HTML）
     · guides.feature 指定哪篇文章作为左侧大卡片；guides.list 指定右侧 3 篇小卡片（填文章 id）
     =========================================================== */
  guides: {
    featureBadge: '编辑精选',
    feature: 'feature',
    list: ['plan', 'postgrad', 'team']
  },
  articles: {
    feature: {
      tag: '备赛指南',
      tags: ['备赛指南', '新手友好'],
      title: '从校赛到国赛：商赛小白 30 天进阶路线图',
      author: '林知夏',
      role: '前国赛评委',
      date: '12.15',
      read: '2.4 万阅读',
      readTime: '8 分钟阅读',
      cover: '/assets/img/guide-feature.webp',
      coverAlt: '大学生团队围坐讨论商业方案',
      excerpt: '选题拆解、调研建模、财务测算到路演答辩，一张可执行的备赛时间表。',
      lead: '第一次打商赛，最怕的不是不会，而是不知道先做什么。把 30 天拆成 4 个阶段，每一步都有明确的交付物。',
      body: `
        <h3>第 1 周：把赛题拆成一张问题清单</h3>
        <p>拿到赛题先别急着找模板。用 2 天通读赛题与评分标准，圈出 3 个关键词：目标用户、核心痛点、交付边界。再花 3 天做 8–10 份用户访谈，把“你觉得怎么样”换成“你上一次遇到这个问题是什么时候”。</p>
        <ul><li><strong>本周交付物：</strong>一页纸问题定义 + 访谈纪要</li></ul>
        <h3>第 2 周：用调研和模型支撑判断</h3>
        <p>商赛评委最怕“拍脑袋”。市场规模至少用两种方法交叉验证；竞争分析别只列名字，画一张“价格—场景”定位图；财务预测要写清假设，而不是堆数字。</p>
        <ul><li><strong>本周交付物：</strong>调研结论 3 条 + 测算模型 1 份</li></ul>
        <h3>第 3 周：把方案写成“能卖出去”的故事</h3>
        <p>商业计划书不是论文。建议按“痛点—方案—证据—商业模式—团队”五段式组织，每页只讲一件事。路演 PPT 控制在 12 页内，前 3 页必须让评委知道你要解决什么问题。</p>
        <ul><li><strong>本周交付物：</strong>计划书初稿 + 12 页路演稿</li></ul>
        <h3>第 4 周：模拟答辩，把漏洞补上</h3>
        <p>找 3 位不同专业的同学当“挑刺评委”，专门问数据来源、获客成本、壁垒和团队分工。把高频问题整理成 Q&amp;A 清单，逐条准备 30 秒回答。最后 3 天只做减法：删掉不支撑主线的内容。</p>
        <ul><li><strong>本周交付物：</strong>Q&amp;A 清单 + 最终版材料</li></ul>
      `,
      tip: '<strong>过来人提醒：</strong>30 天足够完成一场完整的商赛，但不够你成为“全能选手”。找到一位能补位的队友，比一个人硬扛更重要。'
    },
    plan: {
      tag: '计划书',
      title: '评委最看重的 5 个商业计划书细节',
      author: '周予安',
      role: '连续三届国赛评委',
      date: '12.14',
      read: '1.8 万阅读',
      readTime: '6 分钟阅读',
      cover: '/assets/img/guide-plan.webp',
      coverAlt: '正在纸上书写商业计划笔记',
      lead: '评委平均只花 8 分钟初筛一份商业计划书。决定他是否继续读下去的，往往不是你写了多少，而是这 5 个细节。',
      body: `
        <h3>1. 一页纸讲清“为什么是现在”</h3>
        <p>开头用 3 句话说明：谁的问题、现在有多痛、为什么现有方案不够好。不要用“随着经济发展”开头，直接给场景和数字。</p>
        <h3>2. 每个数字都能追溯</h3>
        <p>市场规模、增长率、客单价、复购率，至少标注来源或测算逻辑。评委不一定逐条核对，但一眼能看出哪些数字是“编”的。</p>
        <h3>3. 竞争分析要敢于承认对手</h3>
        <p>写“没有竞争对手”是减分项。更好的写法是：现有玩家分别服务哪类人群，你在哪个细分场景里做得更深、更快或更便宜。</p>
        <h3>4. 财务模型要能回答“钱花在哪”</h3>
        <p>收入拆成“用户数 × 客单价 × 复购”，成本拆成固定与可变。把前 12 个月的现金流做出来，并准备一句话解释最坏情况。</p>
        <h3>5. 团队页写分工，不写头衔</h3>
        <p>评委关心谁负责获客、谁负责产品、谁负责交付。用“姓名 + 角色 + 相关经历”三列呈现，比“CEO / CFO / CMO”更有说服力。</p>
      `,
      tip: '<strong>小测试：</strong>把计划书交给一位非商科朋友读 10 分钟，如果他能复述你的核心方案，这份计划书就成功了一半。'
    },
    postgrad: {
      tag: '保研规划',
      title: '2027 保研加分竞赛白名单：哪些比赛值得投入？',
      author: '陈一诺',
      role: '保研规划师',
      date: '12.12',
      read: '2.1 万阅读',
      readTime: '7 分钟阅读',
      cover: '/assets/img/guide-postgrad.webp',
      coverAlt: '阶梯教室里的大学课堂',
      lead: '竞赛不是越多越好。对保研来说，含金量、时间投入与专业匹配度，三者缺一不可。',
      body: `
        <h3>先看本校推免细则，再看赛事名头</h3>
        <p>不同学校对竞赛加分的认定差异很大。优先确认三件事：是否在《学科竞赛目录》内、是否按获奖等级加分、团队排名是否影响认定。</p>
        <h3>把竞赛分成三类来布局</h3>
        <ul>
          <li><strong>A 类 · 高含金量长周期：</strong>中国国际大学生创新大赛、“挑战杯”、数学建模国赛，适合大二下开始布局。</li>
          <li><strong>B 类 · 专业匹配中周期：</strong>市场调查、统计建模、ACM 等，结合专业方向选 1–2 个深耕。</li>
          <li><strong>C 类 · 练手短周期：</strong>校赛与行业命题赛，用来积累作品、磨合团队。</li>
        </ul>
        <h3>用“作品思维”代替“集邮思维”</h3>
        <p>一场深入做完的竞赛，可以同时产出：一份写进简历的项目、一段能复述的答辩经历、一封导师或评委的推荐信。这比五个“参与奖”更有价值。</p>
        <h3>一条可执行的时间线</h3>
        <p>大二上确定 1 个主赛道并完成组队；大二下打完第一场完整比赛；大三上冲刺省赛或国赛；大三下把成果整理成论文、作品集或保研材料。尽量避免在大三下同时开启三个长周期比赛。</p>
      `,
      tip: '<strong>温馨提示：</strong>具体加分政策请以你所在高校当年发布的推免细则为准，本文仅提供规划思路。'
    },
    team: {
      tag: '组队攻略',
      title: '没有商科背景，如何 3 步找到靠谱队友？',
      author: '苏小满',
      role: '橙赛社区主理人',
      date: '12.10',
      read: '1.2 万阅读',
      readTime: '5 分钟阅读',
      cover: '/assets/img/guide-team.webp',
      coverAlt: '大学生团队在咖啡馆讨论项目',
      lead: '商赛组队最怕“熟人凑数”。专业互补、目标一致、时间可控，比“关系好”重要得多。',
      body: `
        <h3>第 1 步：先想清楚你需要什么角色</h3>
        <p>商赛常见配置是“商业分析 + 数据分析 + 视觉/文案 + 路演”。缺哪块补哪块，不要找和你背景完全一样的人。发布招募时写清：项目、缺的角色、每周可投入时间、联系方式。</p>
        <h3>第 2 步：用“小任务”代替“长时间聊天”</h3>
        <p>别只问“要不要一起打比赛”。给对方一个 30 分钟能完成的小任务，比如找 3 个竞品、做一页用户画像。愿意认真完成小任务的人，才更可能坚持到最后。</p>
        <h3>第 3 步：先把规则说在前面</h3>
        <p>组队第一天就确认：分工、例会频率、材料署名顺序、退出机制。听起来不浪漫，但能避免 80% 后期的内耗。</p>
      `,
      tip: '<strong>给非商科同学：</strong>擅长写作、设计、编程或数据分析，都是商赛里稀缺的能力。先贡献一块确定的价值，再在过程中补齐商业知识。'
    }
  },

  /* ===========================================================
     7. 高校活跃度榜单
     score：0–100 的分数（同时决定进度条长度，保留一位小数）
     trend：名次变化，正数 = 上升（如 2 表示上升 2 名），负数 = 下降，0 = 持平
     =========================================================== */
  ranking: [
    { name: '上海财经大学', score: 96.8, trend: 2 },
    { name: '中央财经大学', score: 94.5, trend: 0 },
    { name: '对外经济贸易大学', score: 92.1, trend: 1 },
    { name: '厦门大学', score: 89.6, trend: -1 },
    { name: '西南财经大学', score: 87.3, trend: 3 },
    { name: '中南财经政法大学', score: 85.0, trend: 0 },
    { name: '中山大学', score: 83.4, trend: 1 }
  ],

  /* ===========================================================
     8. 组队招募（种子数据）
     id 唯一即可；avatar 为头像里的字；color 可选 orange / blue / teal / pink
     =========================================================== */
  teams: [
    { id: 't1', project: '市场调查大赛 · 缺 1 位数据分析', needs: 'Python / SPSS', size: '3/4 人', name: '陈同学', school: '厦门大学', avatar: '陈', color: 'orange' },
    { id: 't2', project: '挑战杯项目 · 找擅长商业计划书的队友', needs: '商业计划书 / 路演', size: '4/6 人', name: '周同学', school: '上海财经大学', avatar: '周', color: 'blue' },
    { id: 't3', project: '数学建模国赛 · 缺 1 位编程手', needs: 'Python / MATLAB', size: '2/3 人', name: '苏同学', school: '中山大学', avatar: '苏', color: 'teal' },
    { id: 't4', project: '大广赛短视频赛道 · 招剪辑与出镜', needs: '剪辑 / 出镜', size: '3/5 人', name: '林同学', school: '中国传媒大学', avatar: '林', color: 'pink' }
  ],

  /* ===========================================================
     9. 搜索框“热门搜索”关键词
     =========================================================== */
  search: {
    suggestions: ['商科', '数学建模', '创新创业', '免费', '线上']
  },

  /* ===========================================================
     10. 页脚
     · stats：页脚数据（value 数字，sup 右上角小字，label 说明）
     · quickLinks：快速导航（href 对应页面锚点：#competitions / #activities / #insights / #honor / #community）
     · partners：入驻与合作项；action: 'publishModal' 表示点击打开“发布竞赛”弹窗，
       其余为点击弹出 toast 提示，提示里的 {email} 会自动替换为下方 contactEmail
     · legal：底部法务链接（点击弹出 toast 提示，{email} 自动替换为 contactEmail）
     =========================================================== */
  footer: {
    desc: '橙赛是面向中国大学生的商科竞赛与活动聚合平台。我们连接赛事主办方、高校与青年学子，让每一场值得投入的比赛，都能被看见、被参与、被成就。',
    stats: [
      { value: '320', sup: '+', label: '合作高校' },
      { value: '1,200', sup: '+', label: '年均赛事与活动' },
      { value: '50', sup: '万+', label: '服务大学生' }
    ],
    quickTitle: '快速导航',
    quickLinks: [
      { label: '热门竞赛', href: '#competitions' },
      { label: '赛道分类', href: '#activities' },
      { label: '备赛干货', href: '#insights' },
      { label: '高校榜单', href: '#honor' },
      { label: '组队招募', href: '#community' },
      { label: '荣誉认证', href: '#honor' }
    ],
    partnerTitle: '入驻与合作',
    partners: [
      { icon: 'flag', label: '赛事主办方入驻', action: 'publishModal' },
      { icon: 'graduation', label: '高校 / 社团合作', toast: '高校合作通道已开启，请发送邮件至 {email}' },
      { icon: 'sparkles', label: '品牌赞助与命题', toast: '品牌合作方案将发送至您的邮箱，请先联系 {email}' },
      { icon: 'users', label: '校园大使计划', toast: '校园大使招募中，添加小助手微信 chengsai-helper 报名' }
    ],
    contactLabel: '商务合作',
    contactEmail: 'bd@boosbiz.com',
    qrTitle: '关注公众号',
    qrImage: '/assets/img/qr-code.png',
    qrAlt: '橙赛微信公众号二维码',
    qrLines: ['扫码关注「橙赛」公众号', '获取最新赛事日历与备赛资料'],
    qrTags: ['赛事提醒', '备赛资料', '实习内推'],
    copyright: '© 2026 橙赛科技（上海）有限公司 版权所有',
    icp: { text: '沪ICP备2026008866号-1', href: 'https://beian.miit.gov.cn/' },
    police: { text: '沪公网安备 31011502008866号', href: 'https://beian.mps.gov.cn/' },
    legal: [
      { label: '隐私政策', toast: '《隐私政策》完整文本可在正式上线后查看，如有疑问请联系 privacy@boosbiz.com' },
      { label: '服务条款', toast: '《服务条款》完整文本可在正式上线后查看，如有疑问请联系 service@boosbiz.com' },
      { label: '帮助中心', toast: '帮助中心：常见问题请发送邮件至 hello@boosbiz.com，我们将在 1 个工作日内回复' }
    ]
  },

  /* ===========================================================
     11. 外观主题（颜色 / 字体 / 圆角 / 布局 / 组件样式 / 自定义 CSS）
     -----------------------------------------------------------
     · 都可在 editor.html 的「外观」分区里可视化修改，这里也可直接改
     · primary 主色：自动派生浅色底、悬停深色等 7 个色阶
     · fontFamily 留空 = 默认（Manrope + 苹方/雅黑）；可填 CSS 字体族
     · radiusScale 圆角倍率：0 = 全直角，1 = 默认，1.5 = 更圆
     · overrides 组件样式覆盖，例如：
       overrides: {
         btnPrimary: { background: '#2563EB', radius: 999, fontSize: 15 },
         sectionTitle: { fontSize: 40, underline: 'underline', textAlign: 'center' },
         compCard: { radius: 12, shadow: '0 12px 28px -12px rgba(16,24,40,.18)' }
       }
     · customCss 自定义 CSS（高级），会原样注入页面，可覆盖任何样式
     =========================================================== */
  theme: {
    primary: '#FF6B00',
    ink: '#14161A',
    text: '#3D4450',
    muted: '#667085',
    pageBg: '#F5F7FA',
    footerBg: '#111318',
    fontFamily: '',
    radiusScale: 1,
    containerWidth: 1240,
    headerHeight: 72,
    overrides: {},
    customCss: ''
  },

  /* ===========================================================
     12. 版面 / 图层（板块顺序、文件夹分组、自定义板块）
     -----------------------------------------------------------
     · 数组顺序 = 页面从上到下的显示顺序（页脚固定在最底部，不在此列表）
     · type 可选：hero 首屏轮播 / quick 快捷入口 / competitions 竞赛推荐 /
       insights 资讯榜单（以上为内置板块，各只能出现一次）；
       custom 自定义板块；group 文件夹（用 children 装子板块 / 子文件夹，可多层嵌套）
     · name：在编辑器图层里显示的名字（不影响页面）
     · visible: false → 隐藏该板块（不删除）
     · custom 的 props：
         html（支持 HTML）、background、color、fontSize、paddingTop、paddingBottom、
         maxWidth（0 = 跟随全站容器）、align（left / center / right）
     · group 的 props：
         background、paddingTop / paddingBottom / paddingLeft / paddingRight、
         radius、maxWidth（0 = 全宽）
     · 都可在 editor.html 的「🗂️ 版面 / 图层」里图形化操作（新建、复制、剪切、粘贴、排序）
     =========================================================== */
  layout: [
    { id: 'blk-hero', type: 'hero', name: '首屏轮播', visible: true },
    { id: 'blk-quick', type: 'quick', name: '快捷入口', visible: true },
    { id: 'blk-competitions', type: 'competitions', name: '竞赛推荐', visible: true },
    { id: 'blk-insights', type: 'insights', name: '资讯榜单', visible: true }
  ]

};
