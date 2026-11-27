-- =====================================================================
-- Supabase · 校园三件套 —— 三张表建表 + 插数据 + RLS 匿名只读策略
-- 作者：王乐
-- 日期：2026-11-27
-- 用法：Supabase Dashboard → SQL Editor → 粘贴全部 → 点 Run
-- 注意：不要在已有同名表的项目里重复跑（会冲突）
-- =====================================================================

-- ── 表 1：wl_courses 课程表 ──
create table if not exists wl_courses (
  id        serial primary key,
  name      text not null,
  teacher   text,
  classroom text,
  weekday   smallint,          -- 1=周一 … 7=周日
  period    smallint,          -- 第几节课
  color     text default '#3d5a80',
  created_at timestamptz default now()
);

-- ── 表 2：wl_meals 食堂菜单 ──
create table if not exists wl_meals (
  id       serial primary key,
  name     text not null,
  canteen  text,
  price    numeric(6,2),
  spicy    smallint default 0, -- 0 不辣 / 1 微辣 / 2 中辣
  popular  boolean default false,
  created_at timestamptz default now()
);

-- ── 表 3：wl_spots 校园打卡 ──
create table if not exists wl_spots (
  id       serial primary key,
  name     text not null,
  type     text,
  location text,
  rating   numeric(3,2),
  note     text,
  created_at timestamptz default now()
);

-- ── RLS：开启并允许匿名读取（任何前端都能查） ──
alter table wl_courses enable row level security;
alter table wl_meals   enable row level security;
alter table wl_spots   enable row level security;

drop policy if exists "匿名可读 wl_courses" on wl_courses;
create policy "匿名可读 wl_courses" on wl_courses
  for select using (auth.role() = 'anon' or auth.role() = 'authenticated');

drop policy if exists "匿名可读 wl_meals" on wl_meals;
create policy "匿名可读 wl_meals" on wl_meals
  for select using (auth.role() = 'anon' or auth.role() = 'authenticated');

drop policy if exists "匿名可读 wl_spots" on wl_spots;
create policy "匿名可读 wl_spots" on wl_spots
  for select using (auth.role() = 'anon' or auth.role() = 'authenticated');

-- ── 插入 8 条中文数据（与前端 mock 一致） ──

-- wl_courses
insert into wl_courses (name, teacher, classroom, weekday, period, color) values
  ('高级网页设计',     '李明华', '教学楼A-301', 3, 2, '#3d5a80'),
  ('JavaScript 程序设计', '王晓芳', '实验楼B-205', 4, 1, '#e07a5f'),
  ('数据库原理',       '张伟',   '教学楼A-402', 1, 3, '#81b29a'),
  ('计算机网络',       '陈建国', '实验楼B-307', 5, 2, '#f2cc8f'),
  ('操作系统',         '赵志刚', '教学楼A-305', 2, 1, '#6a4c93'),
  ('数据结构',         '刘红梅', '实验楼B-103', 3, 4, '#1a936f'),
  ('软件测试',         '周海涛', '教学楼C-201', 4, 3, '#e56b6f'),
  ('项目实战',         '孙丽',   '创新楼-501',   5, 4, '#118ab2');

-- wl_meals
insert into wl_meals (name, canteen, price, spicy, popular) values
  ('红烧肉',   '一食堂 · 2 号窗口', 18.00, 0, true),
  ('宫保鸡丁', '二食堂 · 5 号窗口', 16.00, 1, true),
  ('麻婆豆腐', '一食堂 · 7 号窗口', 12.00, 2, true),
  ('兰州拉面', '三食堂 · 1 号窗口', 14.00, 1, true),
  ('糖醋排骨', '二食堂 · 3 号窗口', 20.00, 0, false),
  ('水煮鱼',   '一食堂 · 9 号窗口', 28.00, 2, true),
  ('清炒时蔬', '三食堂 · 4 号窗口',  8.00, 0, false),
  ('酸辣汤',   '二食堂 · 8 号窗口', 10.00, 2, false);

-- wl_spots
insert into wl_spots (name, type, location, rating, note) values
  ('图书馆三楼自习区', '学习', '图书馆 · 3F 东侧', 4.8, '人少安静，靠窗有阳光'),
  ('老操场看台',       '放松', '老操场 · 西看台',   4.3, '夏天傍晚吹风舒服'),
  ('咖啡陪你',         '美食', '北门出去 50 米',     4.5, '芝士蛋糕超好吃'),
  ('计算机学院机房',   '学习', '实验楼 B-205',       4.0, '免费电脑，有网'),
  ('樱花大道',         '打卡', '东门主干道',         4.9, '三月底盛开，必拍'),
  ('快递驿站',         '生活', '菜鸟驿站 · 南门',   3.8, '排队有时候久'),
  ('体育馆',           '运动', '体育馆 · 1F',       4.4, '羽毛球要提前约'),
  ('湖边长椅',         '放松', '明理湖 · 南岸',     4.7, '喂鸭子好去处');

-- ── 验证：三张表各应有 8 行 ──
select 'wl_courses' as tbl, count(*) from wl_courses
union all
select 'wl_meals',   count(*) from wl_meals
union all
select 'wl_spots',   count(*) from wl_spots;
