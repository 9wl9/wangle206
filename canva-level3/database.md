# SQLite数据库与初始化文档

姓名：王乐　学号：24002120206　更新日期：2026-12-13

对应实现：`backend/schema.sql`、`backend/seed.js`、`backend/models/database.js`。本版选择指导书路径A，使用真实Node.js接口和SQLite持久化，不把本地JSON文件当作运行数据库。

## 环境和执行顺序

1. 使用 Node.js 24 及以上版本，在项目根目录执行 `npm start`，无需 `npm install`。
2. `backend/config.js` 先读取 `backend/.env`，再读根目录 `.env`；已有进程环境变量优先，同名非空配置不重复覆盖。
3. 数据库默认位于 `backend/data/wang-canva.sqlite`。可使用 `WANG_DB_PATH` 指定其他位置，建议填写绝对路径。程序自动创建其父目录。
4. 打开SQLite后设置WAL模式和5000毫秒忙等待，执行 `backend/schema.sql`。SQL中的 `PRAGMA foreign_keys=ON` 开启外键。
5. `backend/seed.js` 在事务内根据 `wang_meta.seed_version` 按版本导入。版本 1 初始化原有数据，版本 2 补充 30 个模板，版本 3 追加 3 个示例模板和 2 项素材。已导入的版本不重复运行，已有模板、账号和作品不会被覆盖。
6. 用户在注册界面创建；空数据库的第一个用户被赋予管理员角色，此后均为普通用户。账号密码、会话和作品不写死在种子脚本中。

仅修改 `backend/seed-data/*.json` 不会覆盖已初始化的数据库。日常修改应通过后台CRUD接口完成；若要验证全新初始化，可另指定一个新的 `WANG_DB_PATH`，保留旧数据库以便恢复。

8206 服务版使用服务器会话。登录设置 HttpOnly、SameSite=Lax、Path=/ 的会话 Cookie，HTML 导航按 Cookie 验证，接口同时支持 Bearer。退出撤销会话并清除 Cookie。直接打开 HTML 时，本地账号和作品使用浏览器存储，与服务端 SQLite 分开保存。

## 实体和关联

| 表 | 主键与关键字段 | 用途与约束 |
|---|---|---|
| `wang_users` | `id`；`username/name/password_hash/password_salt/role/created_at` | 用户名唯一，角色仅admin/user；不存明文密码 |
| `wang_sessions` | `token_hash`；`user_id/expires_at/created_at` | 关联用户；删除用户级联删除会话；过期时间为毫秒时间戳 |
| `wang_categories` | `id`；`name/description/type` | 类型template/asset/all；被内容引用时限制删除 |
| `wang_templates` | `id`；`title/subtitle/image/alt/category/category_label/size/status/metadata_json/updated_at` | category关联分类；状态published/draft；元数据存JSON文本 |
| `wang_assets` | `id`；`name/category/category_label/image/alt` | 素材关联分类；图片引用本地编号 |
| `wang_designs` | `id`；`user_id/title/subtitle/image/category/width/height/canvas_json/created_at/updated_at` | 属于当前用户；删除用户级联删作品；宽高1–4096；按用户与更新时间索引 |
| `wang_messages` | `id`；`name/email/content/created_at` | 联系表单的持久化留言，不发送外部邮件 |
| `wang_meta` | `key`；`value` | 记录种子版本，防止重复初始化 |
| `wang_account_teams` | `id`；`user_id/name/created_at` | 每个账号维护自己的团队，同一账号的团队名称唯一 |
| `wang_account_notifications` | `id`；`user_id/title/message/created_at/read_at` | 保存创建团队和成功兑换的通知，空 `read_at` 表示未读 |
| `wang_account_rewards` | `user_id/code`；`name/colors_json/redeemed_at` | 记录当前账号领取的配色权益，按账号和兑换码去重 |

`wang_designs.category`是设计对象的分类文字，不是分类表外键；模板和素材的分类才具有外键约束。SQLite列为TEXT/INTEGER，应用层进一步校验字符串长度、邮箱、图像编号、枚举和JSON对象。

关系为：一个用户对应多个会话和作品；一个分类对应多条模板或素材。模板/素材共享的公开内容由管理员管理，个人设计由其所有者访问，不能通过修改URL读取他人设计。

## 建表SQL

以下是基础业务表。完整定义及新增账户设置表见 `backend/schema.sql`，应用启动时自动为现有数据库补表。独立导入可使用 `backend/database-export.sql`。

```sql
-- 姓名：王乐 学号：24002120206 日期：2026-11-27
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS wang_users (id TEXT PRIMARY KEY, username TEXT NOT NULL COLLATE NOCASE UNIQUE, name TEXT NOT NULL, password_hash TEXT NOT NULL, password_salt TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('admin','user')), created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS wang_sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES wang_users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS wang_categories (id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', type TEXT NOT NULL DEFAULT 'template' CHECK(type IN ('template','asset','all')));
CREATE TABLE IF NOT EXISTS wang_templates (id TEXT PRIMARY KEY, title TEXT NOT NULL, subtitle TEXT NOT NULL DEFAULT '', image TEXT NOT NULL, alt TEXT NOT NULL DEFAULT '', category TEXT NOT NULL REFERENCES wang_categories(id) ON DELETE RESTRICT, category_label TEXT NOT NULL DEFAULT '', size TEXT NOT NULL DEFAULT '竖版 1080 × 1440', status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('published','draft')), metadata_json TEXT NOT NULL DEFAULT '{}', updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS wang_assets (id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL REFERENCES wang_categories(id) ON DELETE RESTRICT, category_label TEXT NOT NULL DEFAULT '', image TEXT NOT NULL, alt TEXT NOT NULL DEFAULT '', updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS wang_designs (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES wang_users(id) ON DELETE CASCADE, title TEXT NOT NULL, subtitle TEXT NOT NULL DEFAULT '', image TEXT NOT NULL DEFAULT '1024', category TEXT NOT NULL DEFAULT 'poster', width INTEGER NOT NULL CHECK(width BETWEEN 1 AND 4096), height INTEGER NOT NULL CHECK(height BETWEEN 1 AND 4096), canvas_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS wang_designs_owner ON wang_designs(user_id,updated_at DESC);
CREATE TABLE IF NOT EXISTS wang_messages (id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, content TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS wang_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
```

## 初始测试数据

| 实体 | 全新初始化数量 | 来源 |
|---|---:|---|
| 分类 | 10 | 模板4类和素材6类去重生成 |
| 模板 | 41 | 初始 8 条、扩充 30 条、仪表盘示例 3 条 |
| 素材 | 10 | 初始 8 条、仪表盘示例 2 条 |
| 初始化标记 | 1 | `seed_version=3` |
| 用户、会话、设计、留言 | 0 | 随注册、登录、保存和留言实际创建 |

`backend/seed-data/templates.json` 包含首批 8 条记录。`backend/models/catalog.js` 负责按发布状态和修改时间查询，首页只读取展示字段。

原有模板 ID 为 `weekend-market`、`daily-notes`、`clear-proposal`、`warm-invite`、`new-product`、`reading-notes`、`campus-recruit`、`travel-diary`。扩充模板为 `poster/social/presentation/document/nature/texture/still-life/architecture/plant/abstract` 各增 3 条，后六类同时用于素材库筛选。已被管理员删除的分类不会因升级而恢复。

`image`保存编号，如`1018`，实际文件为 `images/photo-1018.jpg`。新内容写入时服务器检查本地文件存在，数据库不保存外部图片下载链接。

可在SQLite工具中执行以下只读查询，或使用后台统计接口核对数量。数值会随CRUD和测试操作改变，不应把初始数量当作永久统计数据。

```sql
SELECT 'templates' AS entity, COUNT(*) AS total FROM wang_templates
UNION ALL SELECT 'assets', COUNT(*) FROM wang_assets
UNION ALL SELECT 'categories', COUNT(*) FROM wang_categories;

SELECT t.id, t.title, c.name AS category_name
FROM wang_templates AS t
JOIN wang_categories AS c ON c.id=t.category
ORDER BY t.rowid;

SELECT id, username, name, role, created_at FROM wang_users;
SELECT id, user_id, title, width, height, updated_at FROM wang_designs;
```

## 身份与隐私数据

- 注册时生成16字节随机盐，scrypt派生64字节密码哈希，以十六进制文本存储。接口只返回用户的 `id/username/name/role`。
- 每次登录生成32字节随机Bearer凭证；SQLite仅存其SHA-256哈希，凭证默认有效7天。创建新会话时清理已过期记录。
- 退出登录删除当前凭证对应的会话。前端只清除本机token不会撤销其他设备上仍有效的会话。
- 管理操作经服务器校验管理员角色。设计按 `user_id` 查询和写入，客户端不能指定其他所有者。
- 业务INSERT/UPDATE/查询参数使用绑定占位符，实体表名来自服务端固定映射，不把用户传入的任意表名拼进SQL。
- 静态资源路由不允许读取 `backend/`、`.env` 或 `server.js`。数据库文件及WAL/SHM日志加入 `.gitignore`，不随公开源码包上传。

## 备份与重建

`backend/database-export.sql` 包含完整表结构和 57 行公开数据，可向新的 SQLite 数据库执行。用 SQLite 命令行时，在项目根目录运行 `sqlite3 demo.sqlite ".read backend/database-export.sql"`，再设置 `WANG_DB_PATH` 为新数据库的绝对路径并启动。也可直接启动项目，让程序通过 `schema.sql` 和 `seed.js` 创建同样的初始目录。运行 `node backend/export-database.js` 可从公开种子重新生成 SQL。

SQLite 导出中的用户、会话、作品和留言表等待运行时创建数据。验收这些表时，在新的测试数据库完成注册、登录、保存作品和留言，分别核对四张表的新增记录。示例账号 `course_demo`、展示名“课堂测试”、作品名“摄影社测试作品”，留言填“测试模板分类”。口令由测试者临时自定，查看记录时勿查询或截图密码哈希与会话令牌。

先停止服务器并确认没有写入，再备份整个 `backend/data/` 目录，连同仍存在的 `-wal`、`-shm` 文件一并保存。使用外部 `WANG_DB_PATH` 时备份对应目录。不得在写入进行中只复制一个 `.sqlite` 文件而遗漏WAL记录。

恢复时停止服务器，保留现有数据副本，再还原同一数据库及其配套日志文件，使用原路径启动。验证用户、作品、后台数量和登录状态；token可能按其原过期时间失效。

重建空白演示环境可使用一个新的数据库路径启动程序。程序按“建表→种子事务→等待注册”的顺序恢复初始内容；不会自动恢复旧用户和作品。业务测试时应使用独立数据库路径，不能随意覆盖真实用户数据。

## 验证记录的边界

本文件的导出在新数据库执行过完整性和外键检查，并核对了 10 个分类、41 个模板、10 项素材和 1 条版本记录。账号及作品的验证应使用独立测试数据库。



## 登录访问规则（2026-12-09）

除登录页、注册页和后台登录外壳外，前台 HTML 必须登录后访问，匿名请求重定向至登录页。模板图片、展示接口和留言写入请求均验证现有会话。公开入口限登录、注册、后台登录和健康检查，退出可重复调用以清理无效会话。PC 后台通过 `POST /api/admin/login` 验证管理员，普通账号返回 403，原有前台会话仍有效。浏览器页面和同源 API 统一使用 HttpOnly 会话 Cookie，外部 API 客户端仍可使用 Bearer。退出撤销请求中携带的会话并清除 Cookie。项目端口固定为 8206。
