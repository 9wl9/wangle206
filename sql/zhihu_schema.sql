-- =====================================================================
-- Supabase · 知乎新闻 —— 三张表建表 + 插数据 + RLS 匿名只读策略
-- 作者：王乐
-- 日期：2026-11-27
-- 用途：前端原生 HTML/CSS/JS 取数练习
-- 用法：Supabase Dashboard → SQL Editor → 粘贴全部 → 点 Run
-- =====================================================================

-- ── 表 1：zhihu_categories 新闻分类 ──
create table if not exists zhihu_categories (
  id          serial primary key,
  name        text not null,
  icon        text,
  sort_order  integer default 0,
  created_at  timestamptz default now()
);

-- ── 表 2：zhihu_articles 新闻文章 ──
create table if not exists zhihu_articles (
  id            serial primary key,
  title         text not null,
  summary       text,
  cover_url     text,
  author        text,
  category_id   integer references zhihu_categories(id),
  like_count    integer default 0,
  comment_count integer default 0,
  publish_at    timestamptz default now(),
  created_at    timestamptz default now()
);

-- ── 表 3：zhihu_comments 文章评论 ──
create table if not exists zhihu_comments (
  id          serial primary key,
  article_id  integer references zhihu_articles(id),
  author      text,
  content     text not null,
  like_count  integer default 0,
  created_at  timestamptz default now()
);

-- ── RLS：开启并允许匿名读取（任何前端都能查） ──
alter table zhihu_categories enable row level security;
alter table zhihu_articles   enable row level security;
alter table zhihu_comments  enable row level security;

drop policy if exists "匿名可读 zhihu_categories" on zhihu_categories;
create policy "匿名可读 zhihu_categories" on zhihu_categories
  for select using (auth.role() = 'anon' or auth.role() = 'authenticated');

drop policy if exists "匿名可读 zhihu_articles" on zhihu_articles;
create policy "匿名可读 zhihu_articles" on zhihu_articles
  for select using (auth.role() = 'anon' or auth.role() = 'authenticated');

drop policy if exists "匿名可读 zhihu_comments" on zhihu_comments;
create policy "匿名可读 zhihu_comments" on zhihu_comments
  for select using (auth.role() = 'anon' or auth.role() = 'authenticated');

-- ── 插入 8 条分类 ──
insert into zhihu_categories (name, icon, sort_order) values
  ('科技', '💻', 1),
  ('财经', '💰', 2),
  ('娱乐', '🎬', 3),
  ('体育', '⚽', 4),
  ('社会', '📰', 5),
  ('游戏', '🎮', 6),
  ('美食', '🍜', 7),
  ('教育', '📚', 8);

-- ── 插入 8 条文章（category_id 对应上面的分类） ──
insert into zhihu_articles (title, summary, cover_url, author, category_id, like_count, comment_count, publish_at) values
  ('GPT-6 发布在即，国内大模型如何接招',
   'OpenAI 下一代模型预计下月发布，国内厂商加速追赶，从算力到应用层的差距正在被快速抹平。',
   'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=600',
   '科技观察家', 1, 3821, 523, now() - interval '2 hours'),
  ('A股三大指数集体收涨，北向资金净流入超百亿',
   '今日沪指站上 3400 点，创业板指大涨 2.3%，医药板块领涨，市场情绪明显回暖。',
   'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=600',
   '财经小王', 2, 2156, 318, now() - interval '4 hours'),
  ('某顶流疑似隐婚生子，粉丝炸锅工作室沉默',
   '狗仔拍到某知名男星与神秘女子带娃外出照片，评论区两极分化，工作室至今未回应。',
   'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600',
   '娱乐八姐', 3, 5678, 892, now() - interval '6 hours'),
  ('国足 2-1 逆转亚洲劲旅，球迷泪洒现场',
   '世预赛 12 强赛关键战，国足上半场落后连扳两球完成逆转，武磊第 87 分钟绝杀。',
   'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=600',
   '体育老炮', 4, 8932, 1205, now() - interval '8 hours'),
  ('社区团购模式再起波澜，头部平台被约谈',
   '市场监管总局对三家头部社区团购平台进行行政指导，要求明确定价机制、不得虚假宣传。',
   'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=600',
   '社会观察员', 5, 1023, 156, now() - interval '12 hours'),
  ('《黑神话：悟空》DLC 首曝截图，明年春季发售',
   '游戏科学公布首个剧情 DLC「大闹天宫」实机截图，新增 Boss 牛魔王，预计明年三月上线。',
   'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=600',
   '游戏宅阿萌', 6, 4521, 678, now() - interval '1 day'),
  ('地道的老北京炸酱面，在家也能做出店味',
   '老师傅教你正宗炸酱面做法：黄豆酱与甜面酱比例 3:1，必须用五花肉丁，葱姜蒜炝锅。',
   'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=600',
   '美食家老王', 7, 2876, 401, now() - interval '1 day'),
  ('985 毕业生分享考公经验：笔试 165 分的秘密',
   '作者三次国考省考经历，总结出行之有效的复习方法，附行测各模块答题技巧与时间分配表。',
   'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=600',
   '上岸上岸上岸', 8, 6723, 934, now() - interval '2 days');

-- ── 插入 8 条评论（article_id 对应上面的文章） ──
insert into zhihu_comments (article_id, author, content, like_count) values
  (1, '路人甲', '国内大模型应用层确实进步很快，但底层算力还是卡脖子。', 432),
  (2, '韭菜小王', '昨天刚割肉，今天就涨，A股专治各种不服。', 287),
  (3, '理智吃瓜', '虽然追星但也得有自己的生活，明星也是人。', 521),
  (4, '足球迷', '武磊最后那个头球太漂亮了！国足终于硬气一回！', 892),
  (5, '小区团长', '被约谈也好，之前确实有平台补贴太狠把小店挤死了。', 156),
  (6, '单机爱好者', '等了一年了！DLC 必入，希望能加更多 boss 战。', 678),
  (7, '厨房小白', '按这个方子做了，确实比我之前做的香多了！谢谢答主。', 401),
  (8, '备考中', '行测时间分配表太有用了，数量关系我也打算放弃了。', 934);

-- ── 验证：三张表各应有 8 行 ──
select 'zhihu_categories' as tbl, count(*) from zhihu_categories
union all
select 'zhihu_articles',    count(*) from zhihu_articles
union all
select 'zhihu_comments',    count(*) from zhihu_comments;
