# 项目接口文档

姓名：王乐　学号：24002120206　更新日期：2026-12-13

服务入口为 `server.js` 和 `backend/app.js`，路由表见 `backend/routes/api.js`。默认基址为 `http://127.0.0.1:8206`。以下JSON为接口格式和使用示例，不代表已经完成外部模型调用。动态ID、时间和token由服务器生成。

## 公共约定

- 请求体使用 `Content-Type: application/json`；GET参数通过URL传递。
- 成功响应HTTP 200或201，`code`为0；错误HTTP状态与`code`一致。
- 浏览器由统一服务 `frontend/js/core/wang-service.js` 随同源请求携带 HttpOnly 会话 Cookie。
- 外部 API 客户端可将登录返回的 token 用作 `Authorization: Bearer <token>`。
- 列表参数：`page`默认1，范围1–1000000；`size`默认20，范围1–100；`q`最长200字。
- 模板、素材、作品列表可用 `category` 分类，`all`不限制分类；分类列表可用 `type=template|asset|all`，并包含类型为`all`的分类。
- 普通 JSON 请求体上限为 64 KiB，作品写入请求体上限为 8 MiB。服务器使用参数化SQL。

成功对象：

```json
{"code":0,"message":"ok","data":{"item":{"id":"example-id"}}}
```

列表对象：

```json
{"code":0,"message":"ok","data":{"items":[],"total":0,"page":1,"size":20}}
```

错误对象：

```json
{"code":401,"message":"请先注册或登录","data":null}
```

## 健康检查与认证

以下接口由 8206 项目服务提供。服务端校验真实账号和会话，匿名访问受保护内容时返回 401。直接打开 HTML 使用独立浏览器账号和本地资源，无需发送 HTTP 接口请求。

| 方法与路径 | 参数/请求体 | 权限 | data响应 |
|---|---|---|---|
| GET `/api/health` | 无 | 公开 | `status: "ok"`、`service: "canva-level3"` |
| POST `/api/auth/register` | `username`、`password`；可选`name` | 公开 | `token`、`user`，HTTP201 |
| POST `/api/auth/login` | `username`、`password` | 公开 | `token`、`user` |
| POST `/api/admin/login` | `username`、`password` | 管理员账号凭据 | `token`、`user`，普通账号返回 403 |
| GET `/api/auth/me` | 无 | 登录 | `user` |
| POST `/api/auth/logout` | 无或`{}` | 可连续调用 | `null`，message为“已退出” |

注册用户名为3–32个文字、数字、横线或下划线，大小写不敏感且唯一；密码为8–128字符；显示名称最长80字，默认使用用户名。空数据库首个注册账号角色为`admin`，其后为`user`。注册接口不接收角色提升参数。客户端如有确认密码等控件，须在发请求前校验。

```json
{"username":"demo_admin","password":"DemoPass2026","name":"课程演示者"}
```

注册成功响应格式（ID/token仅示意）：

```json
{"code":0,"message":"注册成功","data":{"token":"服务端生成的随机凭证","user":{"id":"服务端生成的UUID","username":"demo_admin","name":"课程演示者","role":"admin"}}}
```

用户名重复409；错误密码401；未登录401；普通用户访问管理接口403。token有效期7天，退出会删除对应服务端会话；每次新登录建立新会话，客户端token清除不等于自动撤销所有服务器会话。

## 账户设置

这四个接口都需要当前项目的会话。账户、团队、兑换与通知只返回当前用户的数据。

| 方法与路径 | 请求 | data 内容 |
|---|---|---|
| `GET /api/account/settings` | 无 | `{user, teams, notifications, rewards}` |
| `POST /api/account/teams` | `{"name":"海报创作小组"}` | `{team:{id,name,createdAt}}`，HTTP 201 |
| `POST /api/account/redeem` | `{"code":"WANGLE-2026"}` | `{reward:{code,name,colors}}`，HTTP 201 |
| `POST /api/account/notifications/read` | 无 | `{}`，标记当前账号全部未读通知 |

创建团队和课程配色兑换各产生一条通知。无效码返回 404，已兑换或同名团队返回 409。主题、创作偏好与本机草稿在浏览器中管理。

## 前台列表与详情

| 方法与路径 | 请求参数示例 | data响应 |
|---|---|---|
| GET `/api/templates` | `?page=1&size=4&q=招新&category=poster&sort=newest` | `items/total/page/size`，只返回published模板；`sort=newest` 时新入库模板在前 |
| GET `/api/templates` | `?page=1&size=100&sort=recent&view=card` | 首页轮播和精选卡片共用，按最近修改顺序读取已发布模板 |
| GET `/api/templates/:id` | `/api/templates/campus-recruit` | `{item: 模板}`；不存在或草稿404 |
| GET `/api/categories` | `?type=template&q=海报&page=1&size=20` | `items/total/page/size` |
| GET `/api/categories/:id` | `/api/categories/poster` | `{item: 分类}` |
| GET `/api/assets` | `?category=nature&q=山&page=1&size=8` | `items/total/page/size` |
| GET `/api/assets/:id` | `/api/assets/asset-1` | `{item: 素材}` |

`q`即搜索接口能力，与分页、分类共用列表端点，不额外伪造一个未实现的`/search`路径。公共内容端点只支持GET，写入返回405。

`view=card` 仅影响前台模板列表。每项只含 `id`、`title`、`subtitle`、`image`、`alt`、`category`、`categoryLabel`。排序参数 `recent` 使用 `updated_at DESC, rowid DESC`，重新发布的旧模板也能排到前面。模板库保留 `sort=newest` 的入库顺序。列表的 `total` 仍是符合条件的模板总数。

默认模板数据字段为 `id/title/subtitle/image/alt/category/categoryLabel/size`，以及展开后的 `badge/kicker/summary/guide/use` 等模板元数据。图片字段为本地编号，如 `1018`，页面映射为 `images/photo-1018.jpg`。扩充模板提供 `design` 对象，其中 `style` 选项为 `top`、`band` 或 `bottom`，`accent` 与 `ink` 分别指定面板色与文字色。列表预览和编辑器使用同一设计配置。

首页、模板列表、详情及素材库通过8206端口的项目服务读取已发布内容，无本地数据回退；素材分类由 `/api/categories?size=100&type=asset` 读取。查询中的 `%`、`_` 按普通字符匹配。

模板详情响应字段摘录（其他元数据以对应种子或后台编辑值为准）：

```json
{"code":0,"message":"ok","data":{"item":{"id":"campus-recruit","title":"校园摄影社招新","subtitle":"用镜头记录青春","image":"1018","alt":"校园摄影社招新模板","category":"poster","categoryLabel":"活动海报","size":"竖版 1080 × 1920","summary":"课程补充的招新海报模板。"}}}
```

分类字段为 `id/name/description/type`；素材字段为 `id/name/category/categoryLabel/image/alt`。列表中每个item与对应详情使用相同字段结构，详情页另外展示用途、说明等元数据。

后台模板表单可修改图片描述、分类展示名、角标及详情引导语。分类改名会同步更新默认展示名，手工设置的展示名由管理员单独维护。点击编辑时重新请求对象详情。

## 后台三实体CRUD

以下三组接口全部要求有效的管理员会话。`:kind`分别为 `templates`、`categories`、`assets`。

| 方法与路径 | 参数/请求体 | data响应 |
|---|---|---|
| GET `/api/admin/:kind` | `q/page/size`，模板/素材可带`category`，分类可带`type` | `items/total/page/size`；模板包括草稿 |
| GET `/api/admin/:kind/:id` | URL中的id | `{item: 当前记录}` |
| POST `/api/admin/:kind` | 下列实体字段 | `{item: 新记录}`，HTTP201 |
| PUT `/api/admin/:kind/:id` | 要修改的实体字段 | `{item: 更新后记录}` |
| PATCH `/api/admin/:kind/:id` | 要修改的实体字段 | `{item: 更新后记录}` |
| DELETE `/api/admin/:kind/:id` | URL中的id | `null`，message为“删除成功” |

本实现PUT与PATCH都将提供字段合并到现有记录后校验；未提供字段保留，不采用清空未提供字段的全量替换语义。

新增分类请求：

```json
{"id":"demo-poster","name":"演示海报","description":"用于课堂CRUD验收","type":"template"}
```

分类响应：

```json
{"code":0,"message":"创建成功","data":{"item":{"id":"demo-poster","name":"演示海报","description":"用于课堂CRUD验收","type":"template"}}}
```

分类ID只允许英文字母、数字、横线、下划线，最长64字符；名称最长80字；说明最长500字；`type`为`template/asset/all`。仍被模板或素材引用的分类不可删除，返回409；应先调整其关联内容。

新增模板请求：

```json
{"id":"demo-template","title":"校园社团海报","subtitle":"用镜头记录青春","image":"1018","alt":"山林图片","category":"poster","categoryLabel":"活动海报","size":"竖版 1080 × 1920","summary":"海报用途说明","guide":"先修改活动标题，再补充报名信息","use":"社团招新"}
```

模板标题最长150字，副标题300字，画布规格100字；`status`仅`published/draft`。`badge/kicker/summary/guide/use`各最长2000字。`category`须已存在，图片文件须确实在本地。创建和更新返回`{item: 模板}`，字段结构同模板详情；删除返回`data:null`。

新增素材请求：

```json
{"id":"demo-asset","name":"课堂自然素材","image":"1018","alt":"山林与湖泊","category":"nature","categoryLabel":"自然风景"}
```

素材名称最长120字。图片允许编号或`photo-编号.jpg`，会规范化为编号并核对本地文件；`alt`最长300字、分类标签100字。创建/更新返回`{item: 素材}`；删除返回`data:null`。

未传新记录ID时由服务器生成UUID；ID重复409，字段不合法400，不存在404。新增ID后更新以URL中的原ID为准，不允许通过请求体改主键。

## 统计图表

`GET /api/dashboard/stats` 仅管理员可读，返回六项数据库计数，与 `/api/admin/stats` 权限和数据相同。统计接口不返回用户、作品或留言明细。

```json
{"code":0,"message":"ok","data":{"users":1,"templates":41,"categories":10,"assets":10,"designs":0,"messages":0}}
```

以上是空库导入种子后注册一个账号的示例。PC后台读取真实数据库计数，前台不请求此接口、不展示这些统计。

## 用户设计

全部设计接口要求登录，查询和修改均限定当前用户。访问他人或不存在作品统一404。

| 方法与路径 | 请求参数/请求体 | data响应 |
|---|---|---|
| GET `/api/designs` | `q/category/page/size` | 当前用户的`items/total/page/size` |
| GET `/api/designs/:id` | URL中的id | `{item: 作品}` |
| POST `/api/designs` | 作品字段 | `{item: 作品}`，HTTP201 |
| PUT `/api/designs/:id` | 修改字段 | `{item: 更新后作品}` |
| PATCH `/api/designs/:id` | 修改字段 | `{item: 更新后作品}` |
| DELETE `/api/designs/:id` | URL中的id | `null`，message为“作品已删除” |

保存请求：

```json
{"title":"摄影社招新","subtitle":"用镜头记录青春","image":"1018","category":"poster","width":1080,"height":1920,"canvas_json":{"version":1,"title":"摄影社招新"}}
```

`canvas_json`示例仅说明对象类型，编辑器保存的完整设计对象以实际编辑器版本为准，不应只保存这个示例然后宣称恢复了全部元素。宽高为1–4096整数，缺省1080×1440；标题最长150字，副标题500字，分类80字。`canvas_json`可传JSON对象或可解析的JSON对象字符串，返回时始终为对象。创建响应额外含服务端生成的 `id/user_id/created_at/updated_at`。

## 留言

`POST /api/messages` 要求登录。留言保存到 SQLite，不发送外部邮件。

```json
{"name":"课程演示者","email":"demo@example.com","content":"希望增加更多校园模板。"}
```

姓名最长80字，邮箱150字并校验邮箱格式，内容3000字；`message`可作为`content`的兼容字段。成功HTTP201：

```json
{"code":0,"message":"留言已保存","data":{"id":"服务端生成的UUID"}}
```

## 可选LLM

`POST /api/ai/design`，要求登录。

```json
{"prompt":"为摄影社设计蓝白色招新海报，画幅1080×1920，时间地点未定","mode":"design"}
```

`prompt`必填且不超过2000字；`mode`为`design/material/copy`。服务端从 `.env` 或进程环境读取 `LLM_API_KEY/LLM_BASE_URL/LLM_MODEL`，对HTTPS Chat Completions发起非流式请求，`temperature:0.2`、`max_tokens:1500`、超时60秒。若基址未以`/chat/completions`结尾，自动拼接该后缀。

以下仅为成功响应的格式示例，并非本次已调用模型的证据：

```json
{"code":0,"message":"ok","data":{"brief":{"title":"摄影社招新","headline":"用镜头记录青春","subtitle":"摄影社招新","body":"报名信息待补充","width":1080,"height":1920,"palette":["#2F80ED","#FFFFFF"],"layout":"上方标题，中间摄影图片，下方报名信息","keywords":["校园","摄影","招新"]},"model":"配置的模型标识","usage":null}}
```

服务端校验返回JSON对象、标题、文本类型与长度、宽高整数范围、2–5个HEX颜色及最多12个字符串关键词。当前实现不是旧LLM报告中的嵌套`canvas/copy/missing_fields`契约。

未配置：

```json
{"code":503,"message":"AI服务未配置，请在服务端设置LLM_API_KEY、LLM_BASE_URL和LLM_MODEL","data":null}
```

上游错误、无效JSON或字段返回502，超时504，输入不合法400。当前未配置状态可以验证；外部模型成功和额度消耗需要配置有效服务后另行验证。

## 静态访问边界

静态根为 `frontend/`，仅放行页面、CSS、JS和图片，以及 `/admin/` 下的页面与资源。`backend/`、`.env`、数据库、服务端源文件和文档不作为静态资源下载，拒绝访问返回403。已登录用户可访问本地模板图片；无权限的图片请求返回 401。不存在的已允许路径返回 404，未知 API 返回 404。可用 `/backend/data/wang-canva.sqlite`、`/.env`、`/server.js` 验证拒绝访问，但不要把实际密钥或用户数据附到测试截图中。


## 登录访问规则（2026-12-09）

除登录页、注册页和后台登录外壳外，前台 HTML 必须登录后访问，匿名请求重定向至登录页。模板图片、展示接口和留言写入请求均验证现有会话。公开入口限登录、注册、后台登录和健康检查，退出可重复调用以清理无效会话。PC 后台通过 `POST /api/admin/login` 验证管理员，普通账号返回 403，原有前台会话仍有效。浏览器页面和同源 API 统一使用 HttpOnly 会话 Cookie，外部 API 客户端仍可使用 Bearer。退出撤销请求中携带的会话并清除 Cookie。项目端口固定为 8206。
