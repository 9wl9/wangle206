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
