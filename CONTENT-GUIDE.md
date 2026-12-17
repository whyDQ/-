# 橙赛首页 · 内容更新指南

页面内容与设计已完全分离：**所有可更新的内容都在 `content.js` 里**。
改完保存 → 刷新 `index.html` 即可生效，不需要改 HTML、CSS，也不需要重新设计。

---

## 一、一分钟上手

1. 用任意文本编辑器（VS Code、记事本、Sublime 等）打开 `content.js`。
2. 找到要改的文字，**只改引号 `'...'` 里的内容**，保存。
3. 双击 `index.html`（或刷新浏览器）即可看到更新。

> 想新增一条内容？复制一整段 `{ ... },`，粘贴到同一组内容里，再改文字即可。
> 改坏了也不怕：页面顶部或右下角会给出提醒，按 `F12` 打开控制台可看到具体原因（见第七节）。

---

## 二、文件分工

| 文件 | 作用 | 需要改吗 |
| --- | --- | --- |
| `content.js` | **唯一的内容模板**：轮播、快讯、赛事、干货文章、榜单、组队、页脚 | ✅ 日常只改这个 |
| `content.template.js` | 空白模板（不参与页面加载），用于重置或从零开始 | 备份 / 重置时用 |
| `index.html` | 页面骨架与弹窗表单 | ❌ 不需要改 |
| `script.js` | 渲染与交互逻辑 | ❌ 不需要改 |
| `styles.css` | 视觉样式 | ❌ 不需要改 |
| `assets/img/` | 图片素材目录 | 换图时把新图放进来 |

`content.js` 内部按顺序分为 10 组：`site` → `categories` → `sections` → `hero` → `competitions` → `guides / articles` → `ranking` → `teams` → `search` → `footer`，每组开头都有注释说明。

---

## 三、常见更新：照着复制

### 1）新增一场竞赛

把下面这段复制到 `competitions: [` 后面（或任意两条 `{ ... },` 之间），改文字即可：

```js
{
  id: 'green-finance-2027',                 // 唯一英文 id，不能和别的赛事重复
  title: '全国大学生绿色金融创新挑战赛',
  organizer: '中国金融教育发展基金会',
  catKey: 'business',                       // 主赛道：business / math / code / art / practice / engineering / innovation
  categories: ['business', 'innovation'],   // 可被哪些赛道筛到
  mode: '线上线下',                          // 线上 / 线下 / 线上线下
  fee: 0,                                   // 0 = 免费；填数字表示报名费
  feeUnit: '队',                            // 可省略
  cover: 'assets/img/cover-fintech.jpg',    // 封面图（800×500 最佳）
  deadline: '2027-05-20',                   // 固定截止日期（当天 23:59:59 截止）
  opened: '2027-03-01',                     // 报名开始日期（可省略）
  heat: 8600,                               // 热度，“热门”排序用
  featured: true,                           // true = 出现在首页默认精选卡片
  order: 14,                                // “全部”排序，越小越靠前
  teamSize: '3–5 人',
  tags: ['绿色金融', 'ESG', '案例路演'],
  intro: '一句话到一段话的赛事简介，详情弹窗里显示。',
  highlights: ['亮点一', '亮点二', '亮点三'],
  awards: ['全国一等奖：证书 + 奖金', '全国二等奖：证书', '全国三等奖：证书'],
  schedule: [['报名启动', '即日起开放报名'], ['报名截止', '截止日 23:59'], ['全国总决赛', '次年 5 月']]
},
```

几个要点：

- **精选卡片**：首页默认只展示 `featured: true` 的赛事，建议保持 8 场左右；区块标题里的「精选 N 场」「查看全部 M 场」会自动跟着数量变化。
- **截止日期两种写法**（二选一，都写时优先 `deadline`）：
  - `deadline: '2027-05-20'` —— 固定日期，真实倒计时；过期后卡片自动显示「已截止」、按钮禁用，也不再出现在「近期截止提醒」里。
  - `deadlineInDays: 14` —— 从今天起第 14 天截止，适合常驻演示数据（官网正式内容建议用固定日期）。
- **报名开始日期**同理：`opened: '2027-03-01'` 或 `openedDaysAgo: 7`。
- **报名费**：`fee: 60, feeUnit: '队'` 会显示「报名费 ¥60/队」；`fee: 0` 显示「免费」。
- 想下架一场赛事：直接删掉它对应的整个 `{ ... },` 段即可。

### 2）新增一条快讯（首屏右上「热门赛事快讯」）

```js
{ tag: '报名', title: '绿色金融创新挑战赛报名通道开启', time: '1 小时前', comp: 'green-finance-2027' },
```

`comp` 填对应赛事的 `id`，点击快讯会滚动定位到那张赛事卡片；不填则点击无跳转。

### 3）发布一篇干货文章并显示在「商赛情报局」

第一步：在 `articles: {` 里新增一篇文章（键名 `green-guide` 是文章 id，英文小写）：

```js
green-guide: {
  tag: '备赛指南',
  tags: ['备赛指南', '绿色金融'],
  title: '绿色金融赛道的 4 个高分选题方向',
  author: '陈一诺',
  role: '保研规划师',
  date: '12.20',
  read: '0.8 万阅读',
  readTime: '5 分钟阅读',
  cover: 'assets/img/guide-plan.jpg',
  coverAlt: '封面图说明',
  excerpt: '大卡片上的一句话摘要（只有设为 feature 时才显示）。',
  lead: '正文开头的导语。',
  body: `
    <h3>小标题一</h3>
    <p>正文段落。</p>
    <h3>小标题二</h3>
    <ul><li><strong>要点：</strong>说明文字</li></ul>
  `,
  tip: '<strong>提醒：</strong>文末提示框内容。'
},
```

第二步：把它显示到首页——在 `guides` 里改：

```js
guides: {
  featureBadge: '编辑精选',
  feature: 'feature',                       // 左侧大卡片展示哪篇（填文章 id）
  list: ['green-guide', 'plan', 'postgrad'] // 右侧 3 篇小卡片（填文章 id，按顺序显示）
},
```

- 首页搜索会自动检索文章标题、标签、导语和作者，无需额外配置。
- 正文 `body` 支持：`<h3>` 小标题、`<p>` 段落、`<ul><li>` 列表、`<strong>` 加粗；其余文字直接写在标签里即可。

### 4）更新高校活跃度榜单

```js
{ name: '浙江大学', score: 91.2, trend: 2 },
```

- `score`：0–100 分，保留一位小数，同时决定进度条长度。
- `trend`：正数 = 上升（如 `2` 显示 ↑2），负数 = 下降（如 `-1` 显示 ↓1），`0` 显示 —。
- 名次按数组顺序自动编号，前 3 名自动带奖牌配色。

### 5）新增一条组队招募

```js
{ id: 't5', project: '绿色金融挑战赛 · 缺 1 位数据分析', needs: 'Excel / Python', size: '2/4 人', name: '吴同学', school: '浙江大学', avatar: '吴', color: 'blue' },
```

`color` 可选：`orange` / `blue` / `teal` / `pink`；`avatar` 是头像里显示的那个字。

### 6）修改首屏轮播

`hero.slides` 里每一项是一帧轮播：

```js
{
  compId: 'green-finance-2027',             // 对应赛事 id（报名 / 详情按钮会打开它）
  badge: '报名进行中',                       // 左上角小标签
  org: '中国金融教育发展基金会 · 主办',
  titleHtml: '全国大学生<br><em>绿色金融</em>创新挑战赛',  // <br> 换行，<em> 橙色高亮
  desc: '一句话介绍，建议 40 字以内。',
  meta: [
    { icon: 'pin', text: '线下总决赛' },
    { icon: 'users', text: '团队赛 3–5 人' },
    { icon: 'coin', text: '免报名费' }
  ],
  image: 'assets/img/banner-1.jpg',
  imageAlt: '图片说明',
  theme: 'cool',                            // 可省略；cool 为冷色调蒙版
  flip: false                               // 可省略；true 为图片水平翻转
},
```

- 可增删帧数，右下角 `01 / 03` 与指示点会自动适配。
- 切换速度改 `hero.autoplay`（毫秒）：`5600` = 5.6 秒；填 `0` 关闭自动播放。
- `meta` 的 `icon` 常用值：`pin` `users` `coin` `monitor` `medal` `layers` `rocket` `clock` `calendar` `trophy` `flame` `star` `check`。

### 7）修改页脚

- 商务合作邮箱：改 `footer.contactEmail`；合作项与法务提示里写 `{email}` 会自动替换成这个邮箱。
- 备案号：改 `footer.icp.text` / `footer.police.text`（`href` 是跳转链接）。
- 公众号二维码：把新图放进 `assets/img/`，再改 `footer.qrImage`。
- 合作项 `partners`：`action: 'publishModal'` 表示点击打开「发布竞赛」弹窗；其他项用 `toast` 写点击后的提示语。
- 快速导航 `quickLinks`：`href` 对应页面锚点 `#competitions` `#activities` `#insights` `#honor` `#community` `#home`。

### 8）修改区块标题 / 快捷入口赛道

- 各区块大标题、英文小标、说明文字：改 `sections`（如 `sections.competitions.title`）。
- 文案里的 `{featured}`（精选数）、`{total}`（赛事总数）、`{count}`（组队数）会自动替换，不用手改数字。
- 快捷入口：改 `categories` 数组即可（增删赛道、改名称）。`icon` 可用图标名见上；`cls` 建议沿用内置配色 `cat-engineering` / `cat-business` / `cat-math` / `cat-code` / `cat-art` / `cat-practice` / `cat-innovation`（新赛道可先用 `cat-all`）。新增赛道后，「发布竞赛」弹窗的赛道选项会自动同步。

---

## 四、字段速查（竞赛）

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `id` | ✅ | 唯一英文标识，用于快讯 / 轮播 / 搜索定位 |
| `title` | ✅ | 赛事名称 |
| `organizer` | ✅ | 主办方 |
| `catKey` | ✅ | 主赛道，取自 `categories` 的 `key` |
| `deadline` / `deadlineInDays` | ✅ | 截止日期，二选一 |
| `categories` | 推荐 | 可被哪些赛道筛到，如 `['business','innovation']` |
| `mode` | 推荐 | `线上` / `线下` / `线上线下` |
| `fee` / `feeUnit` | 推荐 | 报名费，`0` 为免费 |
| `featured` | 推荐 | 是否进首页默认精选卡片 |
| `order` | 推荐 | 「全部」排序，越小越靠前 |
| `heat` | 推荐 | 热度，用于「热门」排序与搜索推荐 |
| `cover` | 推荐 | 封面图路径 |
| `tags` `teamSize` `intro` `highlights` `awards` `schedule` | 可选 | 卡片标签、人数、详情弹窗内容 |

---

## 五、图片规范

- 全部放在 `assets/img/`，用 `'assets/img/文件名.jpg'` 引用（注意大小写与后缀一致）。
- 建议尺寸：
  - 赛事封面：800×500（3:2 略宽）
  - 轮播图：1600×900 左右（横图，主体居中偏右）
  - 干货大图：1100×640；干货小图：700×480
  - 公众号二维码：正方形，建议 400×400 以上
- 文件名用英文小写 + 连字符，例如 `cover-green-finance.jpg`，避免空格和中文。
- 图片放错或路径写错时，页面右下角会提示「有图片未能加载」，控制台会给出具体路径。

---

## 六、排序与展示规则

- **默认视图**：只显示 `featured: true` 的赛事，按 `order` 从小到大。
- **全部 / 最新 / 截止 / 热门**：
  - 全部：按 `order`
  - 最新：按报名开始日期（`opened` / `openedDaysAgo`）从新到旧
  - 截止：按截止时间从近到远
  - 热门：按 `heat` 从高到低
- **筛选 / 搜索 / 展开全部**时，在全部 13+ 场赛事中筛选，默认按热度排序。
- **近期截止提醒**：自动取未来 3 场最近截止的赛事，无需手工维护。
- **搜索**：自动覆盖所有竞赛（标题、主办方、赛道、标签、形式、简介）与所有文章（标题、标签、导语、作者）。
- **报名 / 发布竞赛 / 组队**：这些是页面交互产生的临时数据，刷新后恢复为 `content.js` 中的内容，不会写回文件。

---

## 七、内容自检与排错

页面加载时会自动检查 `content.js`，发现问题会在**右下角弹出提醒**，并在浏览器控制台（`F12` → Console）逐条列出，例如：

| 提醒内容 | 原因 | 处理 |
| --- | --- | --- |
| `内容文件 content.js 未能加载`（页面顶部红条） | 语法错误：缺逗号、引号未闭合、括号不配对 | 对照报错位置补齐符号，或先用 `content.template.js` 恢复 |
| `competitions 为空或拼写有误` | 字段名写错（如 `competitons`）或数组被清空 | 检查字段拼写与括号 |
| `catKey「xxx」不在 categories 中` | 赛道 key 拼错 | 改成 `categories` 里已有的 key |
| `deadline「xxx」无法识别` | 日期格式不对 | 写成 `'2027-05-20'` 这种 `YYYY-MM-DD` |
| `compId / comp「xxx」不在 competitions 中` | 快讯或轮播引用了不存在的赛事 id | 改成已有赛事 id，或先新增该赛事 |
| `guides.feature / guides.list 中的「xxx」不在 articles 中` | 引用了不存在的文章 id | 改成 `articles` 里的键名 |
| `id「xxx」重复` | 两条赛事用了同一个 id | 改成不同 id |
| `有图片未能加载` | 图片路径不存在 | 把图片放进 `assets/img/` 或修正路径 |

没有提醒 = 内容全部通过检查。

> 语法自查小技巧：改完后如果整页空白且顶部出现红条，多半是**上一行末尾少了逗号**或**多删了一个 `}` / `]`**。对比 `content.template.js` 的括号结构即可快速定位。

---

## 八、备份与重置

- **备份**：定期把 `content.js` 复制一份，改名为 `content.backup-日期.js`（不会被页面加载）。
- **重置为空白模板**：用 `content.template.js` 的全部内容覆盖 `content.js`，再填入自己的内容。
- **恢复默认示例内容**：用备份文件覆盖 `content.js`。

---

## 九、发布上线

整个文件夹（`index.html`、`content.js`、`script.js`、`styles.css`、`assets/`）就是完整站点：

- 本地预览：直接双击 `index.html`，无需服务器、无需安装任何依赖。
- 上线：把整个文件夹上传到任意静态托管（对象存储、CDN、Nginx、GitHub Pages、Vercel 等）即可。
- 后续更新：只替换服务器上的 `content.js`（有新图时同步上传到 `assets/img/`），无需改动其他文件。
