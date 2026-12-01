-- ============================================================
-- 中华美食 · Supabase 建表脚本
-- 三张关联表：cuisines（菜系）→ dishes（菜品）→ reviews（评价）
-- 用法：打开 Supabase 项目 → 左侧 SQL Editor → 粘贴全部 → Run
-- 作者：王乐
-- ============================================================

-- ---------- 1. 建表 ----------
create table if not exists cuisines (
  id uuid primary key default gen_random_uuid(),
  name text not null,          -- 菜系名称
  region text not null,        -- 所属地区
  description text,            -- 菜系简介
  created_at timestamptz default now()
);

create table if not exists dishes (
  id uuid primary key default gen_random_uuid(),
  cuisine_id uuid references cuisines(id) on delete cascade,
  name text not null,          -- 菜名
  flavor text,                 -- 口味
  price numeric(8,2),          -- 价格（元）
  image_url text,              -- 图片地址
  created_at timestamptz default now()
);

create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  dish_id uuid references dishes(id) on delete cascade,
  author text not null,        -- 评价人
  rating int check (rating between 1 and 5),  -- 评分 1~5
  content text,                -- 评价内容
  created_at timestamptz default now()
);

-- ---------- 2. 插入数据：菜系 8 条 ----------
insert into cuisines (name, region, description) values
  ('川菜', '四川', '麻辣鲜香，一菜一格，百菜百味'),
  ('粤菜', '广东', '清而不淡，鲜而不俗，讲究原汁原味'),
  ('鲁菜', '山东', '咸鲜为主，火候精湛，孔府菜代表'),
  ('苏菜', '江苏', '清淡平和，刀工精细，松鼠鳜鱼闻名'),
  ('浙菜', '浙江', '清爽鲜嫩，西湖醋鱼、东坡肉皆出自此'),
  ('闽菜', '福建', '善制汤菜，佛跳墙是招牌'),
  ('湘菜', '湖南', '香辣浓郁，剁椒鱼头声名远播'),
  ('徽菜', '安徽', '重油重色，火腿炖甲鱼、臭鳜鱼见长');

-- ---------- 3. 插入数据：菜品 8 条（按菜系名关联） ----------
insert into dishes (cuisine_id, name, flavor, price)
select id, '麻婆豆腐', '麻辣', 28.00 from cuisines where name = '川菜'
union all select id, '白切鸡', '清淡鲜嫩', 58.00 from cuisines where name = '粤菜'
union all select id, '糖醋鲤鱼', '酸甜', 68.00 from cuisines where name = '鲁菜'
union all select id, '松鼠鳜鱼', '酸甜酥脆', 98.00 from cuisines where name = '苏菜'
union all select id, '西湖醋鱼', '酸甜鲜嫩', 78.00 from cuisines where name = '浙菜'
union all select id, '佛跳墙', '鲜香浓郁', 188.00 from cuisines where name = '闽菜'
union all select id, '剁椒鱼头', '香辣', 88.00 from cuisines where name = '湘菜'
union all select id, '臭鳜鱼', '咸鲜微辣', 108.00 from cuisines where name = '徽菜';

-- ---------- 4. 插入数据：评价 8 条（按菜名关联） ----------
insert into reviews (dish_id, author, rating, content)
select id, '老王', 5, '麻辣过瘾，下饭神器！' from dishes where name = '麻婆豆腐'
union all select id, '小陈', 4, '皮爽肉滑，蘸姜葱酱一绝。' from dishes where name = '白切鸡'
union all select id, '阿强', 4, '外酥里嫩，酸甜汁调得刚刚好。' from dishes where name = '糖醋鲤鱼'
union all select id, '丽丽', 5, '造型漂亮，刀工名不虚传。' from dishes where name = '松鼠鳜鱼'
union all select id, '大伟', 4, '鱼肉嫩滑，醋香很开胃。' from dishes where name = '西湖醋鱼'
union all select id, '美美', 5, '汤头浓郁，料足味正！' from dishes where name = '佛跳墙'
union all select id, '小刘', 4, '鱼头鲜嫩，辣得痛快。' from dishes where name = '剁椒鱼头'
union all select id, '老赵', 5, '闻着臭吃着香，越吃越上头。' from dishes where name = '臭鳜鱼';

-- ---------- 5. 开启 RLS + 匿名只读策略 ----------
alter table cuisines enable row level security;
alter table dishes enable row level security;
alter table reviews enable row level security;

-- 匿名角色（anon）可读；写入默认仅 service_role（service_role 绕过 RLS，无需额外授权）
create policy "cuisines_anon_select" on cuisines for select to anon using (true);
create policy "dishes_anon_select"   on dishes   for select to anon using (true);
create policy "reviews_anon_select"  on reviews  for select to anon using (true);

-- ---------- 6. 验证 ----------
-- 跑完下面三行应分别返回 8 行：
-- select * from cuisines;
-- select * from dishes;
-- select * from reviews;
