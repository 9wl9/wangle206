-- 姓名：王乐 学号：24002120206 日期：2026-12-02
-- 由公开种子数据导出。在新的 SQLite 数据库中执行，不读取本机运行数据库。
-- 姓名：王乐 学号：24002120206 日期：2026-11-27
PRAGMA foreign_keys = ON;

-- 登录账号与会话
CREATE TABLE IF NOT EXISTS wang_users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL COLLATE NOCASE UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin','user')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS wang_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES wang_users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

-- 模板、素材和分类
CREATE TABLE IF NOT EXISTS wang_categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL DEFAULT 'template' CHECK(type IN ('template','asset','all'))
);

CREATE TABLE IF NOT EXISTS wang_templates (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL,
  alt TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL REFERENCES wang_categories(id) ON DELETE RESTRICT,
  category_label TEXT NOT NULL DEFAULT '',
  size TEXT NOT NULL DEFAULT '竖版 1080 × 1440',
  status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('published','draft')),
  metadata_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS wang_assets (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL REFERENCES wang_categories(id) ON DELETE RESTRICT,
  category_label TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL,
  alt TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);

-- 个人作品
CREATE TABLE IF NOT EXISTS wang_designs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES wang_users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '1024',
  category TEXT NOT NULL DEFAULT 'poster',
  width INTEGER NOT NULL CHECK(width BETWEEN 1 AND 4096),
  height INTEGER NOT NULL CHECK(height BETWEEN 1 AND 4096),
  canvas_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS wang_designs_owner ON wang_designs(user_id,updated_at DESC);

-- 站点留言和初始化版本
CREATE TABLE IF NOT EXISTS wang_messages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS wang_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- 账户设置
CREATE TABLE IF NOT EXISTS wang_account_teams (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES wang_users(id) ON DELETE CASCADE,
  name TEXT NOT NULL COLLATE NOCASE,
  created_at TEXT NOT NULL,
  UNIQUE (user_id, name)
);
CREATE INDEX IF NOT EXISTS wang_account_teams_owner ON wang_account_teams(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS wang_account_notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES wang_users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL,
  read_at TEXT
);
CREATE INDEX IF NOT EXISTS wang_account_notifications_owner ON wang_account_notifications(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS wang_account_rewards (
  user_id TEXT NOT NULL REFERENCES wang_users(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  colors_json TEXT NOT NULL,
  redeemed_at TEXT NOT NULL,
  PRIMARY KEY (user_id, code)
);
BEGIN;
INSERT OR IGNORE INTO wang_categories (id, name, description, type) VALUES ('poster', '活动海报', '活动海报分类', 'template');
INSERT OR IGNORE INTO wang_categories (id, name, description, type) VALUES ('social', '社交媒体', '社交媒体分类', 'template');
INSERT OR IGNORE INTO wang_categories (id, name, description, type) VALUES ('presentation', '演示文稿', '演示文稿分类', 'template');
INSERT OR IGNORE INTO wang_categories (id, name, description, type) VALUES ('document', '邀请函', '邀请函分类', 'template');
INSERT OR IGNORE INTO wang_categories (id, name, description, type) VALUES ('nature', '自然风景', '自然风景分类', 'asset');
INSERT OR IGNORE INTO wang_categories (id, name, description, type) VALUES ('texture', '纹理背景', '纹理背景分类', 'asset');
INSERT OR IGNORE INTO wang_categories (id, name, description, type) VALUES ('still-life', '静物摄影', '静物摄影分类', 'asset');
INSERT OR IGNORE INTO wang_categories (id, name, description, type) VALUES ('architecture', '建筑空间', '建筑空间分类', 'asset');
INSERT OR IGNORE INTO wang_categories (id, name, description, type) VALUES ('plant', '植物细节', '植物细节分类', 'asset');
INSERT OR IGNORE INTO wang_categories (id, name, description, type) VALUES ('abstract', '抽象色彩', '抽象色彩分类', 'asset');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('weekend-market', '周末自然市集', '把周末计划变成一张邀请', '1015', '山间步道与森林中的周末自然市集海报灵感', 'poster', '活动海报', '竖版 1080 × 1920', 'published', '{"badge":"户外活动 · 热门","kicker":"POSTER · 周末活动灵感","summary":"用山野步道与清新留白呈现周末市集。醒目的活动标题、日期和地点各自分区，方便快速替换，也让手机端浏览时一眼抓住活动重点。","guide":"先替换主视觉，再填入活动名称、日期、地点与报名方式。主标题建议控制在两行内，日期与地点保持高对比，方便在手机上快速读取。","use":"推荐用途：周末市集、户外音乐会、社区活动与自然主题展览。"}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('daily-notes', '慢下来的一天', '用一张封面收好日常', '1016', '宁静湖面与远山构成的生活图文模板预览', 'social', '社交媒体', '方形 1080 × 1080', 'published', '{"badge":"生活记录 · 清新","kicker":"SOCIAL · 日常记录灵感","summary":"以宁静湖景和柔和留白构成轻松的图文封面。适合放入一句短标题与一段日常记录，也能延展成连续发布的多页内容。","guide":"选择一张有安静空间的照片，标题尽量简短；正文可拆成三到五个小段落。保持每页一个重点，连续发布时沿用相同的色彩与标题位置。","use":"推荐用途：生活方式笔记、旅行记录、品牌日常与周末灵感分享。"}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('clear-proposal', '灵感提案封面', '把项目重点摆在第一页', '1019', '山峰与云层构成的清晰提案封面模板预览', 'presentation', '演示文稿', '宽屏 16:9', 'published', '{"badge":"商务表达 · 清晰","kicker":"PRESENTATION · 清晰表达","summary":"用开阔的山峰影像建立视觉焦点，并为项目名称、团队与日期留出清楚层级。","guide":"封面优先保留项目名称和一句核心结论，团队名称与日期作为辅助信息。","use":"推荐用途：品牌提案、项目复盘、季度计划与产品发布演示。"}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('warm-invite', '温柔相聚邀请函', '把重要的日子认真写下来', '1024', '适合聚会与庆祝活动的邀请函模板预览', 'document', '邀请函', '竖版 1080 × 1920', 'published', '{"badge":"特别时刻 · 相聚","kicker":"INVITATION · 相聚时刻","summary":"为活动主题、时间、地点和回复方式留出清晰位置，让邀请函既有仪式感，也方便阅读。","guide":"按顺序填写活动主题、日期时间、地点和回复方式。装饰元素不宜压过重要信息。","use":"推荐用途：生日聚会、婚礼派对、开幕活动与家庭庆祝。"}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('new-product', '新品主视觉', '让产品和灵感同时登场', '1025', '简约新品推广主视觉模板预览', 'poster', '商品海报', '方形 1080 × 1080', 'published', '{"badge":"新品上架 · 品牌","kicker":"PRODUCT · 新品发布","summary":"为产品图片留出醒目位置，以短标题和少量卖点突出新品特色。","guide":"选择背景干净、主体清楚的产品图。标题说明新品名称，再补充一到两个重要卖点。","use":"推荐用途：新品发布、电商活动、品牌上新与社交媒体推广。"}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('reading-notes', '把读过的书记下来', '整理摘录，也整理新的想法', '1026', '用于整理读书摘录与心得的笔记模板预览', 'document', '文档笔记', 'A4 竖版', 'published', '{"badge":"阅读记录 · 知识","kicker":"DOCUMENT · 阅读与记录","summary":"把书名、关键摘录、个人感受和下一步行动分成清楚区域。","guide":"每页只记录一个核心观点，摘录与个人想法分栏填写，并预留页码、书名和日期。","use":"推荐用途：读书笔记、课程摘要、知识卡片与学习记录。"}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('campus-recruit', '校园摄影社招新', '用镜头记录青春', '1018', '校园摄影社招新模板', 'poster', '活动海报', '竖版 1080 × 1920', 'published', '{"summary":"课程补充的招新海报模板。"}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('travel-diary', '旅行日记封面', '把风景写成故事', '1031', '旅行日记封面模板', 'social', '社交媒体', '方形 1080 × 1080', 'published', '{"summary":"课程补充的旅行记录模板。"}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('snowline-hiking-poster', '雪线徒步集合海报', '周末一起走向雪山', '1036', '雪山、青蓝天空与露营帐篷', 'poster', '活动海报', '竖版 1080 × 1920', 'published', '{"summary":"雪山远景和冷蓝色标题区形成清楚层次，适合户外社团在手机上发布集合信息。","guide":"填上路线名称、出发时间和集合地点，把难度、装备及报名方式加在次级文案区。","use":"徒步招募、户外社团活动、周末露营集合公告。","design":{"style":"bottom","accent":"#e5f5fe","ink":"#183b53"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('evening-commute-note', '日落通勤图文封面', '收一束下班路上的光', '1026', '夕阳照亮向远处延伸的铁轨', 'social', '社交媒体', '竖版 1080 × 1350', 'published', '{"summary":"从铁轨与夕阳提取金橙色，制作一条日常图文内容的首图。","guide":"将标题缩成一句话，副标题补上地点或拍摄日期，正文图片沿用相同暖色调。","use":"生活笔记、城市散步记录、个人摄影账号首图。","design":{"style":"top","accent":"#7c351d","ink":"#fff5e8"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('architecture-concept-deck', '空间概念方案封面', '用一张图说明设计方向', '1031', '仰角拍摄的建筑立面与竖向线条', 'presentation', '演示文稿', '横版 1920 × 1080', 'published', '{"summary":"以建筑立面的消失点构图，给空间设计题目与署名留出清楚的横版信息区。","guide":"填写项目名、汇报人和日期；后续内容按调研、概念、方案三部分展开。","use":"空间设计课程汇报、场地改造提案、建筑概念展示。","design":{"style":"top","accent":"#303b49","ink":"#f7f8fb"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('woodland-wedding-card', '林间婚礼邀请函', '与你相约在夕光里', '1037', '日光穿过林间树影', 'document', '邀请函', '竖版 1080 × 1920', 'published', '{"summary":"树影和暖光搭配米色信息区，保留婚礼主题、时间和地址的位置。","guide":"替换新人姓名、仪式日期与场地，补上到达路线或回复方式，确认信息后导出。","use":"户外婚礼邀请、亲友聚餐通知、纪念日电子卡。","design":{"style":"bottom","accent":"#f9efd9","ink":"#503c26"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('misty-valley-landscape', '山谷晨雾摄影集', '沿着雾的边缘出发', '1006', '薄雾覆盖的山野与岩地', 'nature', '自然风景', '横版 1920 × 1080', 'published', '{"summary":"晨雾把近景和远山分成不同明暗层次，适合自然照片集的横版封面。","guide":"添加拍摄地点、日期和摄影者姓名，文字保持简短，让雾带完整展示。","use":"风光作品集、户外观察相册、远足路线说明。","design":{"style":"bottom","accent":"#e7e9e0","ink":"#334338"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('deep-water-texture-card', '蓝灰水波背景卡', '把光留在起伏之间', '1038', '蓝灰水面细密的波纹与反光', 'texture', '纹理背景', '方形 1080 × 1080', 'published', '{"summary":"保留水面重复波纹作为纹理，适合低饱和色调的作品封面。","guide":"使用两行以内标题，再用深色文案区确保文字与密集纹理分开。","use":"纹理研究、音乐封面、冷色品牌内容配图。","design":{"style":"bottom","accent":"#243a4e","ink":"#eff6f8"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('filter-coffee-stilllife', '滤杯静物练习卡', '记录器具的形与光', '1060', '自然光下的滤杯与玻璃咖啡壶', 'still-life', '静物摄影', '竖版 1080 × 1350', 'published', '{"summary":"手冲器具在明暗之间形成静物层次，配合暖色信息区记录拍摄练习。","guide":"填写器具名称、拍摄日期与用光方向，副标题只保留一项最值得复现的设置。","use":"器物摄影片头、课堂用光笔记、器具展示。","design":{"style":"bottom","accent":"#e9d6c7","ink":"#3f2b25"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('facade-lines-architecture', '城市立面线条图集', '仰望一座建筑的轮廓', '1031', '灰色建筑玻璃立面与向上的几何线条', 'architecture', '建筑空间', '竖版 1080 × 1350', 'published', '{"summary":"竖向线条强化立面透视，适合介绍一个建筑案例或城市观察练习。","guide":"添加建筑名称、城市和观察角度；主图尽量保留线条汇合处。","use":"建筑案例卡、设计调研、城市摄影系列封面。","design":{"style":"bottom","accent":"#e6ebf2","ink":"#27354e"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('woodland-botany-journal', '林间叶影记录卡', '追踪光线在枝叶间的变化', '1037', '阳光照亮森林中的枝叶和树影', 'plant', '植物细节', '竖版 1080 × 1350', 'published', '{"summary":"林间逆光突出枝叶轮廓，适合记录叶片、树冠与光线的关系。","guide":"填写观察地点和日期，再补一项所见特征，如叶影分布、树冠高度或颜色变化。","use":"森林观察、植物摄影习作、校园植物活动。","design":{"style":"bottom","accent":"#e1edce","ink":"#2d4727"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('blue-orbit-color-study', '湛蓝光轨配色卡', '为运动感设计一组冷色', '1042', '蓝色旋转光轨形成同心弧线', 'abstract', '抽象色彩', '方形 1080 × 1080', 'published', '{"summary":"蓝色光轨提取出明亮线条与深色空间，适合实验性封面与版式练习。","guide":"用浅色标出主题，只保留一组冷色强调，让弧线保持可辨识。","use":"抽象作品封面、运动主题配色、视觉效果练习。","design":{"style":"bottom","accent":"#211950","ink":"#f4f1ff"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('long-exposure-exhibition', '长曝光摄影展海报', '一束光的终点是一张照片', '1042', '深蓝光轨环绕人物剪影', 'poster', '活动海报', '竖版 1080 × 1920', 'published', '{"summary":"旋转蓝色光轨作为海报主视觉，深色标题条容纳展览名称和展期。","guide":"将主标题改为展览名，补充展期、场馆和开放时段，留出足够的暗部让光轨完整呈现。","use":"摄影展、校园艺术节、夜间影像交流活动。","design":{"style":"top","accent":"#231d4c","ink":"#fdf4ff"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('paddleboard-diary-cover', '湖上小记封面', '把一段慢旅行带回家', '1011', '皮划艇驶向蓝色湖面与森林', 'social', '社交媒体', '方形 1080 × 1080', 'published', '{"summary":"湖面蓝绿与方形裁切适合相册首图，文案位为旅行主题留出空间。","guide":"填入目的地和天数，保留船只或人物作为照片焦点；后续相册可沿用同样的标题颜色。","use":"周末旅行图文、露营相册、湖畔路线分享。","design":{"style":"bottom","accent":"#d4f1f2","ink":"#123c49"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('watershed-project-deck', '绿色行动阶段汇报', '让行动进度看得见', '1039', '瀑布沿翠绿山谷落入河流', 'presentation', '演示文稿', '横版 1920 × 1080', 'published', '{"summary":"水流与绿色山谷为环保实践汇报提供照片封面，浅绿标题区衔接项目名称。","guide":"先写清项目阶段，再添团队名称和日期，正文展示目标、本期行动与下一步。","use":"环保社团复盘、志愿实践汇报、绿色行动项目封面。","design":{"style":"bottom","accent":"#ecf6e2","ink":"#28452c"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('castle-reading-event-invite', '古堡故事读书会邀请', '带一本书来交换故事', '1040', '林地山坡上的古堡与远山', 'document', '邀请函', '竖版 1080 × 1920', 'published', '{"summary":"古堡照片营造古典阅读氛围，正文可进一步补充书目与参与方式。","guide":"在标题下标出本期书目，写清日期、场地和入场要求，并留一行组织者联系方式。","use":"读书会邀请、校园社团交流、主题阅读沙龙。","design":{"style":"top","accent":"#e0ecdf","ink":"#273e32"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('ocean-cliff-route-card', '悬崖海岸路线卡', '海风吹过山脊', '1018', '云雾下绿地悬崖通向远处', 'nature', '自然风景', '竖版 1080 × 1350', 'published', '{"summary":"岩壁与斜向山脊提供清楚的照片动线，适合展示一段海岸旅行路线。","guide":"换上路线标题，副标题注明行程长度或观察目标，必要提醒可另加一行。","use":"海岸游攻略、自然教育路线、摄影地图配图。","design":{"style":"top","accent":"#28433e","ink":"#f2f9e7"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('dry-wood-texture-card', '秋野枯枝纹理页', '拾取干燥季节的线条', '1028', '逆光田野中的枯枝轮廓', 'texture', '纹理背景', '竖版 1080 × 1350', 'published', '{"summary":"淡褐背景与枯枝线条形成自然纹理，适合素材收集与氛围板。","guide":"标题可以填写素材系列名，把季节、拍摄环境和关键词放到副标题。","use":"自然纹理图册、秋季创作板、手作主题背景。","design":{"style":"top","accent":"#f1e3ce","ink":"#4b3224"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('berry-macro-study', '莓果近摄观察页', '从色彩和颗粒看细节', '1080', '草莓表面颗粒和红色果实近景', 'still-life', '静物摄影', '方形 1080 × 1080', 'published', '{"summary":"以草莓的颜色、种籽和密集排列为观察点，适合一页近摄习作。","guide":"写清拍摄对象和观察点，再记录一项构图调整，例如对齐色块或改变裁切范围。","use":"近摄习作、食物摄影作品集、质感观察记录。","design":{"style":"top","accent":"#72233d","ink":"#fff0f5"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('interior-symmetry-study', '室内轴线观察页', '从中轴读懂空间组织', '1033', '室内中轴通道及两侧对称建筑空间', 'architecture', '建筑空间', '横版 1920 × 1080', 'published', '{"summary":"对称室内照片突出通行方向和空间层次，建议配一行观察结论。","guide":"填写场所类型与观察日期，结论聚焦轴线、灯光或人流中的一个因素。","use":"室内设计分析、改造前调研、建筑空间摄影。","design":{"style":"band","accent":"#203b43","ink":"#ebf9f5"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('streamside-vegetation-board', '溪边绿植色样卡', '把水边的绿做成一组色样', '1039', '水流旁密布的山谷植被', 'plant', '植物细节', '方形 1080 × 1080', 'published', '{"summary":"用溪边植被的明暗差异展示绿色配色，小标题可填写观察对象或色样名称。","guide":"从图片选出深绿、亮绿和相近的中间色，在编辑器添加色块并标注色名。","use":"植物色彩观察、配色样本、生态手账封面。","design":{"style":"band","accent":"#30583d","ink":"#f4ffef"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('sunset-contrast-palette', '暖橙与石褐色卡', '在冷暖之间拉开层次', '1016', '光线照亮山体的暖橙与深褐色块', 'abstract', '抽象色彩', '横版 1920 × 1080', 'published', '{"summary":"用日落中的山体抽取暖橙主色和石褐辅色，适合做色彩主题展示。","guide":"给两至三个主色命名，把最亮的暖橙留给需要强调的短句或色块。","use":"配色方案展示、秋日创意横幅、色彩观察练习。","design":{"style":"top","accent":"#f8e0c3","ink":"#602b23"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('coffee-tasting-poster', '咖啡风味分享会', '尝一尝，也聊一聊', '1060', '暖光中的手冲滤杯与分享壶', 'poster', '活动海报', '竖版 1080 × 1350', 'published', '{"summary":"暖棕色和桌面器具带来小型活动的亲切感，文案区适合写主题与短说明。","guide":"先填写分享会日期及店名，再列两三项豆种或环节，底部放报名方式。","use":"咖啡品鉴、店铺开放日、校园兴趣小组活动。","design":{"style":"band","accent":"#f6e6d8","ink":"#4b271a"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('berry-recipe-card', '莓果食谱卡片', '今天的甜点有一点红', '1080', '铺满画面的新鲜红色草莓', 'social', '社交媒体', '方形 1080 × 1080', 'published', '{"summary":"以草莓近景作主图，浅粉文字区适合分享一道时令甜点或饮品。","guide":"把题目换成食谱名，副标题添加准备时间或份量；完整原料和做法放后续卡片。","use":"社交媒体食谱、烘焙记录、时令水果推介。","design":{"style":"band","accent":"#fde4ed","ink":"#681934"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('cloud-science-talk', '气象课堂科普封面', '读懂云层里的天气线索', '1019', '深色海面上方层层翻涌的云', 'presentation', '演示文稿', '横版 1920 × 1080', 'published', '{"summary":"风暴云与光线形成醒目反差，适合引出云层观察或天气变化的科普问题。","guide":"把副标题改为一个可解答的问题，正文页依次放现象照片、观察记录和结论。","use":"自然科学课堂、校园科普讲座、研究学习展示。","design":{"style":"band","accent":"#17374b","ink":"#effbff"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('hand-brew-workshop-invite', '手冲体验课邀请函', '从一只滤杯开始', '1060', '咖啡桌上的滤杯与器具', 'document', '邀请函', '竖版 1080 × 1350', 'published', '{"summary":"以暖棕色和冲煮工具形成轻松风格，适合小班工作坊的预约邀请。","guide":"填写每场开始时间、人数上限和场地；若需自备器材，在副标题或补充文字中注明。","use":"体验课程、社团教学、预约制工作坊邀请。","design":{"style":"band","accent":"#e9dbcd","ink":"#35271e"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('forest-stream-view', '雾林溪谷观察卡', '顺水记录自然变化', '1044', '岩石溪流、雾气和两岸森林', 'nature', '自然风景', '方形 1080 × 1080', 'published', '{"summary":"雾气、岩石和水流组成三层景深，提供溪谷观测活动的照片背景。","guide":"填入观察地点与日期，选择一种要记录的现象，如水面变化或河岸植物。","use":"自然观察卡片、森林研学相册、沿溪游记。","design":{"style":"band","accent":"#e0eee9","ink":"#1a4748"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('cloud-layer-texture-cover', '浅蓝云层留白页', '给色彩留一点空间', '1056', '蓝天与层层铺展的浅色云', 'texture', '纹理背景', '横版 1920 × 1080', 'published', '{"summary":"稀疏云层为清爽版式提供浅纹理，可用作主题横幅或资料封面。","guide":"先定主题词，再将文字集中排在一块浅蓝底色上，避免把文字分散到各朵云旁。","use":"清爽风格背景横幅、照片书封面、校园资讯图。","design":{"style":"band","accent":"#e7f3fd","ink":"#254565"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('coffee-counter-editorial', '吧台器物图册', '日常物件也能拍出秩序', '1060', '吧台上的手冲滤杯与桌面器具', 'still-life', '静物摄影', '横版 1920 × 1080', 'published', '{"summary":"使用横向台面组合器具照片，适合静物系列的首图或场景介绍。","guide":"将标题换成器物系列，副标题写上拍摄环境或主题，保留台面左右的留白。","use":"器物摄影图册、咖啡店展示、生活方式照片集。","design":{"style":"band","accent":"#4c352e","ink":"#fff3e4"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('hilltop-heritage-architecture', '山顶古堡建筑档案', '在地形里读见历史', '1040', '远景中的林间古堡建筑', 'architecture', '建筑空间', '横版 1920 × 1080', 'published', '{"summary":"古堡照片同时呈现体量和周围地形，为历史建筑小档案保留文案空间。","guide":"填入建筑名称、所处位置和参观时间。需要补充历史信息时，先核对可靠资料。","use":"古建筑摄影记录、文旅导览、课堂建筑案例封面。","design":{"style":"top","accent":"#e8e6d6","ink":"#3c4637"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('meadow-grass-field-note', '草地季节观察笔记', '看一看草叶长到了哪里', '1012', '人物身旁的柔光草地和草叶', 'plant', '植物细节', '竖版 1080 × 1920', 'published', '{"summary":"草丛近地视角适合呈现一段季节记录，带有便于改写的观察题目。","guide":"填写观察日期、天气和草地位置，每次选一处固定视角方便前后照片比较。","use":"校园自然笔记、草地观察打卡、季节摄影报告。","design":{"style":"top","accent":"#efeccf","ink":"#444924"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('waterline-muted-palette', '水面微光抽象封面', '让灰蓝过渡到深海蓝', '1038', '水波在暗色画面上反射细碎蓝光', 'abstract', '抽象色彩', '竖版 1080 × 1350', 'published', '{"summary":"水面的冷色和微光形成规律变化，适合低调的抽象画面或音乐作品封面。","guide":"使用简短标题和小号说明，沿用图中的灰蓝、深蓝与冷白三类色彩。","use":"实验音乐封面、冷色海报、配色练习相册。","design":{"style":"band","accent":"#cfdeed","ink":"#1f3850"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('demo-coffee-workshop', '社区手冲体验活动海报', '跟邻居一起冲一杯咖啡', '1060', '手冲壶将水倒入玻璃滤杯中的咖啡粉', 'poster', '活动海报', '竖版 1080 × 1920', 'published', '{"summary":"以手冲咖啡实景作背景，在暖棕色信息区展示体验活动。","guide":"替换活动名称、日期和集合地点，在报名信息里注明人数上限。","use":"社区活动、社团手作体验、咖啡入门课程。","design":{"style":"bottom","accent":"#4a3024","ink":"#fff1df"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('demo-cloud-travel-cover', '云端旅行图文封面', '把倒映在水面的天空留住', '1056', '蓝天与大朵白云倒映在平静的水面上', 'social', '社交媒体', '竖版 1080 × 1350', 'published', '{"summary":"利用水天相映的背景和浅蓝色标题区，突出旅行主题。","guide":"将标题替换为目的地或游记主题，在副标题补上日期和路线。","use":"旅行笔记、自然观察图文、个人摄影分享。","design":{"style":"top","accent":"#e6f0fa","ink":"#173e65"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_templates (id, title, subtitle, image, alt, category, category_label, size, status, metadata_json, updated_at) VALUES ('demo-forest-water-study', '森林水系研究汇报封面', '记录从瀑布到河谷的变化', '1039', '瀑布从林间崖壁冲入绿意浓密的山谷', 'presentation', '演示文稿', '横版 1920 × 1080', 'published', '{"summary":"用森林瀑布作主图，深绿色标题区可放置小组研究主题。","guide":"填写课题名称、成员和汇报日期，其余页面可按观察方法、发现和结论组织。","use":"地理课程展示、生态观察、小组调研汇报。","design":{"style":"bottom","accent":"#173e34","ink":"#f3fff1"}}', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_assets (id, name, category, category_label, image, alt, updated_at) VALUES ('asset-1', '山间晨光', 'nature', '自然风景', '1035', '层叠山峦与自然风景素材', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_assets (id, name, category, category_label, image, alt, updated_at) VALUES ('asset-2', '手作纸感', 'texture', '纹理背景', '1028', '自然纸张颗粒感纹理素材', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_assets (id, name, category, category_label, image, alt, updated_at) VALUES ('asset-3', '午后工作桌', 'still-life', '静物摄影', '1060', '桌面物件与自然光影的静物摄影素材', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_assets (id, name, category, category_label, image, alt, updated_at) VALUES ('asset-4', '城市几何', 'architecture', '建筑空间', '1012', '城市建筑立面与几何线条素材', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_assets (id, name, category, category_label, image, alt, updated_at) VALUES ('asset-5', '窗边绿意', 'plant', '植物细节', '1056', '枝叶与柔和日光构成的植物素材', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_assets (id, name, category, category_label, image, alt, updated_at) VALUES ('asset-6', '流动色彩', 'abstract', '抽象色彩', '1033', '冷暖交织的抽象色彩与光影素材', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_assets (id, name, category, category_label, image, alt, updated_at) VALUES ('asset-7', '湖畔远山', 'nature', '自然风景', '1011', '湖泊和远山的自然风景素材', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_assets (id, name, category, category_label, image, alt, updated_at) VALUES ('asset-8', '器物与留白', 'still-life', '静物摄影', '1080', '简洁构图的日常器物静物素材', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_assets (id, name, category, category_label, image, alt, updated_at) VALUES ('demo-valley-sunrise-photo', '山谷日出实景', 'nature', '自然风景', '1037', '金色日光从山脊透出，照亮近处的树梢', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_assets (id, name, category, category_label, image, alt, updated_at) VALUES ('demo-blue-star-trails', '环形星轨背景', 'abstract', '抽象色彩', '1042', '蓝白环形星轨围绕夜空下的人物剪影', '2026-12-02T00:00:00.000Z');
INSERT OR IGNORE INTO wang_meta (key, value) VALUES ('seed_version', '3');
COMMIT;
